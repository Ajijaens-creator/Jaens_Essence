/**
 * 2027 Your Love Scent planning scenario (NB-JE-OS-B1-001).
 * Assumptions only — NOT verified financial actuals.
 */
export const REVENUE_TARGET_2027 = 2_000_000_000;

/** Illustrative monthly phasing in IDR millions; sums to exactly 2,000 (Rp2 miliar). */
export const MONTHLY_PLAN_MILLIONS = [50, 60, 80, 100, 120, 140, 160, 180, 200, 240, 300, 370];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const COST_ASSUMPTIONS = [
  { label: 'Production people', pct: 0.12 },
  { label: 'Sales people', pct: 0.04 },
  { label: 'Overhead', pct: 0.05 },
  { label: 'Shipping subsidy', pct: 0.04 },
];

export const costOf = (pct) => Math.round(REVENUE_TARGET_2027 * pct);
