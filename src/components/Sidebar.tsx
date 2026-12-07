import { useEffect, useMemo, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { useEditorial } from '../lib/editorial-context';
import { useLearning } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { store } from '../lib/storage';
import {
  IconBook, IconGrid, IconTarget, IconNote, IconChart, IconGlobe, IconList,
  IconChevron, IconSearch, IconArrow, IconClock, IconCards, IconCalc, IconImage,
  IconTimer, IconSpeaker, IconPlay,
} from './Icons';
import './sidebar.css';

const STORE_KEY = 'mbm.v1.sidebar';

export default function Sidebar({ onSearch }: { onSearch: () => void }) {
  const { lang, d, content } = useApp();
  const { editorial } = useEditorial();
  const hidden = editorial.settings.hiddenNav;
  const { pct, doneCount, total } = useProgress();
  const { learning } = useLearning();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(() => store.getSidebarCollapsed?.() ?? false);
  const [weeksOpen, setWeeksOpen] = useState(true);
  const [drawer, setDrawer] = useState(false);

  useEffect(() => { setDrawer(false); }, [loc.pathname]);
  useEffect(() => { store.setSidebarCollapsed?.(collapsed); }, [collapsed]);

  const last = useMemo(() => store.getLast(lang), [lang, loc.pathname]);
  const resumeTo = last ? `/${lang}/lesson/${last.lessonId}` : `/${lang}/curriculum`;

  const weeks = learning?.weeks[lang] ?? [];
  const doneWeeks = useMemo(() => {
    const prog = store.getProgress(lang);
    const ed = content?.[lang];
    if (!ed) return new Set<number>();
    const out = new Set<number>();
    for (const w of weeks) {
      const chapterIds = w.chapters.map(n => `MBM-C${String(n).padStart(2, '0')}`);
      const lessons = ed.chapters.filter(c => chapterIds.includes(c.id)).flatMap(c => c.lessons);
      if (lessons.length && lessons.every(l => prog[l.id])) out.add(w.n);
    }
    return out;
  }, [weeks, lang, content, doneCount]);

  const currentWeek = weeks.find(w => !doneWeeks.has(w.n))?.n ?? weeks.length;

  type NavItem = { to: string; label: string; icon: React.ReactNode; end?: boolean; badge?: string };
  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: d.sidebar.groupLearn,
      items: [
        { to: `/${lang}`, label: d.nav.home, icon: <IconGrid size={16} />, end: true },
        { to: `/${lang}/parcours`, label: d.sidebar.parcours, icon: <IconList size={16} />, badge: weeks.length ? `${weeks.length}` : undefined },
        { to: `/${lang}/curriculum`, label: d.nav.curriculum, icon: <IconBook size={16} /> },
        { to: `/${lang}/listen`, label: d.listen.title, icon: <IconSpeaker size={16} /> },
        { to: `/${lang}/projects`, label: d.projects.title, icon: <IconTarget size={16} /> },
        { to: `/${lang}/quiz`, label: d.nav.quiz, icon: <IconTarget size={16} /> },
        { to: `/${lang}/exam`, label: d.exam.title, icon: <IconTimer size={16} /> },
        { to: `/${lang}/practice`, label: d.practice.title, icon: <IconNote size={16} /> },
      ],
    },
    {
      title: d.sidebar.groupReference,
      items: [
        { to: `/${lang}/tools`, label: d.sidebar.toolbox, icon: <IconNote size={16} /> },
        { to: `/${lang}/glossary`, label: d.nav.glossary, icon: <IconGlobe size={16} /> },
        { to: `/${lang}/flashcards`, label: d.vocab.title, icon: <IconCards size={16} /> },
        { to: `/${lang}/metrics`, label: d.metrics.title, icon: <IconCalc size={16} /> },
        { to: `/${lang}/gallery`, label: d.gallery.title, icon: <IconImage size={16} /> },
        { to: `/${lang}/guide`, label: d.sidebar.guide, icon: <IconClock size={16} /> },
        { to: `/${lang}/videos`, label: d.admin.videoSection, icon: <IconPlay size={16} /> },
      ],
    },
    {
      title: d.sidebar.groupMe,
      items: [
        { to: `/${lang}/dashboard`, label: d.nav.dashboard, icon: <IconChart size={16} /> },
        { to: `/${lang}/dashboard#notes`, label: d.dashboard.notes, icon: <IconNote size={16} />, end: false },
      ],
    },
  ];

  return (
    <>
      <button className="sbar__burger" onClick={() => setDrawer(true)} aria-label={d.sidebar.open}
        aria-expanded={drawer} aria-controls="sidebar">
        <IconList size={18} />
      </button>

      <aside id="sidebar" className={`sbar${collapsed ? ' is-collapsed' : ''}${drawer ? ' is-open' : ''}`}
        aria-label={d.nav.home}>
        <div className="sbar__head">
          <button className="sbar__collapse" onClick={() => setCollapsed(v => !v)}
            aria-label={collapsed ? d.sidebar.expand : d.sidebar.collapse}
            title={collapsed ? d.sidebar.expand : d.sidebar.collapse}>
            <IconChevron size={15} />
          </button>
          <button className="sbar__search" onClick={onSearch} title={`${d.search.global} (Ctrl+K)`}>
            <IconSearch size={15} />
            <span>{d.search.global}</span>
            <kbd>⌘K</kbd>
          </button>
        </div>

        <nav className="sbar__nav">
          {groups.map(g => (
            <div className="sbar__group" key={g.title}>
              <p className="sbar__groupTitle">{g.title}</p>
              <ul>
                {g.items.filter(it => !hidden.includes(it.to.split('/').filter(Boolean).pop() ?? 'home')).map(it => (
                  <li key={it.to}>
                    <NavLink to={it.to} end={it.end}
                      className={({ isActive }) => `sbar__link${isActive ? ' is-active' : ''}`}
                      title={it.label}>
                      <span className="sbar__icon">{it.icon}</span>
                      <span className="sbar__label">{it.label}</span>
                      {it.badge && <span className="sbar__badge num" title={it.badge}>{it.badge}</span>}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {weeks.length > 0 && (
            <div className="sbar__group sbar__group--weeks">
              <button className="sbar__groupTitle sbar__groupTitle--btn" onClick={() => setWeeksOpen(v => !v)}
                aria-expanded={weeksOpen}>
                {d.sidebar.parcours}
                <IconChevron size={13} className={weeksOpen ? 'is-open' : ''} />
              </button>
              {weeksOpen && (
                <ul className="sbar__weeks">
                  {weeks.map(w => {
                    const isDone = doneWeeks.has(w.n);
                    const isCurrent = w.n === currentWeek;
                    return (
                      <li key={w.n}>
                        <Link to={`/${lang}/parcours#semaine-${w.n}`}
                          className={`sbar__week${isDone ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}`}
                          title={`${d.parcours.week} ${w.n}`}>
                          <span className="sbar__weekDot" aria-hidden="true" />
                          <span className="sbar__label">{d.parcours.week} {formatNumber(w.n, lang)}</span>
                          {isCurrent && <span className="sbar__now">{d.sidebar.resume}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </nav>

        <div className="sbar__foot">
          <div className="sbar__progress">
            <div className="sbar__progressTop">
              <span>{d.sidebar.progressTitle}</span>
              <strong className="num">{formatNumber(pct, lang)}%</strong>
            </div>
            <span className="sbar__bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
            <p className="sbar__count num">
              {formatNumber(doneCount, lang)} / {formatNumber(total, lang)} {d.meta.lesson}
            </p>
          </div>
          <Link className="btn btn--gold btn--sm btn--block sbar__resume" to={resumeTo}>
            {d.sidebar.resume}<IconArrow size={14} />
          </Link>
        </div>
      </aside>

      {drawer && <button className="sbar__scrim" onClick={() => setDrawer(false)} aria-label={d.sidebar.close} />}
    </>
  );
}
