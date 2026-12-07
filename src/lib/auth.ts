/**
 * Access control for the admin page.
 *
 * The site is static: there is no server to check a login. What we can do is
 * (1) never ship the password in clear, only a salted SHA-256 hash stored in
 *     `editorial.json` (the file the owner publishes), and
 * (2) keep the unlocked state in `sessionStorage`, so it expires when the tab
 *     or the browser is closed.
 *
 * This keeps the page away from visitors and search engines. It is not a
 * substitute for real server-side authentication: anyone who can read the
 * published JSON can attempt a brute-force offline. Hence the advice to use a
 * long password, and the recommendation to also protect the folder with the
 * hosting panel (.htpasswd) when the host offers it.
 */
const SESSION = 'mbm.v1.admin.session';
const PBKDF_ITER = 120000;
const SALT_BYTES = 16;

const enc = new TextEncoder();

const toHex = (buf: ArrayBuffer | Uint8Array): string =>
  [...(buf instanceof Uint8Array ? buf : new Uint8Array(buf))]
    .map(b => b.toString(16).padStart(2, '0')).join('');

export function randomSalt(): string {
  const s = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  return toHex(s);
}

/** PBKDF2-SHA256, 120k iterations: slow enough to make guessing costly. */
export async function hashPassword(password: string, salt: string): Promise<string> {
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: enc.encode(salt), iterations: PBKDF_ITER, hash: 'SHA-256' },
    base,
    256,
  );
  return toHex(bits);
}

/** Stored form: `pbkdf2$<iterations>$<salt>$<hash>` — self-describing, easy to migrate. */
export const packHash = (salt: string, hash: string) => `pbkdf2$${PBKDF_ITER}$${salt}$${hash}`;

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, , salt, hash] = stored.split('$');
  if (scheme !== 'pbkdf2' || !salt || !hash) return false;
  const test = await hashPassword(password, salt);
  // constant-time-ish comparison
  if (test.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < test.length; i++) diff |= test.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

export async function createCredential(password: string): Promise<string> {
  const salt = randomSalt();
  return packHash(salt, await hashPassword(password, salt));
}

export const isUnlocked = (): boolean => {
  try { return sessionStorage.getItem(SESSION) === 'open'; } catch { return false; }
};

export const unlock = () => { try { sessionStorage.setItem(SESSION, 'open'); } catch { /* private mode */ } };
export const lock = () => { try { sessionStorage.removeItem(SESSION); } catch { /* private mode */ } };

/** Password quality hint shown under the field, not a hard rule. */
export function strengthOf(pw: string): 'weak' | 'ok' | 'good' {
  if (pw.length < 8) return 'weak';
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^\w\s]/].filter(r => r.test(pw)).length;
  return pw.length >= 14 || classes >= 3 ? 'good' : 'ok';
}
