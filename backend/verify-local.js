// Local V2 verification. No DDL, no SMTP, no frontend changes.
// --booking-test creates and cancels ONE synthetic reservation.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const { spawn } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { campusNow } = require("./security");
const { signBooking, getBooking } = require("./signedBookingLinks");
const sleep = n => new Promise(resolve => setTimeout(resolve, n));

async function freePort() {
    const socket = net.createServer();
    await new Promise((resolve, reject) => {
        socket.on("error", reject);
        socket.listen(0, "127.0.0.1", resolve);
    });
    const port = socket.address().port;
    await new Promise(resolve => socket.close(resolve));
    return port;
}

async function main() {
    require("dotenv").config();
    if (process.env.NODE_ENV === "production") throw new Error("Never run this test in production.");
    if (!["127.0.0.1","localhost","::1"].includes(process.env.DB_HOST)) throw new Error("Set DB_HOST to your LOCAL test MySQL database first.");
    if (!process.env.DB_USER || !process.env.DB_NAME) throw new Error("Missing local database settings. Keep your existing backend/.env or set DB_* variables.");
    const db = require("./db");
    const dir = await fs.mkdtemp(path.join(os.tmpdir(),"machbar-mail-test-"));
    const key = randomBytes(32);
    let server, bookingId, token, testEmail, base;
    let cleanupOk = true;
    const bookingTest = process.argv.includes("--booking-test");
    async function request(route, status, body) {
        const response = await fetch(base + route, {
            ...(body === undefined ? {} : { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(body) }),
            signal:AbortSignal.timeout(10000)
        });
        assert.equal(response.status,status,route+" status");
        return response.json();
    }
    async function previews() {
        const files = await fs.readdir(dir);
        return Promise.all(files.map(file=>fs.readFile(path.join(dir,file),"utf8")));
    }
    try {
        await db.query("SELECT 1");
        console.log("PASS MySQL connection");
        const port = await freePort();
        base = "http://127.0.0.1:"+port;
        server = spawn(process.execPath, ["server.js"], {
            cwd:__dirname, stdio:["ignore","inherit","inherit"],
            env:{...process.env, HOST:"127.0.0.1", PORT:String(port), NODE_ENV:"test",
                EXTENDED_DB_ENABLED:"false", MAIL_MODE:"preview", MAIL_PREVIEW_DIR:dir,
                BOOKING_LINK_SECRET:key.toString("hex"), PUBLIC_APP_URL:"http://localhost:5173",
                ALLOW_LOCAL_BOOKING_LIST:"false"}
        });
        let spawnError;
        server.on("error",error=>{spawnError=error;});
        let ready = false;
        for(let i=0;i<50;i++) {
            if (spawnError) throw spawnError;
            if (server.exitCode !== null) throw new Error("Test backend stopped.");
            try {
                const r=await fetch(base+"/api/health",{signal:AbortSignal.timeout(2000)});
                if(r.ok){ready=true;break;}
                if(r.status===503) throw new Error("V2 schema unavailable");
            } catch(error) {
                if(error.message==="V2 schema unavailable") throw error;
            }
            await sleep(200);
        }
        assert.ok(ready,"Test backend not ready");
        console.log("PASS V2 database health");
        const types=await request("/api/appointment-types",200);
        const slots=await request("/api/slots",200);
        const machines=await request("/api/machines",200);
        assert.ok([types,slots,machines].every(Array.isArray));
        assert.ok(slots.every(s=>Number(s.availableSpots)===Number(s.capacity)-Number(s.bookedSpots)));
        console.log("PASS Appointment types, slots, machines and availability");
        await request("/api/bookings",401);
        await request("/api/admin/users",503);
        await request("/api/bookings",400,{name:"Test"});
        await request("/api/bookings/manage",404,{token:"invalid"});
        await request("/api/bookings/cancel",404,{token:"invalid"});
        console.log("PASS Booking validation and unauthenticated access protection");
        if (!bookingTest) {
            console.log("READ-ONLY CHECKS PASSED. Add --booking-test on your disposable local test database for booking, email and cancellation.");
            return;
        }
        let selected, type, machineIds;
        for(const candidate of types) {
            const filtered=await request("/api/slots?appointmentType="+encodeURIComponent(candidate.id),200);
            for(const slot of filtered) {
                if(Number(slot.availableSpots)<1 || slot.date+" "+slot.startTime+":00"<=campusNow()) continue;
                const available=await request("/api/machines?appointmentType="+encodeURIComponent(candidate.id)+"&slotId="+slot.slotId,200);
                if(available.length<2) continue;
                selected=slot;type=candidate.id;machineIds=available.slice(0,2).map(m=>Number(m.id));break;
            }
            if(selected) break;
        }
        if(!selected) {
            console.log("BLOCKED: No future available appointment with two machines. Ask the database owner for suitable test data. No booking created.");
            process.exitCode=2;return;
        }
        testEmail="machbar-smoke-"+randomBytes(8).toString("hex")+"@example.test";
        const created=await request("/api/bookings",201,{name:"Automated",nachname:"Test",email:testEmail,
            datum:selected.date,slotId:selected.slotId,appointmentType:type,machineIds});
        bookingId=created.booking.id;
        assert.equal(Number(created.availableSpots),Number(selected.availableSpots)-1);
        assert.equal(created.confirmationEmail,"preview");
        assert.equal(created.managementLinkIncluded,true);
        const texts=await previews();
        const match=texts.join("\n").match(/#token=(v1\.[0-9]+\.[A-Za-z0-9_-]{43})/);
        assert.ok(match,"confirmation preview must contain a private link");
        token=match[1];
        const managed=await request("/api/bookings/manage",200,{token});
        assert.equal(managed.id,bookingId);
        assert.deepEqual(managed.machineIds.map(Number).sort(),machineIds.sort());
        console.log("PASS Booking, two machine selections, email preview and private link");
        await request("/api/bookings/resend-confirmation",202,{bookingId,email:testEmail});
        assert.equal((await previews()).length,2,"confirmation should be resent");
        console.log("PASS Confirmation resend");
        await request("/api/bookings/cancel",200,{token});
        await request("/api/bookings/manage",404,{token});
        await request("/api/bookings/cancel",404,{token});
        const after=await request("/api/slots?date="+selected.date,200);
        assert.equal(Number(after.find(s=>s.slotId===selected.slotId).availableSpots),Number(selected.availableSpots));
        console.log("PASS Cancellation, link invalidation and capacity restoration");
        console.log("ALL LOCAL V2 INTEGRATION CHECKS PASSED.");
    } finally {
        // If a later assertion fails, try cancelling ONLY this run's unique test booking.
        if(testEmail && base && server && server.exitCode===null) {
            try {
                const [rows]=await db.query("SELECT booking_id AS id FROM bookings WHERE email = ?",[testEmail]);
                for(const row of rows) {
                    const item=await getBooking(db,row.id);
                    const cleanupToken=signBooking(item,key);
                    if(!cleanupToken) throw new Error("Cannot sign test booking");
                    await request("/api/bookings/cancel",200,{token:cleanupToken});
                }
            } catch {
                cleanupOk=false;
                console.error("Test reservation cleanup needs manual attention. Test-only email:",testEmail);
            }
        }
        if(server && server.exitCode===null) {
            const stopped=new Promise(resolve=>server.once("exit",resolve));
            server.kill();
            await Promise.race([stopped,sleep(2000)]);
        }
        await db.end();
        await fs.rm(dir,{recursive:true,force:true});
        if(!cleanupOk) process.exitCode=1;
    }
}
main().catch(error=>{console.error("LOCAL VERIFICATION FAILED:",error.code||error.message);process.exitCode=1;});
