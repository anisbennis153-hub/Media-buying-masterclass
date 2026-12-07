import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import type { Chapter } from '../lib/types';
import { IconChevron, IconCheck, IconClock, IconSearch, IconClose, IconBook, IconSpeaker } from './Icons';
import './curriculum.css';

const KIND_TAG: Record<string, 'reading' | 'application' | 'assessment'> = {
  reading: 'reading', application: 'application', assessment: 'assessment',
};

const norm = (s: string) => s.toLowerCase()
  .replace(/[\u064B-\u0652]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[’']/g, "'");

export default function CurriculumExplorer({ compact = false }: { compact?: boolean }) {
  const { lang, d, content } = useApp();
  const { progress } = useProgress();
  const [query, setQuery] = useState('');
  const [openParts, setOpenParts] = useState<Record<string, boolean>>({});
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>({});

  const ed = content?.[lang];
  const q = norm(query.trim());

  const filtered = useMemo(() => {
    if (!ed) return [] as { part: { id: string; number: number; title: string }; chapters: Chapter[] }[];
    const parts = [...ed.parts].sort((a, b) => a.number - b.number);
    return parts.map(part => {
      const chapters = ed.chapters.filter(c => c.partId === part.id);
      if (!q) return { part, chapters: compact ? chapters.slice(0, 99) : chapters };
      const matched = chapters
        .map(c => {
          if (norm(c.title).includes(q)) return c;
          const lessons = c.lessons.filter(l => norm(l.title).includes(q));
          if (lessons.length) return { ...c, lessons };
          return null;
        })
        .filter(Boolean) as Chapter[];
      return { part, chapters: matched };
    }).filter(g => g.chapters.length > 0);
  }, [ed, q, compact]);

  const totalLessons = ed ? ed.chapters.reduce((s, c) => s + c.lessons.length, 0) : 0;
  const done = Object.keys(progress).length;

  const togglePart = (id: string) => setOpenParts(p => ({ ...p, [id]: !p[id] }));
  const toggleChapter = (id: string) => setOpenChapters(p => ({ ...p, [id]: !p[id] }));
  const isPartOpen = (id: string) => (q ? true : openParts[id] ?? false);
  const isChapterOpen = (id: string) => (q ? true : openChapters[id] ?? false);

  const expandAll = () => {
    if (!ed) return;
    const parts: Record<string, boolean> = {};
    const chapters: Record<string, boolean> = {};
    ed.parts.forEach(p => { parts[p.id] = true; });
    ed.chapters.forEach(c => { chapters[c.id] = true; });
    setOpenParts(parts); setOpenChapters(chapters);
  };
  const collapseAll = () => { setOpenParts({}); setOpenChapters({}); };

  return (
    <div className={`cex${compact ? ' cex--compact' : ''}`}>
      <div className="cex__bar">
        <div className="cex__search">
          <IconSearch size={17} />
          <input value={query} onChange={e => setQuery(e.target.value)}
            placeholder={d.curriculum.search} aria-label={d.curriculum.search}
            type="search" />
          {query && (
            <button onClick={() => setQuery('')} aria-label={d.curriculum.clearSearch}
              className="cex__clear"><IconClose size={15} /></button>
          )}
        </div>
        <div className="cex__tools">
          {!compact && (
            <>
              <button className="btn btn--quiet btn--sm" onClick={expandAll}>{d.curriculum.expandAll}</button>
              <button className="btn btn--quiet btn--sm" onClick={collapseAll}>{d.curriculum.collapseAll}</button>
            </>
          )}
          <span className="cex__count tag num">
            {done} / {formatNumber(totalLessons, lang)} {d.curriculum.lessons}
          </span>
        </div>
      </div>

      {filtered.length === 0 && (
        <p className="cex__empty">{d.curriculum.noResults}</p>
      )}

      <div className="cex__tree">
        {filtered.map(({ part, chapters }) => (
          <section key={part.id} className="cex__part" id={part.id}>
            <button className="cex__partHead" onClick={() => togglePart(part.id)}
              aria-expanded={isPartOpen(part.id)} aria-controls={`part-${part.id}`}>
              <span className="cex__partNum mono">
                {d.curriculum.part} {part.number}
              </span>
              <span className="cex__partTitle">{part.title}</span>
              <span className="cex__partMeta num">{chapters.length}</span>
              <IconChevron size={17}
                className={`cex__chev${isPartOpen(part.id) ? ' is-open' : ''}`} />
            </button>

            {isPartOpen(part.id) && (
              <div className="cex__chapters" id={`part-${part.id}`}>
                {chapters.map(ch => {
                  const chDone = ch.lessons.filter(l => progress[l.id]).length;
                  return (
                    <article key={ch.id} className="cex__chapter" id={ch.id}>
                      <button className="cex__chHead" onClick={() => toggleChapter(ch.id)}
                        aria-expanded={isChapterOpen(ch.id)} aria-controls={`ch-${ch.id}`}>
                        <span className="cex__chNum num">{String(ch.number).padStart(2, '0')}</span>
                        <span className="cex__chBody">
                          <span className="cex__chTitle">{ch.title}</span>
                          <span className="cex__chMeta">
                            <span className="num">{ch.lessons.length} {d.curriculum.lessons}</span>
                            {ch.level && ch.level !== 'annex' && (
                              <>
                                <span className="cex__dot" />
                                <span className={`cex__lvl cex__lvl--${ch.level}`}>
                                  {ch.level === 'beginner' ? 'L1' : ch.level === 'intermediate' ? 'L2' : 'L3'}
                                </span>
                              </>
                            )}
                            <span className="cex__dot" />
                            <span className="num"><IconClock size={12} />{ch.minutes} {d.curriculum.minutes}</span>
                            {chDone > 0 && (
                              <>
                                <span className="cex__dot" />
                                <span className="cex__chDone tag tag--ok num">
                                  <IconCheck size={11} />{chDone}/{ch.lessons.length}
                                </span>
                              </>
                            )}
                          </span>
                        </span>
                        <IconChevron size={16}
                          className={`cex__chev${isChapterOpen(ch.id) ? ' is-open' : ''}`} />
                      </button>

                      <div className="cex__chAudio">
                        <Link className="cex__listen" to={`/${lang}/listen/${ch.id}`}>
                          <IconSpeaker size={13} />{d.listen.book}
                        </Link>
                      </div>

                      {isChapterOpen(ch.id) && (
                        <ul className="cex__lessons" id={`ch-${ch.id}`}>
                          {ch.lessons.map(l => {
                            const isDone = Boolean(progress[l.id]);
                            return (
                              <li key={l.id}>
                                <Link className="cex__lesson" to={`/${lang}/lesson/${l.id}`}>
                                  <span className={`cex__state${isDone ? ' is-done' : ''}`}
                                    aria-hidden="true">
                                    {isDone ? <IconCheck size={11} /> : <IconBook size={12} />}
                                  </span>
                                  <span className="cex__lessonTitle">{l.title}</span>
                                  <span className={`cex__kind cex__kind--${KIND_TAG[l.kind] ?? 'reading'}`}>
                                    {l.kind === 'assessment'
                                      ? (lang === 'ar' ? 'اختبار' : 'Quiz')
                                      : l.kind === 'application'
                                        ? (lang === 'ar' ? 'تطبيق' : 'Pratique')
                                        : (lang === 'ar' ? 'قراءة' : 'Lecture')}
                                  </span>
                                  <span className="cex__lessonMin num">{l.minutes}′</span>
                                  <span className="sr-only">
                                    {isDone ? (lang === 'ar' ? 'مكتمل' : 'terminée') : ''}
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
