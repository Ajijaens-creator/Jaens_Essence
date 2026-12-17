const idr = new Intl.NumberFormat('id-ID');

/** Rp160.000 */
export const money = (n) => `Rp${idr.format(Math.round(n))}`;

/** Compact Indonesian money: Rp2 M (miliar), Rp240 jt (juta), Rp160 rb (ribu). */
export function moneyShort(n) {
  const abs = Math.abs(n);
  if (abs >= 1e9) return `Rp${trim(n / 1e9)} M`;
  if (abs >= 1e6) return `Rp${trim(n / 1e6)} jt`;
  if (abs >= 1e3) return `Rp${trim(n / 1e3)} rb`;
  return money(n);
}
const trim = (v) => idr.format(Number(v.toFixed(1)));

export const pct = (r) => `${Math.round(r * 100)}%`;
