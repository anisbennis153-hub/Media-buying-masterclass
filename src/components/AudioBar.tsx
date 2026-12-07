import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../lib/app-context';
import { Speech, type SpeechState } from '../lib/speech';
import { store } from '../lib/storage';
import { IconPlay, IconPause, IconStop, IconSpeaker } from './Icons';
import './audio.css';

/** Read-aloud controls for one lesson: play, pause, stop, speed and voice. */
export default function AudioBar({ text, title, onEnd }: {
  text: string;
  title: string;
  onEnd?: () => void;
}) {
  const { lang, d } = useApp();
  const prefs = useMemo(() => store.getAudioPrefs(), []);
  const [state, setState] = useState<SpeechState>('idle');
  const [rate, setRate] = useState(prefs.rate);
  const [voice, setVoice] = useState<string | null>(prefs.voice);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<'unsupported' | 'error' | null>(
    Speech.isSupported() ? null : 'unsupported');
  const ref = useRef<Speech | null>(null);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => Speech.voices(lang));
  const [primed, setPrimed] = useState(false);
  useEffect(() => {
    if (!Speech.isSupported()) return;
    const load = () => { setVoices(Speech.voices(lang)); setPrimed(true); };
    return Speech.prime(load);
  }, [lang]);

  // the voice list arrives asynchronously: show the bar once we know
  useEffect(() => {
    if (primed) setVoices(Speech.voices(lang));
  }, [primed, lang]);

  // one engine per lesson; stop it when the lesson changes or the page unmounts
  useEffect(() => {
    if (!Speech.isSupported()) return;
    ref.current = new Speech(lang, {
      onState: setState,
      onProgress: (done, total) => setProgress(total ? done / total : 0),
      onEnd: () => { setProgress(0); onEnd?.(); },
      onError: r => setError(r),
    }, { rate, voice });
    return () => { ref.current?.stop(); ref.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, title]);

  useEffect(() => { ref.current?.setRate(rate); }, [rate]);
  useEffect(() => { ref.current?.setVoice(voice); }, [voice]);
  useEffect(() => { store.setAudioPrefs({ rate, voice, autoplay: prefs.autoplay }); }, [rate, voice, prefs.autoplay]);

  // keyboard: space-free shortcut so typing in a note is never hijacked
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        state === 'idle' ? play() : stop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const play = () => {
    if (state === 'paused') return ref.current?.resume();
    if (!text.trim()) { setError('error'); return; }
    ref.current?.speak(`${title}. ${text}`);
  };
  const pause = () => ref.current?.pause();
  const stop = () => { ref.current?.stop(); setProgress(0); };

  const label = state === 'playing' ? d.audio.playing : state === 'paused' ? d.audio.paused : d.audio.heading;

  // the engine may exist while the device exposes no voice at all (common on
  // Linux without speech-dispatcher): say what to install instead of failing silently
  const engineReady = Speech.engineReady();
  if (!engineReady && primed) {
    return (
      <div className="audiobar audiobar--off">
        <span>{d.audio.unsupported}</span>
        <ol className="audiobar__how">
          <li>{d.audio.howLinux}</li>
          <li>{d.audio.howOthers}</li>
        </ol>
      </div>
    );
  }
  if (!voices.length && primed) {
    return (
      <div className="audiobar audiobar--off">
        <span>{d.audio.noVoiceLang}</span>
        <ol className="audiobar__how"><li>{d.audio.howOthers}</li></ol>
      </div>
    );
  }

  return (
    <div className={`audiobar${state !== 'idle' ? ' is-on' : ''}`} role="group" aria-label={d.audio.heading}>
      <span className="audiobar__icon" aria-hidden="true"><IconSpeaker size={15} /></span>
      <div className="audiobar__btns">
        {state === 'playing' ? (
          <button className="audiobar__btn" onClick={pause} aria-label={d.audio.pause} title={d.audio.pause}>
            <IconPause size={15} />
          </button>
        ) : (
          <button className="audiobar__btn audiobar__btn--play" onClick={play}
            aria-label={state === 'paused' ? d.audio.resume : d.audio.play}
            title={state === 'paused' ? d.audio.resume : d.audio.play}>
            <IconPlay size={15} />
          </button>
        )}
        <button className="audiobar__btn" onClick={stop}
          aria-label={d.audio.stop} title={d.audio.stopHint}>
          <IconStop size={14} />
        </button>
      </div>

      <div className="audiobar__meta">
        <span className="audiobar__label">{label}</span>
        <span className="audiobar__bar" aria-hidden="true">
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </span>
      </div>

      <label className="audiobar__speed">
        <span className="sr-only">{d.audio.speed}</span>
        <select value={rate} onChange={e => setRate(Number(e.target.value))} aria-label={d.audio.speed}>
          {[0.8, 1, 1.15, 1.3, 1.5, 1.75].map(r => (
            <option key={r} value={r}>{r}×</option>
          ))}
        </select>
      </label>

      <label className="audiobar__voice">
        <span className="sr-only">{d.audio.voice}</span>
        <select value={voice ?? ''} onChange={e => setVoice(e.target.value || null)} aria-label={d.audio.voice}>
          <option value="">{d.audio.autoVoice}</option>
          {voices.map(v => (
            <option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
