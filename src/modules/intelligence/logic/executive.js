// ESSENCE Batch 4 — F13 Executive scenarios (planning maths only, never shown as actual).
import { NET_REVENUE_TARGET_2027_MIO, MIO, MONTHS } from './finance.js';

export const SCENARIOS = Object.freeze({
  conservative: { label: 'Conservative', factor: 0.8 },
  base: { label: 'Base (target)', factor: 1 },
  stretch: { label: 'Stretch', factor: 1.15 },
});

export function scenarioSeries(key = 'base', { delayMonths = 0 } = {}) {
  const s = SCENARIOS[key] || SCENARIOS.base;
  const d = Math.max(0, Math.min(11, Math.floor(Number(delayMonths) || 0)));
  const shifted = [...Array(d).fill(0), ...NET_REVENUE_TARGET_2027_MIO].slice(0, 12);
  const monthly = shifted.map((v, i) => ({ month: MONTHS[i], value: Math.round(v * s.factor * MIO) }));
  return { key, label: s.label, status: 'scenario', monthly, total: monthly.reduce((a, m) => a + m.value, 0) };
}

/** Channel mix is an illustration; shares must sum to 100. */
export function splitByMix(total, mix) {
  const sum = mix.reduce((a, m) => a + m.share, 0);
  if (sum !== 100) throw new Error(`Mix must sum to 100, got ${sum}`);
  return mix.map((m) => ({ ...m, value: Math.round(total * m.share / 100), status: 'scenario' }));
}

export function freshness(lastUpdated, now, maxHours = 24) {
  if (!lastUpdated) return { state: 'no_source', label: 'No source connected' };
  const h = (new Date(now) - new Date(lastUpdated)) / 3_600_000;
  return h <= maxHours ? { state: 'fresh', label: `${Math.round(h)}h ago` } : { state: 'stale', label: `${Math.round(h)}h ago (stale)` };
}

export function filterAlerts(alerts, { severity = 'all', module = 'all' } = {}) {
  const rank = { high: 0, medium: 1, low: 2 };
  return alerts.filter((a) => (severity === 'all' || a.severity === severity) && (module === 'all' || a.module === module))
    .sort((a, b) => rank[a.severity] - rank[b.severity]);
}
