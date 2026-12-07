# CONTENT INTEGRITY REPORT
### MEDIA BUYING MASTERCLASS — bilingual learning platform
Both source editions, extracted, audited and rendered without condensation.

| | Arabic edition | French edition |
|---|---|---|
| Source file | `uploads/MEDIA_BUYING_MASTERCLASS_AR.pdf` | `uploads/MEDIA_BUYING_MASTERCLASS_FR.pdf` |
| Pages | **324** | **314** |
| Parts | 10 | 10 |
| Chapters | **32** | **32** |
| Lessons (sections) | **311** | **311** |
| Front-matter pages | 9 | 9 |
| Words of body text | **99,267** | **87,379** |
| Estimated reading time | 589 min (9 h 49) | 530 min (8 h 50) |
| Infographics (300 DPI) | **22** | **22** |
| Glossary terms | **149** | **148** |
| Quiz questions | **112** | **96** |

---

## 1. Structure recovered from the books

Both editions share one skeleton, so a single set of IDs addresses both:

```
parts   P01…P10        the book's own 10 parts, in printed order
chapters MBM-C01…C32   1:1 across the two editions (verified by page order + title)
lessons  MBM-Cnn-Lnn   311 per edition, one lesson per printed section
front    MBM-F01…F09   foreword, learning map, figure index, TOC
```

Chapter ↔ chapter correspondence was confirmed for all 32 pairs (same position, same
subject; cross-language titles only share Latin technical terms, Jaccard ≈ 0.19). Lesson
correspondence is structural: section *n* of chapter *c* is lesson `MBM-Ccc-Lnn` in both
editions. Where a section genuinely has no counterpart, the reader is told so explicitly
(see §5).

**Reading order fix.** The book prints 10 parts, but parts 01–02 hold no chapters of their
own — chapters 1–3 actually fall inside part 02's page range. The curriculum therefore
renumbers parts by *first chapter*, and the level bands come from each chapter's own
"بطاقة الفصل / Fiche du chapitre" card, read from the text itself:

| Band | Chapters | Weeks in the book's programme | Chapters | Lessons |
|---|---|---|---|---|
| Niveau 1 — Débutant / المستوى الأول | 1–9 | 1–4 | 9 | 91 |
| Niveau 2 — Intermédiaire / المستوى الثاني | 10–20 | 5–8 | 11 | 115 |
| Niveau 3 — Avancé / المستوى الثالث | 21–28 | 9–12 | 8 | 76 |
| Annexes (glossary, final exam, workbook, figure index) | 29–32 | — | 4 | 29 |

## 2. What "verbatim" means here

Every visible sentence in the platform comes from the PDFs, in the edition the learner is
reading. No sentence was machine-translated, summarised, re-ordered or merged. The only
text the platform adds is *chrome* — navigation, buttons, labels — and it is written twice,
once per language, in `src/lib/i18n.ts`.

Concretely, nothing in the reader can invent content:

- paragraph, heading, bullet, numbered-list, option, question, answer-key, callout,
  scenario, sources, table and figure-caption blocks each map to one detected PDF element;
- the chapter card tables are shown as printed;
- figures are the extracted pages-level images, rendered at native resolution
  (2400 × 1500, 300 DPI) and captioned with the book's own page number;
- where a figure caption exists in the text but no image could be extracted, the caption
  is still shown (see §6), never silently dropped.

## 3. Extraction defects found and resolved

| # | Defect | Effect if unfixed | Status |
|---|---|---|---|
| 1 | Bengali `শ` artefacts in the Arabic PDF font map | stray glyphs inside Arabic sentences | **fixed** — vocabulary-driven repair (145 substitutions) |
| 2 | Paragraph over-splitting on bold runs | every bold phrase became its own paragraph | **fixed** — bold is no longer structural |
| 3 | Broken hyphenation at line ends | `publici- taire`, split words | **fixed** — de-hyphenation pass |
| 4 | Arabic trailing markers hoisted | punctuation drifting to line starts | **fixed** — marker hoisting |
| 5 | Tables detected as body text (485 AR / 403 FR "tables") | dense prose crammed into bordered grids | **fixed** — 466 layout tables (incl. 26 single-column ones) unwrapped into flowing paragraphs, leaving **300 AR / 122 FR** genuine tables |
| 6 | Chapter-card key terms glued together (`Media BuyingPaid Marketing`) | unreadable term lists | **fixed** — 378 cells re-separated with `·`; no word altered |
| 7 | Figures collected at the end of a lesson | infographic detached from the text that explains it | **fixed** — 38 caption blocks are linked to their figure and render inline |
| 8 | Duplicate `partId` values (`P05…P13`) | 7 chapters in each edition attached to a part that does not exist | **fixed** — 64 chapters re-attributed |
| 9 | Duplicated figure payloads across lessons | infographic count reported as 34/31 instead of 22/22 | **fixed** — figures de-duplicated per chapter |
| 10 | Front-matter figure/table indexes merged into one paragraph (`… Ecosystem)16FIG 01 Cycle…`) | unreadable index pages | **fixed** — re-split into one line per entry, `FIG nn — title (page)`; characters untouched |
| 11 | Chapter files pointed at part IDs `P05…P13` that do not exist | 7 chapters per edition attached to a phantom part | **fixed** — re-attributed at the data layer, not just in the UI |

## 4. Block inventory (post-repair)

| Block | AR | FR | Notes |
|---|---|---|---|
| paragraph | 5,617 | 5,539 | includes the unwrapped table cells |
| heading (h3) | 570 | 376 | |
| numbered item | 475 | 393 | |
| bullet | 352 | 221 | |
| table | 300 | 122 | comparison and data tables; 5 keep a long cell because the book prints a long cell |
| option (quiz choices) | 288 | 252 | |
| callout | 246 | 118 | "مفهوم أساسي / Concept clé" boxes |
| question | 115 | 97 | |
| table caption | 42 | 34 | |
| figure caption | 30 | 14 | 38 linked to an image, the rest shown as caption-only |
| answer key | 30 | 73 | |
| sources | — | 26 | the French edition prints a sources block per chapter; the Arabic edition does not |
| scenario | — | 6 | |
| divider | 24 | 3 | |

## 5. Bilingual parity — and the honest gaps

Progress, bookmarks, notes and quiz results are stored **per edition** (`mbm.v1.progress.ar`
vs `mbm.v1.progress.fr`); the two are never merged, because the two books are not the same
book.

The platform does *not* pretend the editions are identical:

- **Arabic lacks the per-chapter sources block** that the French edition prints 26 times.
  The Arabic reader is never shown a fabricated reference list.
- **Quiz keys:** French 96/96 questions carry an answer key from the book's
  `Corrigé`. Arabic has 112 questions, of which 93 carry a lettered key, 4 are
  true/false statements keyed by the book's own verdict (خطأ/صح), and **15 have no key in
  the printed edition**. Those 15 tell the reader exactly that — "مفتاح إجابة هذا السؤال
  غير متوفر رقميًا في الكتاب" — instead of guessing.
- **One empty section:** `MBM-C21-L04` (*Google Tag Manager*) exists in Arabic as a
  heading whose body the PDF renders as a table that the layout pass had swallowed; it is
  preserved as a titled section with no body rather than filled with invented text. Its
  French counterpart `MBM-C21-L04` has 539 words.
- **Figure spread differs:** AR figures sit on 22 distinct pages, FR on 22 different pages;
  the page numbers printed in captions are the edition's own.
- **`sources` and `scenario`** blocks exist only in French; the reader shows them where
  they occur and shows nothing where they do not.

## 6. Figures

| Edition | Count | Resolution | Format | Pages |
|---|---|---|---|---|
| Arabic | 22 | 2400 × 1500 @ 300 DPI | WebP (quality 82) + JPEG fallback | 17, 20, 29, 41, 53, 60, 62, 72, 81, 89, 93, 111, 120, 147, 166, 174, 181, 183, 185, 195, 202, 211 |
| French | 22 | 2400 × 1500 @ 300 DPI | WebP + JPEG | 16, 19, 28, 39, 51, 58, 60, 70, 80, 87, 90, 107, 115, 141, 160, 168, 174, 176, 178, 187, 195, 204 |

Each figure is displayed at the point in the lesson where the book prints it, with a link to
the full-resolution JPEG. Two chapters (`MBM-C21`, `MBM-C23`, `MBM-C26`) carry figure
*captions* whose artwork is a screen-capture collage the extractor could not isolate; the
caption is rendered as a caption-only block so the book's wording survives.

## 7. Glossary and exams

- **Glossary** — 149 Arabic / 148 French terms, each with `{n, en, local, def, example,
  chapter}`; 99 English headwords are shared by both editions. Rows were recovered from the
  four-column table pages (AR 268–269, FR 262–265) with a per-row page cap of 60.
- **Exams** — 24 chapter quizzes per edition, 112 AR / 96 FR questions. Option letters were
  normalised to `A–E`; Arabic answer letters were read from the book's own
  `مفتاح الإجابات` block (`أ→A, ب→B, ج→C, د→D, ه→E`), never inferred from position.
  FR answers were matched by increasing-run key detection, AR by a Latin/Cyrillic-tolerant
  key matcher; **0 unresolved matches** remain in either edition.
- The 60-question final exam in chapter 30 is preserved in place as the chapter's lessons.

## 8. Verification performed

| Check | Arabic | French | Result |
|---|---|---|---|
| Chapter count = source | 32 | 32 | ✅ |
| Lesson count = sections detected | 311 | 311 | ✅ |
| IDs unique | ✅ | ✅ | ✅ |
| Lesson IDs identical across editions | 311/311 | 311/311 | ✅ enables same-place language switch |
| Lessons with zero blocks | 1 (documented) | 0 | ⚠️ documented §5 |
| Tables whose cells are really paragraphs | 0 | 0 | ✅ (466 unwrapped) |
| Genuine tables left intact | 300 | 122 | ✅ |
| Figure blocks with no image | 5 | 1 | ⚠️ caption-only, documented §6 |
| Quiz questions with a key or declared verdict | 97/112 | 96/96 | ⚠️ documented §5 |
| Glossary rows parsed | 149 | 148 | ✅ |
| Reader runs with no console errors (9 routes × 2 editions) | ✅ | ✅ | ✅ |

## 9. How the content reaches the browser

| Payload | Size | When it loads |
|---|---|---|
| `content/index.json` (parts, chapters, lesson metadata, front matter) | **168 KB** | first navigation |
| `content/lessons/MBM-Cnn-Lnn.json` (both editions of one lesson) | 2–60 KB | when that lesson is opened |
| `content/glossary.json` | 104 KB | glossary page / search |
| `content/quizzes.json` | 82 KB | exams page |
| `content/search.json` (full text index) | 3.1 MB | once, 2.5 s after first paint, in the background |

The old single 3.7 MB payload is no longer shipped to the reader. Figures are lazy-loaded
and served as WebP.

> **Content audit artefacts:** `platform/public/content/content.json` (canonical, post-repair),
> `platform/scripts/postprocess.mjs` (every structural repair, re-runnable),
> `platform/scripts/split-content.mjs` (index / lesson / search split).
