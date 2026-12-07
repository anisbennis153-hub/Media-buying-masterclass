import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { assetUrl, useFigures } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { IconClose, IconDownload, IconImage, IconArrow } from '../components/Icons';
import './gallery.css';

export default function Gallery() {
  const { lang, d } = useApp();
  const { figures, status } = useFigures();
  const [zoom, setZoom] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'used' | 'loose'>('all');

  const list = (figures?.[lang] ?? []).filter(f =>
    filter === 'all' ? true : filter === 'used' ? f.lessons.length > 0 : f.lessons.length === 0);
  const active = zoom ? (figures?.[lang] ?? []).find(f => f.id === zoom) : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setZoom(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="shell gallery">
      <header className="gallery__head">
        <p className="eyebrow">{d.nav.curriculum}</p>
        <h1>{d.gallery.title}</h1>
        <p className="mol">{d.gallery.lead}</p>
        <div className="gallery__filters">
          {(['all', 'used', 'loose'] as const).map(k => (
            <button key={k} className={`chip${filter === k ? ' is-on' : ''}`} onClick={() => setFilter(k)}>
              {k === 'all' ? d.gallery.filterAll : k === 'used' ? d.gallery.filterUsed : d.gallery.filterLoose}
            </button>
          ))}
          <span className="tag num"><IconImage size={12} />{formatNumber(list.length, lang)} {d.gallery.count}</span>
        </div>
      </header>

      {status === 'loading' && <p className="mol">{d.common.loading}</p>}

      <div className="gallery__grid">
        {list.map(f => (
          <figure key={f.id} className="gcard">
            <button className="gcard__btn" onClick={() => setZoom(f.id)} aria-label={d.gallery.open}>
              <img src={assetUrl(`figures/${f.file}`)} alt="" loading="lazy" width={f.w} height={f.h} />
              <span className="gcard__page num">{d.gallery.page} {f.page}</span>
            </button>
            <figcaption className="gcard__cap">
              {f.chapters.length > 0 ? (
                <span>
                  {d.gallery.usedIn} :{' '}
                  {f.chapters.slice(0, 3).map((c, i) => (
                    <span key={c.id}>
                      {i > 0 && ' · '}
                      <Link to={`/${lang}/curriculum#${c.id}`}>{formatNumber(c.number, lang)}</Link>
                    </span>
                  ))}
                  {f.chapters.length > 3 && ` +${f.chapters.length - 3}`}
                </span>
              ) : (
                <span className="gcard__loose">{f.w}×{f.h} · 300 DPI</span>
              )}
            </figcaption>
          </figure>
        ))}
      </div>

      {active && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={d.gallery.open}>
          <button className="lightbox__scrim" onClick={() => setZoom(null)} aria-label={d.gallery.close} />
          <div className="lightbox__panel">
            <div className="lightbox__bar">
              <span className="num">{d.gallery.page} {active.page} · {active.w}×{active.h}</span>
              <div className="lightbox__actions">
                <a className="btn btn--ghost btn--sm" href={assetUrl(`figures/${active.jpg}`)} download
                  target="_blank" rel="noreferrer">
                  <IconDownload size={14} />{d.gallery.download}
                </a>
                <button className="btn btn--ghost btn--sm" onClick={() => setZoom(null)}>
                  <IconClose size={14} />{d.gallery.close}
                </button>
              </div>
            </div>
            <img className="lightbox__img" src={assetUrl(`figures/${active.file}`)} alt="" />
            {active.lessons.length > 0 && (
              <div className="lightbox__links">
                {active.lessons.slice(0, 4).map(l => (
                  <Link key={l.id} to={`/${lang}/lesson/${l.id}`}>{l.title}<IconArrow size={12} /></Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
