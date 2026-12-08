import { cleanPdfText, inspectBidi } from "arab-dev-mcp/lib/arabic";

export const DEFAULT_OPTIONS = {
  joinLines: true,
  removePageNumbers: true,
  fixMirroredBrackets: true,
  keepLineBreaks: true,
};

const DIRECTION_LABEL = {
  rtl: "عربي (RTL)",
  ltr: "لاتيني (LTR)",
  mixed: "مختلط: عربي ولاتيني",
  neutral: "محايد",
};

/**
 * Clean one pasted block. Pure: the same input and options give the same output,
 * which is what lets the page and the tests share it.
 */
export function cleanText(raw, options = {}) {
  const source = typeof raw === "string" ? raw : "";
  const merged = { ...DEFAULT_OPTIONS, ...options };
  const { text, stats } = cleanPdfText(source, merged);
  return {
    text,
    stats,
    bidi: summarizeBidi(source),
    inputChars: source.length,
    outputChars: text.length,
    changed: text !== source.trim(),
  };
}

/** Collapse one finding per character into one row per control character. */
export function summarizeBidi(source) {
  const { findings, direction, arabicChars, latinChars, digitChars } = inspectBidi(source);
  const byCode = new Map();
  for (const finding of findings) {
    const row = byCode.get(finding.code);
    if (row) row.count++;
    else byCode.set(finding.code, { code: finding.code, name: finding.name, meaning: finding.meaning, count: 1 });
  }
  const controls = [...byCode.values()];
  return {
    direction,
    directionLabel: DIRECTION_LABEL[direction],
    arabicChars,
    latinChars,
    digitChars,
    controls,
    notes: notesFor({ direction, controls, arabicChars, digitChars }, source),
  };
}

function notesFor({ direction, controls, arabicChars, digitChars }, source) {
  const notes = [];
  if (controls.some((row) => row.name === "RLO" || row.name === "LRO")) {
    notes.push("النص فيه حرف تجاوز اتجاه (RLO/LRO): دي الحيلة اللي بتتستخدم في تزوير أسماء الملفات والكود. شيله إلا لو مقصود.");
  }
  if (direction === "mixed") {
    notes.push("عربي ولاتيني في نفس النص. لو الترتيب بيتلخبط في العرض، اعزل الجزء اللاتيني بعوازل bidi (U+2066..U+2069).");
  }
  const hidden = controls.reduce((sum, row) => sum + row.count, 0);
  if (hidden > 0) notes.push(`${hidden} حرف تحكم خفي في الأصل، والنص الناتج مفيهوش ولا واحد منهم.`);
  if (arabicChars > 0 && digitChars > 0 && /[\u0660-\u0669]/.test(source)) {
    notes.push("فيه أرقام هندية (٠١٢) جنب أرقام لاتينية؛ لو البرنامج اللي هيلزق فيه النص بيتوقع أرقام إنجليزية، حوّلها قبل اللزق.");
  }
  return notes;
}

/** The rows the "what changed" card prints, in the order they appear. */
export function statRows(result) {
  const stats = result.stats;
  return [
    { label: "أسطر داخلة", value: stats.linesIn },
    { label: "أسطر خارجة", value: stats.linesOut },
    { label: "أسطر اتضمت", value: stats.joinedLines },
    { label: "أرقام صفحات اتشالت", value: stats.pageNumbersRemoved },
    { label: "أقواس اتصلحت", value: stats.mirroredBracketsFixed },
    { label: "حروف خفية اتشالت", value: stats.controlCharsRemoved },
  ];
}

/** A block that breaks in all the ways a PDF copy does, for the demo button. */
export const SAMPLE_TEXT = [
  "مقدمة في الجبر:\u200F",
  "الجبر فرع من فروع الرياضيات يهتم بدراسة الرموز",
  "والقواعد التي تحكم التعامل معها، وقد بدأ عند العرب",
  "بكتاب الجبر والمقابلة للخوارزمي الذي وضع",
  "أساس حل المعادلات من الدرجة الأولى والثانية.",
  "١٢",
  "المعادلة الخطية معادلة من الدرجة الأولى، وصورتها العامة: )أ س + ب = ٠( حيث أ لا تساوي",
  "صفر\u200B، وحلها هو س = -ب ÷ أ.",
  "صفحة ١٣",
  "لاحظ أن الرمز \u202Ex\u202C في نص لاتيني قد يظهر مقلوباً عند النسخ من PDF، والرقم 2024 قد يظهر",
  "في مكان غريب.",
].join("\n");
