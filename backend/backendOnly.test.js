const test = require("node:test");
const assert = require("node:assert/strict");
const { featureFlags } = require("./features");
const { createBooking } = require("./bookingService");
const { linkKey, signBooking, verifyBookingToken, tokenId, cancelSignedBooking } = require("./signedBookingLinks");
const { confirmationMessage, approvalMessage } = require("./mailer");
const { createRateLimiter } = require("./rateLimit");
const { addMonths, retentionStatus, retentionDecision, trainingStatus, previewSchedule } = require("./policies");
const { makeWorkbook, bookingExport, validRange } = require("./exportService");

const key = Buffer.alloc(32, 7);
const booking = { id: 8, slotId: 2, email:"example@example.test", name:"Test", nachname:"Visitor",
    createdAt:"2026-12-30 10:00:00", datum:"2099-01-05", uhrzeit:"14:00", endTime:"17:00" };

test("V2 is the default; no local public booking list unless explicitly requested",()=>{
    assert.deepEqual(featureFlags({}),{extendedDb:false,production:false,allowLocalBookingList:false,enforceTraining:false});
    assert.equal(featureFlags({NODE_ENV:"production",ALLOW_LOCAL_BOOKING_LIST:"true"}).allowLocalBookingList,false);
});

test("booking with machine selections on V2 queries no future tables",async()=>{
    const results=[[[{capacity:5,startTime:"14:00",endTime:"17:00"}]],[[{id:2}]],[[{ok:1}]],[[{booked:0}]],[[{id:4}]],
        [{insertId:8}],[{affectedRows:1}],[{affectedRows:1}]];
    const sql=[];
    const c={ async beginTransaction(){},async commit(){},async rollback(){},release(){},
        async query(q){sql.push(q);assert.ok(results.length);return results.shift();} };
    const r=await createBooking({getConnection:async()=>c},{firstName:"Test",lastName:"Visitor",email:booking.email,
        date:booking.datum,slotId:2,appointmentType:"freies-werkeln",machineIds:[4],extendedDb:false,stampCreatedAt:true});
    assert.equal(r.status,201);
    assert.ok(sql.every(q=>!/machine_booking_limits|booking_management|training_qualifications|app_sessions/.test(q)));
    assert.equal(results.length,0);
});

test("link key must be 32 random bytes represented as hex",()=>{
    assert.equal(linkKey({BOOKING_LINK_SECRET:"password"}),null);
    assert.deepEqual(linkKey({BOOKING_LINK_SECRET:"ab".repeat(32)}),Buffer.from("ab".repeat(32),"hex"));
});
test("signed booking links are deterministic, scoped, expire and reveal no PII",()=>{
    const t=signBooking(booking,key);
    assert.equal(t,signBooking(booking,key));
    assert.equal(tokenId(t),booking.id);
    assert.ok(!t.includes(booking.email));
    assert.equal(verifyBookingToken(booking,t,key,"2099-01-05 13:00:00"),true);
    assert.equal(verifyBookingToken({...booking,email:"other@example.test"},t,key,"2099-01-05 13:00:00"),false);
    assert.equal(verifyBookingToken(booking,t,key,"2099-01-05 17:00:00"),false);
    assert.equal(verifyBookingToken(booking,t,Buffer.alloc(32),"2099-01-05 13:00:00"),false);
    assert.equal(signBooking({...booking,createdAt:null},key),null);
});
test("signed cancellation checks booking again while locked and deletes only one booking",async()=>{
    const token=signBooking(booking,key);
    const queries=[];
    const c={async beginTransaction(){},async rollback(){},async commit(){},release(){},
        async query(q,p){queries.push([q,p]);return q.includes("FROM bookings b")?[[booking]]:[{affectedRows:1}];}};
    const r=await cancelSignedBooking({query:async()=>[[booking]],getConnection:async()=>c},token,key);
    assert.equal(r.status,200);assert.ok(queries[0][0].includes("FOR UPDATE"));assert.deepEqual(queries.at(-1)[1],[8]);
});
test("confirmation can send a receipt without claiming a personal link",()=>{
    const msg=confirmationMessage(booking,null);
    assert.ok(msg.text.includes("contact machBAR"));assert.ok(!msg.text.includes("#token="));
});
test("staff approval notification goes only to configured recipient",()=>{
    const msg=approvalMessage({userId:1,role:"hiwi"},"admin@example.test");
    assert.equal(msg.to,"admin@example.test");
    assert.throws(()=>approvalMessage({userId:1,role:"student"},"admin@example.test"));
    assert.equal(approvalMessage({userId:1,role:"hiwi"},"bad@example.test,other@example.test"),null);
});
test("rate limit resets after the window and bounds memory",()=>{
    const allow=createRateLimiter({limit:2,windowMs:100,maxKeys:1});
    assert.equal(allow("a",0),true);assert.equal(allow("a",1),true);
    assert.equal(allow("a",2),false);assert.equal(allow("b",3),false);assert.equal(allow("b",101),true);
});
test("calendar dates follow 12-month expiry including leap days",()=>{
    assert.equal(addMonths("2024-02-29",12),"2025-02-28");
});
test("safety checks reject expired, not-yet-completed or unknown machine requirements",()=>{
    const q=[{category:"hall-safety",completedOn:"2026-01-01",validUntil:"2027-01-01"},
        {category:"laser",completedOn:"2026-06-01",validUntil:"2027-06-01"}];
    const rules=[{machineId:1,categories:["laser"]}];
    assert.equal(trainingStatus(q,rules,[1],"2026-12-31").qualified,true);
    assert.deepEqual(trainingStatus(q,rules,[1],"2027-01-01").missing,["hall-safety"]);
    assert.equal(trainingStatus(q,rules,[2],"2026-12-31").qualified,false);
    assert.equal(trainingStatus(q,rules,[1],"2026-05-01").qualified,false);
});
test("retention warning, no-attendance review and future-booking protection",()=>{
    const candidate={lastAttended:"2026-01-31",hasFutureBooking:false};
    assert.equal(retentionStatus(candidate,"2027-01-01").status,"warning");
    assert.equal(retentionStatus(candidate,"2027-01-31").status,"due-for-review");
    assert.equal(retentionStatus({...candidate,hasFutureBooking:true},"2027-02-01").status,"protected");
    assert.equal(retentionStatus({lastAttended:null},"2027-02-01").status,"manual-review");
    assert.equal(retentionDecision(candidate,"approve","2027-01-01").allowed,false);
    assert.equal(retentionDecision(candidate,"postpone","2027-01-01",{reason:"Review needed",holdUntil:"2027-02-15"}).allowed,true);
    assert.equal(retentionDecision(candidate,"approve","2027-02-01").allowed,true);
});
test("weekly opening hours generate three-hour slots and respect exclusions",()=>{
    const config={from:"2027-01-04",to:"2027-01-10",openings:[{weekday:2,startTime:"14:00",endTime:"17:00",capacity:10,appointmentType:"freies-werkeln"}]};
    assert.deepEqual(previewSchedule(config),[{date:"2027-01-05",startTime:"14:00",endTime:"17:00",capacity:10,appointmentType:"freies-werkeln"}]);
    assert.deepEqual(previewSchedule({...config,excludedDates:["2027-01-05"]}),[]);
    assert.throws(()=>previewSchedule({...config,openings:[...config.openings,...config.openings]}),/overlap/);
});
test("export produces real XLSX package with literal text, never user-supplied formulas",async()=>{
    const JSZip=require("jszip");
    const file=await makeWorkbook([["Name","Email"],["=1+1","a&b@example.test"]]);
    const zip=await JSZip.loadAsync(file);
    const sheet=await zip.file("xl/worksheets/sheet1.xml").async("string");
    assert.ok(sheet.includes('t="inlineStr"'));assert.ok(sheet.includes("=1+1"));
    assert.ok(sheet.includes("a&amp;b@example.test"));assert.ok(!sheet.includes("<f>"));
    assert.equal(validRange("2027-02-01","2027-01-01"),false);
});
test("booking export reads only the existing V2 schema and is range limited",async()=>{
    let called=0;
    const db={async query(sql,params){called++;assert.deepEqual(params,["2027-01-01","2027-02-01"]);
        assert.ok(!/training_qualifications|booking_management|app_sessions/.test(sql));return [[]];}};
    assert.ok(Buffer.isBuffer(await bookingExport(db,"2027-01-01","2027-02-01")));
    assert.equal(called,1);
});
