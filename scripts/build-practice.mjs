/**
 * public/content/practice.json — the practice bank of Annex 3 (MBM-C31-L02…L06).
 *
 *   qcm 24 · analysis 16 · calc 16 · scenarios 12 · labs 12
 *
 * The appendix is printed in two columns and the extraction sometimes repeats a
 * line, splits a stem from its options, or interleaves the columns. Items are
 * therefore de-duplicated by their printed number and completed from whatever
 * fragment carries the missing part; nothing is ever rewritten. Where an edition
 * really loses part of a section, the section is flagged `partial` and the UI
 * links back to the source lesson instead of inventing text.
 */
import fs from 'node:fs';

const RUNNING = [
  'Annexe 3 : Cahier d’entraînement pratique et banque d’examens avec corrigés détaillés',
  'الملحق الثالث: كراس التدريب العملي وبنك الاختبارات والإجابات النموذجية المشروحة',
];
const scrub = (s = '') => {
  let t = s;
  for (const h of RUNNING) t = t.split(h).join(' ');
  return t.replace(/\s{2,}/g, ' ').replace(/\s+([.,;:!?])/g, '$1').trim();
};
const read = (id, lang) => JSON.parse(fs.readFileSync(`public/content/lessons/${id}.json`, 'utf8'))[lang].blocks;
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toLatin = (s) => s.replace(/[٠-٩]/g, d => AR_DIGITS.indexOf(d));
const longest = (a, b) => ((b ?? '').length > (a ?? '').length ? b : a);

/* ---------------- QCM : 24 questions, 1 par chapitre ---------------- */
function qcm(blocks, lang) {
  const q = new Map();
  const re = lang === 'fr'
    ? /^Q(\d{1,2})\s*\(Chapitre\s*(\d{1,2})\)\s*:\s*([\s\S]*)$/
    : /^س(\d{1,2})\s*\(الفصل\s*(\d{1,2})\)\s*:\s*([\s\S]*)$/;
  const optRe = lang === 'fr' ? /[A-C]\)/ : /[أ-ج]\)/;

  for (const b of blocks) {
    const t = scrub(b.text);
    const m = lang === 'fr' ? t.match(re) : toLatin(t).match(re);
    if (m) {
      const n = +m[1];
      const body = lang === 'fr' ? m[3] : t.slice(t.indexOf(m[3].slice(0, 6)) || 0);
      const item = q.get(n) ?? { n, chapter: +m[2], stem: '', options: [], answer: '' };
      // the stem and its options are sometimes printed on the same line
      const cut = body.search(lang === 'fr' ? /\s[A-C]\)\s/ : /\s[أ-ج]\)\s/);
      if (cut > 0) {
        item.stem = longest(item.stem, body.slice(0, cut));
        if (!item.options.length) item.options = splitOptions(body.slice(cut), lang);
      } else {
        item.stem = longest(item.stem, body);
      }
      q.set(n, item);
      continue;
    }
    // a standalone options line, printed apart from its stem
    if (optRe.test(t) && !/الإجابة|Corrigé/i.test(t)) {
      const owner = [...q.values()].find(x => !x.options.length && t.length > x.stem.length * 0.2);
      if (owner) owner.options = splitOptions(t, lang);
    }
    if (/^(Corrigé et explication|الإجابة والتفسير)/i.test(t)) {
      const owner = [...q.values()].reverse().find(x => !x.answer);
      if (owner) owner.answer = longest(owner.answer, t);
    }
  }
  return [...q.values()].sort((a, b) => a.n - b.n);
}

function splitOptions(text, lang) {
  const sep = lang === 'fr' ? /\s*·\s*(?=[A-C]\))/ : /\s*·\s*(?=[أ-ج]\))/;
  return text.split(sep).map(s => {
    const m = s.match(lang === 'fr' ? /^([A-C])\)\s*([\s\S]*)$/ : /^([أ-ج])\)\s*([\s\S]*)$/);
    if (!m) return null;
    const map = { 'أ': 'A', 'ب': 'B', 'ج': 'C' };
    return { label: lang === 'fr' ? m[1] : map[m[1]] ?? m[1], text: m[2].trim() };
  }).filter(Boolean);
}

/* ---------------- analyse : 16 questions + réponse modèle ---------------- */
function analysis(blocks) {
  const out = [];
  for (let i = 0; i < blocks.length; i++) {
    const t = scrub(blocks[i].text);
    const m = t.match(/^(\d{1,2})\.\s*([\s\S]{40,})$/);
    if (!m) continue;
    const next = scrub(blocks[i + 1]?.text);
    if (!/^(Réponse modèle|الإجابة النموذجية|الإجابة)/.test(next)) continue;
    if (out.some(x => x.n === +m[1])) continue;
    out.push({ n: +m[1], question: m[2], answer: next });
  }
  return out.sort((a, b) => a.n - b.n);
}

/* ---------------- calculs : P1…P16 ---------------- */
function calc(blocks, lang) {
  const out = new Map();
  const re = lang === 'fr' ? /^P(\d{1,2})\s*\(([^)]*)\)\s*:\s*([\s\S]*)$/ : /^(?:المسألة|P)\s*(\d{1,2})\s*\(([^)]*)\)\s*:\s*([\s\S]*)$/;
  let last = 0;
  for (const b of blocks) {
    const t = scrub(b.text);
    const m = t.match(re);
    if (m) {
      const n = +toLatin(m[1]);
      const item = out.get(n) ?? { n, topic: m[2], statement: '', answer: '' };
      item.statement = longest(item.statement, m[3]);
      item.topic = longest(item.topic, m[2]);
      out.set(n, item); last = n;
      continue;
    }
    if (/^(Réponse|Corrigé|الإجابة)/i.test(t) && last) {
      const it = out.get(last);
      if (it) it.answer = longest(it.answer, t);
    }
  }
  return [...out.values()].sort((a, b) => a.n - b.n).slice(0, 16);
}

/* ---------------- scénarios : 12 ---------------- */
function scenarios(blocks, lang) {
  const out = new Map();
  const re = lang === 'fr'
    ? /(?:^|\s)(\d{1,2})\.\s*Scénario\s*(\d{1,2})\s*\(([^)]*)\)\s*:\s*([\s\S]*)$/
    : /(?:^|\s)(\d{1,2})\.\s*سيناريو\s*(\d{1,2})\s*\(([^)]*)\)\s*:\s*([\s\S]*)$/;
  let last = 0;
  for (const b of blocks) {
    const t = scrub(toLatin(b.text ?? ''));
    const m = t.match(re);
    if (m) {
      const n = +m[2];
      const item = out.get(n) ?? { n, title: m[3], statement: '', fix: '' };
      item.statement = longest(item.statement, m[4]);
      item.title = longest(item.title, m[3]);
      out.set(n, item); last = n;
      continue;
    }
    if (/^(Diagnostic|Solution|Remède|التشخيص|الحل|العلاج)/i.test(t) && last) {
      const it = out.get(last);
      if (it) it.fix = longest(it.fix, t);
    }
  }
  return [...out.values()].sort((a, b) => a.n - b.n);
}

/* ---------------- ateliers : 12 ---------------- */
function labs(blocks, lang) {
  const out = new Map();
  const re = lang === 'fr'
    ? /(?:^|\s)\d{1,2}\.\s*Atelier\s*(\d{1,2})\s*\(Chapitre\s*(\d{1,2})\)\s*:\s*([\s\S]*)$/
    : /مختبر\s*(\d{1,2})\s*\(الفصل\s*([\d–\-]+)\)\s*:\s*([\s\S]*)$/;
  for (const b of blocks) {
    const t = scrub(toLatin(b.text ?? ''));
    const m = t.match(re);
    if (!m) continue;
    const n = +toLatin(m[1]);
    const item = out.get(n) ?? { n, chapter: m[2], task: '' };
    item.task = longest(item.task, m[3]);
    out.set(n, item);
  }
  return [...out.values()].sort((a, b) => a.n - b.n);
}

const sections = [
  { key: 'qcm', source: 'MBM-C31-L02', expect: 24, fn: qcm, complete: q => q.options.length >= 2 && q.answer },
  { key: 'analysis', source: 'MBM-C31-L03', expect: 16, fn: analysis, complete: q => q.answer },
  { key: 'calc', source: 'MBM-C31-L04', expect: 16, fn: calc, complete: q => q.answer },
  { key: 'scenarios', source: 'MBM-C31-L05', expect: 12, fn: scenarios, complete: q => q.fix },
  { key: 'labs', source: 'MBM-C31-L06', expect: 12, fn: labs, complete: q => q.task.length > 40 },
];

const out = {
  note: {
    fr: 'Banque d’entraînement de l’annexe 3 : énoncés, options, corrigés et explications sont ceux de l’ouvrage. Rien n’a été rédigé pour la plateforme.',
    ar: 'بنك التدريب من الملحق الثالث: النصوص والاقتراحات والتصحيحات والشروح من الكتاب. لم يُكتب أيّ عنصر خاص بالمنصة.',
  },
  langs: {},
};

for (const lang of ['fr', 'ar']) {
  const res = {};
  for (const s of sections) {
    const items = s.fn(read(s.source, lang), lang);
    const good = items.filter(s.complete);
    res[s.key] = {
      source: s.source,
      expected: s.expect,
      partial: good.length < s.expect,
      items,
      complete: good.length,
    };
  }
  out.langs[lang] = res;
}

fs.writeFileSync('public/content/practice.json', JSON.stringify(out));
for (const lang of ['fr', 'ar']) {
  const r = out.langs[lang];
  console.log(`${lang}: ` + sections.map(s => {
    const x = r[s.key];
    return `${s.key} ${x.complete}/${s.expect}${x.partial ? ' ⚠' : ''}`;
  }).join(' · '));
}
