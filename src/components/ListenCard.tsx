import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { usePlayer } from '../lib/player-context';
import { getAudioManifest, chapterAudio, spokenMinutes, type ChapterAudio } from '../lib/audio';
import { IconPlay, IconPause, IconSpeaker, IconArrow } from './Icons';
import AudioBar from './AudioBar';
import './player.css';

/** The "Écouter" strip shown at the top of a lesson.
 *
 *  Two explicit choices: read the section on screen, or read the whole book
 *  from this chapter onwards in the dedicated listening window.
 */
export default function ListenCard({
  chapterId, lessonId, fallbackText, fallbackTitle,
}: { chapterId: string; lessonId: string; fallbackText?: string; fallbackTitle?: string }) {
  const { lang, d } = useApp();
  const p = usePlayer();
  const [ch, setCh] = useState<ChapterAudio | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    getAudioManifest()
      .then(m => { if (alive) { setCh(chapterAudio(m, lang, chapterId)); setLoaded(true); } })
      .catch(() => setLoaded(true));
    return () => { alive = false; };
  }, [lang, chapterId]);

  if (!loaded) return null;
  if (!ch || !ch.parts.length) {
    // no recording for this chapter: the browser's own voice still reads it
    if (fallbackText) {
      return (
        <div className="lcard lcard--off">
          <span className="lcard__icon" aria-hidden="true"><IconSpeaker size={16} /></span>
          <div className="lcard__body">
            <p className="lcard__k">{d.audio.heading}</p>
            <p className="lcard__meta">{d.listen.noAudio}</p>
            <AudioBar text={fallbackText} title={fallbackTitle ?? d.audio.heading} />
          </div>
        </div>
      );
    }
    return <div className="lcard lcard--off">{d.listen.noAudio}</div>;
  }

  const mine = ch.lessons[lessonId] ?? [];
  const here = p.chapter?.chapter === chapterId;
  const playingHere = here && p.playing;

  return (
    <div className="lcard" id="lesson-listen">
      <span className="lcard__icon" aria-hidden="true"><IconSpeaker size={17} /></span>

      <div className="lcard__body">
        <p className="lcard__k">{d.listen.title}</p>
        <p className="lcard__meta num">
          {ch.parts.length} {d.listen.parts} · {spokenMinutes(ch.parts)} {d.listen.minutes}
          {mine.length > 0 && (
            <span className="lcard__badge">
              {d.listen.section} · {mine.length} {d.listen.parts}
            </span>
          )}
        </p>
      </div>

      <div className="lcard__actions">
        {mine.length > 0 && (
          <button className="btn btn--gold btn--sm"
            onClick={() => {
              if (playingHere && p.current?.lessonId === lessonId) p.toggle();
              else p.playLesson(chapterId, lessonId);
            }}>
            {playingHere && p.current?.lessonId === lessonId
              ? <><IconPause size={14} />{d.listen.pause}</>
              : <><IconPlay size={14} />{d.listen.section}</>}
          </button>
        )}
        <Link className="btn btn--ghost btn--sm" to={`/${lang}/listen/${chapterId}?mode=book`}>
          <IconSpeaker size={14} />{d.listen.book}
          <IconArrow size={13} />
        </Link>
      </div>
    </div>
  );
}
