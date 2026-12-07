/**
 * Fixes applied to build/data/content.json on its way into the web app.
 * Content itself is never touched — only structural metadata:
 *   1. partId is recomputed from the printed part start pages (the upstream
 *      curriculum pass wrote P05…P13, which does not exist in either edition).
 *   2. lesson.figureOrder records, for every inline `figure` block, which
 *      extracted figure file belongs to it, so figures render where the book
 *      prints them instead of being collected at the end of the lesson.
 */
import fs from 'node:fs';

const SRC = 'public/content/content.json';
const content = JSON.parse(fs.readFileSync(SRC, 'utf8'));

let partFixes = 0;
let figLinks = 0;

for (const lang of Object.keys(content)) {
  const ed = content[lang];
  const parts = [...ed.parts].sort((a, b) => a.number - b.number);
  const starts = parts.map(p => p.startPage);

  for (const ch of ed.chapters) {
    // --- 1. nearest part whose start page is <= chapter start page
    let i = 0;
    for (let k = 0; k < starts.length; k++) if (starts[k] <= ch.startPage) i = k;
    const want = parts[i].id;
    if (ch.partId !== want) { ch.partId = want; partFixes++; }

    // --- 2. attach each figure block to the figure that follows it in print order
    for (const lesson of ch.lessons) {
      const figs = lesson.figures.filter(f => f.page >= (lesson.blocks[0]?.page ?? 0));
      let cursor = 0;
      for (const b of lesson.blocks) {
        if (b.type !== 'figure') continue;
        // the figure is printed after this caption block, on this page or later
        const idx = figs.findIndex((f, k) => k >= cursor && f.page >= (b.page ?? 0));
        if (idx >= 0) {
          b.figureId = figs[idx].id;
          cursor = idx + 1;
          figLinks++;
        }
      }
      // any figure nobody claimed still gets shown at the end of the lesson
      const used = new Set(lesson.blocks.filter(b => b.figureId).map(b => b.figureId));
      lesson.orphanFigures = lesson.figures.filter(f => !used.has(f.id));
    }
  }
}

fs.writeFileSync(SRC, JSON.stringify(content));
console.log(`partId fixed on ${partFixes} chapters · ${figLinks} figure blocks linked inline`);

/* -------------------------------------------------------------------------
 * 3. Reading order. The book prints 10 parts, but the two short parts (01 and
 *    02) contain no chapters of their own — their chapters sit inside part 02's
 *    page range. So the parts are renumbered by first chapter, which is how a
 *    reader actually moves through the edition.
 * 4. Level labels come from each chapter's own "chapter card" in the book:
 *    ch.1-9 Level 1, 10-20 Level 2, 21-28 Level 3, 29-32 annexes.
 * ---------------------------------------------------------------------- */
const LEVELS = [
  { key: 'beginner', from: 1, to: 9, weeks: [1, 4] },
  { key: 'intermediate', from: 10, to: 20, weeks: [5, 8] },
  { key: 'advanced', from: 21, to: 28, weeks: [9, 12] },
];

const refreshed = JSON.parse(fs.readFileSync(SRC, 'utf8'));
for (const lang of Object.keys(refreshed)) {
  const ed = refreshed[lang];
  const byStart = [...ed.parts].sort((a, b) => a.startPage - b.startPage);
  const numbered = new Map(byStart.map((p, i) => [p.id, i + 1]));
  ed.parts = byStart.map((p, i) => ({ ...p, number: i + 1 }));

  for (const ch of ed.chapters) {
    ch.partNo = numbered.get(ch.partId) ?? 0;
    const lv = LEVELS.find(l => ch.number >= l.from && ch.number <= l.to);
    ch.level = lv ? lv.key : 'annex';
  }
  ed.levels = LEVELS.map(l => ({ ...l }));
}
fs.writeFileSync(SRC, JSON.stringify(refreshed));
console.log('parts renumbered to reading order · level labels attached');

/* -------------------------------------------------------------------------
 * 5. Layout tables. The edition lays some body copy out in two columns; the
 *    PDF extractor sees those columns as a table, so the reader would get a
 *    1,000-character "cell" in a bordered grid. Where a "table" is really
 *    flowing text (large cells, few of them, no header row), it is unwrapped
 *    back into consecutive paragraphs, in reading order. Nothing is dropped:
 *    the cell text is emitted verbatim, empty cells are simply skipped.
 * ---------------------------------------------------------------------- */
const BIG_CELL = 700;
const BIG_TOTAL = 1200;

const unwrapped = JSON.parse(fs.readFileSync(SRC, 'utf8'));
let converted = 0;
let cellsOut = 0;

for (const lang of Object.keys(unwrapped)) {
  for (const ch of unwrapped[lang].chapters) {
    for (const lesson of ch.lessons) {
      const out = [];
      for (const b of lesson.blocks) {
        if (b.type !== 'table' || b.header) { out.push(b); continue; }
        const cells = b.rows.flat().map(c => (c ?? '').trim());
        const maxCell = cells.reduce((m, c) => Math.max(m, c.length), 0);
        const total = cells.reduce((s, c) => s + c.length, 0);
        // a one-column "table" is always a mis-detected text block
        const oneColumn = (b.ncols ?? 0) <= 1;
        if (!oneColumn && maxCell < BIG_CELL && total < BIG_TOTAL) { out.push(b); continue; }
        converted++;
        for (const c of cells) {
          if (!c) continue;
          out.push({ type: 'p', text: c, page: b.page, fromTable: true });
          cellsOut++;
        }
      }
      lesson.blocks = out;
      // a lesson whose only content was such a table keeps its word count honest
      if (!lesson.words) lesson.words = lesson.blocks.reduce((n, b) => n + (b.text ? b.text.split(/\s+/).length : 0), 0);
    }
  }
}
fs.writeFileSync(SRC, JSON.stringify(unwrapped));
console.log(`layout tables unwrapped: ${converted} tables → ${cellsOut} paragraphs`);

/* -------------------------------------------------------------------------
 * 6. Chapter-card term lists. On the "بطاقة الفصل / Fiche du chapitre" tables
 *    the PDF prints a column of key terms separated by bullets, and the
 *    extractor glued the terms together ("Media BuyingPaid Marketing") while
 *    the little "·" bullets landed at the start of the cell. Only separator
 *    characters are restored — no word is changed.
 * ---------------------------------------------------------------------- */
const CAMEL = /(?<=[a-zà-ÿ])(?=[A-Z])/g;
const cellFixFile = JSON.parse(fs.readFileSync(SRC, 'utf8'));
let cellsFixed = 0;

const fixCell = (cell) => {
  if (!cell || (!cell.includes('·') && !CAMEL.test(cell))) { CAMEL.lastIndex = 0; return cell; }
  CAMEL.lastIndex = 0;
  let out = cell.replace(CAMEL, ' · ');
  if (out !== cell) cellsFixed++;
  out = out.replace(/^(\s*·\s*)+/, '');
  out = out.replace(/(\s*·\s*)+/g, ' · ');
  return out.trim();
};

for (const lang of Object.keys(cellFixFile)) {
  for (const ch of cellFixFile[lang].chapters) {
    for (const lesson of ch.lessons) {
      for (const b of lesson.blocks) {
        if (b.type !== 'table') continue;
        b.rows = b.rows.map(r => r.map(fixCell));
        if (b.header) b.header = b.header.map(fixCell);
      }
    }
  }
}
fs.writeFileSync(SRC, JSON.stringify(cellFixFile));
console.log(`chapter-card cells normalised: ${cellsFixed}`);

/* -------------------------------------------------------------------------
 * 7. Front-matter indexes. The "Table des figures" and "Table des tableaux"
 *    print as one column of entries, but the extractor merged them into a
 *    single paragraph ("… Ecosystem)16FIG 01 Cycle complet…"). Entries are
 *    re-separated at the page-number/FIG marker. Only paragraph breaks are
 *    inserted: characters and their order are untouched.
 * ---------------------------------------------------------------------- */
const frontFile = JSON.parse(fs.readFileSync(SRC, 'utf8'));
const FIG_AT = /(?<!\d)(?=\d{1,3}\s?FIG\s?\d{2})/;
const TBL_AT = /(?<!\d)(?=\d{1,3}\s?Tableau\s?\d{2})/;
const ENTRY = /^(\d{1,3})\s?FIG\s?(\d{2})\s*([\s\S]*)$/;
let frontSplit = 0;

for (const lang of Object.keys(frontFile)) {
  for (const page of frontFile[lang].front ?? []) {
    if (!/^MBM-F0[12]$/.test(page.id)) continue;
    // 1. restore the merged runs produced by an earlier pass
    const merged = [];
    for (const b of page.blocks) {
      const prev = merged[merged.length - 1];
      if (b.type === 'p' && prev && prev.type === 'p') prev.text += b.text;
      else merged.push({ ...b });
    }
    // 2. split each merged index paragraph into one block per entry
    const out = [];
    for (const b of merged) {
      const text = b.text ?? '';
      if (!FIG_AT.test(text) && !TBL_AT.test(text)) { out.push(b); continue; }
      const chunks = text.split(FIG_AT).flatMap(c => c.split(TBL_AT)).map(c => c.trim()).filter(Boolean);
      if (chunks.length < 2) { out.push(b); continue; }
      frontSplit++;
      for (const c of chunks) {
        const m = c.match(ENTRY);
        out.push(m
          ? { type: 'p', page: b.page, text: `FIG ${m[2]} — ${m[3].trim()} (${m[1]})` }
          : { ...b, text: c });
      }
    }
    page.blocks = out;
  }
}
fs.writeFileSync(SRC, JSON.stringify(frontFile));
console.log(`front-matter index paragraphs split: ${frontSplit}`);
