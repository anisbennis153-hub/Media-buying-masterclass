import { useState } from 'react';
import { useApp } from '../lib/app-context';
import { useEditorial } from '../lib/editorial-context';
import { mediaFor, supplementsFor, type MediaItem } from '../lib/editorial';
import { Link } from 'react-router-dom';
import { IconNote, IconPlay, IconPrint, IconArrow } from './Icons';
import './editorial.css';

/** Renders whatever the owner added for one placement, in the current language. */
export default function EditorialBlock({ target, compact = false }: { target: string; compact?: boolean }) {
  const { lang, d } = useApp();
  const { editorial } = useEditorial();
  const media = mediaFor(editorial, target, lang);
  const notes = supplementsFor(editorial, target, lang);
  if (!media.length && !notes.length) return null;

  return (
    <section className={`eblock${compact ? ' eblock--compact' : ''}`} aria-label={d.editorial.addedContent}>
      <p className="eblock__flag"><IconNote size={12} />{d.editorial.flag}</p>
      {media.map(m => <MediaCard key={m.id} item={m} />)}
      {notes.map(s => (
        <article key={s.id} className="eblock__note">
          {s.title[lang] && <h3>{s.title[lang]}</h3>}
          {s.body[lang].split('\n').filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}
        </article>
      ))}
      <p className="eblock__foot">
        <Link to={`/${lang}/admin`}>{d.editorial.manage}<IconArrow size={12} /></Link>
      </p>
    </section>
  );
}

function MediaCard({ item }: { item: MediaItem }) {
  const { lang, d } = useApp();
  const [open, setOpen] = useState(false);
  const title = item.title[lang] || item.title.fr || item.title.ar;

  if (item.kind === 'video') {
    const isFile = /\.(mp4|webm|ogv)(\?|$)/i.test(item.url);
    const isYoutube = /youtu\.be|youtube\.com/i.test(item.url);
    const embed = isYoutube
      ? item.url.replace('watch?v=', 'embed/').replace(/youtu\.be\//, 'youtube.com/embed/')
      : null;
    return (
      <article className="mcard">
        {title && <h3 className="mcard__title">{title}</h3>}
        {item.description[lang] && <p className="mcard__desc">{item.description[lang]}</p>}
        {isFile ? (
          <video className="mcard__player" controls preload="metadata" poster={item.poster}>
            <source src={item.url} />
          </video>
        ) : embed ? (
          <div className="mcard__frame">
            <iframe src={embed} title={title} loading="lazy" allowFullScreen
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" />
          </div>
        ) : (
          <a className="mcard__link" href={item.url} target="_blank" rel="noreferrer">
            <IconPlay size={14} />{title || item.url}
          </a>
        )}
      </article>
    );
  }

  if (item.kind === 'audio') {
    return (
      <article className="mcard">
        {title && <h3 className="mcard__title">{title}</h3>}
        {item.description[lang] && <p className="mcard__desc">{item.description[lang]}</p>}
        <audio className="mcard__player" controls preload="metadata" src={item.url} />
      </article>
    );
  }

  if (item.kind === 'image') {
    return (
      <figure className="mcard">
        <button className="mcard__imgBtn" onClick={() => setOpen(v => !v)} aria-expanded={open}>
          <img src={item.url} alt={title} loading="lazy" />
        </button>
        <figcaption>
          {title && <span className="mcard__title">{title}</span>}
          {item.description[lang] && <span className="mcard__desc">{item.description[lang]}</span>}
        </figcaption>
        {open && <img className="mcard__full" src={item.url} alt={title} />}
      </figure>
    );
  }

  if (item.kind === 'pdf') {
    return (
      <article className="mcard">
        {title && <h3 className="mcard__title">{title}</h3>}
        {item.description[lang] && <p className="mcard__desc">{item.description[lang]}</p>}
        <a className="mcard__link" href={item.url} target="_blank" rel="noreferrer">
          <IconPrint size={14} />{d.editorial.openPdf}
        </a>
      </article>
    );
  }

  return (
    <article className="mcard">
      {title && <h3 className="mcard__title">{title}</h3>}
      {item.description[lang] && <p className="mcard__desc">{item.description[lang]}</p>}
      <a className="mcard__link" href={item.url} target="_blank" rel="noreferrer">
        {item.url}<IconArrow size={12} />
      </a>
    </article>
  );
}
