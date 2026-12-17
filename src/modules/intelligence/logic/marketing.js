// ESSENCE Batch 4 — F12 Marketing rules (planning only, nothing publishes).
import { eligibleAudience } from './crm.js';

/** ROAS only when spend AND attributed revenue are both verified actuals. Otherwise null. */
export function roas({ spend, spendStatus, attributedRevenue, revenueStatus }) {
  if (spendStatus !== 'actual' || revenueStatus !== 'actual') return { value: null, status: 'missing', reason: 'Needs real ad spend and attributed revenue.' };
  if (!(spend > 0)) return { value: null, status: 'missing', reason: 'Spend must be positive.' };
  return { value: Math.round((attributedRevenue / spend) * 100) / 100, status: 'actual' };
}

/**
 * Pre-approval checks for a campaign draft: consent, stock, pricing floor and
 * non-stacking discounts. Returns blocking issues and warnings. Never launches.
 */
export function checkCampaign(c, { customers = [], stock = {}, skus = [] } = {}) {
  const blocking = [], warnings = [];
  if (!c.name) blocking.push('Name is required.');
  if (!c.start || !c.end || c.end < c.start) blocking.push('Valid start and end dates are required.');
  const discounts = (c.offers || []).filter((o) => o.type === 'discount');
  if (discounts.length > 1) blocking.push('Discounts cannot stack: one discount per campaign.');
  if (c.appliesToPartnerPricing && discounts.length) blocking.push('Promotions cannot stack on partner wholesale pricing.');
  for (const o of discounts) if (o.percent > (c.maxDiscountPct ?? 30)) blocking.push(`Discount ${o.percent}% exceeds pricing governance cap ${(c.maxDiscountPct ?? 30)}%.`);
  for (const id of c.skus || []) {
    if (!skus.some((s) => s.id === id)) blocking.push(`Unknown SKU ${id}.`);
    else if ((stock[id] ?? 0) < (c.expectedUnits?.[id] ?? 1)) warnings.push(`Stock for ${id} may not cover expected units.`);
  }
  let audience = null;
  if (c.channel && c.channel !== 'social' && c.audience) {
    audience = eligibleAudience(customers.filter((x) => c.audience.includes(x.id)), c.channel);
    if (!audience.eligible.length) blocking.push('No customers in the audience have consent for this channel.');
    if (audience.excluded.length) warnings.push(`${audience.excluded.length} customer(s) excluded for missing consent or opt-out.`);
  }
  return { ok: blocking.length === 0, blocking, warnings, audience, canPublish: false };
}

export function campaignsInMonth(campaigns, ym) {
  return campaigns.filter((c) => c.start.slice(0, 7) <= ym && c.end.slice(0, 7) >= ym);
}
