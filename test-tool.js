// Small test tool. Do not change this file.
const results = [];
function test(name, fn) { try { fn(); results.push([name, true, ""]); } catch (e) { results.push([name, false, e.message]); } }
function equal(got, expected, what) { if (got !== expected) throw new Error((what || "Result") + ": expected " + expected + ", got " + got); }
function accepted(r, what) { if (!r || r.ok !== true) throw new Error((what || "Action") + " should be accepted" + (r && r.error ? " (" + r.error + ")" : "")); }
function refused(r, what) { if (!r || r.ok !== false) throw new Error((what || "Action") + " should be refused"); if (!r.error) throw new Error((what || "Action") + " should give a clear error message"); }
function esc(s) { return String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }
function showResults() {
  const pass = results.filter(r => r[1]).length;
  document.getElementById("out").innerHTML = "<h2>" + pass + " of " + results.length + " tests passed</h2>" +
    results.map(r => "<p class='" + (r[1] ? "pass" : "fail") + "'>" + (r[1] ? "PASS" : "FAIL") + " &nbsp; " + esc(r[0]) + (r[2] ? "<br><small>" + esc(r[2]) + "</small>" : "") + "</p>").join("");
}
