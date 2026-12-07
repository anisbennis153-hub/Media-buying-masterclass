import { Link } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { useGlossary, useQuizzes, flatLessons } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import CurriculumExplorer from '../components/CurriculumExplorer';
import EditorialBlock from '../components/EditorialBlock';
import { useEditorial } from '../lib/editorial-context';
import {
  IconArrow, IconBook, IconChart, IconCheck, IconClock, IconGlobe,
  IconGrid, IconList, IconTarget,
} from '../components/Icons';
import './home.css';

export default function Home() {
  const { lang, d, content, contentStatus } = useApp();
  const { editorial: edt } = useEditorial();
  const { glossary } = useGlossary();
  const { quizzes } = useQuizzes();
  const { pct, doneCount, total, bookmarks } = useProgress();

  if (contentStatus === 'error') {
    return (
      <div className="shell homeError">
        <h1>{d.common.error}</h1>
        <button className="btn" onClick={() => location.reload()}>{d.common.retry}</button>
      </div>
    );
  }

  const ed = content?.[lang];
  const chapters = ed?.chapters.length ?? 32;
  const lessons = ed ? ed.chapters.reduce((s, c) => s + c.lessons.length, 0) : 311;
  const figures = ed ? new Set(ed.chapters.flatMap(c => c.figures ?? [])).size : 22;
  const questions = quizzes?.[lang]?.reduce((s, c) => s + c.questions.length, 0) ?? 96;
  const terms = glossary?.[lang]?.length ?? 149;
  const minutes = ed ? Math.round(ed.chapters.reduce((s, c) => s + c.minutes, 0) / 60) : 60;

  // level bands are the ones printed on each chapter card in the book
  const bands = (ed?.levels ?? [
    { key: 'beginner', from: 1, to: 9, weeks: [1, 4] },
    { key: 'intermediate', from: 10, to: 20, weeks: [5, 8] },
    { key: 'advanced', from: 21, to: 28, weeks: [9, 12] },
  ]) as { key: 'beginner' | 'intermediate' | 'advanced'; from: number; to: number; weeks: [number, number] }[];
  const levels = bands.map(b => ({
    ...b,
    chapters: ed ? ed.chapters.filter(c => c.number >= b.from && c.number <= b.to) : [],
    lessons: ed
      ? ed.chapters.filter(c => c.number >= b.from && c.number <= b.to)
          .reduce((n, c) => n + c.lessons.length, 0)
      : 0,
  }));

  const experience = [
    { icon: <IconBook size={19} />, ...d.experience.reading },
    { icon: <IconChart size={19} />, ...d.experience.visuals },
    { icon: <IconTarget size={19} />, ...d.experience.practice },
    { icon: <IconCheck size={19} />, ...d.experience.quiz },
    { icon: <IconGrid size={19} />, ...d.experience.progress },
    { icon: <IconGlobe size={19} />, ...d.experience.bilingual },
  ];

  const reasons = [d.why.one, d.why.two, d.why.three, d.why.four];

  const firstLesson = ed ? flatLessons(content!, lang)[0] : null;

  return (
    <div className="home">
      {/* ---------------- hero ---------------- */}
      {edt.settings.announcementOn && (edt.settings.announcement[lang] || edt.settings.announcement.fr) && (
        <p className="homeAnnounce" role="status">
          {edt.settings.announcement[lang] || edt.settings.announcement.fr}
        </p>
      )}

      <section className="hero">
        <div className="hero__bg" aria-hidden="true">
          <div className="hero__mesh" />
          <svg className="hero__chart" viewBox="0 0 520 320" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="heroFill" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="var(--gold-400)" stopOpacity="0" />
                <stop offset="100%" stopColor="var(--gold-400)" stopOpacity=".26" />
              </linearGradient>
            </defs>
            <g stroke="var(--stone-300)" strokeOpacity=".45" strokeWidth="1">
              <path d="M20 60H500M20 120H500M20 180H500M20 240H500M20 300H500" />
            </g>
            <path d="M20 268 90 236 160 246 230 196 300 170 370 128 440 96 500 66"
              stroke="var(--gold-500)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 268 90 236 160 246 230 196 300 170 370 128 440 96 500 66V300H20Z"
              fill="url(#heroFill)" />
            <g fill="var(--gold-500)">
              <circle cx="90" cy="236" r="3.4" /><circle cx="230" cy="196" r="3.4" />
              <circle cx="370" cy="128" r="3.4" /><circle cx="500" cy="66" r="4.2" />
            </g>
            <g stroke="var(--stone-400)" strokeWidth="1.4" strokeOpacity=".6">
              <path d="M300 300V170M370 300V128" strokeDasharray="3 4" />
            </g>
          </svg>
          <div className="hero__bars" aria-hidden="true">
            {[38, 54, 46, 72, 61, 88, 79, 96].map((h, i) => (
              <span key={i} style={{ height: `${h}%`, animationDelay: `${i * 70}ms` }} />
            ))}
          </div>
        </div>

        <div className="shell hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">{d.hero.eyebrow}</p>
            <h1 className="hero__title">{d.hero.title}</h1>
            <p className="hero__sub">{d.hero.sub}</p>

            <div className="hero__cta">
              <Link className="btn btn--gold" to={firstLesson ? `/${lang}/lesson/${firstLesson.lesson.id}` : `/${lang}/curriculum`}>
                {d.cta.start}<IconArrow size={17} />
              </Link>
              <Link className="btn btn--ghost" to={`/${lang}/parcours`}>{d.cta.parcours}</Link>
              <Link className="hero__link" to={`/${lang}/curriculum`}>{d.cta.explore}<IconArrow size={15} /></Link>
            </div>

            <dl className="hero__stats">
              {[
                { n: chapters, l: d.stats.chapters },
                { n: lessons, l: d.stats.lessons },
                { n: figures, l: d.stats.figures },
                { n: questions, l: d.stats.questions },
                { n: terms, l: d.stats.terms },
              ].map(s => (
                <div key={s.l} className="hero__stat">
                  <dt className="num">{formatNumber(s.n, lang)}</dt>
                  <dd>{s.l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <aside className="hero__panel" aria-hidden="false">
            <div className="heroPanel">
              <header className="heroPanel__head">
                <span className="heroPanel__dot" />
                <span className="heroPanel__label">Meta Ads · Google Ads</span>
              </header>
              <div className="heroPanel__body">
                <div className="heroPanel__row">
                  <span>ROAS</span>
                  <strong className="num">4.8×</strong>
                </div>
                <div className="heroPanel__meter">
                  <span style={{ width: '78%' }} />
                </div>
                <div className="heroPanel__row">
                  <span>CPA</span>
                  <strong className="num">38 DH</strong>
                </div>
                <div className="heroPanel__meter">
                  <span style={{ width: '54%' }} />
                </div>
                <div className="heroPanel__row">
                  <span>CTR</span>
                  <strong className="num">2.4%</strong>
                </div>
                <div className="heroPanel__meter">
                  <span style={{ width: '64%' }} />
                </div>
                <div className="heroPanel__divider" />
                <div className="heroPanel__mini">
                  {[44, 62, 51, 78, 70, 92, 84].map((h, i) => (
                    <span key={i} style={{ height: `${h}%` }} />
                  ))}
                </div>
                <p className="heroPanel__note">
                  {lang === 'ar'
                    ? 'مؤشرات تُقرأ داخل الدرس لا على لافتة إعلانية.'
                    : 'Des indicateurs lus dans la leçon, pas sur une bannière.'}
                </p>
              </div>
            </div>
            <p className="hero__panelCaption">
              {lang === 'ar' ? 'نموذج توضيحي للمؤشرات التي يتعامل معها المشتري' : 'Aperçu des indicateurs manipulés par l’acheteur média'}
            </p>
          </aside>
        </div>
      </section>

      <div className="shell"><EditorialBlock target="home" /></div>
      

      {/* ---------------- learning path ---------------- */}
      <section className="section section--paper">
        <div className="shell">
          <header className="sectionHead">
            <p className="eyebrow">{d.sections.programTitle}</p>
            <h2 className="sectionHead__title">{d.sections.programTitle}</h2>
            <p className="sectionHead__sub">{d.sections.programSub}</p>
          </header>

          <div className="ladder">
            {levels.map((lv, i) => {
              const first = lv.chapters[0];
              const partsCovered = ed
                ? [...new Set(lv.chapters.map(c => c.partNo))].sort()
                : [];
              return (
                <article key={lv.key} className="ladder__step">
                  <div className="ladder__num num">0{i + 1}</div>
                  <div className="ladder__body">
                    <h3 className="ladder__title">{d.level[lv.key]}</h3>
                    <p className="ladder__weeks">
                      <IconClock size={14} />
                      {d.lvlWeeks} {lv.weeks[0]}–{lv.weeks[1]}
                      <span className="ladder__count">
                        · {formatNumber(lv.chapters.length, lang)} {d.stats.chapters}
                      </span>
                    </p>
                    <p className="ladder__part">
                      {lang === 'ar'
                        ? `الفصول ${formatNumber(lv.from, lang)}–${formatNumber(lv.to, lang)} · ${formatNumber(lv.lessons, lang)} دروس`
                        : `Chapitres ${lv.from}–${lv.to} · ${lv.lessons} leçons`}
                    </p>
                    {partsCovered.length > 0 && first && (
                      <Link className="ladder__link" to={`/${lang}/curriculum#${first.id}`}>
                        {lang === 'ar'
                          ? `الجزء ${partsCovered.join('، ')}`
                          : `Partie ${partsCovered.join(', ')}`}
                        <IconArrow size={13} />
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------- curriculum explorer ---------------- */}
      <section className="section">
        <div className="shell">
          <header className="sectionHead">
            <p className="eyebrow">{d.sections.curriculumTitle}</p>
            <h2 className="sectionHead__title">{d.sections.curriculumTitle}</h2>
            <p className="sectionHead__sub">{d.sections.curriculumSub}</p>
          </header>
          <CurriculumExplorer compact />
        </div>
      </section>

      {/* ---------------- experience ---------------- */}
      <section className="section section--ink">
        <div className="shell">
          <header className="sectionHead sectionHead--ink">
            <p className="eyebrow">{d.sections.experienceTitle}</p>
            <h2 className="sectionHead__title">{d.sections.experienceTitle}</h2>
            <p className="sectionHead__sub">{d.sections.experienceSub}</p>
          </header>
          <div className="expGrid">
            {experience.map(x => (
              <div key={x.t} className="expCard">
                <span className="expCard__icon">{x.icon}</span>
                <h3>{x.t}</h3>
                <p>{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------- why ---------------- */}
      <section className="section section--paper">
        <div className="shell whyWrap">
          <div className="whyIntro">
            <p className="eyebrow">{d.sections.whyTitle}</p>
            <h2>{d.sections.whyTitle}</h2>
            <p className="whyIntro__sub">{d.sections.whySub}</p>
            <div className="whyIntro__meta">
              <span className="num">{formatNumber(minutes, lang)}</span>
              <span>{d.curriculum.minutes}</span>
            </div>
          </div>
          <ul className="whyList">
            {reasons.map((r, i) => (
              <li key={r.t}>
                <span className="whyList__n mono">0{i + 1}</span>
                <div>
                  <h3>{r.t}</h3>
                  <p>{r.d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- resume / start ---------------- */}
      <section className="section finalCta">
        <div className="shell finalCta__inner">
          <div>
            <h2>{doneCount > 0 ? d.dashboard.resume : d.sections.finalTitle}</h2>
            <p>{doneCount > 0 ? `${pct}% · ${doneCount}/${total}` : d.sections.finalSub}</p>
          </div>
          <div className="finalCta__actions">
            <Link className="btn btn--gold" to={`/${lang}/dashboard`}>
              {doneCount > 0 ? d.cta.resume : d.cta.start}<IconArrow size={17} />
            </Link>
            <Link className="btn btn--ghost" to={`/${lang}/glossary`}>
              <IconList size={16} />{d.nav.glossary}
            </Link>
            {bookmarks.length > 0 && (
              <Link className="btn btn--quiet" to={`/${lang}/dashboard`}>
                {d.dashboard.bookmarks} · {bookmarks.length}
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
