import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useEditorial } from '../lib/editorial-context';
import {
  MAX_UPLOAD_MB, TARGETS, clearLocalEditorial, emptyEditorial, mergeEditorial, saveLocalEditorial,
  type Editorial, type MediaItem, type MediaKind, type Settings, type Supplement,
} from '../lib/editorial';
import { loadServerEditorial } from '../lib/editorial';
import { createCredential, lock, strengthOf } from '../lib/auth';
import { IconArrow, IconCheck, IconDownload, IconPlus, IconTrash, IconUpload } from '../components/Icons';
import './admin.css';

type Tab = 'content' | 'settings' | 'access' | 'publish';

const NEW_MEDIA = (): MediaItem => ({
  id: `m-${Date.now().toString(36)}`,
  kind: 'video',
  url: '',
  title: { fr: '', ar: '' },
  description: { fr: '', ar: '' },
  targets: ['lesson'],
  addedAt: Date.now(),
});

export default function Admin() {
  const { lang, d } = useApp();
  const { editorial, reload } = useEditorial();
  const [tab, setTab] = useState<Tab>('content');
  const [draft, setDraft] = useState<Editorial>(() => mergeEditorial(null, editorial) as Editorial);
  const [toast, setToast] = useState<string | null>(null);
  const [mediaForm, setMediaForm] = useState<MediaItem | null>(null);
  const [noteForm, setNoteForm] = useState<Supplement | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [lessonId, setLessonId] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPw2, setNewPw2] = useState('');
  const [newHint, setNewHint] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const a = d.admin;
  const commit = (next: Editorial) => { setDraft(next); saveLocalEditorial(next); reload(); flash(a.saved); };
  const flash = (m: string) => { setToast(m); window.setTimeout(() => setToast(null), 2200); };

  const patchSettings = (p: Partial<Settings>) => commit({ ...draft, settings: { ...draft.settings, ...p } });

  const addTarget = (item: MediaItem, key: string) => item.targets.includes(key)
    ? item.targets.filter(t => t !== key)
    : [...item.targets, key];

  const targetLabel = (key: string) => {
    if (key === 'lesson') return a.targetLesson;
    const nav = d.sidebar as unknown as Record<string, string>;
    return nav[key] ?? key;
  };

  const saveMedia = () => {
    if (!mediaForm) return;
    const shaped: MediaItem = {
      ...mediaForm,
      targets: mediaForm.targets.includes('lesson') && lessonId.trim()
        ? [...new Set([`lesson:${lessonId.trim()}`, 'lesson'])]
        : mediaForm.targets,
    };
    if (!shaped.url) return setErr(a.needUrl);
    if (!shaped.title.fr && !shaped.title.ar) return setErr(a.needTitle);
    setErr(null);
    const exists = draft.media.some(m => m.id === shaped.id);
    commit({
      ...draft,
      media: exists ? draft.media.map(m => (m.id === shaped.id ? shaped : m)) : [...draft.media, shaped],
    });
    setMediaForm(null);
  };

  const saveNote = () => {
    if (!noteForm) return;
    if (!noteForm.target) return setErr(a.needUrl);
    if (!noteForm.body.fr && !noteForm.body.ar) return setErr(a.needTitle);
    setErr(null);
    const exists = draft.supplements.some(s => s.id === noteForm.id);
    commit({
      ...draft,
      supplements: exists
        ? draft.supplements.map(s => (s.id === noteForm.id ? noteForm : s))
        : [...draft.supplements, noteForm],
    });
    setNoteForm(null);
  };

  const removeMedia = (id: string) => commit({ ...draft, media: draft.media.filter(m => m.id !== id) });
  const removeNote = (id: string) => commit({ ...draft, supplements: draft.supplements.filter(s => s.id !== id) });

  const upload = (file: File) => {
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) { setErr(`${a.uploadHint} (${MAX_UPLOAD_MB} MB)`); return; }
    const reader = new FileReader();
    reader.onload = () => setMediaForm(f => (f ? { ...f, url: String(reader.result) } : f));
    reader.readAsDataURL(file);
  };

  const saveAccess = async () => {
    if (newPw.length < 8) return setErr(a.pwWeak);
    if (newPw !== newPw2) return setErr(a.pwMismatch);
    setErr(null);
    const passwordHash = await createCredential(newPw);
    commit({ ...draft, access: { passwordHash, hint: newHint } });
    setNewPw(''); setNewPw2('');
  };

  const clearAccess = () => {
    if (!window.confirm(a.removeAccessWarn)) return;
    commit({ ...draft, access: { passwordHash: '', hint: '' } });
  };

  const download = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'editorial.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetAll = async () => {
    if (!window.confirm(a.resetConfirm)) return;
    clearLocalEditorial();
    const server = await loadServerEditorial();
    const next = server ?? emptyEditorial();
    setDraft(next);
    reload();
    flash(a.saved);
  };

  const counts = useMemo(
    () => `${draft.settings.hiddenNav.length} · ${draft.media.length} ${a.count} · ${draft.supplements.length} ${a.count}`,
    [draft, a.count],
  );

  const navEntries = Object.entries(d.sidebar as unknown as Record<string, string>)
    .filter(([k]) => !['home', 'brand', 'brandFull'].includes(k));

  return (
    <div className="shell admin">
      <header className="admin__head">
        <p className="eyebrow">{d.brand}</p>
        <h1>{a.title}</h1>
        <p className="mol">{a.lead}</p>
        <p className="admin__status">
          {a.publishedAt} : {new Date(draft.updatedAt).toLocaleString(lang === 'ar' ? 'ar-MA' : 'fr-FR')}
          <span className="admin__pill">{a.localOnly}</span>
        </p>
      </header>

      <nav className="admin__tabs" role="tablist">
        {([['content', a.tabContent], ['settings', a.tabSettings], ['access', a.access], ['publish', a.tabPublish]] as [Tab, string][]).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`admin__tab${tab === k ? ' is-on' : ''}`}
            onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>

      {tab === 'content' && (
        <section className="admin__grid">
          <div className="admin__col">
            <div className="admin__card">
              <div className="admin__cardHead">
                <h2>{a.media}</h2>
                <button className="admin__btn admin__btn--primary" onClick={() => { setErr(null); setMediaForm(NEW_MEDIA()); }}>
                  <IconPlus size={13} />{a.add}
                </button>
              </div>
              <p className="admin__hint">{a.mediaLead}</p>

              {mediaForm && (
                <div className="admin__form">
                  <label className="admin__field">
                    <span>{a.kind}</span>
                    <select value={mediaForm.kind} onChange={e => setMediaForm({ ...mediaForm, kind: e.target.value as MediaKind })}>
                      <option value="video">{a.kindVideo}</option>
                      <option value="audio">{a.kindAudio}</option>
                      <option value="image">{a.kindImage}</option>
                      <option value="pdf">{a.kindPdf}</option>
                      <option value="link">{a.kindLink}</option>
                    </select>
                  </label>
                  <label className="admin__field admin__field--wide">
                    <span>{a.url}</span>
                    <input dir="ltr" value={mediaForm.url} placeholder="https://… ou assets/uploads/mon-fichier.mp4"
                      onChange={e => setMediaForm({ ...mediaForm, url: e.target.value })} />
                  </label>
                  <div className="admin__upload">
                    <button className="admin__btn" onClick={() => fileRef.current?.click()}>
                      <IconUpload size={13} />{a.upload}
                    </button>
                    <input ref={fileRef} type="file" hidden accept="video/*,audio/*,image/*,application/pdf"
                      onChange={e => e.target.files?.[0] && upload(e.target.files[0])} />
                    <small>{a.uploadHint}</small>
                    <small>{a.posterHint}</small>
                  </div>
                  <label className="admin__field">
                    <span>{a.titleFr}</span>
                    <input value={mediaForm.title.fr} onChange={e => setMediaForm({ ...mediaForm, title: { ...mediaForm.title, fr: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.titleAr}</span>
                    <input dir="rtl" value={mediaForm.title.ar} onChange={e => setMediaForm({ ...mediaForm, title: { ...mediaForm.title, ar: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.descFr}</span>
                    <input value={mediaForm.description.fr} onChange={e => setMediaForm({ ...mediaForm, description: { ...mediaForm.description, fr: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.descAr}</span>
                    <input dir="rtl" value={mediaForm.description.ar} onChange={e => setMediaForm({ ...mediaForm, description: { ...mediaForm.description, ar: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.category}</span>
                    <input value={mediaForm.category?.fr ?? ''} placeholder={a.categoryEx}
                      onChange={e => setMediaForm({ ...mediaForm, category: { fr: e.target.value, ar: mediaForm.category?.ar ?? '' } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.category} AR</span>
                    <input dir="rtl" value={mediaForm.category?.ar ?? ''}
                      onChange={e => setMediaForm({ ...mediaForm, category: { fr: mediaForm.category?.fr ?? '', ar: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.tags}</span>
                    <input dir="ltr" value={(mediaForm.tags ?? []).join(', ')} placeholder="meta, ciblage, budget"
                      onChange={e => setMediaForm({ ...mediaForm, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.durationLabel}</span>
                    <input value={mediaForm.duration ?? ''} placeholder={a.durationEx}
                      onChange={e => setMediaForm({ ...mediaForm, duration: e.target.value })} />
                  </label>
                  <label className="admin__check">
                    <input type="checkbox" checked={mediaForm.published !== false}
                      onChange={e => setMediaForm({ ...mediaForm, published: e.target.checked })} />
                    <span>{a.publishedLabel}</span>
                  </label>
                  <fieldset className="admin__targets">
                    <legend>{a.targets}</legend>
                    <label className="admin__check">
                      <input type="checkbox" checked={mediaForm.targets.includes('videos')}
                        onChange={() => setMediaForm({ ...mediaForm, targets: addTarget(mediaForm, 'videos') })} />
                      <span>{a.videoSection}</span>
                    </label>
                    {TARGETS.map(t => (
                      <label key={t} className="admin__check">
                        <input type="checkbox" checked={mediaForm.targets.includes(t)}
                          onChange={() => setMediaForm({ ...mediaForm, targets: addTarget(mediaForm, t) })} />
                        <span>{targetLabel(t)}</span>
                      </label>
                    ))}
                  </fieldset>
                  {mediaForm.targets.includes('lesson') && (
                    <label className="admin__field admin__field--wide">
                      <span>{a.lessonId}</span>
                      <input dir="ltr" value={lessonId} placeholder="MBM-C10-L03" onChange={e => setLessonId(e.target.value)} />
                    </label>
                  )}
                  {err && <p className="admin__err">{err}</p>}
                  <div className="admin__actions">
                    <button className="admin__btn admin__btn--primary" onClick={saveMedia}>{a.save}</button>
                    <button className="admin__btn" onClick={() => { setMediaForm(null); setErr(null); }}>{a.cancel}</button>
                  </div>
                </div>
              )}

              <ul className="admin__list">
                {draft.media.length === 0 && <li className="admin__empty">{a.empty}</li>}
                {draft.media.map(m => (
                  <li key={m.id} className="admin__item">
                    <span className={`admin__badge admin__badge--${m.kind}`}>{m.kind}</span>
                    {m.published === false && <span className="admin__badge admin__badge--off">{a.unpublished}</span>}
                    <div className="admin__itemBody">
                      <strong>{m.title[lang] || m.title.fr || m.title.ar}</strong>
                      <code dir="ltr">{m.url.slice(0, 58)}{m.url.length > 58 ? '…' : ''}</code>
                      <small>{m.targets.filter(t => !t.startsWith('lesson:')).map(targetLabel).join(' · ')}
                        {m.targets.find(t => t.startsWith('lesson:')) ? ` · ${m.targets.find(t => t.startsWith('lesson:'))!.slice(7)}` : ''}</small>
                    </div>
                    <div className="admin__itemActions">
                      <button className="admin__icon" onClick={() => { setLessonId(m.targets.find(t => t.startsWith('lesson:'))?.slice(7) ?? ''); setMediaForm(m); }} aria-label={a.edit}>✎</button>
                      <button className="admin__icon" onClick={() => removeMedia(m.id)} aria-label={a.delete}><IconTrash size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="admin__col">
            <div className="admin__card">
              <div className="admin__cardHead">
                <h2>{a.supplements}</h2>
                <button className="admin__btn admin__btn--primary" onClick={() => {
                  setErr(null);
                  setNoteForm({ id: `s-${Date.now().toString(36)}`, target: 'lesson', title: { fr: '', ar: '' }, body: { fr: '', ar: '' }, addedAt: Date.now() });
                }}><IconPlus size={13} />{a.add}</button>
              </div>
              <p className="admin__hint">{a.supplementsLead}</p>

              {noteForm && (
                <div className="admin__form">
                  <label className="admin__field admin__field--wide">
                    <span>{a.targets}</span>
                    <input dir="ltr" value={noteForm.target} placeholder="lesson:MBM-C10-L03 / home / parcours"
                      onChange={e => setNoteForm({ ...noteForm, target: e.target.value })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.titleFr}</span>
                    <input value={noteForm.title.fr} onChange={e => setNoteForm({ ...noteForm, title: { ...noteForm.title, fr: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.titleAr}</span>
                    <input dir="rtl" value={noteForm.title.ar} onChange={e => setNoteForm({ ...noteForm, title: { ...noteForm.title, ar: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.body} FR</span>
                    <textarea rows={4} value={noteForm.body.fr} onChange={e => setNoteForm({ ...noteForm, body: { ...noteForm.body, fr: e.target.value } })} />
                  </label>
                  <label className="admin__field">
                    <span>{a.body} AR</span>
                    <textarea rows={4} dir="rtl" value={noteForm.body.ar} onChange={e => setNoteForm({ ...noteForm, body: { ...noteForm.body, ar: e.target.value } })} />
                  </label>
                  {err && <p className="admin__err">{err}</p>}
                  <div className="admin__actions">
                    <button className="admin__btn admin__btn--primary" onClick={saveNote}>{a.save}</button>
                    <button className="admin__btn" onClick={() => { setNoteForm(null); setErr(null); }}>{a.cancel}</button>
                  </div>
                </div>
              )}

              <ul className="admin__list">
                {draft.supplements.length === 0 && <li className="admin__empty">{a.empty}</li>}
                {draft.supplements.map(s => (
                  <li key={s.id} className="admin__item">
                    <span className="admin__badge admin__badge--note">✎</span>
                    <div className="admin__itemBody">
                      <strong>{s.title[lang] || s.title.fr || s.title.ar || s.target}</strong>
                      <code dir="ltr">{s.target}</code>
                    </div>
                    <div className="admin__itemActions">
                      <button className="admin__icon" onClick={() => setNoteForm(s)} aria-label={a.edit}>✎</button>
                      <button className="admin__icon" onClick={() => removeNote(s.id)} aria-label={a.delete}><IconTrash size={14} /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {tab === 'settings' && (
        <section className="admin__card admin__settings">
          <h2>{a.settings}</h2>
          <div className="admin__form admin__form--grid">
            <label className="admin__field">
              <span>{a.siteName} FR</span>
              <input value={draft.settings.siteName.fr} onChange={e => patchSettings({ siteName: { ...draft.settings.siteName, fr: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.siteName} AR</span>
              <input dir="rtl" value={draft.settings.siteName.ar} onChange={e => patchSettings({ siteName: { ...draft.settings.siteName, ar: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.tagline} FR</span>
              <input value={draft.settings.tagline.fr} onChange={e => patchSettings({ tagline: { ...draft.settings.tagline, fr: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.tagline} AR</span>
              <input dir="rtl" value={draft.settings.tagline.ar} onChange={e => patchSettings({ tagline: { ...draft.settings.tagline, ar: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.announcement} FR</span>
              <input value={draft.settings.announcement.fr} onChange={e => patchSettings({ announcement: { ...draft.settings.announcement, fr: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.announcement} AR</span>
              <input dir="rtl" value={draft.settings.announcement.ar} onChange={e => patchSettings({ announcement: { ...draft.settings.announcement, ar: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.contact}</span>
              <input dir="ltr" value={draft.settings.contactEmail} onChange={e => patchSettings({ contactEmail: e.target.value })} />
            </label>
            <label className="admin__field">
              <span>{a.footerNote} FR</span>
              <input value={draft.settings.footerNote.fr} onChange={e => patchSettings({ footerNote: { ...draft.settings.footerNote, fr: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.footerNote} AR</span>
              <input dir="rtl" value={draft.settings.footerNote.ar} onChange={e => patchSettings({ footerNote: { ...draft.settings.footerNote, ar: e.target.value } })} />
            </label>
            <label className="admin__field">
              <span>{a.audioRate}</span>
              <select value={draft.settings.audioRate} onChange={e => patchSettings({ audioRate: Number(e.target.value) })}>
                {[0.8, 1, 1.15, 1.3, 1.5, 1.75].map(r => <option key={r} value={r}>{r}×</option>)}
              </select>
            </label>
            <label className="admin__field">
              <span>{a.accent}</span>
              <select value={draft.settings.accent} onChange={e => patchSettings({ accent: e.target.value as Settings['accent'] })}>
                <option value="gold">{a.accentGold}</option>
                <option value="blue">{a.accentBlue}</option>
                <option value="green">{a.accentGreen}</option>
                <option value="plum">{a.accentPlum}</option>
              </select>
            </label>
          </div>

          <div className="admin__toggles">
            <label className="admin__check"><input type="checkbox" checked={draft.settings.announcementOn}
              onChange={e => patchSettings({ announcementOn: e.target.checked })} /><span>{a.announcementOn}</span></label>
            <label className="admin__check"><input type="checkbox" checked={draft.settings.audioEnabled}
              onChange={e => patchSettings({ audioEnabled: e.target.checked })} /><span>{a.audioEnabled}</span></label>
            <label className="admin__check"><input type="checkbox" checked={draft.settings.showFigures}
              onChange={e => patchSettings({ showFigures: e.target.checked })} /><span>{a.showFigures}</span></label>
          </div>

          <fieldset className="admin__targets">
            <legend>{a.hiddenNav}</legend>
            {navEntries.map(([k, label]) => (
              <label key={k} className="admin__check">
                <input type="checkbox" checked={draft.settings.hiddenNav.includes(k)}
                  onChange={() => patchSettings({
                    hiddenNav: draft.settings.hiddenNav.includes(k)
                      ? draft.settings.hiddenNav.filter(x => x !== k)
                      : [...draft.settings.hiddenNav, k],
                  })} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <p className="admin__hint">{counts}</p>
        </section>
      )}

      {tab === 'access' && (
        <section className="admin__card admin__access">
          <h2>{a.access}</h2>
          <p className="admin__hint">{a.accessLead}</p>
          <p className="admin__status">
            {draft.access?.passwordHash ? a.passwordSet : a.removeAccessWarn}
            {draft.access?.hint && <> · {a.hintLabel}: <strong>{draft.access.hint}</strong></>}
          </p>
          <div className="admin__form admin__form--grid">
            <label className="admin__field">
              <span>{a.newPassword}</span>
              <input type="password" dir="ltr" autoComplete="new-password" value={newPw}
                onChange={e => setNewPw(e.target.value)} placeholder="••••••••" />
            </label>
            <label className="admin__field">
              <span>{a.passwordRepeat}</span>
              <input type="password" dir="ltr" autoComplete="new-password" value={newPw2}
                onChange={e => setNewPw2(e.target.value)} placeholder="••••••••" />
            </label>
            <label className="admin__field">
              <span>{a.passwordHint}</span>
              <input value={newHint} onChange={e => setNewHint(e.target.value)} placeholder={a.passwordHintEx} />
            </label>
          </div>
          <p className="admin__hint">
            {a.passwordAdvice}
            {newPw && <> · {d.strength[strengthOf(newPw)]}</>}
          </p>
          <div className="admin__actions">
            <button className="admin__btn admin__btn--primary" disabled={!newPw} onClick={saveAccess}>
              <IconCheck size={13} />{a.changePassword}
            </button>
            <button className="admin__btn" onClick={() => { lock(); window.location.reload(); }}>
              {a.lockNowShort}
            </button>
            {draft.access?.passwordHash && (
              <button className="admin__btn admin__btn--danger" onClick={clearAccess}>{a.removeAccess}</button>
            )}
          </div>
          <p className="admin__hint">{lang === 'ar' ? a.serverProtectionAr : a.serverProtectionFr}</p>
          {toast && <p className="admin__ok"><IconCheck size={13} />{toast}</p>}
        </section>
      )}

      {tab === 'publish' && (
        <section className="admin__card">
          <h2>{a.publish}</h2>
          <p className="admin__hint">{a.publishLead}</p>
          <p className="admin__hint">{a.serverNote}</p>
          <div className="admin__actions">
            <button className="admin__btn admin__btn--primary" onClick={download}>
              <IconDownload size={14} />{a.download}
            </button>
            <button className="admin__btn" onClick={() => importRef.current?.click()}>{a.imported}</button>
            <input ref={importRef} type="file" hidden accept="application/json"
              onChange={async e => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  const data = JSON.parse(await f.text()) as Editorial;
                  if (data.version !== 1) throw new Error('version');
                  commit(data);
                } catch { setErr(d.common.error); }
              }} />
            <button className="admin__btn admin__btn--danger" onClick={resetAll}><IconTrash size={14} />{a.resetLocal}</button>
          </div>
          <div className="admin__actions">
            <Link className="admin__btn" to={`/${lang}`}>{a.view}<IconArrow size={12} /></Link>
            <Link className="admin__btn" to={`/${lang}/curriculum`}>{d.nav.curriculum}<IconArrow size={12} /></Link>
          </div>
          {toast && <p className="admin__ok"><IconCheck size={13} />{toast}</p>}
        </section>
      )}
    </div>
  );
}
