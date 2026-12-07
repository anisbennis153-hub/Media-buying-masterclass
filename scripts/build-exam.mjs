/**
 * public/content/exam.json — the book's own final exam (Annex 2, MBM-C30-L01),
 * both editions, with its official answer key. Nothing is written by hand:
 * the 60 stems, the options and the key all come from the appendix.
 *
 * PDF extraction notes:
 *  - the Arabic key arrives glued to itself ("1ب11ب21أ…") and wrapped in garbage
 *    fragments ("#اإلجابة#"), and in RTL a trailing page number can land inside
 *    an option ("ج) TikTok Feed الملحق الثاني … ت) ودليل …"). Those artefacts are
 *    cleaned; the key itself is read pair by pair.
 *  - options are split back into A/B/C on the printed letters.
 */
import fs from 'node:fs';

const read = (id) => JSON.parse(fs.readFileSync(`public/content/lessons/${id}.json`, 'utf8'));
const textOf = (blocks) => blocks.map(b => b.text ?? '');

const RUNNING_HEADS = [
  'Annexe 2 : Examen final complet (60 questions avec corrigé) et répertoire des sources officielles vérifiées',
  'الملحق الثاني: الاختبار النهائي الشامل (60 سؤالًا مع مفتاح الإجابات) ودليل المراجع الرسمية الموثّقة',
];
const scrub = (s) => {
  let t = s;
  for (const h of RUNNING_HEADS) t = t.split(h).join(' ');
  return t.replace(/\s{2,}/g, ' ').trim();
};

const AR2LAT = { 'أ': 'A', 'ا': 'A', 'ب': 'B', 'ج': 'C', 'د': 'D', 'ه': 'E', 'ة': 'E' };
const FR_LETTER = /^[A-E]$/;

function parseFr(blocks) {
  const qs = [];
  let cur = null;
  for (const b of blocks) {
    const t = scrub(b.text ?? '');
    if (!t) continue;
    if (b.type === 'numbered') {
      const m = t.match(/^(\d{1,2})\.\s*([\s\S]*)$/);
      if (!m) continue;
      cur = { n: +m[1], stem: m[2].trim(), rawOptions: [] };
      qs.push(cur);
    } else if (b.type === 'option' && cur) {
      cur.rawOptions.push(t);
    } else if (b.type === 'p' && cur && !cur.rawOptions.length) {
      // a stem that runs over onto the next paragraph
      if (!/^(Consignes|Section)/i.test(t)) cur.stem += ' ' + t;
    }
  }
  const key = {};
  // the key is split over two lines by the page break: "1B11B…9A" then "10B20A…60B"
  for (const line of textOf(blocks).map(scrub)) {
    if (!/^\s*\d{1,2}[A-E]/.test(line)) continue;
    let hits = 0;
    for (const m of line.matchAll(/(\d{1,2})([A-E])(?![a-zA-Z])/g)) { key[+m[1]] = m[2]; hits++; }
    if (!hits) continue;
  }
  return { qs, key };
}

const splitFr = (o) => {
  const parts = o.split(/\s*(?=[A-D]\)\s)/).map(s => s.trim()).filter(Boolean);
  return parts.map(p => {
    const m = p.match(/^([A-D])\)\s*([\s\S]*)$/);
    return m ? { label: m[1], text: m[2].trim() } : null;
  }).filter(Boolean);
};

const splitAr = (raw) => {
  // the printed label may be "أ)" or "أ))" (a bracket duplicated by extraction)
  const o = raw.replace(/([أ-ي])\)\)/g, '$1)');
  const parts = o.split(/\s*(?=[أ-ي]\)[A-Z\u0600-\u06FF\s(])/).map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const p of parts) {
    const m = p.match(/^([أ-ي])\)\s*([\s\S]*)$/);
    if (!m) continue;
    const label = m[1];
    const text = m[2].trim();
    // an option with no text at all is a page-break artefact, not an option
    if (!text) continue;
    if (/^(ت|ث|ج|د)\)$/.test(text)) continue;
    // an option may not open with the next letter of the alphabet followed by ")"
    if (/^(ت|ث|ج|د)\)/.test(text) && out.length >= 2) continue;
    out.push({ label: AR2LAT[label] ?? label, text });
  }
  return out.slice(0, 4);
};

const arKey = (blocks) => {
  const line = textOf(blocks).map(scrub)
    .find(t => /1ب\s*11ب|1ب11ب/.test(t.replace(/#\S*?جابة/g, '')));
  if (!line) return {};
  const clean = line.replace(/#\S*?جابة/g, ' ').replace(/[^\dأ-ي\s]/g, ' ');
  const key = {};
  for (const m of clean.matchAll(/(\d{1,2})\s*([أ-ي])/g)) key[+m[1]] = AR2LAT[m[2]] ?? m[2];
  return key;
};

function parseAr(blocks) {
  const qs = [];
  let cur = null;
  let inOptions = false;
  for (const b of blocks) {
    const t = scrub(b.text ?? '');
    if (!t) continue;
    if (b.type === 'numbered' || (b.type === 'p' && /^\d{1,2}\.\s/.test(t))) {
      const m = t.match(/^(\d{1,2})\.\s*([\s\S]*)$/);
      if (m && +m[1] <= 60 && !qs.some(q => q.n === +m[1])) {
        cur = { n: +m[1], stem: m[2].replace(/([أ-ي])\)\)/g, '$1)').trim(), rawOptions: [] };
        qs.push(cur); inOptions = false;
        // option A printed on the same line as the stem: "…يُسمى: أ))MER (Marketing…"
        const at = cur.stem.search(/[أ-ي]\)\s*[^\s)]/);
        if (at > 0) {
          cur.rawOptions.push(cur.stem.slice(at));
          cur.stem = cur.stem.slice(0, at).trim();
        }
      }
    } else if (b.type === 'numbered') {
      cur = null; // a later duplicate number (the answer key) ends the questions
    } else if (b.type === 'option' && cur) {
      cur.rawOptions.push(t); inOptions = true;
    }
  }
  return { qs, key: arKey(blocks) };
}

const exam = { note: {
  fr: 'Les 60 questions, les propositions et le corrigé proviennent de l’annexe 2 de l’ouvrage (Corrigé modèle officiel de l’examen final). Aucune question n’a été rédigée pour la plateforme.',
  ar: 'الأسئلة الستون والاقتراحات ومفتاح الإجابات مأخوذة من الملحق الثاني للكتاب (مفتاح الإجابات النموذجية). لم تُكتب أيّ مسألة خاصة بالمنصة.',
}, threshold: 85, duration: 60, total: 60, langs: {} };

for (const [lang, parser, splitter] of [['fr', parseFr, splitFr], ['ar', parseAr, splitAr]]) {
  const blocks = read('MBM-C30-L01')[lang].blocks;
  const { qs, key } = parser(blocks);
  const questions = qs.map(q => {
    const options = splitter(q.rawOptions.join(' '));
    return {
      n: q.n,
      stem: q.stem.replace(/\s+/g, ' ').trim(),
      options,
      answer: key[q.n] ?? null,
    };
  }).filter(q => q.options.length >= 2);
  exam.langs[lang] = {
    source: 'MBM-C30-L01',
    title: lang === 'fr'
      ? 'Examen final complet — 60 questions avec corrigé'
      : 'الاختبار النهائي الشامل — 60 سؤالًا مع مفتاح الإجابات',
    questions: questions.sort((a, b) => a.n - b.n),
  };
}

fs.writeFileSync('public/content/exam.json', JSON.stringify(exam));
for (const lang of ['fr', 'ar']) {
  const q = exam.langs[lang].questions;
  const withKey = q.filter(x => x.answer).length;
  const opts = q.map(x => x.options.length);
  console.log(`${lang}: ${q.length} questions · corrigé ${withKey}/60 · options min/max ${Math.min(...opts)}/${Math.max(...opts)}`);
  const bad = q.filter(x => !x.answer || x.options.length < 3);
  if (bad.length) console.log('   à vérifier:', bad.map(x => `Q${x.n}(${x.options.length}opt,${x.answer})`).join(' '));
}
