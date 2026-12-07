# IMPLEMENTATION ROADMAP
### MEDIA BUYING MASTERCLASS — what is live, what is next

Status as of the current build. `platform/` is a Vite + React 18 + TypeScript app served on
`0.0.0.0:5173`; `npm run build` and `tsc --noEmit` are both clean.

---

## Phase 0 — Content pipeline ✅ done

| Step | Output |
|---|---|
| PDF text reconstruction (char order for RTL, no x-sorting) | `build/data/raw_ar.json`, `raw_fr.json` |
| Structure detection: 10 parts / 32 chapters / 311 sections / 9 front pages | `curriculum.json` |
| One lesson per printed section, stable IDs shared by both editions | `content.json` |
| Figures: 22 per edition at 300 DPI, WebP + JPEG | `figures.json`, `platform/public/figures/` |
| Glossary tables → 149 AR / 148 FR terms | `glossary.json` |
| 24 exams per edition, keys read from the book | `quizzes.json` |
| Chapter ↔ chapter mapping (32/32) | `mapping.json` |

## Phase 1 — Platform skeleton ✅ done

- Design tokens, base styles, Arabic/French typography scale, dark theme, reading sizes.
- `AppProvider` sets `lang`, `dir`, `data-theme`, `data-reading`, `data-focus` on `<html>`.
- Storage layer namespaced `mbm.v1.*`, **all learner data partitioned by edition**.
- Bilingual UI dictionary (`src/lib/i18n.ts`) — every string exists in both languages.
- Header (sticky, blur, ⌘K, theme, language switch, mobile drawer), footer, search overlay.

## Phase 2 — The reader ✅ done

- Curriculum explorer (search-as-you-type, expand/collapse, level tags L1/L2/L3, per-chapter
  completion, links straight to a lesson).
- Curriculum page with a front-matter tab (foreword, learning map, figure index).
- Lesson page: three-column editorial layout, sticky toolbar, text size, focus mode,
  mark-done, bookmarks, auto-saved notes, in-lesson outline sheet, prev/next pager,
  inline figures, chapter progress rail.
- Dashboard: KPI row, resume card, progress by chapter, recent lessons, bookmarks, notes,
  exam results, cross-edition progress, scoped reset.
- Glossary: A–Z filter + full-text search + expandable definitions and examples.
- Exams: chapter picker, one-question-per-block layout, submit → score ring, per-question
  correction, optional answer key, score saved per edition.

## Phase 3 — Data engineering ✅ done

- Repaired 9 classes of extraction defect (see `CONTENT_INTEGRITY_REPORT.md` §3), the largest
  being 466 mis-detected layout tables unwrapped back into prose.
- Re-attributed 64 chapters to the right part; renumbered parts to reading order.
- Linked 38 figure captions to their images so infographics render inline.
- Split the 3.7 MB payload into a 168 KB index + 622 per-lesson files + a 3.1 MB search index
  fetched on idle.
- Verified end to end in a real browser: 9 routes × 2 editions, 0 console errors, no
  horizontal overflow at 390 px, language switch preserves the lesson, per-edition storage
  proven (FR progress visible in FR dashboard, absent in AR).

## Phase 4 — Next (ordered)

| # | Task | Why | Effort |
|---|---|---|---|
| 1 | **Reading-position memory** — persist scroll offset per lesson and restore on return | the single most requested behaviour in a long-form reader | S |
| 2 | **Highlights** — text selection → highlight + optional note anchor | turns the book into a working copy | M |
| 3 | **Print / PDF export of a chapter** | the printed book is the product's ancestor; teams will want handouts | S |
| 4 | **Deep links into blocks** — share a URL that opens at a specific paragraph | teaching, Slack, support tickets | S |
| 5 | **Exam mode across chapters** (the 60-question final exam in chapter 30 as a timed run) | the book ships it; the platform only shows it as reading | M |
| 6 | **Offline / PWA** — service worker caching the index + visited lessons + figures | learners commute and travel | M |
| 7 | **Glossary cross-links** — auto-detect glossary headwords inside prose and offer a definition card | connects two artefacts that are already built | M |
| 8 | **Per-chapter figure gallery** and full-screen lightbox with zoom | infographics are the book's most-shared asset | S |
| 9 | **Key-term flashcard mode** from the chapter cards | the chapter card term list is already extracted | M |
| 10 | **Accessibility pass** — axe audit, keyboard walkthrough of every route, Arabic screen-reader check | currently designed-in, not yet verified with AT | S |
| 11 | **Server-side analytics of completion** (opt-in) for cohort teaching | only if the platform is used by a school | L |
| 12 | **Full-text index precompression** (per-chapter shards), so ⌘K is instant on 3G | 3.1 MB is the last heavy asset | S |

Legacy note: the `lessons.json` file in `build/data` is superseded by `content.json` and can be
deleted.

## Phase 5 — Operational

- **Rebuild chain** if the PDFs ever change:
  `curriculum.py → lessons.py → quizzes.py → glossary.py → mapping.py`, then
  `node platform/scripts/postprocess.mjs` (structural repairs) and
  `node platform/scripts/split-content.mjs` (index/lesson/search split).
- **Deploy:** `npm run build` → static `dist/` (SPA; needs a catch-all rewrite to
  `index.html`). All content is static JSON + images; no server runtime required.
- **Quality gate before any release:** `tsc --noEmit` clean, `vite build` clean, the
  browser sweep re-run (9 routes × 2 editions, 0 console errors), and the integrity checks in
  `CONTENT_INTEGRITY_REPORT.md` §8 re-run against the rebuilt `content.json`.

## Risks being tracked

| Risk | Mitigation in place |
|---|---|
| A future PDF re-extraction re-introduces layout tables or glued terms | `postprocess.mjs` is idempotent and re-runnable; the integrity report states the expected counts |
| Someone "fixes" Arabic text that looks wrong | the reader never edits content; every block is emitted verbatim, and gaps are surfaced, not filled |
| Lesson IDs drift and break the language switch | IDs are structural (`chapter + section number`), asserted 311/311 in both editions |
| Content payload creeps back up | index is asserted at 168 KB; lessons are one-per-file by construction |
