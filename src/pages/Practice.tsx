import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { usePractice } from '../lib/content';
import { formatNumber } from '../lib/i18n';
import type { Lang } from '../lib/types';
import { IconArrow, IconCalc, IconCheck, IconList, IconTarget, IconClock, IconNote } from '../components/Icons';
import './practice.css';

type Tab = 'qcm' | 'analysis' | 'calc' | 'scenarios' | 'labs';

export default function Practice() {
  const { lang, d } = useApp();
  const { data, status } = usePractice();
  const [tab, setTab] = useState<Tab>('qcm');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<Record<number, string>>({});

  const pack = data?.langs[lang];
  const tabs: { key: Tab; label: string; icon: JSX.Element }[] = [
    { key: 'qcm', label: d.practice.qcm, icon: <IconTarget size={13} /> },
    { key: 'analysis', label: d.practice.analysis, icon: <IconNote size={13} /> },
    { key: 'calc', label: d.practice.calc, icon: <IconCalc size={13} /> },
    { key: 'scenarios', label: d.practice.scenarios, icon: <IconClock size={13} /> },
    { key: 'labs', label: d.practice.labs, icon: <IconList size={13} /> },
  ];

  const toggle = (id: string) => setOpen(o => ({ ...o, [id]: !o[id] }));
  const section = pack?.[tab];

  if (status === 'error') return <div className="shell"><div className="errBox"><p>{d.common.error}</p></div></div>;

  return (
    <div className="shell practice">
      <header className="practice__head">
        <p className="eyebrow">{d.nav.curriculum}</p>
        <h1>{d.practice.title}</h1>
        <p className="mol">{d.practice.lead}</p>
      </header>

      <div className="practice__tabs" role="tablist">
        {tabs.map(t => (
          <button key={t.key} role="tab" aria-selected={tab === t.key}
            className={`chip${tab === t.key ? ' is-on' : ''}`} onClick={() => setTab(t.key)}>
            {t.icon}{t.label}
            {pack && <span className="num">{formatNumber(pack[t.key].complete, lang)}/{formatNumber(pack[t.key].expected, lang)}</span>}
          </button>
        ))}
      </div>

      {status === 'loading' && <p className="mol">{d.common.loading}</p>}

      {section?.partial && (
        <p className="practice__partial">
          <IconNote size={13} />{d.practice.partial}
          <Link to={`/${lang}/lesson/${section.source}`}>{d.practice.openSource} →</Link>
        </p>
      )}

      {section && tab === 'qcm' && (
        <ol className="practice__list">
          {section.items.filter(q => (q as { options?: unknown[] }).options?.length).map(q => {
            const item = q as unknown as { n: number; chapter: number; stem: string; options: { label: string; text: string }[]; answer: string };
            const given = picked[item.n];
            const key = `qcm-${item.n}`;
            const shown = open[key];
            return (
              <li key={item.n} className="pq">
                <p className="pq__head">
                  <span className="pq__tag num">{d.practice.chapter} {item.chapter}</span>
                  <span className="pq__n num">Q{item.n}</span>
                </p>
                <p className="pq__stem">{item.stem}</p>
                <div className="pq__opts">
                  {item.options.map(o => (
                    <button key={o.label} className={`pq__opt${given === o.label ? ' is-on' : ''}`}
                      onClick={() => setPicked(p => ({ ...p, [item.n]: o.label }))}>
                      <span className="num">{o.label}</span>{o.text}
                    </button>
                  ))}
                </div>
                <button className="pq__toggle" onClick={() => toggle(key)} aria-expanded={Boolean(shown)}>
                  {shown ? d.practice.hideAnswer : d.practice.showAnswer}
                </button>
                {shown && item.answer && <p className="pq__answer">{item.answer}</p>}
              </li>
            );
          })}
        </ol>
      )}

      {section && tab === 'analysis' && (
        <ol className="practice__list">
          {section.items.map(q => {
            const item = q as unknown as { n: number; question: string; answer: string };
            const key = `an-${item.n}`;
            return (
              <li key={item.n} className="pq">
                <p className="pq__head"><span className="pq__n num">{item.n}</span></p>
                <p className="pq__stem">{item.question}</p>
                <button className="pq__toggle" onClick={() => toggle(key)} aria-expanded={Boolean(open[key])}>
                  {open[key] ? d.practice.hideAnswer : d.practice.showAnswer}
                </button>
                {open[key] && item.answer && <p className="pq__answer">{item.answer}</p>}
              </li>
            );
          })}
        </ol>
      )}

      {section && tab === 'calc' && (
        <ol className="practice__list">
          {section.items.map(q => {
            const item = q as unknown as { n: number; topic: string; statement: string; answer: string };
            const key = `calc-${item.n}`;
            return (
              <li key={item.n} className="pq">
                <p className="pq__head">
                  <span className="pq__n num">P{item.n}</span>
                  {item.topic && <span className="pq__tag">{item.topic}</span>}
                </p>
                <p className="pq__stem">{item.statement}</p>
                <button className="pq__toggle" onClick={() => toggle(key)} aria-expanded={Boolean(open[key])}>
                  {open[key] ? d.practice.hideAnswer : d.practice.showAnswer}
                </button>
                {open[key] && item.answer && <p className="pq__answer">{item.answer}</p>}
              </li>
            );
          })}
        </ol>
      )}

      {section && tab === 'scenarios' && (
        <ol className="practice__list">
          {section.items.map(q => {
            const item = q as unknown as { n: number; title: string; statement: string; fix: string };
            const key = `sc-${item.n}`;
            return (
              <li key={item.n} className="pq">
                <p className="pq__head">
                  <span className="pq__n num">{item.n}</span>
                  <span className="pq__tag">{item.title}</span>
                </p>
                <p className="pq__stem">{item.statement}</p>
                <button className="pq__toggle" onClick={() => toggle(key)} aria-expanded={Boolean(open[key])}>
                  {open[key] ? d.practice.hideAnswer : d.practice.showAnswer}
                </button>
                {open[key] && item.fix && <p className="pq__answer">{item.fix}</p>}
              </li>
            );
          })}
        </ol>
      )}

      {section && tab === 'labs' && (
        <ol className="practice__list">
          {section.items.map(q => {
            const item = q as unknown as { n: number; chapter: string; task: string };
            return (
              <li key={item.n} className="pq">
                <p className="pq__head">
                  <span className="pq__n num">{item.n}</span>
                  <span className="pq__tag">{d.practice.chapter} {item.chapter}</span>
                </p>
                <p className="pq__stem">{item.task}</p>
              </li>
            );
          })}
        </ol>
      )}

      <p className="practice__note">
        {data?.note[lang]}
        {section?.source && <> · <Link to={`/${lang}/lesson/${section.source}`}>{d.practice.openSource} <IconArrow size={12} /></Link></>}
      </p>
    </div>
  );
}
