import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { formatNumber } from '../lib/i18n';
import { IconGlobe } from './Icons';
import './footer.css';

export default function Footer() {
  const { lang, d, content, setLang } = useApp();
  const counts = content
    ? {
        chapters: content[lang].chapters.length,
        lessons: content[lang].chapters.reduce((s, c) => s + c.lessons.length, 0),
        pages: content[lang].n_pages,
      }
    : { chapters: 32, lessons: 311, pages: 324 };

  const blurb = lang === 'ar'
    ? 'منصة تعليمية تعتمد النسختين العربية والفرنسية من كتاب Media Buying Masterclass، بمحتوى كامل غير مختصر.'
    : 'Une plateforme d’apprentissage fondée sur les deux éditions, arabe et française, de Media Buying Masterclass — contenu intégral.';

  return (
    <footer className="ftr">
      <div className="shell">
        <div className="ftr__top">
          <div>
            <div className="ftr__brand">
              <span className="ftr__mark" aria-hidden="true">MB</span>
              <span className="ftr__brandText">
                <span className="ftr__brandName">Media Buying Masterclass</span>
                <span className="ftr__brandSub">
                  {lang === 'ar' ? 'أكاديمية شراء الإعلانات الرقمية' : 'Académie de l’achat média digital'}
                </span>
              </span>
            </div>
            <p className="ftr__desc">{blurb}</p>
            <span className="ftr__note">
              <IconGlobe size={13} />
              <span className="num">
                {formatNumber(counts.chapters, lang)} · {formatNumber(counts.lessons, lang)} · {formatNumber(counts.pages, lang)}
              </span>
            </span>
          </div>

          <div>
            <h2 className="ftr__colTitle">{d.nav.curriculum}</h2>
            <ul className="ftr__links">
              <li><Link to={`/${lang}/curriculum`}>{d.curriculum.title}</Link></li>
              <li><Link to={`/${lang}/parcours`}>{d.sidebar.parcours}</Link></li>
              <li><Link to={`/${lang}/projects`}>{d.projects.title}</Link></li>
              <li><Link to={`/${lang}/practice`}>{d.practice.title}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="ftr__colTitle">{d.dashboard.title}</h2>
            <ul className="ftr__links">
              <li><Link to={`/${lang}/quiz`}>{d.nav.quiz}</Link></li>
              <li><Link to={`/${lang}/exam`}>{d.exam.title}</Link></li>
              <li><Link to={`/${lang}/glossary`}>{d.nav.glossary}</Link></li>
              <li><Link to={`/${lang}/flashcards`}>{d.vocab.title}</Link></li>
              <li><Link to={`/${lang}/metrics`}>{d.metrics.title}</Link></li>
              <li><Link to={`/${lang}/gallery`}>{d.gallery.title}</Link></li>
              <li><Link to={`/${lang}/videos`}>{d.admin.videoSection}</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="ftr__colTitle">{d.langLabel}</h2>
            <ul className="ftr__links">
              <li><button className="linklike" onClick={() => setLang('ar')} lang="ar">العربية</button></li>
              <li><button className="linklike" onClick={() => setLang('fr')} lang="fr">Français</button></li>
            </ul>
          </div>
        </div>

        <div className="ftr__bottom">
          <span>
            © 2026 Media Buying Masterclass — {lang === 'ar' ? 'جميع الحقوق محفوظة' : 'Tous droits réservés'}
            <Link className="ftr__lock" to={`/${lang}/admin`} title={d.admin.locked} aria-label={d.admin.locked}>⚿</Link>
          </span>
          <span className="ftr__lang">
            <IconGlobe size={12} />
            {lang === 'ar' ? 'المحتوى منقول حرفيًا من الكتاب الأصلي' : 'Contenu reproduit fidèlement depuis l’ouvrage original'}
          </span>
        </div>
      </div>
    </footer>
  );
}
