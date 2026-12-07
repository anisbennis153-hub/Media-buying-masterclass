import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import { flatLessons, lessonById } from '../lib/content';
import { store } from '../lib/storage';
import { IconArrow, IconBookmark, IconCheck, IconClock, IconNote, IconChart, IconTarget,
  IconDownload, IconUpload } from '../components/Icons';
import './dashboard.css';

export default function Dashboard() {
  const [transferMsg, setTransferMsg] = useState('');
  const [transferErr, setTransferErr] = useState(false);

  const exportProgress = () => {
    const blob = new Blob([store.exportAll()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `media-buying-masterclass-progression-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setTransferErr(false);
    setTransferMsg(d.projects.exportDone);
  };

  const importProgress = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const n = store.importAll(await file.text());
      setTransferErr(false);
      setTransferMsg(`${d.projects.imported} (${n})`);
      window.setTimeout(() => location.reload(), 900);
    } catch {
      setTransferErr(true);
      setTransferMsg(d.projects.importError);
    }
  };

  const { lang, d, content, setLang } = useApp();
  const { progress, bookmarks, notes, total, doneCount, pct } = useProgress();
  const [quizResults, setQuizResults] = useState(() => store.getQuizResults(lang));
  const [tick, setTick] = useState(0);
  const other = lang === 'ar' ? 'fr' : 'ar';

  const ed = content?.[lang];
  const all = useMemo(() => (content ? flatLessons(content, lang) : []), [content, lang]);
  const last = useMemo(() => store.getLast(lang), [lang, tick]);
  const otherPct = useMemo(() => {
    const p = store.getProgress(other);
    const t = content ? content[other].chapters.reduce((s, c) => s + c.lessons.length, 0) : 0;
    return t ? Math.round((Object.keys(p).length / t) * 100) : 0;
  }, [content, other, tick]);

  if (!content || !ed) {
    return <div className="page shell"><div className="errBox"><p>{d.common.loading}</p></div></div>;
  }

  const doneLessons = all.filter(x => progress[x.lesson.id]);
  const minutes = doneLessons.reduce((s, x) => s + x.lesson.minutes, 0);
  const recent = Object.entries(progress)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([id]) => lessonById(content, lang, id))
    .filter(Boolean) as { chapter: typeof ed.chapters[0]; lesson: typeof all[0]['lesson'] }[];

  const resumeLesson = last ? lessonById(content, lang, last.lessonId) : null;
  const resumeTarget = resumeLesson ?? all[0];
  const resumeChapter = resumeTarget
    ? ed.chapters.find(c => c.lessons.some(l => l.id === resumeTarget.lesson.id))
    : null;

  const bookmarkLessons = bookmarks
    .map(id => lessonById(content, lang, id))
    .filter(Boolean) as NonNullable<ReturnType<typeof lessonById>>[];
  const noteEntries = Object.entries(notes)
    .map(([id, text]) => ({ found: lessonById(content, lang, id), text }))
    .filter(x => x.found) as { found: NonNullable<ReturnType<typeof lessonById>>; text: string }[];

  const chapterRows = ed.chapters.map(c => {
    const done = c.lessons.filter(l => progress[l.id]).length;
    return { ...c, done, pctChapter: c.lessons.length ? Math.round((done / c.lessons.length) * 100) : 0 };
  });
  const startedChapters = chapterRows.filter(c => c.done > 0);

  const quizList = Object.entries(quizResults);

  const reset = () => {
    if (!window.confirm(d.dashboard.resetConfirm)) return;
    store.reset(lang);
    setQuizResults({});
    setTick(t => t + 1);
    location.reload();
  };

  return (
    <div className="page shell">
      <header className="pageHead dashHead">
        <div className="crumbs">
          <Link to={`/${lang}`}>{d.nav.home}</Link>
          <span className="crumbs__sep">/</span>
          <span>{d.dashboard.title}</span>
        </div>
        <h1 className="pageHead__title">
          {doneCount > 0 ? d.dashboard.welcome : d.dashboard.welcomeNew}
        </h1>
        <p className="pageHead__lead">
          {lang === 'ar'
            ? 'كل ما أنجزته في هذه اللغة محفوظ في هذا المتصفح، منفصلًا عن النسخة الأخرى.'
            : 'Tout ce que vous avez accompli dans cette langue est enregistré ici, séparément de l’autre édition.'}
        </p>
      </header>

      {/* ---------- KPI row ---------- */}
      <section className="kpis" aria-label={d.dashboard.overall}>
        <div className="kpi kpi--main">
          <p className="kpi__k">{d.dashboard.overall}</p>
          <p className="kpi__v num">{formatNumber(pct, lang)}<span>%</span></p>
          <span className="kpi__bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
          <p className="kpi__sub num">
            {formatNumber(doneCount, lang)} / {formatNumber(total, lang)} {d.meta.lesson}
          </p>
        </div>
        <div className="kpi">
          <span className="kpi__icon"><IconCheck size={16} /></span>
          <p className="kpi__k">{d.dashboard.completed}</p>
          <p className="kpi__v num">{formatNumber(doneCount, lang)}</p>
        </div>
        <div className="kpi">
          <span className="kpi__icon"><IconClock size={16} /></span>
          <p className="kpi__k">{d.meta.readingTime}</p>
          <p className="kpi__v num">{formatNumber(minutes, lang)}<span>{d.curriculum.minutes}</span></p>
        </div>
        <div className="kpi">
          <span className="kpi__icon"><IconBookmark size={16} /></span>
          <p className="kpi__k">{d.dashboard.bookmarks}</p>
          <p className="kpi__v num">{formatNumber(bookmarks.length, lang)}</p>
        </div>
        <div className="kpi">
          <span className="kpi__icon"><IconNote size={16} /></span>
          <p className="kpi__k">{d.dashboard.notes}</p>
          <p className="kpi__v num">{formatNumber(noteEntries.length, lang)}</p>
        </div>
      </section>

      {/* ---------- resume ---------- */}
      <section className="resumeCard">
        <div className="resumeCard__body">
          <p className="eyebrow">{d.dashboard.resume}</p>
          {resumeTarget ? (
            <>
              <h2 className="resumeCard__title">{resumeTarget.lesson.title}</h2>
              <p className="resumeCard__meta num">
                {resumeChapter?.title} · {resumeTarget.lesson.minutes} {d.curriculum.minutes}
              </p>
            </>
          ) : (
            <p className="resumeCard__meta">{d.dashboard.resumeEmpty}</p>
          )}
        </div>
        {resumeTarget && (
          <Link className="btn btn--gold" to={`/${lang}/lesson/${resumeTarget.lesson.id}`}>
            {d.cta.resume}<IconArrow size={16} />
          </Link>
        )}
      </section>

      <div className="dashGrid">
        {/* ---------- by chapter ---------- */}
        <section className="dashPanel">
          <h2 className="dashPanel__title"><IconChart size={16} />{d.dashboard.byChapter}</h2>
          {startedChapters.length === 0 ? (
            <p className="dashPanel__empty">{d.dashboard.empty}</p>
          ) : (
            <ul className="chapProgress">
              {startedChapters.map(c => (
                <li key={c.id}>
                  <Link to={`/${lang}/lesson/${c.lessons[0].id}`} className="chapProgress__row">
                    <span className="chapProgress__n num">{String(c.number).padStart(2, '0')}</span>
                    <span className="chapProgress__body">
                      <span className="chapProgress__title">{c.title}</span>
                      <span className="chapProgress__bar" aria-hidden="true">
                        <span style={{ width: `${c.pctChapter}%` }} />
                      </span>
                    </span>
                    <span className="chapProgress__v num">{c.done}/{c.lessons.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ---------- recent ---------- */}
        <section className="dashPanel">
          <h2 className="dashPanel__title"><IconClock size={16} />{d.dashboard.recent}</h2>
          {recent.length === 0 ? (
            <p className="dashPanel__empty">{d.dashboard.empty}</p>
          ) : (
            <ul className="miniList">
              {recent.map(({ chapter, lesson }) => (
                <li key={lesson.id}>
                  <Link to={`/${lang}/lesson/${lesson.id}`}>
                    <span className="miniList__dot" aria-hidden="true" />
                    <span className="miniList__body">
                      <span className="miniList__title">{lesson.title}</span>
                      <span className="miniList__sub num">{chapter.title}</span>
                    </span>
                    <span className="miniList__min num">{lesson.minutes}′</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ---------- bookmarks ---------- */}
        <section className="dashPanel" id="bookmarks">
          <h2 className="dashPanel__title"><IconBookmark size={16} />{d.dashboard.bookmarks}</h2>
          {bookmarkLessons.length === 0 ? (
            <p className="dashPanel__empty">{d.dashboard.emptyBookmarks}</p>
          ) : (
            <ul className="miniList">
              {bookmarkLessons.map(({ chapter, lesson }) => (
                <li key={lesson.id}>
                  <Link to={`/${lang}/lesson/${lesson.id}`}>
                    <span className="miniList__dot miniList__dot--gold" aria-hidden="true" />
                    <span className="miniList__body">
                      <span className="miniList__title">{lesson.title}</span>
                      <span className="miniList__sub num">{chapter.title}</span>
                    </span>
                    <IconArrow size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ---------- notes ---------- */}
        <section className="dashPanel" id="notes">
          <h2 className="dashPanel__title"><IconNote size={16} />{d.dashboard.notes}</h2>
          {noteEntries.length === 0 ? (
            <p className="dashPanel__empty">{d.dashboard.emptyNotes}</p>
          ) : (
            <ul className="noteList">
              {noteEntries.map(({ found, text }) => (
                <li key={found.lesson.id}>
                  <Link to={`/${lang}/lesson/${found.lesson.id}`} className="noteList__head">
                    {found.lesson.title}
                  </Link>
                  <p className="noteList__text">{text.length > 220 ? `${text.slice(0, 220)}…` : text}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ---------- quizzes ---------- */}
        <section className="dashPanel dashPanel--wide">
          <h2 className="dashPanel__title"><IconTarget size={16} />{d.dashboard.quizzes}</h2>
          {quizList.length === 0 ? (
            <p className="dashPanel__empty">{d.dashboard.emptyQuizzes}</p>
          ) : (
            <ul className="quizResults">
              {quizList.map(([chapterId, r]) => {
                const ch = ed.chapters.find(c => c.id === `MBM-${chapterId}`);
                return (
                  <li key={chapterId}>
                    <span className="quizResults__ch">{ch?.title ?? chapterId}</span>
                    <span className="quizResults__score num">
                      {formatNumber(r.score, lang)} / {formatNumber(r.total, lang)}
                    </span>
                    <span className="quizResults__pct num">
                      {Math.round((r.score / Math.max(1, r.total)) * 100)}%
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* ---------- cross-edition + reset ---------- */}
      <section className="dashFoot">
        <div className="dashFoot__box">
          <p className="kpi__k">{d.dashboard.otherEdition}</p>
          <p className="dashFoot__other">
            <span className="num">{formatNumber(otherPct, lang)}%</span>
            <button className="btn btn--ghost btn--sm" onClick={() => setLang(other)}>
              {other === 'ar' ? d.arabic : d.french}
            </button>
          </p>
          <p className="dashPanel__empty">{d.dashboard.languageNote}</p>
        </div>
        <div className="dashFoot__box dashFoot__box--backup">
          <p className="kpi__k">{d.projects.importExport}</p>
          <p className="dashPanel__empty">{d.projects.exportHint}</p>
          <div className="dashFoot__btns">
            <button className="btn btn--ghost btn--sm" onClick={exportProgress}>
              <IconDownload size={14} />{d.projects.export}
            </button>
            <label className="btn btn--ghost btn--sm dashFoot__import">
              <IconUpload size={14} />{d.projects.import}
              <input type="file" accept="application/json,.json" hidden onChange={importProgress} />
            </label>
          </div>
          {transferMsg && <p className={`dashFoot__msg${transferErr ? ' is-err' : ''}`}>{transferMsg}</p>}
        </div>
        <div className="dashFoot__box">
          <p className="kpi__k">{d.dashboard.reset}</p>
          <button className="btn btn--ghost btn--sm" onClick={reset}>{d.dashboard.reset}</button>
        </div>
      </section>
    </div>
  );
}
