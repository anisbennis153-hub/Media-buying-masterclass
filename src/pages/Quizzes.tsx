import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useQuizzes } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import { store } from '../lib/storage';
import type { QuizChapter } from '../lib/types';
import { IconArrow, IconCheck, IconClose, IconTarget, IconClock, IconChart } from '../components/Icons';
import './quizzes.css';

type Answers = Record<number, string>;

/**
 * The Arabic edition prints its options as أ / ب / ج / د / ه while the stored
 * answer is always the Latin letter (A…E). Comparing them raw made every Arabic
 * exam score 0, so both sides are normalised before the check.
 */
const AR2LAT: Record<string, string> = {
  'أ': 'A', 'ا': 'A', 'إ': 'A', 'آ': 'A', 'ٱ': 'A',
  'ب': 'B', 'ج': 'C', 'د': 'D', 'ه': 'E', 'ة': 'E', 'و': 'E',
};
export const toLatinLetter = (v?: string | null) => {
  if (!v) return '';
  const c = v.trim().charAt(0);
  return AR2LAT[c] ?? c.toUpperCase();
};
const isCorrect = (given: string | undefined, answer: string | null | undefined) =>
  Boolean(answer) && toLatinLetter(given) === toLatinLetter(answer);

export default function Quizzes() {
  const { lang, d, content } = useApp();
  const { quizzes, status } = useQuizzes();
  const [params, setParams] = useSearchParams();
  const [answers, setAnswers] = useState<Answers>({});
  const [submitted, setSubmitted] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const list = quizzes?.[lang] ?? [];
  const selectedId = params.get('ch') ?? list[0]?.chapterId ?? '';
  const quiz: QuizChapter | undefined = useMemo(
    () => list.find(q => q.chapterId === selectedId) ?? list[0], [list, selectedId]);

  useEffect(() => { setAnswers({}); setSubmitted(false); setShowKey(false); }, [selectedId, lang]);

  const ed = content?.[lang];
  const chapter = quiz ? ed?.chapters.find(c => c.id === `MBM-${quiz.chapterId}`) : null;

  const answered = Object.keys(answers).length;
  const correct = quiz
    ? quiz.questions.filter(q => isCorrect(answers[q.n], q.answer)).length
    : 0;
  const gradable = quiz ? quiz.questions.filter(q => q.answer).length : 0;

  const choose = (n: number, label: string) => {
    if (submitted) return;
    setAnswers(a => ({ ...a, [n]: label }));
  };

  const submit = () => {
    setSubmitted(true);
    if (!quiz) return;
    const results = store.getQuizResults(lang);
    results[quiz.chapterId] = {
      score: quiz.questions.filter(q => isCorrect(answers[q.n], q.answer)).length,
      total: quiz.questions.filter(q => q.answer).length,
      at: Date.now(),
    };
    store.setQuizResults(lang, results);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const retake = () => { setAnswers({}); setSubmitted(false); setShowKey(false); };

  const totalQuestions = list.reduce((s, q) => s + q.questions.length, 0);

  if (status === 'error') {
    return <div className="page shell"><div className="errBox"><p>{d.common.error}</p></div></div>;
  }

  return (
    <div className="page shell">
      <header className="pageHead">
        <div className="crumbs">
          <Link to={`/${lang}`}>{d.nav.home}</Link>
          <span className="crumbs__sep">/</span>
          <span>{d.nav.quiz}</span>
        </div>
        <h1 className="pageHead__title">{d.quiz.title}</h1>
        <p className="pageHead__lead">{d.quiz.lead}</p>
        <div className="quizKpis">
          <span className="tag num"><IconTarget size={12} />{formatNumber(list.length, lang)} · {d.meta.chapter}</span>
          <span className="tag num"><IconChart size={12} />{formatNumber(totalQuestions, lang)} {d.quiz.questions}</span>
          {quiz && <span className="tag num"><IconClock size={12} />{formatNumber(quiz.questions.length, lang)}</span>}
        </div>
      </header>

      {status === 'loading' && <p className="dashPanel__empty">{d.common.loading}</p>}

      <div className="quizLayout">
        <aside className="quizPicker" aria-label={d.quizUi.pickChapter}>
          <p className="quizPicker__title">{d.quizUi.pickChapter}</p>
          <ul>
            {list.map(q => {
              const ch = ed?.chapters.find(c => c.id === `MBM-${q.chapterId}`);
              const active = quiz?.chapterId === q.chapterId;
              return (
                <li key={q.chapterId}>
                  <button className={active ? 'is-on' : ''} aria-current={active}
                    onClick={() => setParams({ ch: q.chapterId }, { replace: true })}>
                    <span className="quizPicker__n num">{q.chapterId.replace('C', '')}</span>
                    <span className="quizPicker__t">{ch?.title ?? q.title}</span>
                    <span className="quizPicker__c num">{q.questions.length}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="quizMain">
          {!quiz ? (
            <div className="errBox"><p>{d.quiz.empty}</p></div>
          ) : (
            <>
              <div className="quizHead">
                <div>
                  <p className="eyebrow num">{d.quiz.fromBook} · {d.meta.chapter} {quiz.chapterId.replace('C', '')}</p>
                  <h2 className="quizHead__title">{chapter?.title ?? quiz.title}</h2>
                </div>
                <div className="quizHead__actions">
                  <button className="btn btn--quiet btn--sm" onClick={() => setShowKey(v => !v)}>
                    {showKey ? d.quizUi.hideKey : d.quizUi.showKey}
                  </button>
                  {submitted && (
                    <button className="btn btn--ghost btn--sm" onClick={retake}>{d.quiz.retake}</button>
                  )}
                </div>
              </div>

              {submitted && (
                <div className="quizScore">
                  <div className="quizScore__ring" aria-hidden="true">
                    <span className="num">{Math.round((correct / Math.max(1, gradable)) * 100)}%</span>
                  </div>
                  <div>
                    <p className="quizScore__title">
                      {d.quizUi.scoreLine.replace('{score}', String(correct)).replace('{total}', String(gradable))}
                    </p>
                    <p className="quizScore__sub">{d.quizUi.saved}</p>
                  </div>
                </div>
              )}

              <ol className="quizList">
                {quiz.questions.map(q => {
                  const picked = answers[q.n];
                  const isRight = submitted && isCorrect(picked, q.answer);
                  const isWrong = submitted && Boolean(q.answer) && !isCorrect(picked, q.answer);
                  return (
                    <li key={q.n} className={`qItem${isRight ? ' is-right' : ''}${isWrong ? ' is-wrong' : ''}`}>
                      <div className="qItem__stem">
                        <span className="qItem__n num">{formatNumber(q.n, lang)}</span>
                        <p>{q.stem}</p>
                      </div>
                      <ul className="qOpts" role="radiogroup" aria-label={q.stem}>
                        {q.options.map(o => {
                          const on = picked === o.label;
                          const rightOne = submitted && showKey && isCorrect(o.label, q.answer);
                          return (
                            <li key={o.label}>
                              <button className={`qOpt${on ? ' is-picked' : ''}${rightOne ? ' is-key' : ''}`}
                                role="radio" aria-checked={on} disabled={submitted}
                                onClick={() => choose(q.n, o.label)}>
                                <span className="qOpt__k">{o.label}</span>
                                <span className="qOpt__t">{o.text}</span>
                                {on && <IconCheck size={14} className="qOpt__mark" />}
                              </button>
                            </li>
                          );
                        })}
                      </ul>

                      {submitted && (
                        <div className="qItem__res">
                          {q.verdict && !q.answer ? (
                            <span className={`qVerdict${String(q.verdict).includes(lang === 'ar' ? 'خطأ' : 'Faux') ? ' qVerdict--no' : ' qVerdict--ok'}`}>
                              {lang === 'ar' ? `الحكم في الكتاب: ${q.verdict}` : `Verdict de l’ouvrage : ${q.verdict}`}
                            </span>
                          ) : q.answer ? (
                            <>
                              <span className={`qVerdict ${isRight ? 'qVerdict--ok' : 'qVerdict--no'}`}>
                                {isRight ? <IconCheck size={12} /> : <IconClose size={12} />}
                                {isRight ? d.quiz.correct : d.quiz.wrong}
                              </span>
                              {!isRight && (
                                <span className="qItem__answer">
                                  {d.quiz.answerIs}: <strong>{q.answer}</strong>
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="qItem__noKey">{d.quiz.noKey}</span>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              {!submitted ? (
                <div className="quizActions">
                  <span className="quizActions__count num">
                    {formatNumber(answered, lang)} / {formatNumber(quiz.questions.length, lang)} {d.quizUi.answered}
                  </span>
                  <button className="btn btn--gold" onClick={submit}>
                    {d.quiz.submit}<IconArrow size={16} />
                  </button>
                </div>
              ) : (
                <div className="quizActions">
                  <span className="quizActions__count num">
                    {formatNumber(correct, lang)} / {formatNumber(gradable, lang)} {d.quiz.correctAnswers}
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <Link className="btn btn--ghost btn--sm" to={`/${lang}/dashboard`}>
                      {d.dashboard.title}
                    </Link>
                    <button className="btn btn--gold btn--sm" onClick={retake}>{d.quiz.retake}</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
