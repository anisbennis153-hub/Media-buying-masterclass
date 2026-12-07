import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import CurriculumExplorer from '../components/CurriculumExplorer';
import Blocks from '../components/Blocks';
import { IconArrow, IconBook, IconClock, IconChart, IconGlobe } from '../components/Icons';
import './curriculum-page.css';

export default function Curriculum() {
  const { lang, d, content, contentStatus } = useApp();
  const { progress, doneCount, total, pct } = useProgress();
  const [params, setParams] = useSearchParams();
  const tab = params.get('view') === 'front' ? 'front' : 'chapters';
  const [openFront, setOpenFront] = useState<string | null>(null);

  const ed = content?.[lang];
  const chapters = ed?.chapters ?? [];
  const parts = ed?.parts ?? [];
  const front = ed?.front ?? [];

  const words = useMemo(() => chapters.reduce((s, c) => s + c.words, 0), [chapters]);
  const figureCount = useMemo(
    () => new Set(chapters.flatMap(c => c.figures ?? [])).size, [chapters]);

  useEffect(() => {
    if (content && contentStatus === 'ready' && !openFront) setOpenFront(front[0]?.id ?? null);
  }, [content, contentStatus, front, openFront]);

  if (!content) {
    return (
      <div className="page shell">
        <div className="errBox">
          <p>{contentStatus === 'error' ? d.common.error : d.common.loading}</p>
          {contentStatus === 'error' && (
            <button className="btn btn--ghost btn--sm" onClick={() => location.reload()}>
              {d.common.retry}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page shell">
      <header className="pageHead">
        <div className="crumbs">
          <Link to={`/${lang}`}>{d.nav.home}</Link>
          <span className="crumbs__sep">/</span>
          <span>{d.nav.curriculum}</span>
        </div>
        <h1 className="pageHead__title">{d.curriculum.title}</h1>
        <p className="pageHead__lead">{d.curriculum.lead}</p>

        <div className="currStats">
          <div className="currStat">
            <span className="currStat__v num">{formatNumber(parts.length, lang)}</span>
            <span className="currStat__k">{d.meta.part}</span>
          </div>
          <div className="currStat">
            <span className="currStat__v num">{formatNumber(chapters.length, lang)}</span>
            <span className="currStat__k">{d.meta.chapter}</span>
          </div>
          <div className="currStat">
            <span className="currStat__v num">{formatNumber(total, lang)}</span>
            <span className="currStat__k">{d.meta.lesson}</span>
          </div>
          <div className="currStat">
            <span className="currStat__v num">{formatNumber(figureCount, lang)}</span>
            <span className="currStat__k">{d.stats.figures}</span>
          </div>
          <div className="currStat">
            <span className="currStat__v num">{formatNumber(Math.round(words / 1000), lang)}k</span>
            <span className="currStat__k">{d.meta.words}</span>
          </div>
          <div className="currStat currStat--pct">
            <span className="currStat__v num">{formatNumber(pct, lang)}%</span>
            <span className="currStat__k">
              {formatNumber(doneCount, lang)} / {formatNumber(total, lang)}
            </span>
            <span className="currStat__bar" aria-hidden="true">
              <span style={{ width: `${pct}%` }} />
            </span>
          </div>
        </div>
      </header>

      <div className="currTabs" role="tablist" aria-label={d.curriculum.title}>
        <button role="tab" aria-selected={tab === 'chapters'} className={`pill${tab === 'chapters' ? ' is-on' : ''}`}
          onClick={() => setParams({}, { replace: true })}>
          <IconBook size={14} />{d.nav.curriculum}
        </button>
        <button role="tab" aria-selected={tab === 'front'} className={`pill${tab === 'front' ? ' is-on' : ''}`}
          onClick={() => setParams({ view: 'front' }, { replace: true })}>
          <IconGlobe size={14} />{d.front.title}
        </button>
      </div>

      {tab === 'chapters' && <CurriculumExplorer />}

      {tab === 'front' && (
        <div className="frontWrap">
          <aside className="frontNav" aria-label={d.front.title}>
            <p className="frontNav__title">{d.front.title}</p>
            <p className="frontNav__sub">{d.front.lead}</p>
            <ul>
              {front.map(f => (
                <li key={f.id}>
                  <button className={openFront === f.id ? 'is-on' : ''}
                    onClick={() => setOpenFront(f.id)} aria-current={openFront === f.id}>
                    <span className="frontNav__id num">{f.id}</span>
                    <span>{f.title}</span>
                    <span className="frontNav__min num">{f.minutes}′</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <div className="frontBody">
            {front.filter(f => f.id === openFront).map(f => (
              <article key={f.id} className="card frontArticle">
                <header className="frontArticle__head">
                  <span className="eyebrow num">{f.id} · {d.common.page}</span>
                  <h2>{f.title}</h2>
                  <p className="frontArticle__meta num">
                    <IconClock size={13} />{f.minutes} {d.curriculum.minutes}
                    <span>·</span>
                    <IconChart size={13} />{formatNumber(f.words, lang)} {d.meta.words}
                  </p>
                </header>
                <div className="prose">
                  <Blocks blocks={f.blocks} lang={lang} idPrefix={`front-${f.id}`} />
                </div>
              </article>
            ))}
            <p className="frontFootnote">
              {lang === 'ar'
                ? 'هذه الصفحات منقولة حرفيًا من مقدمة الكتاب. استخدم تبويب «المنهج» للوصول إلى الفصول.'
                : 'Ces pages reproduisent fidèlement les liminaires de l’ouvrage. Utilisez l’onglet « Programme » pour accéder aux chapitres.'}
            </p>
          </div>
        </div>
      )}

      <footer className="pageFoot">
        <span className="num" style={{ fontSize: 12, color: 'var(--text-faint)' }}>
          {formatNumber(chapters.length, lang)} {d.meta.chapter} · {formatNumber(total, lang)} {d.meta.lesson}
        </span>
        <Link className="btn btn--ghost btn--sm" to={`/${lang}/dashboard`}>
          {d.dashboard.title}<IconArrow size={15} />
        </Link>
      </footer>
    </div>
  );
}
