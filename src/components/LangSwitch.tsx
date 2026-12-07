import { useId } from 'react';
import type { Lang } from '../lib/types';
import './langswitch.css';

export default function LangSwitch({ value, onChange, label, compact }: {
  value: Lang; onChange: (l: Lang) => void; label: string; compact?: boolean;
}) {
  const id = useId();
  return (
    <div className={`lsw${compact ? ' lsw--compact' : ''}`} role="group" aria-label={label}>
      <input type="radio" name={id} id={`${id}-ar`} checked={value === 'ar'}
        onChange={() => onChange('ar')} className="lsw__input" />
      <label htmlFor={`${id}-ar`} className="lsw__opt" lang="ar">العربية</label>
      <input type="radio" name={id} id={`${id}-fr`} checked={value === 'fr'}
        onChange={() => onChange('fr')} className="lsw__input" />
      <label htmlFor={`${id}-fr`} className="lsw__opt" lang="fr">Français</label>
    </div>
  );
}
