import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import { store } from '../lib/storage';
import { IconArrow, IconCheck, IconList, IconRefresh, IconTarget } from '../components/Icons';
import './projects.css';

/** The four projects are chapters 23–26; each step is a real lesson of the book. */
export default function Projects() {
  const { lang, d, content } = useApp();
  const [stamp, setStamp] = useState(0);
  const chapters = useMemo(
    () => (content?.[lang].chapters ?? []).filter(c => c.number >= 23 && c.number <= 26),
    [content, lang]);
  const steps = useMemo(() => store.getProjectSteps(lang), [lang, stamp]);

  return (
    <div className="shell projects">
      <header className="projects__head">
        <p className="eyebrow">{d.nav.curriculum}</p>
        <h1>{d.projects.title}</h1>
        <p className="mol">{d.projects.lead}</p>
      </header>

      <div className="projects__grid">
        {chapters.map(ch => {
          const done = new Set(steps[ch.id] ?? []);
          const pct = Math.round((done.size / Math.max(1, ch.lessons.length)) * 100);
          return (
            <article key={ch.id} className="proj" id={ch.id}>
              <header className="proj__head">
                <span className="proj__badge num"><IconTarget size={13} />PROJECT {String(ch.number - 22).padStart(2, '0')}</span>
                <h2>{ch.title.replace(/^[^:：]*[:：]\s*/, '')}</h2>
                <p className="proj__meta num">
                  {formatNumber(ch.lessons.length, lang)} {d.projects.steps} · {formatNumber(done.size, lang)} {d.projects.done} · {pct} %
                </p>
                <span className="proj__bar" aria-hidden="true"><span style={{ width: `${pct}%` }} /></span>
              </header>

              <ol className="proj__steps">
                {ch.lessons.map((l, i) => {
                  const on = done.has(l.id);
                  return (
                    <li key={l.id} className={`proj__step${on ? ' is-done' : ''}`}>
                      <button className="proj__check" aria-pressed={on}
                        aria-label={`${d.projects.steps} ${i + 1}`}
                        onClick={() => { store.toggleProjectStep(lang, ch.id, l.id, !on); setStamp(s => s + 1); }}>
                        {on ? <IconCheck size={12} /> : <span className="num">{i + 1}</span>}
                      </button>
                      <Link className="proj__link" to={`/${lang}/lesson/${l.id}`}>
                        <span className="proj__title">{l.title.replace(/^\d+\.\s*/, '')}</span>
                        <span className="proj__min num">{l.minutes}′</span>
                        <IconArrow size={13} />
                      </Link>
                    </li>
                  );
                })}
              </ol>

              <footer className="proj__foot">
                <Link className="btn btn--gold btn--sm" to={`/${lang}/lesson/${ch.lessons[0]?.id ?? ''}`}>
                  {done.size ? d.projects.continue : d.projects.start}<IconArrow size={14} />
                </Link>
                <button className="proj__reset" onClick={() => {
                  if (confirm(d.projects.clear)) { store.resetProject(lang, ch.id); setStamp(s => s + 1); }
                }}><IconRefresh size={12} />{d.projects.clear}</button>
              </footer>
            </article>
          );
        })}
      </div>

      <p className="projects__note">
        <IconList size={12} />
        {lang === 'ar'
          ? 'المشاريع الأربعة وفصولها من الكتاب (الفصول 23–26). التأشير من تنظيم المنصة ويُحفظ في متصفحك.'
          : 'Les quatre projets et leurs étapes sont ceux du livre (chapitres 23 à 26). Les cases cochées sont une organisation de la plateforme, enregistrée dans votre navigateur.'}
      </p>
    </div>
  );
}
