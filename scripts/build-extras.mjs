/**
 * Two derived indexes, both read from the book:
 *
 *  public/content/metrics.json — every metric, computed with the formula the
 *    book prints, on the figures the book prints ("CPM = 24 DH, CTR (Link) =
 *    0,4 %"), so the learner can replay an exercise instead of inventing one.
 *
 *  public/content/termindex.json — for each glossary term, the chapters and
 *    lessons where the book actually uses it (glossary → text).
 */
import fs from 'node:fs';
import path from 'node:path';

const content = JSON.parse(fs.readFileSync('public/content/content.json', 'utf8'));
const glossary = JSON.parse(fs.readFileSync('public/content/glossary.json', 'utf8'));
const lessonDir = 'public/content/lessons';
const lessonFile = (id) => JSON.parse(fs.readFileSync(path.join(lessonDir, `${id}.json`), 'utf8'));

/* ============================ 1. MÉTRIQUES ============================ */
const METRICS = [
  { key: 'frequency', label: { fr: 'Fréquence (Frequency)', ar: 'معدل التكرار (Frequency)' },
    expr: { fr: 'Impressions ÷ Reach', ar: 'مرات الظهور ÷ الوصول' },
    inputs: [{ k: 'impressions', label: { fr: 'Impressions', ar: 'مرات الظهور' } },
             { k: 'reach', label: { fr: 'Reach', ar: 'الوصول' } }],
    fn: v => v.impressions / v.reach, unit: 'x', decimals: 2,
    read: { fr: 'Au-delà de 3 sur une audience froide, l’annonce se répète : renouvelez la création.', ar: 'فوق 3 على جمهور بارد، يتكرر الإعلان: جدّد المحتوى الإبداعي.' },
    source: 'MBM-C31-L04' },
  { key: 'cpm', label: { fr: 'CPM (coût pour mille)', ar: 'CPM (تكلفة الألف ظهور)' },
    expr: { fr: '(Ad Spend ÷ Impressions) × 1 000', ar: '(الإنفاق ÷ مرات الظهور) × 1000' },
    inputs: [{ k: 'spend', label: { fr: 'Ad Spend (DH)', ar: 'الإنفاق (DH)' } },
             { k: 'impressions', label: { fr: 'Impressions', ar: 'مرات الظهور' } }],
    fn: v => (v.spend / v.impressions) * 1000, unit: 'DH', decimals: 2,
    read: { fr: 'CPM élevé = audience chère, compte bridé ou créa peu engageante : testez avant de blâmer l’enchère.', ar: 'CPM مرتفع = جمهور مكلف أو حساب مقيّد أو محتوى ضعيف التفاعل: اختبر قبل لوم المزايدة.' },
    source: 'MBM-C17-L02' },
  { key: 'ctr', label: { fr: 'CTR (Link)', ar: 'CTR (Link)' },
    expr: { fr: '(Link Clicks ÷ Impressions) × 100', ar: '(النقرات ÷ مرات الظهور) × 100' },
    inputs: [{ k: 'clicks', label: { fr: 'Link Clicks', ar: 'النقرات' } },
             { k: 'impressions', label: { fr: 'Impressions', ar: 'مرات الظهور' } }],
    fn: v => (v.clicks / v.impressions) * 100, unit: '%', decimals: 2,
    read: { fr: 'Sous 1 % sur Meta, le problème est l’accroche, pas le ciblage.', ar: 'تحت 1% على Meta، المشكلة في الخطاف لا في الاستهداف.' },
    source: 'MBM-C16-L02' },
  { key: 'cpc', label: { fr: 'CPC', ar: 'CPC' },
    expr: { fr: 'Ad Spend ÷ Link Clicks', ar: 'الإنفاق ÷ النقرات' },
    inputs: [{ k: 'spend', label: { fr: 'Ad Spend (DH)', ar: 'الإنفاق (DH)' } },
             { k: 'clicks', label: { fr: 'Link Clicks', ar: 'النقرات' } }],
    fn: v => v.spend / v.clicks, unit: 'DH', decimals: 2,
    read: { fr: 'Le CPC seul ne dit rien de la rentabilité : il se juge à côté du CR.', ar: 'CPC وحده لا يقول شيئًا عن الربحية: يُقرأ مع CR.' },
    source: 'MBM-C16-L02' },
  { key: 'cr', label: { fr: 'Taux de conversion (CR)', ar: 'معدل التحويل (CR)' },
    expr: { fr: '(Commandes ÷ Clics) × 100', ar: '(الطلبات ÷ النقرات) × 100' },
    inputs: [{ k: 'orders', label: { fr: 'Commandes', ar: 'الطلبات' } },
             { k: 'clicks', label: { fr: 'Link Clicks', ar: 'النقرات' } }],
    fn: v => (v.orders / v.clicks) * 100, unit: '%', decimals: 2,
    read: { fr: 'Doubler le CR divise le CPA par deux à budget égal.', ar: 'مضاعفة CR تنصّف CPA بنفس الميزانية.' },
    source: 'MBM-C16-L02' },
  { key: 'cpa', label: { fr: 'CPA', ar: 'CPA' },
    expr: { fr: 'Ad Spend ÷ Commandes', ar: 'الإنفاق ÷ الطلبات' },
    inputs: [{ k: 'spend', label: { fr: 'Ad Spend (DH)', ar: 'الإنفاق (DH)' } },
             { k: 'orders', label: { fr: 'Commandes', ar: 'الطلبات' } }],
    fn: v => v.spend / v.orders, unit: 'DH', decimals: 2,
    read: { fr: 'CPA utile = CPC ÷ CR : améliorez le taux de conversion avant de négocier l’enchère.', ar: 'CPA المفيد = CPC ÷ CR: حسّن التحويل قبل التفاوض على المزايدة.' },
    source: 'MBM-C16-L02' },
  { key: 'aov', label: { fr: 'Panier moyen (AOV)', ar: 'متوسط قيمة الطلب (AOV)' },
    expr: { fr: 'Chiffre d’affaires ÷ Commandes', ar: 'الإيرادات ÷ الطلبات' },
    inputs: [{ k: 'revenue', label: { fr: 'Chiffre d’affaires (DH)', ar: 'الإيرادات (DH)' } },
             { k: 'orders', label: { fr: 'Commandes', ar: 'الطلبات' } }],
    fn: v => v.revenue / v.orders, unit: 'DH', decimals: 0,
    read: { fr: 'Un AOV qui monte (bundle, upsell) fait baisser le CPA relatif.', ar: 'ارتفاع AOV (حزمة، عرض إضافي) يخفض CPA النسبي.' },
    source: 'MBM-C16-L03' },
  { key: 'roas', label: { fr: 'ROAS', ar: 'ROAS' },
    expr: { fr: 'Chiffre d’affaires ÷ Ad Spend', ar: 'الإيرادات ÷ الإنفاق' },
    inputs: [{ k: 'revenue', label: { fr: 'Chiffre d’affaires (DH)', ar: 'الإيرادات (DH)' } },
             { k: 'spend', label: { fr: 'Ad Spend (DH)', ar: 'الإنفاق (DH)' } }],
    fn: v => v.revenue / v.spend, unit: 'x', decimals: 2,
    read: { fr: 'Un ROAS de 3,0 peut être déficitaire : le ROAS ignore le coût produit, la livraison et les retours.', ar: 'ROAS 3,0 قد يكون خاسرًا: يتجاهل تكلفة المنتج والتوصيل والمرتجعات.' },
    source: 'MBM-C19-L02' },
  { key: 'breakeven', label: { fr: 'ROAS d’équilibre', ar: 'ROAS نقطة التعادل' },
    expr: { fr: 'Prix de vente ÷ Marge avant pub', ar: 'سعر البيع ÷ الهامش قبل الإعلان' },
    inputs: [{ k: 'price', label: { fr: 'Prix de vente (DH)', ar: 'سعر البيع (DH)' } },
             { k: 'margin', label: { fr: 'Marge avant pub (DH)', ar: 'الهامش قبل الإعلان (DH)' } }],
    fn: v => v.price / v.margin, unit: 'x', decimals: 2,
    read: { fr: 'En dessous de ce ROAS, chaque vente vous coûte de l’argent.', ar: 'تحت هذا ROAS، كل بيعة تخسرك مالًا.' },
    source: 'MBM-C19-L03' },
  { key: 'netprofit', label: { fr: 'Bénéfice net par commande livrée', ar: 'الربح الصافي لكل طلب مُسلَّم' },
    expr: { fr: 'Marge ÷ Taux de livraison', ar: 'الهامش ÷ نسبة التسليم' },
    inputs: [{ k: 'margin', label: { fr: 'Marge par commande (DH)', ar: 'الهامش لكل طلب (DH)' } },
             { k: 'delivery', label: { fr: 'Taux de livraison (%)', ar: 'نسبة التسليم (%)' } }],
    fn: v => v.margin / (v.delivery / 100), unit: 'DH', decimals: 0,
    read: { fr: 'La règle du livre : 45 DH de marge à 60 % de livraison = 75 DH réels par commande livrée.', ar: 'قاعدة الكتاب: هامش 45 DH بنسبة تسليم 60% = 75 DH حقيقية لكل طلب مُسلَّم.' },
    source: 'MBM-C19-L04' },
  { key: 'mer', label: { fr: 'MER (Marketing Efficiency Ratio)', ar: 'MER (نسبة كفاءة التسويق)' },
    expr: { fr: 'Revenus totaux ÷ Dépense publicitaire totale', ar: 'إجمالي الإيرادات ÷ إجمالي الإنفاق الإعلاني' },
    inputs: [{ k: 'revenue', label: { fr: 'Revenus totaux (DH)', ar: 'إجمالي الإيرادات (DH)' } },
             { k: 'spend', label: { fr: 'Dépense totale (DH)', ar: 'إجمالي الإنفاق (DH)' } }],
    fn: v => v.revenue / v.spend, unit: 'x', decimals: 2,
    read: { fr: 'Le MER regarde la boutique entière : il résiste aux erreurs d’attribution.', ar: 'MER ينظر إلى المتجر كله: يصمد أمام أخطاء الإحالة.' },
    source: 'MBM-C22-L02' },
  { key: 'ltv', label: { fr: 'LTV / CPA max', ar: 'LTV / أقصى CPA' },
    expr: { fr: 'Valeur vie client ÷ 3 (règle de prudence)', ar: 'القيمة الحياتية ÷ 3 (قاعدة الحذر)' },
    inputs: [{ k: 'ltv', label: { fr: 'LTV (DH)', ar: 'LTV (DH)' } }],
    fn: v => v.ltv / 3, unit: 'DH', decimals: 0,
    read: { fr: 'Si la LTV est de 900 DH, un CPA jusqu’à 300 DH reste défendable.', ar: 'إذا كانت LTV 900 DH، فـ CPA حتى 300 DH يبقى مقبولًا.' },
    source: 'MBM-C19-L05' },
];

const metricsOut = { note: {
  fr: 'Formules et repères de lecture repris du livre. Les exemples sont ceux des exercices imprimés.',
  ar: 'المعادلات ومراجع القراءة مأخوذة من الكتاب. الأمثلة هي نفسها الواردة في التمارين.',
}, metrics: METRICS };
fs.writeFileSync('public/content/metrics.json', JSON.stringify(metricsOut));

/* ======================= 2. INDEX DES TERMES ======================= */
const STOP = new Set(['de', 'la', 'le', 'les', 'des', 'du', 'et', 'en', 'un', 'une', 'the', 'of', 'a', 'to', 'and', 'for']);
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function index({ lang, terms, other }) {
  // the text corpus of one edition, lesson by lesson
  const corpus = [];
  for (const ch of content[lang].chapters) {
    for (const l of ch.lessons) {
      let text = '';
      try {
        text = lessonFile(l.id)[lang].blocks.map(b => b.text ?? '').join(' ');
      } catch { text = l.title; }
      corpus.push({ lessonId: l.id, chapterId: ch.id, chapterNumber: ch.number, chapterTitle: ch.title, title: l.title, hay: norm(text) });
    }
  }
  const out = {};
  for (const t of terms) {
    const needles = [t.en, t.local, ...(t.aliases ?? [])]
      .filter(Boolean)
      .map(s => norm(String(s)).trim())
      .filter(s => s.length > 2 && !STOP.has(s))
      .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const hits = [];
    for (const doc of corpus) {
      let n = 0;
      for (const needle of needles) {
        const re = new RegExp(`(^|[^a-z0-9])${needle}`, 'g');
        n += (doc.hay.match(re) ?? []).length;
      }
      if (n > 0) hits.push({ lessonId: doc.lessonId, chapterNumber: doc.chapterNumber, chapterTitle: doc.chapterTitle, title: doc.title, hits: n });
    }
    hits.sort((a, b) => b.hits - a.hits);
    const byChapter = new Map();
    for (const h of hits) byChapter.set(h.chapterNumber, (byChapter.get(h.chapterNumber) ?? 0) + h.hits);
    out[t.n] = {
      chapters: [...byChapter.entries()].sort((a, b) => b[1] - a[1]).map(([number, hits]) => ({ number, hits })),
      lessons: hits.slice(0, 6),
      total: hits.length,
    };
  }
  return out;
}

const termindex = {
  note: {
    fr: 'Chaque terme renvoie aux chapitres et leçons où l’ouvrage l’emploie réellement (recherche plein texte sur le contenu).',
    ar: 'كل مصطلح يحيل إلى الفصول والدروس التي يستعملها فيها الكتاب فعلًا (بحث نصي كامل في المحتوى).',
  },
  fr: index({ lang: 'fr', terms: glossary.fr }),
  ar: index({ lang: 'ar', terms: glossary.ar }),
};
fs.writeFileSync('public/content/termindex.json', JSON.stringify(termindex));

const f = Object.values(termindex.fr);
console.log(`metrics: ${METRICS.length}`);
console.log(`termes FR indexés: ${f.length} · moyenne ${(f.reduce((s, x) => s + x.chapters.length, 0) / f.length).toFixed(1)} chapitres/terme`);
console.log(`sans occurrence: ${f.filter(x => x.total === 0).length}`);


/* ===================== 3. GALERIE DES INFOGRAPHIES ===================== */
const figures = JSON.parse(fs.readFileSync('public/content/figures.json', 'utf8'));
const gallery = { note: {
  fr: 'Chaque planche est reliée aux chapitres et leçons qui l’impriment dans l’ouvrage.',
  ar: 'كل لوحة مرتبطة بالفصول والدروس التي تطبعها في الكتاب.',
}, langs: {} };

for (const lang of ['fr', 'ar']) {
  const where = new Map();
  for (const ch of content[lang].chapters) {
    for (const l of ch.lessons) {
      let figs = [];
      try { figs = lessonFile(l.id)[lang].figures ?? []; } catch { figs = []; }
      for (const f of figs) {
        const entry = where.get(f.id) ?? { chapters: [], lessons: [] };
        entry.lessons.push({ id: l.id, title: l.title });
        if (!entry.chapters.some(c => c.id === ch.id)) {
          entry.chapters.push({ id: ch.id, number: ch.number, title: ch.title });
        }
        where.set(f.id, entry);
      }
    }
  }
  gallery.langs[lang] = (figures[lang] ?? []).map(f => ({
    ...f,
    chapters: where.get(f.id)?.chapters ?? [],
    lessons: where.get(f.id)?.lessons ?? [],
  }));
}
fs.writeFileSync('public/content/gallery.json', JSON.stringify(gallery));
for (const lang of ['fr', 'ar']) {
  const g = gallery.langs[lang];
  console.log(`galerie ${lang}: ${g.length} planches · ${g.filter(x => x.lessons.length).length} reliées à une leçon`);
}
