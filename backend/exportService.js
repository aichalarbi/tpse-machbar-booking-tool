const { validDate, addDays } = require("./policies");

// All cells are inline strings, not spreadsheet formulas, including visitor
// input starting with "=" or "+".
function xmlText(value) {
    return String(value ?? "").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g, "")
        .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const rel = "http://schemas.openxmlformats.org/package/2006/relationships";
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
async function makeWorkbook(rows) {
    const JSZip = require("jszip");
    const zip = new JSZip();
    const sheet = rows.map((row,i) => '<row r="'+(i+1)+'">'+row.map((v,j) =>
        '<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xmlText(v)+'</t></is></c>'
    ).join("")+'</row>').join("");
    zip.file("[Content_Types].xml", xml+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    zip.file("_rels/.rels", xml+'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+office+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    zip.file("xl/workbook.xml", xml+'<workbook xmlns="'+ns+'" xmlns:r="'+office+'"><sheets><sheet name="Bookings" sheetId="1" r:id="rId1"/></sheets></workbook>');
    zip.file("xl/_rels/workbook.xml.rels", xml+'<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+office+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>');
    zip.file("xl/worksheets/sheet1.xml", xml+'<worksheet xmlns="'+ns+'"><sheetData>'+sheet+'</sheetData></worksheet>');
    return zip.generateAsync({ type: "nodebuffer", compression:"DEFLATE" });
}

function validRange(from,to) {
    return validDate(from) && validDate(to) && to>=from && to<=addDays(from,366);
}

async function bookingExport(db, from, to) {
    if (!validRange(from,to)) throw new Error("Invalid date range");
    const [rows] = await db.query(
        `SELECT b.booking_id AS id, b.first_name AS firstName, b.last_name AS lastName,
            b.email, DATE_FORMAT(t.slot_date, '%Y-%m-%d') AS date,
            TIME_FORMAT(t.start_time, '%H:%i') AS startTime, TIME_FORMAT(t.end_time, '%H:%i') AS endTime,
            a.name AS type
         FROM bookings b JOIN time_slots t ON b.slot_id = t.slot_id
         LEFT JOIN appointment_types a ON b.appointment_type_id = a.appointment_type_id
         WHERE t.slot_date BETWEEN ? AND ? ORDER BY t.slot_date,t.start_time,b.booking_id LIMIT 10001`, [from,to]);
    if (rows.length > 10000) throw new Error("Export limit exceeded; shorten the date range");
    return makeWorkbook([["ID","First name","Last name","Email","Date","Start","End","Appointment type"],
        ...rows.map(r => [r.id,r.firstName,r.lastName,r.email,r.date,r.startTime,r.endTime,r.type])]);
}
module.exports = { makeWorkbook, bookingExport, validRange, xmlText };
