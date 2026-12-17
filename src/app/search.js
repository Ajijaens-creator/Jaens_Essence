/** Local, in-memory global search over portals, modules, products, tiers and system pages. */
import { PORTALS } from '../data/portals.js';
import { PRODUCTS } from '../data/catalog.js';
import { TIERS } from '../data/partners.js';
import { money, pct } from '../data/format.js';

export function buildIndex() {
  const items = [];
  for (const p of PORTALS) {
    items.push({ group: 'Portals', title: `${p.name} portal`, meta: p.role, href: `#/${p.id}/overview`, icon: p.icon, keywords: `${p.name} ${p.role} portal` });
    for (const m of p.modules.slice(1)) {
      items.push({ group: 'Modules', title: m.name, meta: p.name, href: `#/${p.id}/${m.id}${m.pages ? `/${m.pages[0].id}` : ''}`, icon: m.icon, keywords: `${m.name} ${p.name}` });
      for (const pg of m.pages?.slice(1) ?? []) {
        items.push({ group: 'Modules', title: pg.name, meta: `${p.name} › ${m.name}`, href: `#/${p.id}/${m.id}/${pg.id}`, icon: pg.icon, keywords: `${pg.name} ${m.name} ${m.feature ?? ''}` });
      }
    }
  }
  for (const pr of PRODUCTS) {
    items.push({ group: 'Products', title: pr.name, meta: `${pr.size} · ${money(pr.price)}`, href: '#/operations/products', icon: 'tag', keywords: `${pr.name} ${pr.sku} ${pr.type}` });
  }
  for (const t of TIERS) {
    items.push({ group: 'Partner tiers', title: t.name, meta: t.kind === 'commission' ? `${pct(t.rate)} commission` : `${pct(t.rate)} discount`, href: '#/management/partners', icon: 'users', keywords: `${t.name} tier partner` });
  }
  items.push({ group: 'System', title: 'Settings', meta: 'Preferences', href: '#/management/settings', icon: 'settings', keywords: 'settings preferences profile' });
  items.push({ group: 'System', title: 'Roles & Permissions', meta: 'Access preview', href: '#/management/permissions', icon: 'shield', keywords: 'roles permissions access security' });
  return items;
}

const INDEX = buildIndex();

export function search(query, { limit = 12 } = {}) {
  const q = String(query).trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/);
  return INDEX
    .map((it) => {
      const title = it.title.toLowerCase();
      const hay = `${title} ${it.keywords.toLowerCase()}`;
      if (!terms.every((t) => hay.includes(t))) return null;
      const score = (title.startsWith(q) ? 3 : 0) + (title.includes(q) ? 2 : 0) + 1;
      return { ...it, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
