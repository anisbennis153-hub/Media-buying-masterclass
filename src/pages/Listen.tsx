/** The dedicated listening window.
 *
 *  One screen that gives the reader the whole book on the left, the recorded
 *  voice in the middle, and — the point of the exercise — a live indication of
 *  *which passage is being spoken right now*: the current part is highlighted in
 *  the track list and, when the chapter's text is shown, the blocks that this
 *  part reads are marked and scrolled into view.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { usePlayer } from '../lib/player-context';
import { useContent, useLessonBody } from '../lib/content';
import {
  getAudioManifest, chapterAudio, clockTime, spokenMinutes, sentenceAt,
  type ChapterAudio, type SentenceSync,
} from '../lib/audio';
import { formatNumber } from '../lib/i18n';
import {
  IconArrowBack, IconPause, IconPlay, IconStop, IconArrow, IconSpeaker, IconVolume, IconClose,
} from '../components/Icons';
import './listen.css';

type Tab = 'chapter' | 'text';

export default function Listen() {
  const { lang, d } = useApp();
  const { chapterId = '' } = useParams<{ chapterId: string }>();
  const [params, setParams] = useSearchParams();
  const { content } = useContent();
  const p = usePlayer();

  const [ch, setCh] = useState<ChapterAudio | null>(null);
  const [tab, setTab] = useState<Tab>('chapter');
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const [sleep, setSleep] = useState(0);        // minutes, 0 = off
  const [sleepLeft, setSleepLeft] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);   // défilement automatique sur la phrase
  const [onlyVoice, setOnlyVoice] = useState(false); // le livre s'affiche en entier par défaut
  const listRef = useRef<HTMLDivElement | null>(null);

  /* ---------- sleep timer ---------- */
  useEffect(() => {
    if (!sleep) { setSleepLeft(0); return; }
    setSleepLeft(sleep * 60);
    const id = window.setInterval(() => {
      setSleepLeft(v => {
        if (v <= 1) {
          window.clearInterval(id);
          p.pause();
          setSleep(0);
          setNotice(d.listen.sleepEnded);
          return 0;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sleep]);

  /* ---------- keyboard ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (e.key === ' ') { e.preventDefault(); p.toggle(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); p.skip(-15); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); p.skip(15); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); p.setRate(Math.min(2, Math.round((p.rate + 0.25) * 100) / 100)); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); p.setRate(Math.max(0.5, Math.round((p.rate - 0.25) * 100) / 100)); }
      else if (e.key === 'Escape') { window.location.href = `/${lang}/curriculum`; }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [p, lang]);

  /* ---------- load the chapter ---------- */
  useEffect(() => {
    let alive = true;
    getAudioManifest()
      .then(m => { if (alive) setCh(chapterAudio(m, lang, chapterId)); })
      .catch(() => {});
    return () => { alive = false; };
  }, [lang, chapterId]);

  /* ---------- respect ?part= and ?mode=book on arrival ---------- */
  const bootRef = useRef('');
  useEffect(() => {
    if (!ch || !ch.parts.length) return;
    const key = `${lang}:${chapterId}:${params.get('part') ?? ''}:${params.get('mode') ?? ''}`;
    if (bootRef.current === key) return;
    bootRef.current = key;
    if (p.chapter?.chapter === chapterId && p.current) return;   // already playing here
    // only an explicit ?part= forces a starting point; otherwise resume
    const raw = params.get('part');
    const from = raw ? Number(raw) || 1 : undefined;
    p.playChapter(chapterId, { from, mode: params.get('mode') === 'book' ? 'book' : 'section' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch, chapterId, lang]);

  /* ---------- keep the playing track in view ---------- */
  useEffect(() => {
    if (tab !== 'chapter' || !p.currentPart) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-part="${p.currentPart}"]`);
    node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [p.currentPart, tab]);

  const chapterMeta = useMemo(() => {
    if (!content) return null;
    return content[lang].chapters.find(c => c.id === chapterId) ?? null;
  }, [content, lang, chapterId]);

  /** la phrase prononcée en ce moment, et la leçon à laquelle elle appartient.
   *  Quand la lecture vient du bouton « livre complet », aucune leçon n'est
   *  déclarée : on la déduit de l'alignement de la piste en cours. */
  const live = useMemo(() => {
    if (!ch || p.chapter?.chapter !== chapterId || p.currentPart == null) return null;
    const declared = p.current?.lessonId ?? null;
    const candidates = declared
      ? [declared]
      : Object.keys(ch.sync ?? {}).filter(lid =>
          (ch.lessons[lid] ?? []).includes(p.currentPart as number) || ch.sync?.[lid]);
    for (const lid of candidates) {
      const hit = sentenceAt(ch.sync?.[lid], p.currentPart, p.time);
      if (hit) return { lessonId: lid, ...hit };
    }
    return null;
  }, [ch, chapterId, p.chapter?.chapter, p.currentPart, p.current, p.time]);

  /** le bloc dont la piste en cours est en train de lire le passage, même si la
   *  formulation enregistrée diffère du texte : évite un écran sans surlignage. */
  const blockNow = useMemo(() => {
    if (!ch || p.chapter?.chapter !== chapterId || p.currentPart == null) return null;
    if (live) return { lessonId: live.lessonId, block: live.block };
    for (const lid of Object.keys(ch.blocks ?? {})) {
      const m = ch.blocks[lid];
      for (const [bi, pn] of Object.entries(m)) {
        if (pn === p.currentPart) return { lessonId: lid, block: bi };
      }
    }
    return null;
  }, [ch, chapterId, p.chapter?.chapter, p.currentPart, live]);

  // en mode texte, la leçon qui joue s'ouvre toute seule
  useEffect(() => {
    if (tab !== 'text') return;
    const lid = p.current?.lessonId ?? live?.lessonId ?? null;
    if (lid && openLesson !== lid) setOpenLesson(lid);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, p.current?.lessonId, live?.lessonId]);

  const other = lang === 'ar' ? 'fr' : 'ar';

  if (!chapterId) {
    return <Library lang={lang} d={d} manifest={p.manifest} content={content} />;
  }
  const total = ch ? ch.parts.reduce((n, x) => n + x.dur, 0) : 0;

  if (!ch) {
    if (!chapterId) return <Library lang={lang} d={d} manifest={p.manifest} content={content} />;
    return (
      <div className="page shell listen">
        <div className="errBox"><p>{d.common.loading}</p></div>
      </div>
    );
  }

  const pct = p.duration ? Math.min(100, (p.time / p.duration) * 100) : 0;
  const here = p.chapter?.chapter === chapterId;



  return (
    <div className="page shell listen">
      <header className="listen__head">
        <Link className="listen__back" to={`/${lang}/curriculum`}>
          <IconArrowBack size={14} />{d.nav.curriculum}
        </Link>
        <h1 className="listen__title">{chapterMeta?.title ?? ch.title}</h1>
        <p className="listen__sub num">
          {d.listen.title} · {ch.parts.length} {d.listen.parts} · {spokenMinutes(ch.parts)} {d.listen.minutes}
        </p>

        <div className="listen__switch" role="tablist" aria-label={d.listen.title}>
          <button role="tab" aria-selected={tab === 'chapter'} className={tab === 'chapter' ? 'is-on' : ''}
            onClick={() => setTab('chapter')}>{d.listen.tabParts}</button>
          <button role="tab" aria-selected={tab === 'text'} className={tab === 'text' ? 'is-on' : ''}
            onClick={() => setTab('text')}>{d.listen.tabText}</button>
        </div>

        {tab === 'text' && (
          <div className="listen__tools">
            <label className="listen__follow">
              <input type="checkbox" checked={follow} onChange={e => setFollow(e.target.checked)} />
              <span>{d.listen.follow}</span>
            </label>
            <label className="listen__follow">
              <input type="checkbox" checked={onlyVoice} onChange={e => setOnlyVoice(e.target.checked)} />
              <span>{d.listen.onlyRecorded}</span>
            </label>
            <p className="listen__hint">{d.listen.recordedHint}</p>
          </div>
        )}
      </header>

      {notice && <p className="listen__notice" role="status">{notice}</p>}
      {p.sectionEnded && (
        <p className="listen__notice" role="status">
          {d.listen.sectionEnded}
          <button className="listen__again" onClick={() => {
            const lid = p.current?.lessonId;
            if (lid) p.playLesson(chapterId, lid);
          }}>{d.listen.replay}</button>
        </p>
      )}

      {/* ---------- transport ---------- */}
      <div className="tr">
        <div className="tr__bar">
          <input type="range" min={0} max={Math.max(1, p.duration || 1)} step={0.5}
            value={here ? p.time : 0}
            onChange={e => { if (here) p.seek(Number(e.target.value)); }}
            aria-label={d.listen.time} className="tr__range" />
          <span className="tr__times num">
            <span>{clockTime(here ? p.time : 0)}</span>
            <span>{clockTime(here ? (p.duration || 0) : 0)}</span>
          </span>
        </div>

        <div className="tr__row">
          <div className="tr__btns">
            <button className="tr__btn" onClick={p.prev} aria-label={d.listen.prev} title={d.listen.prev}>
              <IconArrowBack size={16} />
            </button>
            <button className="tr__btn tr__btn--skip" onClick={() => p.skip(-15)}
              aria-label={d.listen.skipBack} title={d.listen.skipBack}>
              <span className="num" dir="ltr">−15</span>
            </button>
            <button className="tr__btn tr__btn--play" onClick={() => {
              if (!here) p.playChapter(chapterId, { mode: p.mode });
              else p.toggle();
            }} aria-label={here && p.playing ? d.listen.pause : d.listen.play}>
              {here && p.playing ? <IconPause size={18} /> : <IconPlay size={18} />}
            </button>
            <button className="tr__btn tr__btn--skip" onClick={() => p.skip(15)}
              aria-label={d.listen.skipFwd} title={d.listen.skipFwd}>
              <span className="num" dir="ltr">+15</span>
            </button>
            <button className="tr__btn" onClick={p.next} aria-label={d.listen.next} title={d.listen.next}>
              <IconArrow size={16} />
            </button>
            <button className="tr__btn" onClick={p.stop} aria-label={d.listen.stop} title={d.listen.stop}>
              <IconStop size={14} />
            </button>
          </div>

          <div className="tr__now">
            <p className="tr__nowK">{d.listen.now}</p>
            <p className="tr__nowV num">
              {here && p.current
                ? `${d.listen.part} ${p.current.part.n} ${d.listen.of} ${ch.parts.length}`
                : `${d.listen.part} ${params.get('part') ?? 1} ${d.listen.of} ${ch.parts.length}`}
            </p>
          </div>

          <div className="tr__opts">
            <label className="tr__opt">
              <span>{d.listen.speed}</span>
              <select value={p.rate} onChange={e => p.setRate(Number(e.target.value))}>
                {[0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2].map(r => <option key={r} value={r}>{r}×</option>)}
              </select>
            </label>
            <label className="tr__opt tr__opt--vol">
              <IconVolume size={14} />
              <input type="range" min={0} max={1} step={0.05} value={p.volume}
                onChange={e => p.setVolume(Number(e.target.value))} aria-label={d.listen.volume} />
            </label>
            <label className="tr__check">
              <input type="checkbox" checked={p.autoNext} onChange={e => p.setAutoNext(e.target.checked)} />
              <span>{d.listen.autoNext}</span>
            </label>
            <label className="tr__check">
              <input type="checkbox" checked={p.mode === 'book'}
                onChange={e => p.setMode(e.target.checked ? 'book' : 'section')} />
              <span>{d.listen.modeBook}</span>
            </label>
            <label className="tr__opt">
              <span>{d.listen.sleep}</span>
              <select value={sleep} onChange={e => { setSleep(Number(e.target.value)); setNotice(null); }}>
                <option value={0}>{d.listen.sleepOff}</option>
                {[5, 10, 15, 30, 45, 60].map(m => <option key={m} value={m}>{m} {d.listen.minutes}</option>)}
              </select>
            </label>
            {sleepLeft > 0 && <span className="tr__left num">{clockTime(sleepLeft)}</span>}
          </div>
        </div>
      </div>

      {/* ---------- content ---------- */}
      {tab === 'chapter' ? (
        <div className="plist" ref={listRef}>
          {ch.parts.map(part => {
            const on = here && p.currentPart === part.n;
            const done = here && p.currentPart != null && part.n < p.currentPart;
            return (
              <button key={part.id} data-part={part.n}
                className={`prow${on ? ' is-on' : ''}${done ? ' is-done' : ''}`}
                onClick={() => {
                  if (here) p.seekPart(part.n);
                  else p.playChapter(chapterId, { from: part.n, mode: p.mode });
                }}
                title={d.listen.jump}>
                <span className="prow__n num">{String(part.n).padStart(2, '0')}</span>
                <span className="prow__main">
                  <span className="prow__id">{part.id}</span>
                  <span className="prow__txt">{part.text.slice(0, 150)}{part.text.length > 150 ? '…' : ''}</span>
                </span>
                <span className="prow__dur num">{clockTime(part.dur)}</span>
                {on && <span className="prow__wave" aria-hidden="true"><i /><i /><i /></span>}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="tview">
          {chapterMeta?.lessons.map(les => (
            <TextLesson key={les.id} lessonId={les.id} title={les.title}
              open={openLesson === les.id}
              onToggle={() => setOpenLesson(o => (o === les.id ? null : les.id))}
              activePart={here ? p.currentPart : null}
              onPlay={() => p.playLesson(chapterId, les.id)}
              parts={ch.lessons[les.id] ?? []}
              blockMap={ch.blocks[les.id] ?? {}}
              sync={ch.sync?.[les.id]}
              live={live && live.lessonId === les.id ? live : null}
              blockNow={blockNow && blockNow.lessonId === les.id ? blockNow.block : null}
              follow={follow}
              onlyVoice={onlyVoice}
              onSeekSentence={p.seek}
              playing={here}
              lang={lang} d={d} />
          ))}
        </div>
      )}

      <footer className="listen__foot">
        <span className="num">{cumulative(ch, here ? p.currentPart : null)}</span>
        <Link className="btn btn--ghost btn--sm" to={`/${lang}/listen/${chapterId}`}
          onClick={() => setParams({})}>
          <IconClose size={13} />{d.listen.modeSection}
        </Link>
        <span className="listen__keys">{d.listen.shortcuts}</span>
        <Link className="btn btn--ghost btn--sm" to={`/${other}/listen/${chapterId}`}>
          <IconSpeaker size={13} />{other === 'ar' ? d.arabic : d.french}
        </Link>
      </footer>
    </div>
  );
}

function cumulative(ch: ChapterAudio, current: number | null): string {
  if (!current) return '';
  const done = ch.parts.filter(x => x.n < current).reduce((n, x) => n + x.dur, 0);
  const total = ch.parts.reduce((n, x) => n + x.dur, 0);
  return `${Math.round((done / total) * 100)} % · ${clockTime(done)} / ${clockTime(total)}`;
}

/* ---------- one lesson of the book, with the spoken blocks marked ---------- */

function TextLesson({
  lessonId, title, open, onToggle, activePart, onPlay, parts, blockMap, sync, live, blockNow, follow,
  onlyVoice, onSeekSentence, playing, lang, d,
}: {
  lessonId: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  activePart: number | null;
  onPlay: () => void;
  parts: number[];
  blockMap: Record<string, number>;
  sync?: Record<string, SentenceSync[]>;
  live: { block: string; sentence: SentenceSync } | null;
  /** bloc en cours de lecture quand la formulation enregistrée diffère du texte */
  blockNow: string | null;
  follow: boolean;
  onlyVoice: boolean;
  onSeekSentence: (t: number) => void;
  playing: boolean;
  lang: 'ar' | 'fr';
  d: ReturnType<typeof useApp>['d'];
}) {
  const { body } = useLessonBody(lessonId);
  const blocks = body?.[lang]?.blocks ?? [];
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef<HTMLSpanElement | null>(null);

  // la phrase prononcée est amenée au centre de la zone de lecture
  useEffect(() => {
    if (!follow || !open || !liveRef.current) return;
    liveRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [follow, open, live?.sentence.s, live?.sentence.p, live?.block]);

  return (
    <section className={`tles${open ? ' is-open' : ''}`}>
      <div className="tles__head">
        <button className="tles__toggle" onClick={onToggle} aria-expanded={open}>
          <span className="tles__chev" aria-hidden="true"><IconArrow size={13} /></span>
          <span className="tles__title">{title}</span>
          <span className="tles__parts num">
            {parts.length > 0 ? `${d.listen.parts} ${parts.join(', ')}` : d.listen.noAudio}
          </span>
        </button>
        <button className="tles__play" onClick={onPlay} title={d.listen.section}>
          <IconPlay size={13} />
        </button>
      </div>

      {open && (
        <div className="tles__body" ref={bodyRef}>
          {blocks.map((b, i) => {
            if (!('text' in b) || !b.text) return null;
            const bi = String(i);
            const pn = blockMap[bi];
            const rows = sync?.[bi];
            const isLiveBlock = live?.block === bi;
            // la piste lit ce bloc, mais la phrase exacte n'est pas alignée
            // (formulation différente à l'enregistrement) : on suit le bloc entier
            const isReading = !isLiveBlock && blockNow === String(i);
            const voiced = b.voice !== false;
            if (onlyVoice && !voiced) return null;
            const cls = `tles__p${isLiveBlock ? ' is-spoken' : ''}${isReading ? ' is-reading' : ''}${pn ? ' has-audio' : ''}${voiced ? '' : ' is-unvoiced'}`;

            if (b.type === 'h3') {
              return <h3 key={i} className={`tles__h${isLiveBlock ? ' is-spoken' : ''}${isReading ? ' is-reading' : ''}${voiced ? '' : ' is-unvoiced'}`}>
                {b.text}{!voiced && <span className="tles__nv">{d.listen.notRecorded}</span>}
              </h3>;
            }
            if (b.type === 'table') {
              return (
                <p key={i} className="tles__p">
                  {b.rows?.map(r => r.join(' · ')).join(' — ')}
                </p>
              );
            }
            // corps du texte : découpé en phrases cliquables dès qu'on connaît
            // l'horodatage ; sinon affiché tel quel
            if (!rows || !rows.length) {
              // la narration lit bien ce passage, mais avec d'autres mots que le
              // livre : on suit le bloc sans le découper (pas de faux découpage)
              const here = isReading;
              return <p key={i} ref={here ? (liveRef as unknown as React.Ref<HTMLParagraphElement>) : undefined}
                className={`${cls}${here ? ' is-spoken' : ''}`}>
                {b.text}{!voiced && <span className="tles__nv">{d.listen.notRecorded}</span>}
              </p>;
            }
            const pieces: React.ReactNode[] = [];
            let cursor = 0;
            rows.forEach((r, k) => {
              if (r.s > cursor) pieces.push(<span key={`g${k}`}>{b.text.slice(cursor, r.s)}</span>);
              const on = isLiveBlock && live?.sentence.s === r.s;
              pieces.push(
                <span
                  key={`s${k}`}
                  ref={on ? liveRef : undefined}
                  className={`sn${on ? ' is-said' : ''}`}
                  role="button"
                  tabIndex={playing ? 0 : -1}
                  title={d.listen.jumpSentence}
                  onClick={() => onSeekSentence(r.t0)}
                  onKeyDown={e => { if (e.key === 'Enter') onSeekSentence(r.t0); }}
                >{b.text.slice(r.s, r.e)}</span>,
              );
              cursor = r.e;
            });
            if (cursor < b.text.length) pieces.push(<span key="tail">{b.text.slice(cursor)}</span>);
            return <p key={i} className={cls}>{pieces}</p>;
          })}
        </div>
      )}
    </section>
  );
}

/* ---------- the whole library: ten chapters, both languages ---------- */

function Library({ lang, d, manifest, content }: {
  lang: 'ar' | 'fr';
  d: ReturnType<typeof useApp>['d'];
  manifest: ReturnType<typeof usePlayer>['manifest'];
  content: ReturnType<typeof useContent>['content'];
}) {
  const chapters = content?.[lang].chapters ?? [];
  const rows = chapters.map(c => ({ c, audio: manifest ? manifest[lang]?.[c.id] ?? null : null }))
    .filter(r => r.audio);
  const totalParts = rows.reduce((n, r) => n + (r.audio?.parts.length ?? 0), 0);
  const totalDur = rows.reduce((n, r) => n + (r.audio?.parts.reduce((m, p) => m + p.dur, 0) ?? 0), 0);
  const other: 'ar' | 'fr' = lang === 'ar' ? 'fr' : 'ar';

  return (
    <div className="page shell listen">
      <header className="listen__head">
        <h1 className="listen__title">{d.listen.title}</h1>
        <p className="listen__sub num">
          {rows.length} {d.meta.chapter} · {totalParts} {d.listen.parts} · {Math.round(totalDur / 60)} {d.listen.minutes}
        </p>
      </header>
      <div className="lib">
        {rows.map(({ c, audio }) => (
          <Link key={c.id} className="lib__row" to={`/${lang}/listen/${c.id}`}>
            <span className="lib__n num">{String(c.number).padStart(2, '0')}</span>
            <span className="lib__body">
              <span className="lib__title">{c.title}</span>
              <span className="lib__meta num">
                {audio!.parts.length} {d.listen.parts} · {spokenMinutes(audio!.parts)} {d.listen.minutes}
              </span>
            </span>
            <span className="lib__go" aria-hidden="true"><IconPlay size={14} /></span>
          </Link>
        ))}
      </div>
      <footer className="listen__foot">
        <span className="num">{formatNumber(totalParts, lang)}</span>
        <Link className="btn btn--ghost btn--sm" to={`/${other}/listen`}>
          <IconSpeaker size={13} />{other === 'ar' ? d.arabic : d.french}
        </Link>
      </footer>
    </div>
  );
}
