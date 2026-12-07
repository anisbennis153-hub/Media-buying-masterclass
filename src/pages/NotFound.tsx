import { Link, useParams } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { IconArrow } from '../components/Icons';

export default function NotFound() {
  const { d, lang } = useApp();
  const params = useParams();
  const l = params.lang === 'fr' ? 'fr' : lang;

  return (
    <div className="shell">
      <div className="nf">
        <span className="nf__code">404</span>
        <h1>{d.notFound.title}</h1>
        <p>{d.notFound.body}</p>
        <div className="nf__actions">
          <Link className="btn btn--gold btn--sm" to={`/${l}`}>{d.notFound.home}</Link>
          <Link className="btn btn--ghost btn--sm" to={`/${l}/curriculum`}>
            {d.notFound.curriculum}<IconArrow size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
