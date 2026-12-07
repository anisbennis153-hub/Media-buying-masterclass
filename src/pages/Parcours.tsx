import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { useLearning } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { store } from '../lib/storage';
import {
  IconArrow, IconBook, IconCheck, IconClock, IconGlobe, IconTarget, IconChart, IconNote, IconList,
} from '../components/Icons';
import './parcours.css';



export default function Parcours() {
  const { lang, d, content } = useApp();
  const { learning, status } = useLearning();
  const { doneCount } = useProgress();
  const loc = useLocation();
  const [openWeek, setOpenWeek] = useState<number | null>(null);

  const ed = content?.[lang];
  const byId = useMemo(
    () => Object.fromEntries((ed?.chapters ?? []).map(c => [c.id, c])),
    [ed]);
  const weeks = learning?.weeks[lang] ?? [];
  const levels = learning?.levels[lang] ?? [];

  const doneWeeks = useMemo(() => {
    const prog = store.getProgress(lang);
    const out = new Set<number>();
    if (!ed) return out;
    for (const w of weeks) {
      const ls = w.chapters.flatMap(n => byId[`MBM-C${String(n).padStart(2, '0')}`]?.lessons ?? []);
      if (ls.length && ls.every(l => prog[l.id])) out.add(w.n);
    }
    return out;
  }, [weeks, ed, doneCount, byId]);

  const currentWeek = weeks.find(w => !doneWeeks.has(w.n))?.n ?? weeks.length;

  useEffect(() => {
    const hash = loc.hash.replace('#semaine-', '');
    if (hash) {
      setOpenWeek(Number(hash));
      requestAnimationFrame(() => {
        document.getElementById(`semaine-${hash}`)?.scrollIntoView({ block: 'start' });
      });
    }
  }, [loc.hash]);

  if (status === 'loading') return <div className="shell parcours"><p className="mol">{d.common.loading}</p></div>;
  if (status === 'error' || !weeks.length)
    return <div className="shell parcours"><h1>{d.parcours.title}</h1><p className="mol">{d.common.error}</p></div>;

  const totalMinutes = weeks.reduce((s, w) =>
    s + w.chapters.reduce((n, c) => n + (byId[`MBM-C${String(c).padStart(2, '0')}`]?.minutes ?? 0), 0), 0);

  return (
    <div className="shell parcours">
      <header className="parcours__head">
        <p className="eyebrow">{d.nav.curriculum}</p>
        <h1>{d.parcours.title}</h1>
        <p className="mol">{d.parcours.lead}</p>
        <ul className="parcours__facts">
          <li><strong className="num">{formatNumber(weeks.length, lang)}</strong> {d.parcours.weeks}</li>
          <li><strong className="num">{formatNumber(Math.round(totalMinutes / 60), lang)}</strong> h</li>
          <li><strong className="num">{formatNumber(doneWeeks.size, lang)}</strong> / {formatNumber(weeks.length, lang)} {d.parcours.done}</li>
        </ul>
        <p className="derived"><IconNote size={13} /> {d.parcours.derivedNote}</p>
      </header>

      {/* current week banner */}
      <section className="parcours__now">
        <div>
          <p className="eyebrow">{d.parcours.currentWeek}</p>
          <h2>
            {d.parcours.week} {formatNumber(currentWeek, lang)}
            <span className="parcours__nowSub"> — {d.parcours.currentWeekSub}</span>
          </h2>
          <p className="mol">{weeks[currentWeek - 1]?.text}</p>
        </div>
        <a className="btn btn--gold" href={`#semaine-${currentWeek}`}>
          {doneWeeks.size ? d.parcours.continueWeek : d.parcours.startWeek}<IconArrow size={15} />
        </a>
      </section>

      {learning?.bands.map(band => {
        const level = levels.find(l => l.key === band.key);
        const bandLabel = d.level[band.key as 'beginner' | 'intermediate' | 'advanced'];
        const bandWeeks = weeks.filter(w => w.n >= band.weeks[0] && w.n <= band.weeks[1]);
        return (
          <section className="parcours__band" key={band.key}>
            <header className="parcours__bandHead">
              <h2>{bandLabel}</h2>
              <p className="mol">
                {bandLabel}
                {' · '}{d.parcours.week} <bdi dir="ltr">{formatNumber(band.weeks[0], lang)}–{formatNumber(band.weeks[1], lang)}</bdi>
                {' · '}{d.parcours.chaptersRange} <bdi dir="ltr">{formatNumber(band.chapters[0], lang)}–{formatNumber(band.chapters[1], lang)}</bdi>
              </p>
            </header>

            <div className="parcours__weeks">
              {bandWeeks.map(w => {
                const isDone = doneWeeks.has(w.n);
                const isOpen = openWeek === w.n;
                const chapters = w.chapters
                  .map(n => byId[`MBM-C${String(n).padStart(2, '0')}`])
                  .filter(Boolean);
                const minutes = chapters.reduce((s, c) => s + c.minutes, 0);
                const lessons = chapters.reduce((s, c) => s + c.lessons.length, 0);

                return (
                  <article id={`semaine-${w.n}`} key={w.n}
                    className={`wcard${isDone ? ' is-done' : ''}${w.n === currentWeek ? ' is-now' : ''}`}>
                    <button className="wcard__head" onClick={() => setOpenWeek(isOpen ? null : w.n)}
                      aria-expanded={isOpen} aria-controls={`w-${w.n}`}>
                      <span className="wcard__n num">{formatNumber(w.n, lang)}</span>
                      <span className="wcard__title">
                        <strong>{d.parcours.week} {formatNumber(w.n, lang)}</strong>
                        <span className="wcard__meta">
                          <span><IconBook size={13} />{formatNumber(chapters.length, lang)} {d.parcours.chapterShort}</span>
                          <span><IconList size={13} />{formatNumber(lessons, lang)} {d.parcours.lessonShort}</span>
                          <span><IconClock size={13} />{formatNumber(minutes, lang)} {d.parcours.minutes}</span>
                          {w.glossary && <span><IconGlobe size={13} /><bdi dir="ltr">{formatNumber(w.glossary[0], lang)}–{formatNumber(w.glossary[1], lang)}</bdi></span>}
                          {w.projects.length > 0 && <span><IconTarget size={13} />PROJECT {w.projects.map(p => `0${p}`).join(' · ')}</span>}
                        </span>
                      </span>
                      {isDone && <span className="wcard__done" title={d.parcours.markedWeek}><IconCheck size={15} /></span>}
                    </button>

                    {isOpen && (
                      <div className="wcard__body" id={`w-${w.n}`}>
                        <p className="wcard__quote">{w.text}</p>

                        {chapters.length > 0 ? (
                          <>
                            <p className="wcard__label">{d.parcours.chaptersOfWeek}</p>
                            <ul className="wcard__chapters">
                              {chapters.map(c => (
                                <li key={c.id}>
                                  <Link to={`/${lang}/lesson/${c.lessons[0]?.id ?? ''}`}>
                                    <span className="wcard__chNum num">{formatNumber(c.number, lang)}</span>
                                    <span className="wcard__chTitle">{c.title}</span>
                                    <span className="wcard__chMeta num">{formatNumber(c.minutes, lang)} {d.parcours.minutes}</span>
                                    <IconArrow size={13} />
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <p className="wcard__none">{d.parcours.noChapters}</p>
                        )}

                        <div className="wcard__tags">
                          {w.glossary && (
                            <Link className="tag" to={`/${lang}/glossary`}>
                              <IconGlobe size={13} />
                              {d.parcours.glossaryRange} <bdi dir="ltr">{formatNumber(w.glossary[0], lang)}–{formatNumber(w.glossary[1], lang)}</bdi>
                            </Link>
                          )}
                          {w.workshops.length > 0 && (
                            <span className="tag"><IconList size={13} />{d.parcours.workshops} {w.workshops.map(n => formatNumber(n, lang)).join(', ')}</span>
                          )}
                          {w.projects.length > 0 && (
                            <span className="tag"><IconTarget size={13} />{d.parcours.projects} {w.projects.map(p => `0${p}`).join(', ')}</span>
                          )}
                          {w.finalExam && <span className="tag tag--accent"><IconCheck size={13} />{d.parcours.finalExam}</span>}
                          {w.certification && <span className="tag tag--accent"><IconChart size={13} />{d.parcours.certification}</span>}
                          <button className={`tag tag--btn${isDone ? ' is-on' : ''}`}
                            onClick={() => {
                              store.setWeekDone?.(lang, w.n, !isDone);
                              location.reload();
                            }}>
                            <IconCheck size={13} />{isDone ? d.parcours.markedWeek : d.parcours.markWeek}
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {level && (
              <div className="parcours__level">
                {level.skills.length > 0 && (
                  <div className="parcours__skills">
                    <p className="parcours__label">{d.parcours.skills}</p>
                    <ul>
                      {level.skills.map((s, i) => (
                        <li key={i}><span className="num">{formatNumber(i + 1, lang)}</span>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {level.gate && (
                  <div className="parcours__gate">
                    <p className="parcours__label"><IconCheck size={13} /> {d.parcours.gate}</p>
                    <p>{level.gate}</p>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}

      <p className="derived derived--foot"><IconNote size={13} /> {d.parcours.derivedNote}</p>
    </div>
  );
}
