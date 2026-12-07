import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useGlossary, useTermIndex } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { norm } from '../lib/search';
import { IconSearch, IconClose, IconArrow, IconBook, IconCards, IconGlobe } from '../components/Icons';
import './glossary.css';

const AZ_AR = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('');
const AZ_LAT = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export default function Glossary() {
  const { lang, d, content } = useApp();
  const { glossary, status } = useGlossary();
  const { data: termIndex } = useTermIndex();
  const [q, setQ] = useState('');
  const [letter, setLetter] = useState<string>('');
  const [open, setOpen] = useState<string | null>(null);

  const terms = glossary?.[lang] ?? [];
  const alphabet = lang === 'ar' ? AZ_AR : AZ_LAT;

  const letters = useMemo(() => {
    const set = new Set<string>();
    terms.forEach(t => {
      const first = (lang === 'ar' ? t.local : t.en).trim().charAt(0).toUpperCase();
      if (first) set.add(first);
    });
    return alphabet.filter(l => set.has(l) || set.has(norm(l).toUpperCase()));
  }, [terms, alphabet, lang]);

  const filtered = useMemo(() => {
    const nq = norm(q.trim());
    return terms.filter(t => {
      const localFirst = (lang === 'ar' ? t.local : t.en).trim().charAt(0).toUpperCase();
      if (letter && localFirst !== letter && norm(localFirst) !== norm(letter)) return false;
      if (!nq) return true;
      return norm(t.en).includes(nq) || norm(t.local).includes(nq) ||
        norm(t.def).includes(nq) || norm(t.example).includes(nq);
    });
  }, [terms, q, letter, lang]);

  const chapterTitle = (chapterRef: string) => {
    const num = (chapterRef.match(/\d+/) ?? [])[0];
    const ch = content?.[lang].chapters.find(c => String(c.number) === String(Number(num)));
    return ch?.title ?? (num ? `${d.meta.chapter} ${num}` : chapterRef);
  };

  return (
    <div className="page shell">
      <header className="pageHead">
        <div className="crumbs">
          <Link to={`/${lang}`}>{d.nav.home}</Link>
          <span className="crumbs__sep">/</span>
          <span>{d.nav.glossary}</span>
        </div>
        <h1 className="pageHead__title">{d.glossary.title}</h1>
        <p className="pageHead__lead">{d.glossary.lead}</p>
      </header>

      <div className="glossBar">
        <div className="cex__search glossSearch">
          <IconSearch size={17} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={d.glossary.search}
            aria-label={d.glossary.search} type="search" />
          {q && (
            <button className="cex__clear" onClick={() => setQ('')} aria-label={d.curriculum.clearSearch}>
              <IconClose size={15} />
            </button>
          )}
        </div>
        <span className="tag num">
          {formatNumber(filtered.length, lang)} {d.glossary.count}
        </span>
      </div>

      <nav className="az" aria-label={d.glossary.az}>
        <button className={`az__b${letter === '' ? ' is-on' : ''}`} onClick={() => setLetter('')}>
          {d.glossaryUi.filterAll}
        </button>
        {letters.map(l => (
          <button key={l} className={`az__b${letter === l ? ' is-on' : ''}`} onClick={() => setLetter(l)}>
            {l}
          </button>
        ))}
      </nav>

      {status === 'loading' && <p className="dashPanel__empty">{d.common.loading}</p>}
      {status === 'error' && <div className="errBox"><p>{d.common.error}</p></div>}

      {filtered.length === 0 && status === 'ready' && (
        <div className="errBox"><p>{d.glossary.noResults}</p></div>
      )}

      <ul className="glossList">
        {filtered.map(t => {
          const id = `${t.n}-${t.en}`;
          const isOpen = open === id;
          return (
            <li key={id} className={`glossItem${isOpen ? ' is-open' : ''}`}>
              <button className="glossItem__head" onClick={() => setOpen(isOpen ? null : id)}
                aria-expanded={isOpen}>
                <span className="glossItem__n num">{t.n}</span>
                <span className="glossItem__body">
                  <span className="glossItem__en" lang="en">{t.en}</span>
                  <span className="glossItem__local">{t.local}</span>
                </span>
                <span className="glossItem__ch num">{d.glossaryUi.fromChapter} {t.chapter}</span>
                <IconArrow size={15} className="glossItem__chev" />
              </button>
              {isOpen && (
                <div className="glossItem__panel">
                  <p className="glossItem__def">{t.def}</p>
                  {t.example && (
                    <>
                      <p className="glossItem__label">{d.glossary.example}</p>
                      <p className="glossItem__ex">{t.example}</p>
                    </>
                  )}
                  <p className="glossItem__meta">
                    <IconBook size={13} />
                    <span>{chapterTitle(t.chapter)}</span>
                    <span>·</span>
                    <span>{d.glossaryUi.sharedNote}</span>
                  </p>

                  {/* where the book actually uses the term — from the full-text index */}
                  {(() => {
                    const idx = termIndex?.[lang]?.[t.n];
                    if (!idx || !idx.chapters.length) return null;
                    return (
                      <div className="glossItem__cross">
                        <p className="glossItem__label"><IconGlobe size={12} />{d.vocab.usedIn}</p>
                        <div className="glossItem__chips">
                          {idx.chapters.slice(0, 8).map(c => (
                            <Link key={c.number} className="chip chip--sm"
                              to={`/${lang}/curriculum#MBM-C${String(c.number).padStart(2, '0')}`}>
                              {d.meta.chapter} {c.number}
                              <span className="num">{formatNumber(c.hits, lang)}</span>
                            </Link>
                          ))}
                        </div>
                        {idx.lessons.length > 0 && (
                          <ul className="glossItem__lessons">
                            {idx.lessons.slice(0, 3).map(l => (
                              <li key={l.lessonId}>
                                <Link to={`/${lang}/lesson/${l.lessonId}`}>{l.title}</Link>
                                <span className="num">{formatNumber(l.hits, lang)}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <footer className="pageFoot">
        <span className="num" style={{ fontSize: 12, color: 'var(--text-faint)' }}>
          {formatNumber(terms.length, lang)} {d.glossary.count}
        </span>
        <Link className="btn btn--ghost btn--sm" to={`/${lang}/flashcards`}>
          <IconCards size={15} />{d.vocab.start}
        </Link>
        <Link className="btn btn--ghost btn--sm" to={`/${lang}/quiz`}>{d.nav.quiz}<IconArrow size={15} /></Link>
      </footer>
    </div>
  );
}
