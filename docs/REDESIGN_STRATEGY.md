# REDESIGN STRATEGY
### MEDIA BUYING MASTERCLASS — from printed book to a bilingual academy

> Scope note: no previous website existed for this product. "Redesign" here means designing
> the digital experience of the two editions — not re-skinning an existing site. The audit that
> established that is in `EXISTING_PROJECT_AUDIT.md`.

---

## 1. The design premise

The book is a 300-page technical manual that people read **in long sittings** and then
**re-open as a reference**. A marketing landing page would betray both uses. So the platform is
built as a *reading instrument* that happens to have a marketing front door:

| Reader need | Design answer |
|---|---|
| "I read for 40 minutes on a phone, at night" | Amiri body at 2.05 leading, 66ch measure, four text sizes, true dark theme, focus mode |
| "I want to find the part about ROAS again" | ⌘K search over full lesson text, a filterable 149-term glossary, and a curriculum tree that remembers what is open |
| "Am I making progress?" | Per-lesson completion, per-chapter bars, a dashboard with resume, bookmarks, notes and exam scores |
| "I want to check I understood" | 24 chapter exams with the book's own answer keys |
| "I read Arabic, my colleague reads French" | Two full editions, a first-visit language gate, and a language switch that keeps the same lesson |

## 2. Visual language — extending the books, not replacing them

The identity is lifted from the printed page so the 44 infographics sit *inside* the interface
rather than fighting it.

| Token | Value | Where it comes from |
|---|---|---|
| `--ink-900 … --ink-500` | `#0B0B0C → #45454F` | cover and section-heading black |
| `--gold-700 … --gold-100` | `#8E6D0E → #FBF3DA` | the gold rule that frames every chapter opener and infographic |
| `--paper-050 … --paper-400` | `#FDFCF9 → #D8D3C4` | the warm uncoated paper stock |
| `--stone-100 … --stone-700` | `#ECEAE3 → #4E4E55` | captions, table rules, folios |
| Amiri | Arabic body | the book's own Naskh text face |
| IBM Plex Sans Arabic | Arabic UI | designed to pair with Plex, complete Arabic coverage, neutral at 11 px |
| IBM Plex Sans | French body + UI, all Latin numerals | matches the technical register of the French edition |
| IBM Plex Mono | data labels, page numbers, IDs | the "reporting" flavour of media buying |

**Five fixed rules**

1. Gold is a *rule*, never a fill — one hairline, one dot, one underline. It never becomes a button colour except on the single primary CTA.
2. Nothing is rounded more than 12 px. The book's frames are square.
3. Rules are 1 px and `--surface-line`, never shadows, for structure. Shadows appear only on floating layers.
4. Numerals are always `.num` (Plex, tabular, `unicode-bidi: isolate`) so `4.8×` and `311 / 2` never mirror inside Arabic text.
5. Light mode is the default and is paper-warm, not white. Dark mode is ink-black, not grey.

## 3. Bilingual architecture

```
/                    first-visit language gate (both editions, side by side, no auto-redirect)
/ar  /fr             home
      /curriculum    parts ▸ chapters ▸ lessons  +  front matter tab
      /lesson/:id    the reader  (same :id in both editions)
      /dashboard     progress, bookmarks, notes, exam results  (per edition)
      /glossary      149 / 148 terms, A–Z filter
      /quiz          24 chapter exams with keys
```

- **The gate** is a genuine choice surface, not a splash: two cards, each describing the
  edition, each remembering the *lesson* you were reading if you arrived from a link.
  The choice is stored once (`mbm.v1.langChosen`) and never asked again.
- **The switch preserves place.** Lesson IDs are shared across editions (`MBM-C07-L03` is
  section 3 of chapter 7 in both books), so switching language keeps the reader on the same
  section — and shows an explicit notice if that section has no counterpart.
- **Progress is per edition**, deliberately. The Arabic reader who peeks at the French text
  does not have their Arabic completion contaminated.
- **RTL is primed, not patched.** Every layout uses logical properties
  (`margin-inline`, `inset-inline`, `padding-inline`); direction-specific overrides exist only
  for chevrons and the drawer animation. Arabic body copy is set in Amiri with `text-align:
  justify` and `line-height: 2.05`; the French edition switches `--font-body` to Plex Sans and
  drops to 1.78 leading via one `html[lang='fr']` rule.

## 4. The reading page, in detail

```
┌ rail ────────────┬ chapter header ──────────────────────┬ meta ──────┐
│ back to program  │ breadcrumb · kind · min · words · page│ position   │
│ chapter n + title│ H1 lesson title                       │ 2 / 311    │
│ all lessons in   │ chapter line (gold rule)              │ figures    │
│ this chapter,    │ [done][bookmark][notes] │ A− A+ · focus│ exam link  │
│ completion dots  │ ── prose, 66ch, figures inline ──     │            │
│ 2 of 311 + bar   │ notes drawer · mark-done · prev/next  │            │
└──────────────────┴───────────────────────────────────────┴────────────┘
```

- The toolbar is sticky (not the header) so "mark done", text size and focus are always one
  click away without eating vertical space.
- A 2 px gold progress bar at the very top of the viewport tracks position **inside the
  lesson**.
- Figures render where the book prints them, with a `2400×1500 · 300 DPI` caption and a link
  to the full JPEG.
- Answer keys in the text are green-tinted; callouts are gold-ruled; number lines keep the
  book's own numbering (extracted from the text, not re-numbered).
- Tables scroll horizontally with a sticky header row, so a six-column comparison stays
  readable at 390 px.
- Focus mode hides header, footer and both rails, and widens the column to 66ch.
- Deleting nothing: an unknown block type still prints its text (§2 of the integrity report).

## 5. Motion and performance budget

- One orchestrated entrance per section (`.rise`, 420 ms, `cubic-bezier(.2,.7,.25,1)`), no
  scroll-jacking, no parallax on text.
- Charts in the hero are inline SVG (no chart library, no network).
- All animation is disabled under `prefers-reduced-motion`.
- Payload discipline: **168 KB** index on first paint, **2–60 KB** per lesson, full-text
  index deferred 2.5 s, figures lazy and WebP. Vendor bundle: 164 KB → 53 KB gzipped.
- Fonts: 4 families, `display=swap`, preconnected; the interface degrades to system Arabic or
  system sans without layout breakage.

## 6. Accessibility

- Skip link, `main#main`, one `h1` per page, landmark roles on rails and pagers.
- Every icon-only control has `aria-label`; toggles expose `aria-pressed`, accordions
  `aria-expanded` + `aria-controls`, the exam options are a real `radiogroup` with
  `aria-checked`.
- Drawers and modals close on `Esc`, scrim click and route change; the search overlay focuses
  its input on open and supports ↑/↓/Enter.
- Focus rings are 2 px gold with a 2 px offset, never removed.
- Colour is never the only signal: correct/incorrect answers carry an icon and a word.

## 7. What was deliberately *not* built

| Rejected | Why |
|---|---|
| Auto-translation between editions | The brief forbids it; a wrong term in a media-buying text is worse than no text |
| A single merged "bilingual" edition | The two books differ in 12k words of content; merging invents a third book |
| Gamification (streaks, badges, XP) | This is a professional reference text, not a Duolingo course |
| Video or audio narration | Not in the source, would need re-authoring |
| Infinite-scroll chapter reading | Long-form technical content needs prev/next and a stable URL per section |
| A CDN charting library | Inline SVG is smaller, themable with the same tokens, and prints |
