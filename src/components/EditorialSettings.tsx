import { useEffect } from 'react';
import { useEditorial } from '../lib/editorial-context';
import { useApp } from '../lib/app-context';

/**
 * Applies the site settings chosen in the admin panel: accent colour, document
 * title, footer note and the announcement banner. Rendered once, outside the
 * router tree's pages, so it also works on the language gate.
 */
export default function EditorialSettings() {
  const { editorial } = useEditorial();
  const { lang, d } = useApp();
  const s = editorial.settings;

  useEffect(() => {
    const html = document.documentElement;
    for (const a of ['gold', 'blue', 'green', 'plum']) html.classList.toggle(`accent-${a}`, s.accent === a);
    const name = s.siteName[lang] || s.siteName.fr;
    document.title = name ? `${name} — ${d.brandFull}` : d.brandFull;
    html.style.setProperty('--admin-footer-note', 'none');
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    meta.content = s.accent === 'gold' ? '#c9a227' : s.accent === 'blue' ? '#2f6fb4'
      : s.accent === 'green' ? '#2f7d55' : '#7a4a8f';
  }, [s.accent, s.siteName, lang, d.brandFull]);

  return null;
}
