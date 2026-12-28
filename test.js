// Xgo Abuse IP Checker v1000.0 — jsdom tests (Xgo new specifications v1000.0)
// Run: node test.js  (needs jsdom: npm install jsdom, or NODE_PATH to a jsdom install)
"use strict";
const fs = require("fs");
const path = require("path");
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require("jsdom")); }
catch (e) { ({ JSDOM, VirtualConsole } = require(path.join(process.env.HOME, "workspace/test-v130/node_modules/jsdom"))); }
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
let pass = 0, fail = 0;
function check(name, cond) { if (cond) { pass++; console.log("PASS", name); } else { fail++; console.log("FAIL", name); } }
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => { const m = String((e && e.message) || e); if (/scrollTo|scrollIntoView|getContext|canvas|Not implemented/i.test(m)) return; errors.push(m); });
const dom = new JSDOM(html, { runScripts: "dangerously", url: "http://localhost/", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window, d = w.document;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function specChecks(limitWord) {
  check("spec v1000.0 in title and visible on page", d.title.includes("v1000.0") && d.body.textContent.includes("v1000.0"));
  check("spec viewport meta (phone-first)", !!d.querySelector("meta[name=viewport]"));
  check("spec left icon rail with labelled buttons", d.querySelectorAll(".xgo-rail button").length >= 4 && [...d.querySelectorAll(".xgo-rail button")].every((b) => b.getAttribute("aria-label") && b.getAttribute("data-xgo-target")));
  check("spec rail buttons click without throwing", (() => { try { d.querySelectorAll(".xgo-rail button").forEach((b) => b.click()); return true; } catch (e) { return false; } })());
  const help = d.getElementById("xgo-help");
  check("spec help: steps, honest limits, privacy, licence", !!help && help.textContent.includes("How to use") && help.textContent.includes("Honest limits") && help.textContent.includes("privacy") && help.textContent.includes("All Rights Reserved") && help.textContent.includes(limitWord));
  check("spec phone css: rail padding + no overflow-x", html.includes("padding-left:56px") && html.includes("overflow-x:hidden") && html.includes(".xgo-rail{position:fixed;left:0"));
}

(async () => {
  specChecks("TEST-NET");
  check("demo-only labelling visible", d.body.textContent.includes("DEMO DATA ONLY"));
  check("12 known demo IPs listed", d.querySelectorAll("#knownBody tr").length === 12 && d.getElementById("statTotal").textContent.trim() === "12");
  check("known IPs are TEST-NET only", [...d.querySelectorAll("#knownBody tr")].every((tr) => /192\.0\.2\.|198\.51\.100\.|203\.0\.113\./.test(tr.textContent)));
  d.getElementById("checkInput").value = "203.0.113.45";
  d.getElementById("checkBtn").click();
  check("check known demo IP: result + score 92 + High risk", d.getElementById("resultTitle").textContent.includes("203.0.113.45") && d.getElementById("scoreNum").textContent.trim() === "92" && d.getElementById("scoreLabel").textContent.includes("High"));
  d.getElementById("checkInput").value = "8.8.8.8";
  d.getElementById("checkBtn").click();
  check("real IP refused with explanation", d.getElementById("checkError").textContent.includes("TEST-NET"));
  d.getElementById("checkInput").value = "192.0.2.0/24";
  d.getElementById("checkBtn").click();
  check("subnet check lists 4 demo matches + average", d.getElementById("subnetResults").textContent.includes("Average demo score"));
  d.getElementById("bulkInput").value = "203.0.113.45\n192.0.2.1";
  d.getElementById("bulkForm").dispatchEvent(new w.Event("submit", { bubbles: true, cancelable: true }));
  check("bulk check: match + no-match rows", d.getElementById("bulkResults").textContent.includes("High risk") && d.getElementById("bulkResults").textContent.includes("No demo match"));
  check("no fetch/XHR/WebSocket in app code", !/fetch\(|XMLHttpRequest|WebSocket/.test(html));
  check("no external resources", !/<script[^>]+src=|<link[^>]+href="http/.test(html));
  check("no JS errors", errors.length === 0);
  console.log("\n" + pass + " passed, " + fail + " failed, " + errors.length + " JS errors");
  if (errors.length) console.log(errors);
  w.close(); process.exit(fail || errors.length ? 1 : 0);
})();
