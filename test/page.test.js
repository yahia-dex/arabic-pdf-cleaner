import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const html = readFileSync(new URL("../app/index.html", import.meta.url), "utf8");
const bundle = readFileSync(new URL("../app/bundle.js", import.meta.url), "utf8");

/** Load the real page and run the real bundle against it. */
function openPage() {
  const dom = new JSDOM(html, { runScripts: "outside-only", url: "http://localhost:5173/" });
  dom.window.eval(bundle);
  return dom;
}

function statValue(document, label) {
  const term = [...document.querySelectorAll("#stats dt")].find((element) => element.textContent === label);
  assert.ok(term, `no stat row labelled "${label}"`);
  return term.nextElementSibling.textContent;
}

test("pasting text cleans it without any click", () => {
  const { window } = openPage();
  const input = window.document.getElementById("input");
  input.value = "ده نص مقطوع\nفي وسط الجملة.\n١٢";
  input.dispatchEvent(new window.Event("input"));

  assert.equal(window.document.getElementById("output").value, "ده نص مقطوع في وسط الجملة.");
  assert.equal(statValue(window.document, "أسطر اتضمت"), "1");
  assert.equal(statValue(window.document, "أرقام صفحات اتشالت"), "1");
  assert.match(window.document.getElementById("input-count").textContent, /حرف/);
});

test("the sample button fills both panes and reports the invisible characters", () => {
  const { window } = openPage();
  window.document.getElementById("sample").click();

  const output = window.document.getElementById("output");
  assert.ok(window.document.getElementById("input").value.length > 100, "sample text landed in the input");
  assert.ok(output.value.length > 100, "cleaned text landed in the output");
  assert.ok(!/[\u200B-\u200F\u202A-\u202E]/.test(output.value), "no invisible controls survive");
  assert.ok(!output.value.includes("صفحة ١٣"), "page-number lines are gone");
  assert.equal(statValue(window.document, "أرقام صفحات اتشالت"), "2");
  assert.equal(statValue(window.document, "أقواس اتصلحت"), "1");
  assert.match(window.document.getElementById("controls").textContent, /U\+202E/);
  assert.match(window.document.getElementById("notes").textContent, /RLO/);
});

test("turning off line joining keeps the line breaks", () => {
  const { window } = openPage();
  const input = window.document.getElementById("input");
  const toggle = window.document.getElementById("opt-join");
  toggle.checked = false;
  toggle.dispatchEvent(new window.Event("change"));
  input.value = "سطر أول\nسطر تاني";
  input.dispatchEvent(new window.Event("input"));
  assert.equal(window.document.getElementById("output").value, "سطر أول\nسطر تاني");

  toggle.checked = true;
  toggle.dispatchEvent(new window.Event("change"));
  assert.equal(window.document.getElementById("output").value, "سطر أول سطر تاني");
});

test("an empty page renders empty and says there is nothing hidden", () => {
  const { window } = openPage();
  assert.equal(window.document.getElementById("output").value, "");
  assert.match(window.document.getElementById("controls").textContent, /مفيش حروف تحكم/);
});
