import { useNavigate } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import './language-gate.css';

/**
 * First-visit language selection. Deliberately not two websites: one academy,
 * two editions. The choice is remembered (localStorage) and can be changed from
 * the header at any time.
 */
export default function LanguageGate({ next }: { next?: string }) {
  const { chooseLang, lang } = useApp();
  const navigate = useNavigate();

  const pick = (l: 'ar' | 'fr') => {
    chooseLang(l);
    const target = next ? next.replace(/^\/(ar|fr)/, `/${l}`) : `/${l}`;
    navigate(target, { replace: true });
  };

  return (
    <div className="gate" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="gate__bg" aria-hidden="true">
        <div className="gate__grid" />
      </div>

      <div className="gate__inner">
        <div className="gate__brand">
          <svg viewBox="0 0 32 32" width="42" height="42" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="var(--ink-800)" />
            <path d="M8 22V10h3.2l3.3 7 3.3-7H21v12h-2.8v-7.2l-2.9 6h-1.6l-2.9-6V22H8z" fill="var(--gold-400)" />
          </svg>
          <span className="gate__wordmark">
            <strong>MEDIA BUYING</strong>
            <em>MASTERCLASS</em>
          </span>
        </div>

        <h1 className="gate__title">
          <span lang="ar" dir="rtl">اختر لغة التعلّم</span>
          <span className="gate__slash" aria-hidden="true">/</span>
          <span lang="fr" dir="ltr">Choisissez votre langue</span>
        </h1>

        <p className="gate__sub" lang="ar" dir="rtl">
          منهج واحد، نسختان كاملتان. يمكنك تغيير اللغة في أي وقت دون فقدان تقدّمك.
        </p>
        <p className="gate__sub gate__sub--fr" lang="fr" dir="ltr">
          Un seul programme, deux éditions complètes. Changez de langue à tout moment sans perdre votre progression.
        </p>

        <div className="gate__cards">
          <button className="gateCard" onClick={() => pick('ar')} lang="ar" dir="rtl">
            <span className="gateCard__top">
              <span className="gateCard__lang">العربية</span>
              <span className="gateCard__badge">النسخة الرسمية</span>
            </span>
            <span className="gateCard__title">دليل شراء الإعلانات الرقمية</span>
            <span className="gateCard__desc">
              من الصفر إلى الاحتراف — 32 فصلاً و311 درساً وإنفوجرافيكس واختبارات بالعربية.
            </span>
            <span className="gateCard__cta">
              ابدأ بالعربية
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </svg>
            </span>
          </button>

          <button className="gateCard" onClick={() => pick('fr')} lang="fr" dir="ltr">
            <span className="gateCard__top">
              <span className="gateCard__lang">Français</span>
              <span className="gateCard__badge">Édition officielle</span>
            </span>
            <span className="gateCard__title">Le Guide Complet de l’Achat Média Digital</span>
            <span className="gateCard__desc">
              De débutant à expert — 32 chapitres, 311 leçons, infographies et quiz en français.
            </span>
            <span className="gateCard__cta">
              Commencer en français
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </div>

        <p className="gate__foot">
          MEDIA BUYING MASTERCLASS · 2026 · 32 chapters · 622 lessons · 44 infographics
        </p>
      </div>
    </div>
  );
}
