import { useState, type ReactNode } from 'react';
import { useApp } from '../lib/app-context';
import { useEditorial } from '../lib/editorial-context';
import { createCredential, isUnlocked, unlock, verifyPassword } from '../lib/auth';
import { saveLocalEditorial } from '../lib/editorial';
import { IconBookmark } from '../components/Icons';
import './admin.css';

/**
 * Wraps the admin page. Three states:
 *   - no password published yet  → first run: the owner creates one;
 *   - password set, tab locked   → ask for it (session-only unlock);
 *   - unlocked                   → render the dashboard.
 */
export default function AdminGate({ children }: { children: ReactNode }) {
  const { lang, d } = useApp();
  const { editorial, reload, ready } = useEditorial();
  const a = d.admin;
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [hint, setHint] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opened, setOpened] = useState(isUnlocked());

  const stored = editorial.access?.passwordHash ?? '';

  if (!ready) return <div className="shell admin"><p className="mol">{d.common.loading}</p></div>;
  if (opened && stored) return <>{children}</>;

  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      if (!stored) {
        // first run: create the credential locally, publish it with the content
        if (pw.length < 8) { setErr(a.pwWeak); return; }
        if (pw !== pw2) { setErr(a.pwMismatch); return; }
        const passwordHash = await createCredential(pw);
        saveLocalEditorial({ ...editorial, access: { passwordHash, hint }, updatedAt: Date.now() });
        unlock();
        reload();
        setOpened(true);
      } else {
        const ok = await verifyPassword(pw, stored);
        if (!ok) { setErr(a.pwWrong); return; }
        unlock();
        setOpened(true);
      }
    } finally { setBusy(false); }
  };

  return (
    <div className="shell admin">
      <header className="admin__head">
        <p className="eyebrow">{d.brandFull}</p>
        <h1>{stored ? a.locked : a.firstRun}</h1>
        <p className="mol">{stored ? a.lockedLead : a.firstRunLead}</p>
      </header>

      <form className="admin__card admin__gate" onSubmit={e => { e.preventDefault(); void submit(); }}>
        {!stored && (
          <>
            <label className="admin__field">
              <span>{a.password}</span>
              <input type="password" dir="ltr" autoComplete="new-password" value={pw}
                onChange={e => setPw(e.target.value)} placeholder="••••••••" />
            </label>
            <label className="admin__field">
              <span>{a.passwordRepeat}</span>
              <input type="password" dir="ltr" autoComplete="new-password" value={pw2}
                onChange={e => setPw2(e.target.value)} placeholder="••••••••" />
            </label>
            <label className="admin__field">
              <span>{a.passwordHint}</span>
              <input value={hint} onChange={e => setHint(e.target.value)} placeholder={a.passwordHintEx} />
            </label>
            <p className="admin__hint">{a.passwordAdvice}</p>
          </>
        )}

        {stored && (
          <>
            <label className="admin__field">
              <span>{a.password}</span>
              <input type="password" dir="ltr" autoComplete="current-password" autoFocus value={pw}
                onChange={e => setPw(e.target.value)} placeholder="••••••••" />
            </label>
            {editorial.access?.hint && ready && (
              <p className="admin__hint">{a.hintLabel}: <strong>{editorial.access.hint}</strong></p>
            )}
          </>
        )}

        {err && <p className="admin__err">{err}</p>}

        <div className="admin__actions">
          <button className="admin__btn admin__btn--primary" type="submit" disabled={busy}>
            <IconBookmark size={13} />{stored ? a.unlock : a.createAccess}
          </button>
        </div>
        <p className="admin__hint">{a.localOnlyNote}</p>
      </form>

      <p className="admin__hint">{lang === 'ar' ? a.serverProtectionAr : a.serverProtectionFr}</p>
    </div>
  );
}
