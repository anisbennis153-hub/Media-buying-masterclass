/** Boîte à outils — les sections figées du livre, réunies au même endroit.
 *
 *  « نصيحة خبير » / « Conseil d’expert » et « أخطاء شائعة » / « Avertissement »
 *  sont des encadrés dispersés dans les 32 chapitres. Cette page les rassemble
 *  sans rien réécrire : chaque carte renvoie vers la leçon d'origine, au bloc
 *  exact où l'encadré se trouve (`#b<index>`).
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import { IconChevron, IconSearch, IconTarget, IconNote } from '../components/Icons';
import './toolbox.css';

interface Entry {
  chapterId: string; chapterNo: number; chapterTitle: string;
  lessonId: string; lessonNo?: number; lessonTitle?: string;
  block: number; heading: string; paragraphs: string[];
}

type Bucket = { expert: Entry[]; errors: Entry[] };
type Data = Record<'ar' | 'fr', Bucket>;

export default function Toolbox() {
  const { lang } = useParams<{ lang: 'ar' | 'fr' }>();
  const { d } = useApp();
  const L = (lang === 'ar' ? 'ar' : 'fr') as 'ar' | 'fr';
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState<'expert' | 'errors'>('expert');
  const [q, setQ] = useState('');
  const [chapter, setChapter] = useState<string>('');
  const t = d.toolbox;

  useEffect(() => {
    let alive = true;
    fetch(`${import.meta.env.BASE_URL}content/toolbox.json`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: Data) => { if (alive) setData(j); })
      .catch(() => { if (alive) setData({ ar: { expert: [], errors: [] }, fr: { expert: [], errors: [] } }); });
    return () => { alive = false; };
  }, []);

  const list = data?.[L]?.[tab] ?? [];

  const chapters = useMemo(() => {
    const seen = new Map<string, { id: string; no: number; title: string; n: number }>();
    for (const e of list) {
      const cur = seen.get(e.chapterId);
      if (cur) cur.n += 1;
      else seen.set(e.chapterId, { id: e.chapterId, no: e.chapterNo, title: e.chapterTitle, n: 1 });
    }
    return [...seen.values()].sort((a, b) => a.no - b.no);
  }, [list]);

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list.filter(e => {
      if (chapter && e.chapterId !== chapter) return false;
      if (!needle) return true;
      return (e.heading + ' ' + e.paragraphs.join(' ')).toLowerCase().includes(needle);
    });
  }, [list, q, chapter]);

  return (
    <div className="tool">
      <header className="tool__head">
        <p className="tool__eyebrow">{t.eyebrow}</p>
        <h1 className="tool__title">{t.title}</h1>
        <p className="tool__sub">{t.sub}</p>
      </header>

      <div className="tool__bar">
        <div className="tool__tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'expert'}
            className={`tool__tab${tab === 'expert' ? ' is-on' : ''}`}
            onClick={() => setTab('expert')}>
            <IconTarget size={15} /> {t.expert}
            <span className="tool__n">{formatNumber(data?.[L]?.expert.length ?? 0, L)}</span>
          </button>
          <button role="tab" aria-selected={tab === 'errors'}
            className={`tool__tab${tab === 'errors' ? ' is-on' : ''}`}
            onClick={() => setTab('errors')}>
            <IconNote size={15} /> {t.errors}
            <span className="tool__n">{formatNumber(data?.[L]?.errors.length ?? 0, L)}</span>
          </button>
        </div>

        <label className="tool__search">
          <IconSearch size={14} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} />
        </label>
      </div>

      <div className="tool__chips">
        <button className={`tool__chip${chapter ? '' : ' is-on'}`} onClick={() => setChapter('')}>{t.all}</button>
        {chapters.map(c => (
          <button key={c.id} className={`tool__chip${chapter === c.id ? ' is-on' : ''}`}
            onClick={() => setChapter(chapter === c.id ? '' : c.id)}>
            {t.chapter} {c.no} <span className="tool__chipn">{formatNumber(c.n, L)}</span>
          </button>
        ))}
      </div>

      {!data && <p className="tool__empty">{d.common.loading}</p>}
      {data && !shown.length && <p className="tool__empty">{t.empty}</p>}

      <div className="tool__grid">
        {shown.map((e, i) => (
          <article className="tool__card" key={`${e.lessonId}-${e.block}-${i}`}>
            <p className="tool__where">
              <span className="tool__badge">{t.chapter} {e.chapterNo}</span>
              <span className="tool__title2">{e.chapterTitle}</span>
            </p>
            {e.heading && e.heading !== e.paragraphs[0] && (
              <h2 className="tool__h">{e.heading}</h2>
            )}
            {e.paragraphs.map((p, k) => (
              <p className="tool__p" key={k}>{p}</p>
            ))}
            <Link className="tool__link" to={`/${L}/lesson/${e.lessonId}#${e.lessonId}${e.block}`}>
              {t.openInLesson} <IconChevron size={12} />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
