import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../lib/app-context';
import { useMetrics } from '../lib/content';
import type { MetricDef } from '../lib/types';
import { IconCalc, IconRefresh, IconCopy, IconArrow } from '../components/Icons';
import './metrics.css';

const EXAMPLES: Record<string, Record<string, number>> = {
  frequency: { impressions: 62500, reach: 25000 },
  cpm: { spend: 600, impressions: 20000 },
  ctr: { clicks: 300, impressions: 20000 },
  cpc: { spend: 600, clicks: 300 },
  cr: { orders: 10, clicks: 250 },
  cpa: { spend: 600, orders: 10 },
  aov: { revenue: 8500, orders: 10 },
  roas: { revenue: 7500, spend: 600 },
  breakeven: { price: 750, margin: 350 },
  netprofit: { margin: 45, delivery: 60 },
  mer: { revenue: 45000, spend: 15000 },
  ltv: { ltv: 900 },
};

function compute(m: MetricDef, values: Record<string, number>): number | null {
  // the formulas are the book's; they are re-expressed here only to evaluate them
  const f: Record<string, (v: Record<string, number>) => number> = {
    frequency: v => v.impressions / v.reach,
    cpm: v => (v.spend / v.impressions) * 1000,
    ctr: v => (v.clicks / v.impressions) * 100,
    cpc: v => v.spend / v.clicks,
    cr: v => (v.orders / v.clicks) * 100,
    cpa: v => v.spend / v.orders,
    aov: v => v.revenue / v.orders,
    roas: v => v.revenue / v.spend,
    breakeven: v => v.price / v.margin,
    netprofit: v => v.margin / (v.delivery / 100),
    mer: v => v.revenue / v.spend,
    ltv: v => v.ltv / 3,
  };
  const fn = f[m.key];
  if (!fn) return null;
  const has = m.inputs.every(i => Number.isFinite(values[i.k]) && values[i.k] !== 0 || i.k === 'impressions');
  const zero = m.inputs.some(i => !Number.isFinite(values[i.k]) || (values[i.k] === 0 && i.k !== 'orders'));
  if (!has || zero) return null;
  const out = fn(values);
  return Number.isFinite(out) ? out : null;
}

export default function Metrics() {
  const { lang, d } = useApp();
  const { data, status } = useMetrics();
  const [values, setValues] = useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {};
    for (const [k, v] of Object.entries(EXAMPLES)) init[k] = { ...v };
    return init;
  });
  const [copied, setCopied] = useState<string | null>(null);

  const list = useMemo(() => data?.metrics ?? [], [data]);

  const set = (key: string, field: string, v: string) => {
    setValues(s => ({ ...s, [key]: { ...s[key], [field]: v === '' ? NaN : Number(v) } }));
  };

  const reset = (m: MetricDef) => setValues(s => ({ ...s, [m.key]: { ...EXAMPLES[m.key] } }));

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1600);
    } catch { /* clipboard blocked */ }
  };

  if (status === 'error') return <div className="shell"><div className="errBox"><p>{d.common.error}</p></div></div>;

  return (
    <div className="shell metrics">
      <header className="metrics__head">
        <p className="eyebrow">{d.nav.curriculum}</p>
        <h1>{d.metrics.title}</h1>
        <p className="mol">{d.metrics.lead}</p>
      </header>

      {status === 'loading' && <p className="mol">{d.common.loading}</p>}

      <div className="metrics__grid">
        {list.map(m => {
          const vals = values[m.key] ?? {};
          const result = compute(m, vals);
          const unit = m.unit === 'DH' ? d.metrics.unitDh : m.unit === '%' ? d.metrics.unitPct : m.unit === 'x' ? d.metrics.unitX : m.unit;
          return (
            <article key={m.key} className="metric">
              <h2 className="metric__title">{m.label[lang]}</h2>
              <p className="metric__expr"><span className="metric__k">{d.metrics.formula}</span>{m.expr[lang]}</p>

              <div className="metric__inputs">
                {m.inputs.map(i => (
                  <label key={i.k} className="metric__field">
                    <span>{i.label[lang]}</span>
                    <input type="number" inputMode="decimal" min={0}
                      value={Number.isFinite(vals[i.k]) ? vals[i.k] : ''}
                      onChange={e => set(m.key, i.k, e.target.value)} />
                  </label>
                ))}
              </div>

              <div className={`metric__result${result != null ? ' is-on' : ''}`}>
                <span className="metric__k">{d.metrics.result}</span>
                <strong className="num">
                  {result != null
                    ? `${result.toLocaleString(lang === 'ar' ? 'ar-MA' : 'fr-FR', { maximumFractionDigits: m.decimals, minimumFractionDigits: m.decimals })} ${unit}`
                    : '—'}
                </strong>
              </div>

              <p className="metric__read"><span className="metric__k">{d.metrics.reading}</span>{m.read[lang]}</p>

              <div className="metric__foot">
                <Link to={`/${lang}/lesson/${m.source}`}>{d.metrics.openSource} <IconArrow size={12} /></Link>
                <button className="metric__link" onClick={() => reset(m)}><IconRefresh size={12} />{d.metrics.reset}</button>
                <button className="metric__link" onClick={() => copy(m.expr[lang], m.key)}>
                  <IconCopy size={12} />{copied === m.key ? '✓' : d.metrics.copy}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <p className="metrics__note">{data?.note[lang]}</p>
    </div>
  );
}
