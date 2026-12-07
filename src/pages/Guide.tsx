import { useApp } from '../lib/app-context';
import { IconBook, IconCheck, IconClock, IconGlobe, IconList, IconNote, IconTarget } from '../components/Icons';
import { Link } from 'react-router-dom';
import './guide.css';

export default function Guide() {
  const { lang, d } = useApp();
  const g = d.guide;

  const steps = [
    { icon: <IconGlobe size={17} />, t: g.step1t, body: g.step1d },
    { icon: <IconList size={17} />, t: g.step2t, body: g.step2d, to: `/${lang}/parcours` },
    { icon: <IconBook size={17} />, t: g.step3t, body: g.step3d },
    { icon: <IconTarget size={17} />, t: g.step4t, body: g.step4d, to: `/${lang}/quiz` },
    { icon: <IconClock size={17} />, t: g.step5t, body: g.step5d, to: `/${lang}/dashboard` },
  ];

  const keys = [
    { k: '⌘K / Ctrl K', label: g.kbdSearch },
    { k: 'Esc', label: g.kbdEsc },
    { k: '↑ ↓', label: g.kbdMove },
    { k: '↵', label: g.kbdOpen },
    { k: 'Alt + A', label: g.kbdAudio },
  ];

  const faq = [
    { q: g.q1, a: g.a1 },
    { q: g.q2, a: g.a2 },
    { q: g.q3, a: g.a3 },
    { q: g.q4, a: g.a4 },
  ];

  return (
    <div className="shell guide">
      <header className="guide__head">
        <p className="eyebrow">{d.nav.home}</p>
        <h1>{g.title}</h1>
        <p className="mol">{g.lead}</p>
      </header>

      <section className="guide__section">
        <h2>{g.startHere}</h2>
        <ol className="guide__steps">
          {steps.map((s, i) => (
            <li key={i}>
              <span className="guide__stepIcon">{s.icon}</span>
              <div>
                <h3>{i + 1}. {s.t}</h3>
                <p>{s.body}</p>
                {s.to && <Link className="guide__link" to={s.to}>{s.t} →</Link>}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="guide__section guide__two">
        <div>
          <h2>{g.keyboard}</h2>
          <table className="guide__keys">
            <thead><tr><th>{g.shortcut}</th><th>{g.action}</th></tr></thead>
            <tbody>
              {keys.map(x => <tr key={x.k}><td><kbd>{x.k}</kbd></td><td>{x.label}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div>
          <h2>{g.faq}</h2>
          <dl className="guide__faq">
            {faq.map((f, i) => (
              <div key={i}>
                <dt>{f.q}</dt>
                <dd>{f.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <p className="derived"><IconNote size={13} /> {lang === 'fr'
        ? 'Page éditoriale : ce mode d’emploi décrit l’usage de la plateforme, il ne provient pas de l’ouvrage.'
        : 'صفحة تحريرية: يصف هذا الدليل استعمال المنصة، وهو ليس من نص الكتاب.'}</p>
    </div>
  );
}
