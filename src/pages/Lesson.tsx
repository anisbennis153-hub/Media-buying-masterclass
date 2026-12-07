import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp, useProgress } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import { lessonById, neighbours, lessonInOtherLang, useLessonBody, assetUrl } from '../lib/content';
import { store } from '../lib/storage';
import Blocks, { FigureBlock } from '../components/Blocks';
import ListenCard from '../components/ListenCard';
import EditorialBlock from '../components/EditorialBlock';
import { useEditorial } from '../lib/editorial-context';
import {
  IconArrow, IconArrowBack, IconBookmark, IconCheck, IconClock, IconClose,
  IconFocus, IconList, IconNote, IconType, IconSpeaker,
} from '../components/Icons';
import './lesson.css';

export default function Lesson() {
  const { lang, d, content, contentStatus, reading, setReading, focus, setFocus, setLang } = useApp();
  const { lessonId = '' } = useParams();
  const navigate = useNavigate();
  const { progress, bookmarks, notes, toggleDone, toggleBookmark, saveNote } = useProgress();
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  const [tocOpen, setTocOpen] = useState(false);
  const { editorial } = useEditorial();
  const [audioOpen, setAudioOpen] = useState(false);
  const [bar, setBar] = useState(0);
  const articleRef = useRef<HTMLElement | null>(null);

  const found = content ? lessonById(content, lang, lessonId) : null;
  const { body: lessonFile, status: bodyStatus } = useLessonBody(lessonId);
  const alt = content ? lessonInOtherLang(content, lang, lessonId) : null;
  const nav = content ? neighbours(content, lang, lessonId) : null;

  // remember the learner's place for this edition
  useEffect(() => {
    if (found) store.setLast(lang, { lessonId: found.lesson.id, chapterId: found.chapter.id });
  }, [found, lang]);

  // auto-save the note, debounced
  useEffect(() => {
    if (!found) return;
    setNoteDraft(notes[found.lesson.id] ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, lang]);

  useEffect(() => {
    if (!found) return;
    const t = setTimeout(() => {
      if (noteDraft.trim() !== (notes[found.lesson.id] ?? '').trim()) saveNote(found.lesson.id, noteDraft);
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteDraft]);

  useEffect(() => {
    const onScroll = () => {
      const el = articleRef.current;
      if (!el) return;
      const start = el.offsetTop;
      const scrolled = window.scrollY - start + 120;
      const pct = Math.min(1, Math.max(0, scrolled / Math.max(1, el.offsetHeight)));
      setBar(pct * 100);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [lessonId]);

  useEffect(() => {
    document.documentElement.setAttribute('data-focus', focus ? 'true' : 'false');
    return () => { document.documentElement.removeAttribute('data-focus'); };
  }, [focus]);

  const body = lessonFile?.[lang] ?? null;
  const blocks = body?.blocks ?? [];
  const figures = body?.figures ?? [];
  const orphanFigures = body?.orphanFigures ?? [];

  // the text handed to the browser's own speech engine: title + every block, verbatim
  const speechText = useMemo(() => blocks
    .map(b => ('text' in b ? b.text : ''))
    .filter((t): t is string => Boolean(t && t.trim()))
    .join('. '), [blocks]);

  const headings = useMemo(() => blocks
    .map((b, i) => ({ b, i }))
    .filter(x => x.b.type === 'h3')
    .map(x => ({ id: `${lessonId}-h${x.i}`, text: (x.b as { text: string }).text, i: x.i })),
  [blocks, lessonId]);

  if (!content) {
    return (
      <div className="page shell">
        <div className="errBox">
          <p>{contentStatus === 'error' ? d.common.error : d.common.loading}</p>
          {contentStatus === 'error' && (
            <button className="btn btn--ghost btn--sm" onClick={() => location.reload()}>{d.common.retry}</button>
          )}
        </div>
      </div>
    );
  }

  if (!found) {
    return (
      <div className="page shell">
        <div className="errBox">
          <span className="bigNum">404</span>
          <p>{d.notFound.body}</p>
          <Link className="btn btn--gold btn--sm" to={`/${lang}/curriculum`}>{d.notFound.curriculum}</Link>
        </div>
      </div>
    );
  }

  const { chapter, lesson } = found;
  const chapterPlain = chapter.title.replace(/^[^:：]*[:：]\s*/, '').trim() || chapter.title;
  const isDone = Boolean(progress[lesson.id]);
  const isMarked = bookmarks.includes(lesson.id);
  const part = content[lang].parts.find(p => p.id === chapter.partId);
  const other = lang === 'ar' ? 'fr' : 'ar';
  const otherLabel = other === 'ar' ? d.arabic : d.french;

  // arriver depuis la boîte à outils avec #b12 : on se place sur le bloc visé
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    const el = document.getElementById(hash);
    if (el) {
      el.scrollIntoView({ block: 'center' });
      el.classList.add('is-target');
      const t = setTimeout(() => el.classList.remove('is-target'), 2400);
      return () => clearTimeout(t);
    }
  }, [lesson?.id]);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTocOpen(false);
  };

  const cycleSize = () => {
    const order = ['sm', 'md', 'lg', 'xl'] as const;
    setReading(order[(order.indexOf(reading) + 1) % order.length]);
  };

  return (
    <div className={`lesson${focus ? ' lesson--focus' : ''}`}>
      <div className="readBar" style={{ width: `${bar}%` }} aria-hidden="true" />

      <div className="shell lesson__wrap">
        {/* ---------- left rail ---------- */}
        <aside className="lesson__side" aria-label={d.lesson.outline}>
          <nav className="rail">
            <Link className="rail__back" to={`/${lang}/curriculum`}>
              <IconArrowBack size={14} />{d.nav.curriculum}
            </Link>

            <p className="rail__chapterLabel">
              {d.meta.chapter} {formatNumber(chapter.number, lang)}
              {part ? ` · ${d.meta.part} ${formatNumber(part.number, lang)}` : ''}
            </p>
            <p className="rail__chapterTitle">{chapter.title}</p>

            <ul className="rail__lessons">
              {chapter.lessons.map(l => {
                const active = l.id === lesson.id;
                const done = Boolean(progress[l.id]);
                return (
                  <li key={l.id}>
                    <Link className={`rail__lesson${active ? ' is-active' : ''}`} to={`/${lang}/lesson/${l.id}`}
                      aria-current={active ? 'page' : undefined}>
                      <span className={`rail__state${done ? ' is-done' : ''}`} aria-hidden="true">
                        {done ? <IconCheck size={10} /> : null}
                      </span>
                      <span className="rail__lessonTitle">{l.title}</span>
                      <span className="rail__min num">{l.minutes}′</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="rail__progress">
              <span className="num">
                {formatNumber(nav?.index != null ? nav.index + 1 : 0, lang)} {d.meta.of} {formatNumber(nav?.total ?? 0, lang)}
              </span>
              <span className="rail__bar" aria-hidden="true">
                <span style={{ width: `${nav ? ((nav.index + 1) / nav.total) * 100 : 0}%` }} />
              </span>
            </div>
          </nav>
        </aside>

        {/* ---------- article ---------- */}
        <article className="lesson__main" ref={articleRef}>
          <header className="lesson__head">
            <div className="crumbs">
              <Link to={`/${lang}`}>{d.nav.home}</Link>
              <span className="crumbs__sep">/</span>
              <Link to={`/${lang}/curriculum`}>{d.nav.curriculum}</Link>
              <span className="crumbs__sep">/</span>
              <Link to={`/${lang}/curriculum#${chapter.id}`}>{d.meta.chapter} {chapter.number}</Link>
            </div>

            <div className="lesson__badges">
              <span className={`tag ${lesson.kind === 'assessment' ? 'tag--gold' : ''}`}>
                {lesson.kind === 'assessment'
                  ? (lang === 'ar' ? 'اختبار' : 'Quiz')
                  : lesson.kind === 'application'
                    ? (lang === 'ar' ? 'تطبيق' : 'Pratique')
                    : (lang === 'ar' ? 'قراءة' : 'Lecture')}
              </span>
              <span className="tag num"><IconClock size={12} />{lesson.minutes} {d.curriculum.minutes}</span>
              <span className="tag num">{formatNumber(lesson.words, lang)} {d.meta.words}</span>
              {blocks.some(b => b.page) && (
                <span className="tag num">{d.common.page} {
                  Math.min(...blocks.filter(b => b.page).map(b => b.page as number))
                }</span>
              )}
            </div>

            <h1 className="lesson__title">{lesson.title}</h1>
            <p className="lesson__chapterLine">{chapterPlain}</p>

            <div className="lesson__tools">
              <button className={`tool${isDone ? ' is-on' : ''}`} onClick={() => toggleDone(lesson.id)}
                aria-pressed={isDone}>
                <IconCheck size={15} />
                {isDone ? d.lesson.markedDone : d.lesson.markDone}
              </button>
              <button className={`tool${isMarked ? ' is-on' : ''}`} onClick={() => toggleBookmark(lesson.id)}
                aria-pressed={isMarked}>
                <IconBookmark size={15} />
                {isMarked ? d.lesson.bookmarked : d.lesson.bookmark}
              </button>
              <button className={`tool${noteOpen ? ' is-on' : ''}`} onClick={() => setNoteOpen(v => !v)}
                aria-expanded={noteOpen}>
                <IconNote size={15} />{d.lesson.notes}
                {notes[lesson.id] ? <span className="tool__dot" aria-hidden="true" /> : null}
              </button>
              <span className="tool__sep" aria-hidden="true" />
              <div className="tool__group" role="group" aria-label={d.lesson.theme}>
                <button className="tool tool--icon" onClick={() => setReading('sm')}
                  aria-label={d.lesson.fontSmaller} aria-pressed={reading === 'sm'}>A−</button>
                <button className="tool tool--icon tool--txt" onClick={cycleSize}
                  aria-label={d.lesson.fontLarger} title={`${d.lesson.fontLarger} (${reading})`}>
                  <IconType size={15} />
                </button>
                <button className="tool tool--icon" onClick={() => setReading('xl')}
                  aria-label={d.lesson.fontLarger} aria-pressed={reading === 'xl'}>A+</button>
              </div>
              <button className={`tool tool--icon${focus ? ' is-on' : ''}`} onClick={() => setFocus(!focus)}
                aria-pressed={focus} aria-label={focus ? d.lesson.exitFocus : d.lesson.focusMode}
                title={focus ? d.lesson.exitFocus : d.lesson.focusMode}>
                <IconFocus size={15} />
              </button>
              <span className="tool__sep" aria-hidden="true" />
              {editorial.settings.audioEnabled && (
              <button className={`tool tool--icon${audioOpen ? ' is-on' : ''}`}
                onClick={() => {
                  setAudioOpen(true);
                  document.getElementById('lesson-listen')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
                }}
                aria-label={d.listen.open} title={d.listen.open}>
                <IconSpeaker size={15} />
              </button>)}
              {headings.length > 0 && (
                <button className="tool tool--icon lesson__tocBtn" onClick={() => setTocOpen(true)}
                  aria-label={d.lesson.outline} title={d.lesson.outline}>
                  <IconList size={15} />
                </button>
              )}
            </div>

            <ListenCard chapterId={chapter.id} lessonId={lesson.id}
              fallbackText={speechText}
              fallbackTitle={`${lesson.title.replace(/^\d+\.\s*/, '')}. ${chapterPlain}`} />

            <EditorialBlock target={`lesson:${lesson.id}`} />

            {!alt && (
              <div className="notice">
                <span className="notice__title">{d.lesson.notAvailable}</span>
                <p>{d.lesson.notAvailableBody}</p>
                <button className="btn btn--ghost btn--sm"
                  onClick={() => { setLang(other); navigate(`/${other}/lesson/${lesson.id}`); }}>
                  {otherLabel}
                </button>
              </div>
            )}
          </header>

          <div className="prose lesson__prose">
            {bodyStatus === 'loading' && (
              <>
                <div className="skeleton" style={{ height: 15, width: '92%', marginBottom: 14 }} />
                <div className="skeleton" style={{ height: 15, width: '86%', marginBottom: 14 }} />
                <div className="skeleton" style={{ height: 15, width: '78%', marginBottom: 26 }} />
                <div className="skeleton" style={{ height: 15, width: '90%', marginBottom: 14 }} />
                <div className="skeleton" style={{ height: 15, width: '70%' }} />
              </>
            )}
            {bodyStatus === 'error' && (
              <div className="errBox"><p>{d.common.error}</p></div>
            )}
            {body && <Blocks blocks={blocks} lang={lang} idPrefix={lesson.id} figures={figures} />}
          </div>

          {orphanFigures.length > 0 && (
            <section className="lesson__figs">
              <h2 className="lesson__sectionTitle">{d.lesson.figures}</h2>
              <div className="lesson__figGrid">
                {orphanFigures.map(f => <FigureBlock key={f.id} fig={f} lang={lang} />)}
              </div>
            </section>
          )}

          {noteOpen && (
            <section className="notes" aria-label={d.lesson.notes}>
              <div className="notes__head">
                <h2 className="lesson__sectionTitle"><IconNote size={15} />{d.lesson.notes}</h2>
                <button className="tool tool--icon" onClick={() => setNoteOpen(false)} aria-label={d.common.close}>
                  <IconClose size={14} />
                </button>
              </div>
              <textarea value={noteDraft} onChange={e => setNoteDraft(e.target.value)}
                placeholder={d.lesson.notesPlaceholder} rows={6} />
              <p className="notes__hint">{d.lesson.notesSaved}</p>
            </section>
          )}

          <footer className="lesson__foot">
            <button className={`btn ${isDone ? 'btn--ghost' : 'btn--gold'} btn--block`}
              onClick={() => toggleDone(lesson.id)}>
              <IconCheck size={16} />{isDone ? d.lesson.markedDone : d.lesson.markDone}
            </button>

            <nav className="lesson__pager" aria-label={d.nav.curriculum}>
              {nav?.prev ? (
                <Link className="pager pager--prev" to={`/${lang}/lesson/${nav.prev.lesson.id}`}>
                  <span className="pager__k"><IconArrowBack size={13} />{d.lesson.prev}</span>
                  <span className="pager__t">{nav.prev.lesson.title}</span>
                  <span className="pager__c">{nav.prev.chapter.title}</span>
                </Link>
              ) : <span />}
              {nav?.next ? (
                <Link className="pager pager--next" to={`/${lang}/lesson/${nav.next.lesson.id}`}>
                  <span className="pager__k">{d.lesson.next}<IconArrow size={13} /></span>
                  <span className="pager__t">{nav.next.lesson.title}</span>
                  <span className="pager__c">{nav.next.chapter.title}</span>
                </Link>
              ) : <span />}
            </nav>
          </footer>
        </article>

        {/* ---------- right rail: figures + chapter meta ---------- */}
        <aside className="lesson__meta" aria-label={d.meta.position}>
          <div className="metacard">
            <p className="metacard__k">{d.meta.position}</p>
            <p className="metacard__v num">
              {formatNumber((nav?.index ?? 0) + 1, lang)} / {formatNumber(nav?.total ?? 0, lang)}
            </p>
            <span className="metacard__bar" aria-hidden="true">
              <span style={{ width: `${nav ? ((nav.index + 1) / nav.total) * 100 : 0}%` }} />
            </span>
            <p className="metacard__sub">{chapter.title}</p>
          </div>

          {figures.length > 0 && (
            <div className="metacard">
              <p className="metacard__k">{d.lesson.figures}</p>
              <div className="metacard__thumbs">
                {figures.map(f => (
                  <a key={f.id} href={assetUrl(`figures/${f.jpg}`)} target="_blank" rel="noreferrer"
                    className="metacard__thumb">
                    <img src={assetUrl(`figures/${f.file}`)} alt="" loading="lazy" />
                    <span className="num">{f.page}</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          <Link className="metacard metacard--link" to={`/${lang}/quiz`}>
            <p className="metacard__k">{d.nav.quiz}</p>
            <p className="metacard__linkText">{lang === 'ar' ? 'اختبر فهمك لهذا الفصل' : 'Testez votre compréhension'}</p>
            <IconArrow size={15} />
          </Link>
        </aside>
      </div>

      {tocOpen && (
        <div className="sheet" role="dialog" aria-modal="true" aria-label={d.lesson.outline}>
          <button className="sheet__scrim" onClick={() => setTocOpen(false)} aria-label={d.common.close} />
          <div className="sheet__panel">
            <div className="sheet__head">
              <h2>{d.lesson.outline}</h2>
              <button className="tool tool--icon" onClick={() => setTocOpen(false)} aria-label={d.common.close}>
                <IconClose size={16} />
              </button>
            </div>
            <ul>
              {headings.map(h => (
                <li key={h.id}>
                  <button onClick={() => jumpTo(h.id)}>{h.text}</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {focus && (
        <button className="focusExit" onClick={() => setFocus(false)}>
          <IconClose size={14} />{d.lesson.exitFocus}
        </button>
      )}
      <span className="sr-only" aria-live="polite">
        {isDone ? d.lesson.markedDone : ''}
      </span>
    </div>
  );
}
