# arabic-pdf-cleaner

One page. Paste Arabic text you copied out of a PDF, get text you can actually use: broken lines joined, mirrored brackets put back the right way, page numbers dropped, and every invisible bidi control removed. The report underneath says what changed and what was hiding in the text.

No backend. The page does all the work in the browser, sends nothing anywhere, and keeps nothing.

![The cleaner with the sample text loaded](docs/screenshot.png)

## Run it

```bash
git clone https://github.com/yahia-dex/arabic-pdf-cleaner.git
cd arabic-pdf-cleaner
npm install
npm start
```

Then open <http://localhost:5173>. `npm start` builds the page bundle and serves the folder; the server only hands out three static files, it never sees your text.

Prefer no server at all? `npm run build`, then open `app/index.html` straight from disk. The bundle is a plain script, so `file://` works.

## What it repairs

| Repair | What it fixes |
| --- | --- |
| Join broken lines | A PDF copies a paragraph one visual line at a time, so sentences break mid-clause. Lines are joined unless the previous one ended a sentence or the next one starts a list item. |
| Drop page numbers | `12`, `- 14 -`, `١٢`, `صفحة ١٣` are removed. Arabic-Indic digits included, because that is what Arabic PDFs print. |
| Fix mirrored brackets | A line extracted in visual order shows `)نص(` instead of `(نص)`. Unbalanced or close-before-open brackets are flipped. |
| Remove invisible controls | ZWSP, LRM/RLM, embeddings, overrides and isolates are stripped, and counted. |
| Keep line breaks (off switch) | Turn it off to get one flowing paragraph instead of the PDF's line structure. |

Each of the four repairs has a checkbox, and the cleaned text updates as you type or paste.

## The report

Two cards under the panes:

- **إيه اللي اتغيّر** (what changed): lines in, lines out, lines joined, page numbers removed, brackets fixed, invisible characters removed.
- **حروف التحكم والاتجاه** (controls and direction): the text direction and Arabic/Latin/digit counts, one row per control character found (`U+200F RLM · right-to-left mark · 3×`), and plain-language notes. An RLO in the text is called out, since that is the override used to disguise file names.

Buttons: copy the result, download it as `cleaned.txt`, or load a sample block that breaks in every way a PDF copy does.

## Tests

```bash
npm test
```

Fourteen tests, no network:

- `test/logic.test.js` covers the cleaning rules: joined lines, ASCII and Arabic-Indic page numbers, mirrored brackets, control removal and counting, each checkbox, empty input, and that the demo sample still exercises every repair.
- `test/page.test.js` loads the real `app/index.html` in jsdom, runs the real bundle, pastes text into the textarea, and checks the output pane, the counters, the control list and the notes. It also clicks the sample button and flips the line-joining checkbox.

## Built on

[`arab-dev-mcp`](https://github.com/yahia-dex/arab-dev-mcp), installed from GitHub. The cleaning is `cleanPdfText` and `inspectBidi` from `arab-dev-mcp/lib/arabic`; the page adds the UI, the option switches and the Arabic report. Bundled with esbuild into one script.

## License

MIT © 2026 Yahia Reda
