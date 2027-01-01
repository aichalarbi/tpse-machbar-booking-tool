// Read-only API smoke test. Run with the local backend and MySQL online.
const assert = require("node:assert/strict");
const base = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";
async function request(path, status) {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, status, path + " status");
    console.log("PASS", path, status);
    return response.json();
}
async function main() {
    await request("/api/health",200);
    for(const path of ["/api/appointment-types","/api/slots","/api/machines"]) {
        const value = await request(path,200);
        assert.ok(Array.isArray(value),path+" should return an array");
    }
    await request("/api/bookings",401);
    const extended = process.env.EXTENDED_DB_ENABLED === "true";
    await request("/api/admin/users",extended?401:503);
}
main().catch(error=>{console.error("Smoke test failed:",error.message);process.exitCode=1;});
