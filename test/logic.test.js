import assert from "node:assert/strict";
import { test } from "node:test";
import { SAMPLE_TEXT, cleanText, statRows, summarizeBidi } from "../app/logic.js";

test("broken lines are joined and the page number is dropped", () => {
  const result = cleanText("ده نص مقطوع\nفي وسط الجملة.\n١٢");
  assert.equal(result.text, "ده نص مقطوع في وسط الجملة.");
  assert.equal(result.stats.joinedLines, 1);
  assert.equal(result.stats.pageNumbersRemoved, 1);
});

test("page numbers are dropped in ASCII and in Arabic-Indic digits", () => {
  const result = cleanText("السطر الأول.\n12\nالسطر الثاني.\nصفحة ١٣\n- 14 -", { joinLines: false });
  assert.equal(result.text, "السطر الأول.\nالسطر الثاني.");
  assert.equal(result.stats.pageNumbersRemoved, 3);
});

test("mirrored brackets from a visual-order line are put back the right way", () => {
  const result = cleanText("النص )قوس( غلط");
  assert.equal(result.text, "النص (قوس) غلط");
  assert.equal(result.stats.mirroredBracketsFixed, 1);
});

test("invisible bidi controls are counted and removed", () => {
  const raw = "نص\u200F فيه\u200B حروف\u202E خفية";
  const result = cleanText(raw);
  assert.equal(result.stats.controlCharsRemoved, 3);
  assert.ok(!/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/.test(result.text));
  assert.deepEqual(
    result.bidi.controls.map((row) => row.name).sort(),
    ["RLM", "RLO"],
  );
});

test("summarizeBidi collapses repeats into one row with a count", () => {
  const bidi = summarizeBidi("أ\u200Fب\u200Fج\u200F");
  assert.equal(bidi.controls.length, 1);
  assert.equal(bidi.controls[0].code, "U+200F");
  assert.equal(bidi.controls[0].count, 3);
  assert.equal(bidi.direction, "rtl");
});

test("an RLO in the text raises the spoofing note", () => {
  const bidi = summarizeBidi("invoice\u202Etxt.exe");
  assert.ok(bidi.notes.some((note) => note.includes("RLO")));
  assert.equal(bidi.direction, "ltr", "a file name is all Latin; the note is about the override, not the direction");
});

test("the options are respected", () => {
  const raw = "سطر أول\nسطر تاني";
  assert.equal(cleanText(raw).text, "سطر أول سطر تاني");
  assert.equal(cleanText(raw, { joinLines: false }).text, raw);
  assert.equal(cleanText("أ\n12\nب", { removePageNumbers: false }).stats.pageNumbersRemoved, 0);
  assert.equal(cleanText("نص )قوس(", { fixMirroredBrackets: false }).text, "نص )قوس(");
});

test("empty and non-string input does not throw", () => {
  for (const input of ["", "   ", undefined, null, 42]) {
    const result = cleanText(input);
    assert.equal(result.text, "");
    assert.equal(result.outputChars, 0);
  }
});

test("statRows prints the six counters with Arabic labels", () => {
  const rows = statRows(cleanText("أ\n12\nب"));
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map((row) => row.label), ["أسطر داخلة", "أسطر خارجة", "أسطر اتضمت", "أرقام صفحات اتشالت", "أقواس اتصلحت", "حروف خفية اتشالت"]);
});

test("the demo text exercises every kind of repair", () => {
  const { stats } = cleanText(SAMPLE_TEXT);
  assert.ok(stats.joinedLines > 0, "demo joins lines");
  assert.equal(stats.pageNumbersRemoved, 2, "demo drops two page numbers");
  assert.equal(stats.mirroredBracketsFixed, 1, "demo fixes a mirrored bracket");
  assert.ok(stats.controlCharsRemoved >= 3, "demo carries invisible controls");
});
