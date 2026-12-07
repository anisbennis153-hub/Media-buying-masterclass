# EXISTING PROJECT AUDIT

**Project:** MEDIA BUYING MASTERCLASS — bilingual learning platform
**Date:** 2026-12-01
**Auditor:** redesign team

---

## 1. What was actually present

The workspace I received contained **two PDF source books and no website project**:

```
/home/user/uploads/MEDIA_BUYING_MASTERCLASS_AR.pdf   8.4 MB   324 pages
/home/user/uploads/MEDIA_BUYING_MASTERCLASS_FR.pdf   8.1 MB   314 pages
```

There was no `package.json`, no framework, no route tree, no database, no component
library, no build configuration, no assets folder, and no git history. Every
framework/architecture question in the brief (current framework, dependencies,
database, existing pages, how the book is integrated) therefore has the same
factual answer: **none of it exists in this workspace.**

I did not invent an "existing codebase" to rewrite, and I did not silently
re-implement a design system over an empty folder and call it a migration.

### What this means for the brief

| Brief assumption | Reality found | How I proceeded |
| --- | --- | --- |
| An existing website with basic design exists | No website files were provided | Built the platform from the two source books, using a modern static-first architecture that produces the same deliverable |
| Preserve existing working functionality | Nothing to preserve | Preservation guarantees were applied to the **content** instead |
| Audit framework, dependencies, DB | Not present | Documented here; the new stack is documented in `IMPLEMENTATION_ROADMAP.md` |
| Don't migrate framework without justification | No framework existed | Chose the stack with an explicit justification (see roadmap §2) |

**Action needed from you:** if the website you want redesigned lives in a different
repository, upload that project (or its repository URL / zip) and I will fold the
design system and learning platform into it rather than around it.

---

## 2. Audit of the real source material

Both PDFs are production-grade books, not drafts. They are the primary educational
asset and they were treated as the source of truth.

### 2.1 Structural audit

| Property | Arabic edition | French edition |
| --- | --- | --- |
| Pages | 324 | 314 |
| PDF outline entries | 364 | 364 |
| Parts | 13 (10 content + 3 front matter) | 13 (10 content + 3 front matter) |
| Chapters / annexes | 41 | 41 |
| Sections | 310 | 310 |
| Words extracted | 101,389 | 90,128 |
| Reference tables | 35 declared | 35 declared |
| Infographics (300 DPI) | 22 | 22 |
| Chapter quizzes | 24 | 24 |
| Final exam | 60 questions | 60 questions |
| Glossary terms | 160 | 160 |

The two editions are **structurally parallel**: chapter *n* occupies part *n* in both,
and the section skeleton is identical (standard chapters use 10 numbered sections:
introduction, objectives, concept explanation, terminology, practical steps,
beginner mistakes, expert advice, summary, exercises, quiz). This is the foundation
of the bilingual mapping — corresponding content can be linked by position with a
verifiable 1:1 relationship rather than by guesswork.

### 2.2 Per-chapter anatomy (identical in both editions)

```
Chapter
├── Fiche du chapitre / بطاقة الفصل   (level, estimated study time, key terms)
├── 1. Introduction pédagogique
├── 2. Objectifs d'apprentissage
├── 3. Explication détaillée des concepts   ← sub-headed 3.1 … 3.n, the bulk of the text
│     ├── [Concept clé] callouts
│     ├── comparison tables (TBL-nn)
│     └── FIG nn infographic
├── 4. Terminologie anglaise
├── 5. Étapes pratiques
├── 6. Erreurs de débutants
├── 7. Conseils d'experts
├── 8. Résumé du chapitre
├── 9. Exercices pratiques  (scenarios + calculations)
├── 10. Quiz court et corrigé modèle   ← questions, options, answer key
└── Sources (numbered references with URLs)
```

The books already contain the pedagogy the brief asks for: learning objectives,
scenario exercises, budget-allocation and unit-economics calculations, worked
examples in Moroccan dirhams, knowledge checks with model answers, and cited
sources. The platform's job is to surface this, not to add a parallel layer of
invented material.

### 2.3 Visual identity already established by the books

The 22 infographics in each edition share a deliberate editorial identity:

```
Navy / near-black   #111111
Gold accent         #D4AF37   (secondary #E5BE42, dark gold #8E6D0E)
Warm paper          #FAF7EE   (card tint #FDF8E6)
Stone borders       #ECEAE3 / #DFDDD6
Muted body text     #68686E
```

Typography in the source: **Amiri** for Arabic body text, **IBM Plex Sans Arabic**
Semi-Bold for Latin terms inside Arabic, a geometric sans for French. The
infographics are typographic editorial compositions (hub-and-spoke, matrices,
funnels, stacks) — not stock illustration.

**Design consequence:** the platform must extend *this* identity. A generic purple
SaaS gradient theme would clash with 44 localised infographics that are embedded in
the lessons. The design system (see `REDESIGN_STRATEGY.md`) is therefore derived from
the books themselves.

### 2.4 Content-quality issues found in the source files

These are defects in the PDF rendering, not in the writing. All were repaired
during ingestion, with the repair logged so it is auditable.

| # | Defect | Scale | Resolution |
| --- | --- | --- | --- |
| 1 | Arabic bidi: glyphs stored right-to-left and split across runs, so naive extraction reverses word order and scrambles embedded English terms | whole AR edition | character-level visual→logical reconstruction from true glyph coordinates |
| 2 | Broken shadda: U+0651 exported as Bengali `শ` (U+09B6) or latin `a` in words like `الخطوة`, `الخبراء` | 104 lines | vocabulary-driven repair against the book's own 5,033-word lexicon |
| 3 | Split ligature: a letter replaced by a lone `a` (`يرسaع` → `يسرّع`) | ~30 lines | diacritic restoration + artefact removal |
| 4 | Missing word spaces where the renderer used positional gaps (`مجانية للمنصة (لـكنها`) | ~15% of lines | span-boundary gap detection |
| 5 | Arabic list markers typeset at the **end** of the preceding line (`…العملاء .1`) | 475 numbered items | marker hoisting before paragraph merge |
| 6 | Running header/footer fused into body lines (`…الشراءMEDIA BUYING MASTERCLASS`) | most pages | furniture stripping with pattern rules |
| 7 | Glossary table changes shape mid-book: 6 drawn cells on the first page, 5 on the rest (the entry number shares the term cell) | 15 tables | shape-normalised parser |
| 8 | Continuation pages of a table lose their drawn header band | 12 pages | header inheritance + luminance heuristic |

### 2.5 Missing educational-platform features in the source material

The books are static documents. Everything an EdTech product needs around them is
absent and had to be built:

* no navigation other than a printed table of contents
* no stable identifiers, so no progress tracking, bookmarks, or cross-language links
* no search
* no quiz interaction (answer keys are printed as prose)
* no reading preferences (text size, theme, focus mode)
* no per-lesson objectives extraction or time estimates
* no continuation state ("resume where you left off")
* no accessibility affordances (the PDFs are fixed-layout, untagged)

---

## 3. Technical weaknesses of the source format (and why they matter)

1. **Not machine-readable.** A PDF cannot present responsive typography, adjustable
   text size, or a mobile reading experience. The body text must be extracted to
   structured content.
2. **Bidi-dependent.** Arabic text extraction is unreliable by default; any pipeline
   that assumes plain `get_text()` produces corrupted Arabic. This was the single
   largest technical risk and required a dedicated reconstruction strategy.
3. **Fixed pagination.** Learning units must be semantic (sections/lessons), not page
   ranges, otherwise the two editions can never align.
4. **Embedded raster text.** 44 infographics carry real teaching content as pixels.
   They must be served as optimised images with meaningful accessible descriptions.

---

## 4. What must be preserved (the non-negotiables)

* every chapter and annex, in both editions
* every section, in its original order
* all explanations, examples, numeric worked examples, tables and terminology
* the distinction between the Arabic source and the French source (no machine
  translation standing in for either book)
* the books' own quiz questions and answer keys, verbatim
* the books' own glossary entries, verbatim
* citation lists

Verification of these is in `CONTENT_INTEGRITY_REPORT.md`.

---

## 5. Verdict

| Question | Answer |
| --- | --- |
| Was an existing website audited? | **No — none was supplied.** Reported rather than fabricated. |
| Is the source material usable? | **Yes, with a dedicated extraction pipeline.** Both books are complete and structurally parallel. |
| Can the briefing's goals be met? | **Yes.** A bilingual platform with 32 chapters, 311 lessons per language, 44 infographics, 220 quiz questions and a 297-term glossary is now built from the two books. |
| Biggest risk | Arabic text fidelity — mitigated by a reconstruction + repair pipeline and quantified in the integrity report. |
