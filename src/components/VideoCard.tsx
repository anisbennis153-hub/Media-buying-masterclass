import { useState } from 'react';
import { useApp } from '../lib/app-context';
import { type MediaItem } from '../lib/editorial';
import { IconPlay, IconClock } from './Icons';
import '../pages/videos.css';

/** One clip: poster + play button until started, then the real player. */
export default function VideoCard({ item, onPlay, showTargets, playerOnly }:
{ item: MediaItem; onPlay?: () => void; showTargets?: boolean; playerOnly?: boolean }) {
  const { lang, d } = useApp();
  const a = d.admin;
  const [started, setStarted] = useState(Boolean(playerOnly));
  const title = item.title[lang] || item.title.fr || item.title.ar;
  const isYoutube = /youtu\.be|youtube\.com/i.test(item.url);
  const isFile = /\.(mp4|webm|ogv|mov|m4v)(\?|$)/i.test(item.url);
  const embed = isYoutube ? item.url.replace('watch?v=', 'embed/').replace(/youtu\.be\//, 'youtube.com/embed/') : null;
  const ytId = isYoutube ? (item.url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{6,})/)?.[1] ?? null) : null;
  const poster = item.poster || (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : undefined);

  const player = isFile ? (
    <video className="vcard__player" controls autoPlay preload="metadata" poster={item.poster}>
      <source src={item.url} />
    </video>
  ) : embed ? (
    <div className="vcard__frame">
      <iframe src={`${embed}?autoplay=1&rel=0`} title={title} loading="lazy" allowFullScreen
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
    </div>
  ) : (
    <a className="vcard__link" href={item.url} target="_blank" rel="noreferrer">
      <IconPlay size={14} />{title || item.url}
    </a>
  );

  if (playerOnly) return <div className="vcard vcard--player">{player}</div>;

  return (
    <article className="vcard">
      <div className="vcard__thumb">
        {started ? player : (
          <button className="vcard__poster" onClick={() => { if (onPlay) onPlay(); else setStarted(true); }} aria-label={`${a.videoWatch}: ${title}`}>
            {poster
              ? <img src={poster} alt="" loading="lazy" />
              : <span className="vcard__blank" aria-hidden="true" />}
            <span className="vcard__play"><IconPlay size={22} /></span>
          </button>
        )}
        {item.duration && !started && (
          <span className="vcard__dur"><IconClock size={11} />{item.duration}</span>
        )}
      </div>
      <div className="vcard__body">
        <h2 className="vcard__title">{title}</h2>
        {item.description[lang] && <p className="vcard__desc">{item.description[lang]}</p>}
        <p className="vcard__meta">
          {item.category?.[lang] || item.category?.fr || ''}
          {(item.tags ?? []).length > 0 && <> · {(item.tags ?? []).map(t => `#${t}`).join(' ')}</>}
        </p>
        {showTargets && <LessonLinks item={item} />}
      </div>
    </article>
  );
}

function LessonLinks({ item }: { item: MediaItem }) {
  const { lang, d } = useApp();
  const lessons = item.targets.filter(t => t.startsWith('lesson:')).map(t => t.slice(7));
  if (!lessons.length) return null;
  return (
    <p className="vcard__lesson">
      <IconPlay size={11} />{d.admin.videoInLesson}
      {lessons.map(id => (
        <a key={id} href={`#/${lang}/lesson/${id}`} className="vcard__lessonId">{id}</a>
      ))}
    </p>
  );
}
