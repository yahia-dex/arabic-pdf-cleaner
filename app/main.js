import { SAMPLE_TEXT, cleanText, statRows } from "./logic.js";

const byId = (id) => document.getElementById(id);

const els = {
  input: byId("input"),
  output: byId("output"),
  inputCount: byId("input-count"),
  outputCount: byId("output-count"),
  stats: byId("stats"),
  direction: byId("direction"),
  controls: byId("controls"),
  notes: byId("notes"),
  copy: byId("copy"),
  copyStatus: byId("copy-status"),
  download: byId("download"),
  sample: byId("sample"),
  clear: byId("clear"),
  toggles: ["opt-join", "opt-pages", "opt-brackets", "opt-breaks"].map(byId),
};

function readOptions() {
  return {
    joinLines: byId("opt-join").checked,
    removePageNumbers: byId("opt-pages").checked,
    fixMirroredBrackets: byId("opt-brackets").checked,
    keepLineBreaks: byId("opt-breaks").checked,
  };
}

function row(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderStats(result) {
  els.stats.replaceChildren();
  for (const stat of statRows(result)) {
    els.stats.append(row("dt", stat.label), row("dd", String(stat.value), stat.value === 0 ? "zero" : ""));
  }
}

function renderBidi(bidi) {
  els.direction.textContent = `اتجاه النص: ${bidi.directionLabel} · عربي ${bidi.arabicChars} · لاتيني ${bidi.latinChars} · أرقام ${bidi.digitChars}`;
  els.controls.replaceChildren();
  if (bidi.controls.length === 0) {
    els.controls.append(row("li", "مفيش حروف تحكم خفية في النص المنسوخ.", "empty"));
  } else {
    for (const control of bidi.controls) {
      const item = document.createElement("li");
      const code = document.createElement("code");
      code.textContent = control.code;
      item.append(code, document.createTextNode(` ${control.name} · ${control.meaning} · ${control.count}×`));
      els.controls.append(item);
    }
  }
  els.notes.replaceChildren();
  for (const note of bidi.notes) els.notes.append(row("li", note));
}

export function render() {
  const result = cleanText(els.input.value, readOptions());
  els.output.value = result.text;
  els.inputCount.textContent = `${result.inputChars} حرف`;
  els.outputCount.textContent = `${result.outputChars} حرف`;
  renderStats(result);
  renderBidi(result.bidi);
  return result;
}

function status(message) {
  els.copyStatus.textContent = message;
  if (status.timer) clearTimeout(status.timer);
  status.timer = setTimeout(() => {
    els.copyStatus.textContent = "";
  }, 2500);
}

els.input.addEventListener("input", render);
for (const toggle of els.toggles) toggle.addEventListener("change", render);

els.sample.addEventListener("click", () => {
  els.input.value = SAMPLE_TEXT;
  render();
  els.input.focus();
});

els.clear.addEventListener("click", () => {
  els.input.value = "";
  render();
  els.input.focus();
});

els.copy.addEventListener("click", async () => {
  const text = els.output.value;
  if (text === "") {
    status("مفيش نص يتنسخ");
    return;
  }
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else if (document.execCommand) {
      els.output.select();
      document.execCommand("copy");
    }
    status("اتنسخ ✓");
  } catch {
    status("المتصفح منع النسخ، علّم النص وانسخه يدوياً");
  }
});

els.download.addEventListener("click", () => {
  const text = els.output.value;
  if (text === "" || typeof URL.createObjectURL !== "function") return;
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "cleaned.txt";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

render();
