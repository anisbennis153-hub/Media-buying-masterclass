/**
 * Builds public/content/learning.json — the data behind the 12-week guided
 * course (/parcours).
 *
 * Everything structural is DERIVED from the two editions: the weekly calendar,
 * chapter ranges, workshops, projects, level gates and skill lists are the
 * book's own text, parsed from its front matter (MBM-F05…F09). No sentence is
 * rewritten; only the short action labels in the UI are editorial.
 *
 * Parsing notes: the front matter is a set of headings followed by content
 * blocks, and the PDF splits runs across page breaks (a chapter range "1–9" can
 * arrive as "1–" at the end of one block and "9." at the start of the next).
 * Blocks inside a section are therefore concatenated before splitting, and the
 * running heads that leak at page breaks are removed.
 */
import fs from 'node:fs';

const content = JSON.parse(fs.readFileSync('public/content/content.json', 'utf8'));

const RUNNING_HEADS = [
  'Avant-propos et programme de formation en trois niveaux',
  'مقدمة الكتاب وخريطة التعلم التدرجية',
  'MEDIA BUYING MASTERCLASS',
];
const scrub = (s) => {
  let t = s;
  for (const h of RUNNING_HEADS) t = t.split(h).join(' ');
  return t.replace(/\s{2,}/g, ' ').trim();
};

/** page-break leak: a bare list marker glued just before a new "• Week" item */
const unglue = (s) => s.replace(/(\d{1,3})\.\s*•\s*/g, ' • ');

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toLatin = (s) => s.replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d));
const NUM = /^\s*\d{1,2}[.)]\s*/;

function splitNumbered(text) {
  const t = toLatin(text).replace(/(?:^|\s)(\d{1,2})[.)]\s*•/g, ' •');
  const marks = [];
  const re = /(?:^|\s)(\d{1,2})[.)]\s+/g;
  let m;
  while ((m = re.exec(t))) marks.push({ at: m.index + (m[0].startsWith(' ') ? 1 : 0) });
  if (!marks.length) return t.trim() ? [t.trim()] : [];
  return marks.map((cur, i) =>
    t.slice(cur.at, marks[i + 1] ? marks[i + 1].at : t.length).replace(NUM, '').trim()
  ).filter(Boolean);
}

/** collect blocks by the heading that precedes them */
function sections(blocks, tests) {
  const out = {};
  let current = null;
  for (const b of blocks) {
    if (b.type === 'h3' || b.type === 'label' || b.type === 'table-caption') {
      current = null;
      for (const [key, re] of Object.entries(tests)) if (re.test(b.text ?? '')) current = key;
      if (current) out[current] = [];
      continue;
    }
    if (current) out[current].push(b.text ?? '');
  }
  for (const k of Object.keys(out)) out[k] = joinRun(out[k]);
  return out;
}

const TESTS = {
  skills: /compétences à maîtriser|المهارات ال|التي يجب إتقانها/i,
  schedule: /Calendrier hebdomadaire|الجدول الأسبوعي/,
  gate: /Critère de (passage|validation)|شرط (الانتقال|التحقق|الاجتياز|إتمام)/,
};

const LEVELS = { beginner: 'MBM-F07', intermediate: 'MBM-F08', advanced: 'MBM-F09' };

/**
 * Re-stitch a run of blocks that a page break has cut in two:
 *   "…الفصول 1–"  +  "9. • الأسبوع 4: …"   →   "…الفصول 1–9 • الأسبوع 4: …"
 * A trailing number range, a trailing connector word, or a leading bare list
 * number are all signs of the same break.
 */
function repairRtlLeak(t) {
  const m = t.match(/^(\d{1,3})\.\s*•\s*/);
  if (!m) return t;
  const digits = m[1];
  let body = t.slice(m[0].length);
  // the range this number closes is opened at the end of the same block
  if (/(\d{1,3})[–-]\s*$/.test(body)) {
    return body.replace(/(\d{1,3})[–-]\s*$/, (_, a) => `${a}–${digits}`);
  }
  const tail = body.match(/(\d{1,3})[–-](\d{1,2})$/);
  if (tail && tail[2].length < digits.length) {
    return body.replace(/(\d{1,3})[–-](\d{1,2})$/, (_, a, b) => `${a}–${b}${digits}`);
  }
  return body;
}

function joinRun(texts) {
  const parts = texts.map(t => scrub(unglue(repairRtlLeak(t.trim())))).filter(Boolean);
  let out = '';
  for (const p of parts) {
    const joins = out !== '' && (
      /[–-]\s*$/.test(out) ||                       // "الفصول 1–" / "termes 41–"
      /(?:\b(?:et|des|du|les|la|le|de|الفصول|المصطلحات)\s*)$/.test(out) ||
      /^\s*\d{1,3}\.\s*(?:•|$)/.test(p)            // "9. • الأسبوع 4:"
    );
    out = out === '' ? p : joins ? `${out}${/^\s*\d/.test(p) ? '' : ' '}${p}` : `${out} ${p}`;
  }
  // a bare marker left between two sentences ("… البناء . 9. • الأسبوع 4")
  return out.replace(/(?:^|\s)\d{1,3}\.\s*(?=•)/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

function parseWeeks(text) {
  const re = /(?:Semaine|الأسبوع)\s+(\d{1,2})(?:\s*\([^)]*\))?\s*:\s*/g;
  const marks = [];
  let m;
  while ((m = re.exec(text))) marks.push({ at: m.index, end: re.lastIndex, n: +toLatin(m[1]) });
  return marks.map((cur, i) => {
    const raw = text.slice(cur.end, marks[i + 1] ? marks[i + 1].at : text.length)
      .replace(/^\s*•\s*/, '').replace(/[•·]\s*$/, '').trim();
    const clean = raw
      .replace(/^(?:\d{1,3})\.\s*(?=•)/, '')        // stray list marker before the next item
      .replace(/^\s*•\s*/, '')
      .replace(/\s*!$/, '!')
      .trim();
    const chM = clean.match(/Chapitres?\s+([\d–\-]+)/) ?? clean.match(/الفصول\s+([\d–\-]+)/) ?? clean.match(/الفصل\s+(\d{1,2})/);
    const chapters = chM ? toLatin(chM[1]).split(/[,،]/).map(s => s.trim()).filter(Boolean)
      .flatMap(seg => {
        const r = seg.match(/^(\d+)\s*[–-]\s*(\d+)$/);
        if (r) return Array.from({ length: +r[2] - +r[1] + 1 }, (_, k) => +r[1] + k);
        return /^\d+$/.test(seg) ? [+seg] : [];
      }) : [];
    const glM = clean.match(/(?:termes|المصطلحات)\s+(\d+)\s*[–-]\s*(\d+)/i);
    const projects = [...clean.matchAll(/PROJECT\s*0?(\d)/g)].map(x => +x[1]);
    const workshops = [...clean.matchAll(/(?:ateliers?|مختبرات?|مختبر)\s+([\d–\-,\s،]+(?:et|و)?\s*\d*)/gi)]
      .flatMap(x => toLatin(x[1]).split(/[,،]|\bet\b|\bو\b/).map(s => s.trim()))
      .flatMap(seg => {
        const r = seg.match(/^(\d+)\s*[–-]\s*(\d+)$/);
        if (r) return Array.from({ length: +r[2] - +r[1] + 1 }, (_, k) => +r[1] + k);
        return /^\d+$/.test(seg) ? [+seg] : [];
      });
    return {
      n: cur.n,
      text: clean,
      chapters: [...new Set(chapters)],
      glossary: glM ? [+toLatin(glM[1]), +toLatin(glM[2])] : null,
      projects: [...new Set(projects)].sort((a, b) => a - b),
      workshops: [...new Set(workshops)].sort((a, b) => a - b),
      finalExam: /examen final|الاختبار النهائي/i.test(clean),
      certification: /Skillshop/i.test(clean),
    };
  });
}

const learning = {
  note: {
    derived: true,
    fr: 'Semaines, chapitres, ateliers, projets et critères de passage : repris mot pour mot de l’avant-propos de l’ouvrage. Seuls les libellés d’action sont éditoriaux.',
    ar: 'الأسابيع والفصول والمختبرات والمشاريع ومعايير الانتقال منقولة حرفيًا من مقدمة الكتاب. العناوين الإجرائية وحدها تحريرية.',
  },
  bands: [
    { key: 'beginner', weeks: [1, 4], chapters: [1, 9] },
    { key: 'intermediate', weeks: [5, 8], chapters: [10, 20] },
    { key: 'advanced', weeks: [9, 12], chapters: [21, 28] },
  ],
  levels: {}, weeks: {},
};

for (const lang of ['fr', 'ar']) {
  const front = Object.fromEntries(content[lang].front.map(p => [p.id, p.blocks]));
  learning.levels[lang] = [];
  learning.weeks[lang] = [];
  for (const [key, fid] of Object.entries(LEVELS)) {
    const sec = sections(front[fid], TESTS);
    learning.levels[lang].push({
      key,
      source: fid,
      skills: splitNumbered(sec.skills ?? '').filter(s => s.length > 60),
      gate: (sec.gate ?? '').replace(/^•\s*/, ''),
    });
    learning.weeks[lang].push(...parseWeeks(sec.schedule ?? ''));
  }
}

/* ---------- 3. one programme, two editions ----------
 * Both editions print the same three-level programme; the French one survives
 * the PDF extraction cleanly, the Arabic one is punctuated differently and its
 * page breaks cut number ranges. The structure (chapter lists, glossary ranges,
 * projects, workshops) is therefore taken from the edition that reads cleanly,
 * while every week keeps ITS OWN verbatim sentence for display.
 * ------------------------------------------------------------------------- */
const canonical = learning.weeks.fr;
learning.weeks.ar = learning.weeks.ar.map(w => {
  const c = canonical.find(x => x.n === w.n);
  if (!c) return w;
  return {
    ...w,
    chapters: c.chapters,
    glossary: c.glossary,
    projects: c.projects,
    workshops: c.workshops,
    finalExam: c.finalExam,
    certification: c.certification,
  };
});
learning.structureSource = 'fr';

/* cosmetic: remove the stray space before a final period, and a trailing "60." leak */
for (const lang of ['fr', 'ar']) {
  for (const w of learning.weeks[lang]) {
    w.text = w.text.replace(/\s+([.!])/g, '$1').replace(/\s*\d{1,3}\.\s*(?=\d+[–-])/g, ' ').trim();
  }
}

fs.writeFileSync('public/content/learning.json', JSON.stringify(learning));

for (const lang of ['fr', 'ar']) {
  console.log(`\n=== ${lang}`);
  for (const l of learning.levels[lang]) console.log(` ${l.key}: ${l.skills.length} compétences | gate(${l.gate.length} car): ${l.gate.slice(0, 70)}`);
  console.log(` semaines: ${learning.weeks[lang].length}`);
  for (const w of learning.weeks[lang])
    console.log(`  S${String(w.n).padStart(2)} ch[${w.chapters.join(',')}] gl:${w.glossary?.join('-') ?? '—'} proj:${w.projects.join(',')||'—'} ateliers:${w.workshops.join(',')||'—'} exam:${w.finalExam?'oui':'-'}`);
}
