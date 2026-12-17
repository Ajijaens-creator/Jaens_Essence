// ESSENCE Batch 4 — F11 CRM & Loyalty helpers (DEMO customers only, no messages are sent).

/** B2C consumer profiles and B2B partner profiles are kept apart; linking is by reference only. */
export function splitProfiles(profiles) {
  return { consumers: profiles.filter((p) => p.type === 'consumer'), partners: profiles.filter((p) => p.type === 'partner') };
}

export function searchCustomers(list, q = '', { segment = 'all', consent = 'all' } = {}) {
  const t = String(q).trim().toLowerCase();
  return list.filter((c) =>
    (segment === 'all' || c.segment === segment) &&
    (consent === 'all' || consentState(c, 'any') === consent) &&
    (!t || [c.id, c.name, c.city, c.segment].join(' ').toLowerCase().includes(t)));
}

/** Latest consent event per channel wins; no record = not consented. */
export function consentFor(customer, channel) {
  const ev = (customer.consent || []).filter((e) => e.channel === channel).sort((a, b) => a.at.localeCompare(b.at));
  const last = ev[ev.length - 1];
  return last ? last.granted : false;
}
export function consentState(customer, channel = 'any') {
  const chans = channel === 'any' ? ['email', 'whatsapp', 'sms'] : [channel];
  const granted = chans.filter((ch) => consentFor(customer, ch));
  const hasOptOut = (customer.consent || []).some((e) => !e.granted);
  if (granted.length) return 'granted';
  return hasOptOut ? 'opted_out' : 'none';
}

/** Outbound audience must have consent on that channel; opt-outs are always excluded. */
export function eligibleAudience(customers, channel) {
  const eligible = [], excluded = [];
  for (const c of customers) (consentFor(c, channel) ? eligible : excluded).push(c.id);
  return { eligible, excluded, channel };
}

export const LOYALTY_TIERS = [
  { id: 'petal', name: 'Petal', minPoints: 0 },
  { id: 'bloom', name: 'Bloom', minPoints: 500 },
  { id: 'rose', name: 'Rose', minPoints: 1500 },
  { id: 'eternal', name: 'Eternal Rose', minPoints: 4000 },
];
/** DEMO rule: 1 point per Rp10.000 spent. Not an approved loyalty policy. */
export const pointsFor = (spend) => Math.floor(Math.max(0, Number(spend) || 0) / 10_000);
export function loyaltyTier(points) {
  return [...LOYALTY_TIERS].reverse().find((t) => points >= t.minPoints);
}

export function rfmSegment({ daysSinceLast, orders }) {
  if (orders === 0) return 'prospect';
  if (orders === 1 && daysSinceLast <= 60) return 'new';
  if (daysSinceLast > 120) return 'dormant';
  if (orders >= 4) return 'vip';
  return 'returning';
}
