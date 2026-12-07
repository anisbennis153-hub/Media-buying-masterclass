/**
 * Editorial layer — the content the site owner adds on top of the book.
 *
 * It is deliberately kept OUT of the book's own JSON (which is regenerated from
 * the PDFs): supplements, media, texts and settings live in their own payload and
 * are merged at read time. Anything authored here is flagged `ui: true` in the
 * interface, exactly like the other editorial texts of the platform.
 *
 * Two ways to publish:
 *   - in the admin page (`/admin`), everything is written to localStorage, so the
 *     owner can try, and the changes show immediately on their own browser;
 *   - "Télécharger le fichier" produces `editorial.json`, which is uploaded next to
 *     `content/` on the server: it then becomes the default for every visitor.
 */
import type { Lang } from './types';

export type MediaKind = 'video' | 'audio' | 'pdf' | 'image' | 'link';

export interface MediaItem {
  id: string;
  kind: MediaKind;
  /** public URL (https://…) or a path relative to the site root (assets/uploads/…) */
  url: string;
  title: { fr: string; ar: string };
  description: { fr: string; ar: string };
  /** free-form placement keys, see TARGETS below */
  targets: string[];
  addedAt: number;
  /** optional poster for videos hosted elsewhere */
  poster?: string;
  /** topical grouping used by the video section (free text, per language) */
  category?: { fr: string; ar: string };
  /** free tags, shown as filters */
  tags?: string[];
  /** how long the clip runs, e.g. "12 min" — typed by the owner */
  duration?: string;
  /** false keeps the item in the admin list but hides it on the site */
  published?: boolean;
}

export interface Supplement {
  id: string;
  /** lesson id, chapter id or page slug the note belongs to */
  target: string;
  title: { fr: string; ar: string };
  body: { fr: string; ar: string };
  addedAt: number;
}

export interface Settings {
  siteName: { fr: string; ar: string };
  tagline: { fr: string; ar: string };
  /** hides a sidebar entry on every page */
  hiddenNav: string[];
  /** free announcement shown at the top of the home page */
  announcement: { fr: string; ar: string };
  announcementOn: boolean;
  /** turns the read-aloud button on or off site-wide */
  audioEnabled: boolean;
  /** default speed offered by the read-aloud bar */
  audioRate: number;
  /** message shown when the device has no voice */
  contactEmail: string;
  footerNote: { fr: string; ar: string };
  /** the book content itself: show or hide the original figures */
  showFigures: boolean;
  /** accent colour of the platform */
  accent: 'gold' | 'blue' | 'green' | 'plum';
}

export const TARGETS = [
  'lesson',   // attachable to any lesson (chosen when adding)
  'home',     // home page block
  'parcours', // 12-week programme
  'projects',
  'practice',
  'exam',
  'glossary',
  'flashcards',
  'metrics',
  'gallery',
] as const;
export type Target = typeof TARGETS[number];

export const DEFAULT_SETTINGS: Settings = {
  siteName: { fr: 'MEDIA BUYING MASTERCLASS', ar: 'ماستر كلاس شراء الإعلانات' },
  tagline: {
    fr: 'Le guide complet de l’achat média digital, du débutant à l’expert.',
    ar: 'الدليل الكامل لشراء الإعلام الرقمي، من المبتدئ إلى الخبير.',
  },
  hiddenNav: [],
  announcement: { fr: '', ar: '' },
  announcementOn: false,
  audioEnabled: true,
  audioRate: 1,
  contactEmail: '',
  footerNote: { fr: '', ar: '' },
  showFigures: true,
  accent: 'gold',
};

/** Who may open the admin page. The password itself is never stored. */
export interface Access {
  /** `pbkdf2$120000$salt$hash`, empty = no password set yet */
  passwordHash: string;
  /** short reminder the owner can leave for themselves */
  hint: string;
}

export interface Editorial {
  version: 1;
  settings: Settings;
  media: MediaItem[];
  supplements: Supplement[];
  access: Access;
  updatedAt: number;
}

export const DEFAULT_ACCESS: Access = { passwordHash: '', hint: '' };

const KEY = 'mbm.v1.editorial';
const FILE = 'content/editorial.json';

export const emptyEditorial = (): Editorial => ({
  version: 1, settings: DEFAULT_SETTINGS, media: [], supplements: [],
  access: DEFAULT_ACCESS, updatedAt: Date.now(),
});

/** The file published on the server (optional). Missing file = empty layer. */
let serverCache: Editorial | null | undefined;

export async function loadServerEditorial(): Promise<Editorial | null> {
  if (serverCache !== undefined) return serverCache;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}${FILE}`, { cache: 'no-cache' });
    if (!res.ok) { serverCache = null; return null; }
    const data = (await res.json()) as Editorial;
    serverCache = data?.version === 1 ? data : null;
    return serverCache;
  } catch {
    serverCache = null;
    return null;
  }
}

/** What this browser has authored (wins over the server file). */
export function loadLocalEditorial(): Editorial | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Editorial) : null;
  } catch { return null; }
}

export function saveLocalEditorial(e: Editorial) {
  e.updatedAt = Date.now();
  localStorage.setItem(KEY, JSON.stringify(e));
}

export function clearLocalEditorial() {
  localStorage.removeItem(KEY);
}

/** Merge: local overrides server, item by item, so a new server file still shows. */
export function mergeEditorial(server: Editorial | null, local: Editorial | null): Editorial {
  if (!server && !local) return emptyEditorial();
  if (!server) return local!;
  if (!local) return { ...server, settings: { ...DEFAULT_SETTINGS, ...server.settings }, access: server.access ?? DEFAULT_ACCESS };
  const byId = <T extends { id: string }>(a: T[], b: T[]) => {
    const map = new Map<string, T>();
    for (const x of a) map.set(x.id, x);
    for (const x of b) map.set(x.id, x);
    return [...map.values()];
  };
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, ...server.settings, ...local.settings },
    media: byId(server.media ?? [], local.media ?? []),
    supplements: byId(server.supplements ?? [], local.supplements ?? []),
    // the published password wins, so a visitor's browser can never unlock the page
    access: server.access?.passwordHash ? server.access : (local.access ?? DEFAULT_ACCESS),
    updatedAt: Math.max(server.updatedAt ?? 0, local.updatedAt ?? 0),
  };
}

/** Files uploaded in the admin are stored as data URLs (kept under ~40 MB). */
export const MAX_UPLOAD_MB = 40;

export function mediaFor(ed: Editorial | null, target: string, lang: Lang): MediaItem[] {
  if (!ed) return [];
  return ed.media.filter(m => m.targets.includes(target) && (m.title[lang] || m.url));
}

export function supplementsFor(ed: Editorial | null, target: string, lang: Lang): Supplement[] {
  if (!ed) return [];
  return ed.supplements.filter(s => s.target === target && (s.body[lang] || s.title[lang]));
}

/** Only the clips, published, in the order the owner put them. */
export function videos(ed: Editorial | null, lang: Lang): MediaItem[] {
  if (!ed) return [];
  return ed.media.filter(m => m.kind === 'video' && m.published !== false && (m.title[lang] || m.title.fr || m.title.ar));
}

/** Distinct categories present in the video list, for the filter bar. */
export function videoCategories(ed: Editorial | null, lang: Lang): string[] {
  const set = new Set<string>();
  for (const v of videos(ed, lang)) {
    const c = v.category?.[lang] || v.category?.fr;
    if (c) set.add(c);
  }
  return [...set].sort((a, b) => a.localeCompare(b, lang === 'ar' ? 'ar' : 'fr'));
}

export function videoTags(ed: Editorial | null): string[] {
  const set = new Set<string>();
  for (const v of videos(ed, 'fr')) for (const t of v.tags ?? []) set.add(t);
  return [...set].sort();
}

/** Which video is shown in a lesson, chapter or page. */
export const targetsOf = (m: MediaItem, key: string) => m.targets.includes(key);
