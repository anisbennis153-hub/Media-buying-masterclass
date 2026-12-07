import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useGlossary } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { store, type CardMap } from '../lib/storage';
import { IconArrow, IconCards, IconCheck, IconClose, IconGlobe, IconRefresh } from '../components/Icons';
import './flashcards.css';

const DAY = 86_400_000;

export default function Flashcards() {
  const { lang, d } = useApp();
  const { glossary, status } = useGlossary();
  const [cards, setCards] = useState<CardMap>(() => store.getCards(lang));
  const [mode, setMode] = useState<'due' | 'all'>('due');
  const [stamp, setStamp] = useState(Date.now()); // re-read localStorage after a review
  const [flipped, setFlipped] = useState(false);

  useEffect(() => { setCards(store.getCards(lang)); setFlipped(false); }, [lang, stamp]);

  const terms = glossary?.[lang] ?? [];
  const queue = useMemo(() => {
    const now = Date.now();
    const ordered = [...terms].sort((a, b) => Number(a.n) - Number(b.n));
    if (mode === 'all') return ordered;
    return ordered.filter(t => {
      const c = cards[t.n];
      return !c || c.due <= now;
    });
  }, [terms, cards, mode]);

  const stats = useMemo(() => {
    const boxes = [0, 0, 0, 0, 0];
    let seen = 0, dueToday = 0;
    for (const t of terms) {
      const c = cards[t.n];
      if (!c) continue;
      seen++;
      boxes[c.box] = (boxes[c.box] ?? 0) + 1;
      if (c.due <= Date.now()) dueToday++;
    }
    return { boxes, seen, dueToday };
  }, [terms, cards]);

  const current = queue[0];

  const review = (known: boolean) => {
    if (!current) return;
    store.reviewCard(lang, current.n, known);
    setFlipped(false);
    setStamp(Date.now());
  };

  if (status === 'error') {
    return <div className="shell"><div className="errBox"><p>{d.common.error}</p></div></div>;
  }

  return (
    <div className="shell cards">
      <header className="cards__head">
        <p className="eyebrow">{d.nav.glossary}</p>
        <h1>{d.vocab.title}</h1>
        <p className="mol">{d.vocab.lead}</p>
        <div className="cards__kpis">
          <span className="tag num"><IconCards size={12} />{formatNumber(queue.length, lang)} {d.vocab.remaining}</span>
          <span className="tag num"><IconCheck size={12} />{formatNumber(stats.seen, lang)} / {formatNumber(terms.length, lang)}</span>
          <span className="tag num"><IconGlobe size={12} />{d.vocab.stats} : {stats.boxes.map((n, i) => `${i}:${n}`).join(' ')}</span>
        </div>
      </header>

      <div className="cards__modes" role="tablist">
        <button role="tab" aria-selected={mode === 'due'} className={`chip${mode === 'due' ? ' is-on' : ''}`}
          onClick={() => { setMode('due'); setFlipped(false); }}>
          {d.vocab.due} <span className="num">{formatNumber(stats.dueToday, lang)}</span>
        </button>
        <button role="tab" aria-selected={mode === 'all'} className={`chip${mode === 'all' ? ' is-on' : ''}`}
          onClick={() => { setMode('all'); setFlipped(false); }}>
          {d.vocab.all} <span className="num">{formatNumber(terms.length, lang)}</span>
        </button>
        <button className="chip chip--ghost" onClick={() => {
          if (confirm(d.vocab.resetConfirm)) { store.resetCards(lang); setStamp(Date.now()); }
        }}><IconRefresh size={12} />{d.vocab.reset}</button>
      </div>

      {status === 'loading' && <p className="mol">{d.common.loading}</p>}

      {current ? (
        <section className="card" aria-live="polite">
          <p className="card__k">
            {d.vocab.cardOf} {formatNumber(mode === 'all' ? terms.length - queue.length + 1 : stats.seen + 1, lang)}
            {' / '}{formatNumber(mode === 'all' ? terms.length : stats.seen + queue.length, lang)}
            {cards[current.n] ? ` · ${d.vocab.box} ${formatNumber(cards[current.n].box, lang)}` : ''}
          </p>

          <button className={`card__face${flipped ? ' is-flipped' : ''}`} onClick={() => setFlipped(v => !v)}
            aria-label={d.vocab.flip}>
            {!flipped ? (
              <span className="card__front">
                <strong className="card__term">{current.en}</strong>
                <span className="card__local">{current.local}</span>
                <span className="card__hint">{d.vocab.flip} ↵</span>
              </span>
            ) : (
              <span className="card__back">
                <span className="card__label">{d.vocab.definition}</span>
                <span className="card__def">{current.def}</span>
                {current.example && (
                  <>
                    <span className="card__label">{d.vocab.example}</span>
                    <span className="card__ex">{current.example}</span>
                  </>
                )}
              </span>
            )}
          </button>

          <div className="card__actions">
            <button className="btn btn--ghost card__no" onClick={() => review(false)}>
              <IconClose size={15} />{d.vocab.dont}
            </button>
            <button className="btn btn--ghost" onClick={() => setFlipped(v => !v)}>{d.vocab.flip}</button>
            <button className="btn btn--gold card__yes" onClick={() => review(true)}>
              <IconCheck size={15} />{d.vocab.know}
            </button>
          </div>

          {current.chapter && (
            <p className="card__src">
              <Link to={`/${lang}/curriculum#MBM-C${String(current.chapter).padStart(2, '0')}`}>
                {d.meta.chapter} {current.chapter}
              </Link>
            </p>
          )}
        </section>
      ) : (
        <section className="cards__done">
          <h2>{mode === 'due' ? d.vocab.done : d.vocab.empty}</h2>
          <p>{d.vocab.doneBody}</p>
          <div className="cards__doneActions">
            <button className="btn btn--gold" onClick={() => { setMode('all'); }}>{d.vocab.all}<IconArrow size={15} /></button>
            <Link className="btn btn--ghost" to={`/${lang}/glossary`}>{d.nav.glossary}</Link>
          </div>
        </section>
      )}

      <p className="cards__note">
        {lang === 'ar'
          ? 'البطاقات والتعريفات من معجم الكتاب نفسه؛ صناديق المراجعة (1، 2، 4، 8، 16 يومًا) من تنظيم المنصة.'
          : 'Les cartes et les définitions viennent du glossaire du livre ; les intervalles des boîtes (1, 2, 4, 8, 16 jours) sont une organisation de la plateforme.'}
      </p>
    </div>
  );
}
