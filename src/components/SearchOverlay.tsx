import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useGlossary, useSearchIndex } from '../lib/content';
import { searchAll } from '../lib/search';
import { IconSearch, IconClose, IconBook, IconArrow } from './Icons';
import './search.css';

export default function SearchOverlay({ onClose }: { onClose: () => void }) {
  const { d, lang, content } = useApp();
  const { glossary } = useGlossary();
  const { index, status: indexStatus } = useSearchIndex();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => { inputRef.current?.focus(); }, []);

  const results = useMemo(() => {
    if (!content || !glossary) return { lessons: [], chapters: [], terms: [] };
    return searchAll(q, content, glossary[lang] ?? [], lang, index);
  }, [q, content, glossary, index, lang]);

  const flat = useMemo(() => [...results.lessons, ...results.chapters, ...results.terms], [results]);

  useEffect(() => { setActive(0); }, [q]);

  const go = (to: string) => { navigate(to); onClose(); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.min(a + 1, flat.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && flat[active]) { e.preventDefault(); go(flat[active].to); }
  };

  return (
    <div className="srch" role="dialog" aria-modal="true" aria-label={d.search.global}>
      <div className="srch__scrim" onClick={onClose} />
      <div className="srch__panel" onKeyDown={onKey}>
        <div className="srch__field">
          <IconSearch size={19} />
          <input
            ref={inputRef} value={q} onChange={e => setQ(e.target.value)}
            placeholder={d.search.placeholder} aria-label={d.search.placeholder}
            type="search" autoComplete="off" spellCheck={false} />
          <button className="srch__close" onClick={onClose} aria-label={d.search.esc}>
            <IconClose size={17} />
          </button>
        </div>

        <div className="srch__body">
          {q.trim().length < 2 && (
            <p className="srch__hint">{d.search.hint} · <kbd>⌘</kbd> <kbd>K</kbd></p>
          )}
          {q.trim().length >= 2 && indexStatus !== 'ready' && (
            <p className="srch__hint">{lang === 'ar' ? 'جارٍ تحميل فهرس البحث…' : 'Chargement de l’index…'}</p>
          )}
          {q.trim().length >= 2 && indexStatus === 'ready' && flat.length === 0 && (
            <p className="srch__hint">{d.search.noResults}</p>
          )}

          {results.lessons.length > 0 && (
            <section className="srch__group">
              <h3 className="srch__groupTitle">{d.search.lessons}</h3>
              <ul>
                {results.lessons.map(h => {
                  const i = flat.indexOf(h);
                  return (
                    <li key={h.id}>
                      <button className={`srch__hit${i === active ? ' is-active' : ''}`}
                        onClick={() => go(h.to)} onMouseEnter={() => setActive(i)}>
                        <span className="srch__hitIcon"><IconBook size={15} /></span>
                        <span className="srch__hitMain">
                          <span className="srch__hitTitle">{h.title}</span>
                          {h.context && <span className="srch__hitCtx">{h.context}</span>}
                        </span>
                        <IconArrow size={15} className="srch__hitArrow" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {results.chapters.length > 0 && (
            <section className="srch__group">
              <h3 className="srch__groupTitle">{d.search.chapters}</h3>
              <ul>
                {results.chapters.map(h => {
                  const i = flat.indexOf(h);
                  return (
                    <li key={h.id}>
                      <button className={`srch__hit${i === active ? ' is-active' : ''}`}
                        onClick={() => go(h.to)} onMouseEnter={() => setActive(i)}>
                        <span className="srch__hitIcon"><IconBook size={15} /></span>
                        <span className="srch__hitMain"><span className="srch__hitTitle">{h.title}</span></span>
                        <IconArrow size={15} className="srch__hitArrow" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {results.terms.length > 0 && (
            <section className="srch__group">
              <h3 className="srch__groupTitle">{d.search.terms}</h3>
              <ul>
                {results.terms.map(h => {
                  const i = flat.indexOf(h);
                  return (
                    <li key={h.id}>
                      <button className={`srch__hit${i === active ? ' is-active' : ''}`}
                        onClick={() => go(h.to)} onMouseEnter={() => setActive(i)}>
                        <span className="srch__hitIcon mono">Aa</span>
                        <span className="srch__hitMain">
                          <span className="srch__hitTitle">{h.title}</span>
                          <span className="srch__hitCtx">{h.context}</span>
                        </span>
                        <IconArrow size={15} className="srch__hitArrow" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
