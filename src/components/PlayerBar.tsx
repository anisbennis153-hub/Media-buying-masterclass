import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { usePlayer } from '../lib/player-context';
import { clockTime } from '../lib/audio';
import { IconPause, IconPlay, IconStop, IconVolume, IconSpeaker, IconArrow } from './Icons';
import './player.css';

/** Persistent mini-player: the voice follows the reader across the site. */
export default function PlayerBar() {
  const { lang, d } = useApp();
  const p = usePlayer();
  const navigate = useNavigate();

  // keep the dock out of the way when nothing is loaded
  useEffect(() => {
    document.documentElement.setAttribute('data-player', p.current ? 'true' : 'false');
    return () => { document.documentElement.removeAttribute('data-player'); };
  }, [p.current]);

  if (!p.current || !p.chapter) return null;

  const pct = p.duration ? Math.min(100, (p.time / p.duration) * 100) : 0;
  const canOpen = p.chapter.chapter;

  const openWindow = () => {
    if (canOpen) navigate(`/${lang}/listen/${p.chapter!.chapter}?part=${p.current!.part.n}`);
  };

  return (
    <div className="pbar" role="region" aria-label={d.listen.title}>
      <div className="pbar__prog" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>

      <div className="pbar__inner">
        <div className="pbar__btns">
          <button className="pbar__btn pbar__btn--main" onClick={p.toggle}
            aria-label={p.playing ? d.listen.pause : d.listen.play} title={p.playing ? d.listen.pause : d.listen.play}>
            {p.playing ? <IconPause size={16} /> : <IconPlay size={16} />}
          </button>
          <button className="pbar__btn" onClick={p.stop} aria-label={d.listen.stop} title={d.listen.stop}>
            <IconStop size={14} />
          </button>
        </div>

        <button className="pbar__now" onClick={openWindow} title={d.listen.title}>
          <span className="pbar__icon" aria-hidden="true"><IconSpeaker size={14} /></span>
          <span className="pbar__meta">
            <span className="pbar__title">
              {d.listen.part} {p.current.part.n} · {p.chapter.title}
            </span>
            <span className="pbar__sub num">
              {clockTime(p.time)} / {clockTime(p.duration || p.current.part.dur)}
              <span className="pbar__mode">
                {p.mode === 'book' ? d.listen.modeBook : d.listen.modeSection}
              </span>
            </span>
          </span>
        </button>

        <label className="pbar__vol">
          <span className="sr-only">{d.listen.volume}</span>
          <IconVolume size={14} />
          <input type="range" min={0} max={1} step={0.05} value={p.volume}
            onChange={e => p.setVolume(Number(e.target.value))} aria-label={d.listen.volume} />
        </label>

        <label className="pbar__speed">
          <span className="sr-only">{d.listen.speed}</span>
          <select value={p.rate} onChange={e => p.setRate(Number(e.target.value))} aria-label={d.listen.speed}>
            {[0.75, 1, 1.1, 1.25, 1.5, 1.75, 2].map(r => <option key={r} value={r}>{r}×</option>)}
          </select>
        </label>

        <Link className="pbar__open" to={`/${lang}/listen/${p.chapter.chapter}`} title={d.listen.title}>
          <IconArrow size={14} />
        </Link>
      </div>
    </div>
  );
}
