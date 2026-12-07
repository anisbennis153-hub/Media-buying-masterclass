import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useEditorial } from '../lib/editorial-context';
import { videoCategories, videoTags, videos, type MediaItem } from '../lib/editorial';
import VideoCard from '../components/VideoCard';
import { IconPlay, IconArrow } from '../components/Icons';
import './videos.css';

export default function Videos() {
  const { lang, d } = useApp();
  const { editorial, ready } = useEditorial();
  const v = d.admin;
  const all = useMemo(() => videos(editorial, lang), [editorial, lang]);
  const cats = useMemo(() => videoCategories(editorial, lang), [editorial, lang]);
  const tags = useMemo(() => videoTags(editorial), [editorial]);
  const [cat, setCat] = useState<string>('');
  const [tag, setTag] = useState<string>('');
  const [q, setQ] = useState('');
  const [playing, setPlaying] = useState<MediaItem | null>(null);

  const shown = all.filter(m => {
    if (cat && (m.category?.[lang] || m.category?.fr) !== cat) return false;
    if (tag && !(m.tags ?? []).includes(tag)) return false;
    if (q.trim()) {
      const hay = `${m.title.fr} ${m.title.ar} ${m.description.fr} ${m.description.ar} ${(m.tags ?? []).join(' ')}`.toLowerCase();
      if (!hay.includes(q.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <div className="shell vids">
      <header className="vids__head">
        <p className="eyebrow">{d.brand}</p>
        <h1>{v.videoSection}</h1>
        <p className="mol">{v.videoLead}</p>
        <p className="vids__count"><IconPlay size={13} />{all.length} {v.videoCount}</p>
      </header>

      <div className="vids__filters">
        <label className="vids__search">
          <span className="sr-only">{d.search.global}</span>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={`${d.search.global}…`} />
        </label>
        {cats.length > 0 && (
          <div className="vids__chips" role="group" aria-label={v.category}>
            <button className={`vids__chip${cat === '' ? ' is-on' : ''}`} onClick={() => setCat('')}>{v.videoAll}</button>
            {cats.map(c => (
              <button key={c} className={`vids__chip${cat === c ? ' is-on' : ''}`} onClick={() => setCat(c)}>{c}</button>
            ))}
          </div>
        )}
        {tags.length > 0 && (
          <div className="vids__tags" role="group" aria-label={v.tags}>
            {tags.map(t => (
              <button key={t} className={`vids__tag${tag === t ? ' is-on' : ''}`}
                onClick={() => setTag(tag === t ? '' : t)}>#{t}</button>
            ))}
          </div>
        )}
      </div>

      {ready && all.length === 0 && (
        <div className="vids__empty">
          <p>{v.videoEmpty}</p>
          <Link className="btn btn--ghost btn--sm" to={`/${lang}/admin`}>{v.videoManage}<IconArrow size={13} /></Link>
        </div>
      )}

      {shown.length > 0 && (
        <div className="vids__grid">
          {shown.map(m => (
            <VideoCard key={m.id} item={m} onPlay={() => setPlaying(m)} showTargets />
          ))}
        </div>
      )}

      {playing && (
        <div className="vids__modal" role="dialog" aria-modal="true" aria-label={playing.title[lang] || playing.title.fr}
          onClick={e => { if (e.target === e.currentTarget) setPlaying(null); }}>
          <div className="vids__modalBox">
            <button className="vids__close" onClick={() => setPlaying(null)} aria-label={d.common.close ?? 'Fermer'}>✕</button>
            <h2>{playing.title[lang] || playing.title.fr}</h2>
            <VideoCard item={playing} playerOnly />
            {playing.description[lang] && <p className="vids__modalDesc">{playing.description[lang]}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
