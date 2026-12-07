import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { IconSun, IconMoon, IconSearch } from './Icons';
import LangSwitch from './LangSwitch';
import SearchOverlay from './SearchOverlay';
import { useSearchIndex } from '../lib/content';
import './header.css';

export default function Header() {
  const { lang, d, theme, setTheme, setLang } = useApp();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const loc = useLocation();
  const navigate = useNavigate();
  const { ensure: warmSearch } = useSearchIndex();

  // the full-text index is 3 MB: fetch it once the page is idle, not on first paint
  useEffect(() => {
    const id = window.setTimeout(warmSearch, 2500);
    return () => window.clearTimeout(id);
  }, [warmSearch]);

  useEffect(() => { setOpen(false); setSearch(false); }, [loc.pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); setSearch(true);
      }
      if (e.key === 'Escape') { setOpen(false); setSearch(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // the lesson id survives a language switch, so the learner keeps their place
  const switchLang = (next: 'ar' | 'fr') => {
    const m = loc.pathname.match(/^\/(ar|fr)(\/.*)?$/);
    const rest = m?.[2] ?? '/';
    setLang(next);
    navigate(`/${next}${rest}${loc.hash}`, { replace: true });
  };

  return (
    <header className="hdr">
      <div className="hdr__inner">
        <Link to={`/${lang}`} className="hdr__brand" aria-label={d.brandFull}>
          <span className="hdr__mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="30" height="30">
              <rect width="32" height="32" rx="7" fill="var(--ink-800)" />
              <path d="M8 22V10h3.2l3.3 7 3.3-7H21v12h-2.8v-7.2l-2.9 6h-1.6l-2.9-6V22H8z" fill="var(--gold-400)" />
            </svg>
          </span>
          <span className="hdr__wordmark">
            <strong>MEDIA BUYING</strong>
            <em>MASTERCLASS</em>
          </span>
        </Link>

        <div className="hdr__actions">
          <button className="hdr__icon" onClick={() => setSearch(true)}
            aria-label={d.search.global} title={`${d.search.global} (⌘K)`}>
            <IconSearch size={17} />
          </button>
          <button className="hdr__icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? d.lesson.themeLight : d.lesson.themeDark}>
            {theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
          </button>
          <LangSwitch value={lang} onChange={switchLang} label={d.langLabel} compact />
        </div>
      </div>

      {search && <SearchOverlay onClose={() => setSearch(false)} />}
    </header>
  );
}
