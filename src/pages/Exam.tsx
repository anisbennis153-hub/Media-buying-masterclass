import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useExam } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { store } from '../lib/storage';
import { toLatinLetter } from './Quizzes';
import {
  IconArrow, IconCheck, IconClose, IconClock, IconRefresh, IconTarget, IconTimer, IconTrophy,
} from '../components/Icons';
import './exam.css';

type Phase = 'intro' | 'run' | 'done';

export default function Exam() {
  const { lang, d, content } = useApp();
  const { data, status } = useExam();
  const exam = data?.langs[lang];
  const questions = exam?.questions ?? [];

  const [phase, setPhase] = useState<Phase>('intro');
  const [timed, setTimed] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [left, setLeft] = useState((data?.duration ?? 60) * 60);
  const [reviewOpen, setReviewOpen] = useState(false);
  const timer = useRef<number | null>(null);

  const best = useMemo(() => store.getExam(lang)['final'], [lang]);
  const threshold = data?.threshold ?? 85;
  const startedAt = useRef<number>(0);

  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);

  const start = (withTimer: boolean) => {
    setAnswers({}); setPhase('run'); setTimed(withTimer); setReviewOpen(false);
    setLeft((data?.duration ?? 60) * 60);
    startedAt.current = Date.now();
    if (withTimer) {
      timer.current = window.setInterval(() => {
        setLeft(v => {
          if (v <= 1) { window.clearInterval(timer.current!); setPhase('done'); return 0; }
          return v - 1;
        });
      }, 1000);
    }
  };

  const submit = () => {
    if (timer.current) window.clearInterval(timer.current);
    setPhase('done');
  };

  const score = questions.filter(q => toLatinLetter(answers[q.n]) === toLatinLetter(q.answer)).length;
  const pct = Math.round((score / Math.max(1, questions.length)) * 100);
  const passed = pct >= threshold;

  useEffect(() => {
    if (phase !== 'done' || !questions.length) return;
    store.setExamResult(lang, 'final', {
      best: score, total: questions.length, at: Date.now(), tries: 0, passed,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const source = exam?.source ? content?.[lang].chapters.find(c => c.lessons.some(l => l.id === exam.source)) : null;
  const sourceLesson = exam?.source;

  if (status === 'error') return <div className="shell"><div className="errBox"><p>{d.common.error}</p></div></div>;

  return (
    <div className="shell exam">
      <header className="exam__head">
        <p className="eyebrow">{d.nav.quiz}</p>
        <h1>{d.exam.title}</h1>
        <p className="mol">{d.exam.lead}</p>
        <div className="exam__kpis">
          <span className="tag num"><IconTarget size={12} />{formatNumber(questions.length, lang)} {d.quiz.questions}</span>
          <span className="tag num"><IconTimer size={12} />{d.exam.duration} {d.exam.minutes}</span>
          <span className="tag num"><IconTrophy size={12} />{threshold} %</span>
          {best && <span className="tag num"><IconCheck size={12} />{d.exam.score} : {best.best}/{best.total}</span>}
        </div>
      </header>

      {status === 'loading' && <p className="mol">{d.common.loading}</p>}

      {phase === 'intro' && questions.length > 0 && (
        <section className="exam__intro">
          <div className="exam__note">{exam?.title}</div>
          <p className="exam__hint">{d.exam.disclaimer}</p>
          <div className="exam__start">
            <button className="btn btn--gold" onClick={() => start(false)}>{d.exam.start}<IconArrow size={15} /></button>
            <button className="btn btn--ghost" onClick={() => start(true)}>
              <IconTimer size={15} />{d.exam.startTimer}
            </button>
          </div>
          <p className="exam__src">
            {d.exam.keySource}
            {sourceLesson && <> · <Link to={`/${lang}/lesson/${sourceLesson}`}>{d.practice.openSource}</Link></>}
          </p>
        </section>
      )}

      {phase === 'run' && (
        <>
          <div className="exam__bar">
            <span className="num">{d.exam.question} {formatNumber(Object.keys(answers).length, lang)} / {formatNumber(questions.length, lang)}</span>
            {timed && (
              <span className={`exam__timer num${left < 300 ? ' is-low' : ''}`}>
                <IconClock size={13} />{mm}:{ss}
              </span>
            )}
            <button className="btn btn--gold btn--sm" onClick={submit}>{d.exam.submit}</button>
          </div>

          <ol className="exam__list">
            {questions.map(q => (
              <li key={q.n} className="exam__q">
                <p className="exam__stem"><span className="num exam__n">{q.n}</span>{q.stem}</p>
                <div className="exam__opts" role="radiogroup" aria-label={`${d.exam.question} ${q.n}`}>
                  {q.options.map((o, oi) => {
                    const on = toLatinLetter(answers[q.n]) === toLatinLetter(o.label);
                    return (
                      <button key={`${o.label}-${oi}`} role="radio" aria-checked={on}
                        className={`exam__opt${on ? ' is-on' : ''}`}
                        onClick={() => setAnswers(a => ({ ...a, [q.n]: o.label }))}>
                        <span className="exam__letter num" aria-hidden="true">{o.label}</span>
                        <span>{o.text}</span>
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ol>
          <div className="exam__foot">
            <button className="btn btn--gold" onClick={submit}>{d.exam.submit}</button>
          </div>
        </>
      )}

      {phase === 'done' && (
        <section className={`exam__result${passed ? ' is-passed' : ''}`}>
          <p className="exam__resultK">{d.exam.submitted}</p>
          <p className="exam__score num">{score}<span>/{questions.length}</span></p>
          <p className="exam__pct num">{pct} %</p>
          <p className="exam__verdict">{passed ? d.exam.passed : d.exam.failed}</p>
          {left === 0 && timed && <p className="exam__timeup">{d.exam.timeUp}</p>}
          <div className="exam__actions">
            <button className="btn btn--gold" onClick={() => start(timed)}>
              <IconRefresh size={15} />{d.exam.retake}
            </button>
            <button className="btn btn--ghost" onClick={() => setReviewOpen(v => !v)}>
              {d.exam.review}
            </button>
          </div>
        </section>
      )}

      {phase === 'done' && reviewOpen && (
        <ol className="exam__list exam__list--review">
          {questions.map(q => {
            const given = answers[q.n];
            const ok = toLatinLetter(given) === toLatinLetter(q.answer);
            return (
              <li key={q.n} className={`exam__q${ok ? ' is-ok' : ' is-ko'}`}>
                <p className="exam__stem">
                  <span className="num exam__n">{q.n}</span>{q.stem}
                  <span className={`exam__badge${ok ? ' is-ok' : ' is-ko'}`}>
                    {ok ? <IconCheck size={12} /> : <IconClose size={12} />}
                    {ok ? d.exam.correct : d.exam.wrong}
                  </span>
                </p>
                <ul className="exam__optsView">
                  {q.options.map((o, oi) => (
                    <li key={`${o.label}-${oi}`}
                      className={`${toLatinLetter(o.label) === toLatinLetter(q.answer) ? 'is-right' : ''}${toLatinLetter(o.label) === toLatinLetter(given) && !ok ? ' is-picked' : ''}`}>
                      <span className="num">{o.label}</span>{o.text}
                    </li>
                  ))}
                </ul>
                <p className="exam__ansLine">
                  {given ? `${d.exam.yourAnswer} : ${given}. ` : `${d.exam.unanswered}. `}
                  <strong>{d.exam.rightAnswer} : {q.answer}.</strong>
                </p>
              </li>
            );
          })}
        </ol>
      )}

      {phase !== 'run' && (
        <p className="exam__src exam__src--foot">
          {data?.note[lang]}
          {source && <> · <Link to={`/${lang}/curriculum#${source.id}`}>{d.meta.chapter} {source.number}</Link></>}
        </p>
      )}
    </div>
  );
}
