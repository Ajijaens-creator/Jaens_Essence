/**
 * ESSENCE Batch 3 — deterministic DEMO fixtures for F06–F09.
 * Every name, order, balance and figure is fictional and labelled DEMO in the UI.
 * SKUs reference data/catalog.js ids; tiers reference data/partners.js ids.
 */
import { SINGLES } from '../../data/catalog.js';

const sku = (n) => SINGLES[n].sku;
const [LOT, SCR, MST, WSH, SHP, CND] = [0, 1, 2, 3, 4, 5].map(sku);
const CMP = 'YLS-RIT-CMP'; const SHW = 'YLS-RIT-SHW'; const SKN = 'YLS-RIT-SKN';

/* ---------- Partner-held stock (the partner's own goods, not Jaens inventory). Jaens stock comes from Batch 2 LOTS. ---------- */
export const PARTNER_STOCK = {
  distributor: { [LOT]: 260, [SCR]: 140, [MST]: 210, [WSH]: 96, [SHP]: 120, [CND]: 132 },
  agent: { [LOT]: 24, [SCR]: 8, [MST]: 30, [WSH]: 14, [SHP]: 6, [CND]: 12 },
};
/** Average units sold per day, by single (bundles explode into components). Illustrative. */
export const DAILY_SALES = {
  distributor: { [LOT]: 9, [SCR]: 6, [MST]: 7, [WSH]: 5, [SHP]: 6, [CND]: 5 },
  agent: { [LOT]: 1.2, [SCR]: 0.6, [MST]: 1.4, [WSH]: 0.8, [SHP]: 0.7, [CND]: 0.6 },
};

/* ---------- Customers ---------- */
export const RETAIL_CUSTOMERS = [
  { id: 'C-1001', name: 'Ayu Lestari', phone: '+62 812-0000-1001', city: 'Jakarta', segment: 'Loyal', orders: 11, ltv: 3_120_000, last: '02 Mar 2027', favourite: 'Complete Ritual', consent: true },
  { id: 'C-1002', name: 'Sekar Wulandari', phone: '+62 812-0000-1002', city: 'Bandung', segment: 'Returning', orders: 4, ltv: 1_096_000, last: '14 Feb 2027', favourite: 'Body Mist', consent: true },
  { id: 'C-1003', name: 'Nadia Putri', phone: '+62 812-0000-1003', city: 'Surabaya', segment: 'New', orders: 1, ltv: 349_000, last: '27 Feb 2027', favourite: 'Skin & Scent Ritual', consent: true },
  { id: 'C-1004', name: 'Laras Anindya', phone: '+62 812-0000-1004', city: 'Denpasar', segment: 'At risk', orders: 6, ltv: 1_458_000, last: '04 Dec 2026', favourite: 'Shampoo', consent: false },
  { id: 'C-1005', name: 'Intan Maharani', phone: '+62 812-0000-1005', city: 'Yogyakarta', segment: 'Loyal', orders: 9, ltv: 2_640_000, last: '28 Feb 2027', favourite: 'Shower Ritual', consent: true },
  { id: 'C-1006', name: 'Kirana Dewi', phone: '+62 812-0000-1006', city: 'Jakarta', segment: 'Returning', orders: 3, ltv: 744_000, last: '19 Jan 2027', favourite: 'Body Lotion', consent: true },
  { id: 'C-1007', name: 'Citra Ramadhani', phone: '+62 812-0000-1007', city: 'Medan', segment: 'At risk', orders: 2, ltv: 305_000, last: '22 Nov 2026', favourite: 'Body Scrub', consent: true },
];
export const B2B_CUSTOMERS = [
  { id: 'B-201', name: 'Toko Melati Beauty', city: 'Bandung', type: 'Retail store', orders: 8, ltv: 21_400_000, last: '01 Mar 2027' },
  { id: 'B-202', name: 'Kenanga Salon & Spa', city: 'Bandung', type: 'Salon & spa', orders: 5, ltv: 12_700_000, last: '20 Feb 2027' },
  { id: 'B-203', name: 'Anggrek Agen (Agen 1)', city: 'Cimahi', type: 'Agent', orders: 3, ltv: 31_500_000, last: '25 Feb 2027' },
  { id: 'B-204', name: 'Cempaka Gift Shop', city: 'Garut', type: 'Retail store', orders: 2, ltv: 4_380_000, last: '03 Jan 2027' },
];
export const SELLER_CUSTOMERS = RETAIL_CUSTOMERS.slice(0, 5).map((c) => ({ ...c, id: c.id.replace('C-', 'S-') }));

/* ---------- Orders ---------- */
export const RETAIL_ORDERS = [
  { id: 'POS-24031', date: '03 Mar 2027', channel: 'Retail POS', customer: 'Ayu Lestari', lines: [{ sku: CMP, qty: 1 }], state: 'delivered', payment: 'QRIS (demo)' },
  { id: 'WEB-24030', date: '03 Mar 2027', channel: 'Website', customer: 'Sekar Wulandari', lines: [{ sku: MST, qty: 2 }], state: 'shipped', payment: 'Virtual account (demo)' },
  { id: 'MKT-24029', date: '02 Mar 2027', channel: 'Marketplace', customer: 'Nadia Putri', lines: [{ sku: SKN, qty: 1 }], state: 'packed', payment: 'Marketplace escrow (demo)' },
  { id: 'POS-24028', date: '02 Mar 2027', channel: 'Retail POS', customer: 'Walk-in', lines: [{ sku: LOT, qty: 1 }, { sku: WSH, qty: 1 }], state: 'delivered', payment: 'Card (demo)' },
  { id: 'WEB-24027', date: '01 Mar 2027', channel: 'Website', customer: 'Intan Maharani', lines: [{ sku: SHW, qty: 1 }], state: 'paid', payment: 'E-wallet (demo)' },
  { id: 'SOC-24026', date: '01 Mar 2027', channel: 'Social Commerce', customer: 'Kirana Dewi', lines: [{ sku: LOT, qty: 2 }], state: 'submitted', payment: 'Awaiting (demo)' },
  { id: 'MKT-24025', date: '28 Feb 2027', channel: 'Marketplace', customer: 'Laras Anindya', lines: [{ sku: SHP, qty: 1 }, { sku: CND, qty: 1 }], state: 'returned', payment: 'Marketplace escrow (demo)' },
  { id: 'WEB-24024', date: '27 Feb 2027', channel: 'Website', customer: 'Citra Ramadhani', lines: [{ sku: SCR, qty: 1 }], state: 'cancelled', payment: 'Expired (demo)' },
];
export const PARTNER_PURCHASES = {
  distributor: [
    { id: 'PO-D-0112', date: '24 Feb 2027', lines: [{ sku: CMP, qty: 40 }, { sku: LOT, qty: 120 }], state: 'delivered' },
    { id: 'PO-D-0118', date: '01 Mar 2027', lines: [{ sku: SHW, qty: 60 }, { sku: MST, qty: 90 }], state: 'shipped' },
    { id: 'PO-D-0121', date: '03 Mar 2027', lines: [{ sku: SKN, qty: 48 }], state: 'confirmed' },
  ],
  agent: [
    { id: 'PO-A-0207', date: '18 Feb 2027', lines: [{ sku: CMP, qty: 6 }, { sku: MST, qty: 24 }], state: 'delivered' },
    { id: 'PO-A-0213', date: '02 Mar 2027', lines: [{ sku: LOT, qty: 18 }, { sku: SKN, qty: 6 }], state: 'paid' },
  ],
};
export const PARTNER_SALES = {
  distributor: [
    { id: 'B2B-0451', date: '02 Mar 2027', customer: 'Toko Melati Beauty', lines: [{ sku: CMP, qty: 6 }, { sku: MST, qty: 12 }], resaleRate: 0.3, state: 'delivered' },
    { id: 'B2B-0452', date: '02 Mar 2027', customer: 'Kenanga Salon & Spa', lines: [{ sku: SHW, qty: 10 }], resaleRate: 0.3, state: 'shipped' },
    { id: 'B2B-0453', date: '03 Mar 2027', customer: 'Anggrek Agen (Agen 1)', lines: [{ sku: LOT, qty: 60 }, { sku: CND, qty: 36 }], resaleRate: 0.3, state: 'confirmed' },
  ],
  agent: [
    { id: 'AGT-1301', date: '03 Mar 2027', customer: 'Ayu Lestari', lines: [{ sku: CMP, qty: 1 }], resaleRate: 0, state: 'delivered' },
    { id: 'AGT-1302', date: '03 Mar 2027', customer: 'Sekar Wulandari', lines: [{ sku: MST, qty: 2 }], resaleRate: 0, state: 'shipped' },
    { id: 'AGT-1303', date: '02 Mar 2027', customer: 'Intan Maharani', lines: [{ sku: SKN, qty: 1 }, { sku: LOT, qty: 1 }], resaleRate: 0, state: 'paid' },
  ],
};

/* ---------- Partner tier progress & quarterly targets ---------- */
export const PARTNER_PROFILE = {
  distributor: { name: 'CV Mawar Sejahtera (demo)', tierId: 'dist-utama', region: 'Jawa Barat', cumulative: 64_300_000, quarterTarget: 150_000_000, quarterAchieved: 58_900_000, dayOfQuarter: 62, sinceUpgrade: '15 Jan 2027' },
  agent: { name: 'Rina Kusuma (demo)', tierId: 'agen-1', region: 'Bandung', cumulative: 13_400_000, quarterTarget: 30_000_000, quarterAchieved: 11_850_000, dayOfQuarter: 62, sinceUpgrade: '03 Feb 2027' },
};
export const QUARTER_MONTHS = ['Jan', 'Feb', 'Mar'];
export const QUARTER_SERIES = { distributor: [22.4, 24.1, 12.4], agent: [4.1, 5.2, 2.55] }; // Rp juta, Mar to date

/* ---------- Dropship ---------- */
export const DROPSHIPPER = { name: 'Dewi Anjani (demo)', code: 'DEWI15', joined: '10 Jan 2027' };
export const REFERRAL_LINKS = [
  { id: 'L-01', label: 'Instagram bio', target: 'Full catalog', slug: 'dewi15', clicks: 1184, orders: 21 },
  { id: 'L-02', label: 'WhatsApp status — Complete Ritual', target: CMP, slug: 'dewi15-complete', clicks: 642, orders: 9 },
  { id: 'L-03', label: 'TikTok — Body Mist', target: MST, slug: 'dewi15-mist', clicks: 519, orders: 7 },
];
export const DROPSHIP_ORDERS = [
  { id: 'DS-7001', date: '18 Feb 2027', customer: 'Maya S.', lines: [{ sku: CMP, qty: 1 }], state: 'delivered', returnWindowClosed: true, paidOut: true, via: 'code', courier: 'JNE (demo)', awb: 'DEMO-JNE-0001' },
  { id: 'DS-7002', date: '20 Feb 2027', customer: 'Rani P.', lines: [{ sku: MST, qty: 2 }], state: 'delivered', returnWindowClosed: true, paidOut: true, via: 'link', courier: 'SiCepat (demo)', awb: 'DEMO-SCP-0002' },
  { id: 'DS-7003', date: '24 Feb 2027', customer: 'Putri A.', lines: [{ sku: SHW, qty: 1 }], state: 'delivered', returnWindowClosed: true, paidOut: false, via: 'link', courier: 'JNE (demo)', awb: 'DEMO-JNE-0003' },
  { id: 'DS-7004', date: '27 Feb 2027', customer: 'Anggun R.', lines: [{ sku: SKN, qty: 1 }, { sku: LOT, qty: 1 }], state: 'delivered', returnWindowClosed: false, paidOut: false, via: 'code', courier: 'J&T (demo)', awb: 'DEMO-JNT-0004' },
  { id: 'DS-7005', date: '01 Mar 2027', customer: 'Lia M.', lines: [{ sku: CMP, qty: 1 }], state: 'shipped', returnWindowClosed: false, paidOut: false, via: 'link', courier: 'SiCepat (demo)', awb: 'DEMO-SCP-0005' },
  { id: 'DS-7006', date: '02 Mar 2027', customer: 'Tari W.', lines: [{ sku: WSH, qty: 2 }], state: 'packed', returnWindowClosed: false, paidOut: false, via: 'code', courier: 'JNE (demo)', awb: '—' },
  { id: 'DS-7007', date: '03 Mar 2027', customer: 'Sari N.', lines: [{ sku: SCR, qty: 1 }], state: 'cancelled', returnWindowClosed: false, paidOut: false, via: 'link', courier: '—', awb: '—' },
];
export const PAYOUTS = [
  { id: 'PAY-0003', period: '1–15 Feb 2027', amount: 0, orders: 0, state: 'No eligible commission', date: '16 Feb 2027' },
  { id: 'PAY-0004', period: '16–28 Feb 2027', amount: 163_350, orders: 2, state: 'Paid (simulated)', date: '03 Mar 2027' },
];

/* ---------- Promotions, payments & returns ---------- */
export const PROMOTIONS = [
  { id: 'PR-01', name: 'Ramadan Ritual Glow', rate: 0.1, scope: 'All rituals', channel: 'Website, POS', period: '01–30 Mar 2027', state: 'Active (demo)' },
  { id: 'PR-02', name: 'Mist Discovery', rate: 0.15, scope: 'Body Mist', channel: 'Marketplace', period: '10–20 Mar 2027', state: 'Scheduled (demo)' },
  { id: 'PR-03', name: 'Member Birthday', rate: 0.2, scope: 'Any single', channel: 'CRM voucher', period: 'Always on', state: 'Needs approval' },
];
export const PAYMENTS = [
  { id: 'PMT-9041', order: 'POS-24031', method: 'QRIS', amount: 799_000, state: 'Settled (demo)' },
  { id: 'PMT-9040', order: 'WEB-24030', method: 'Virtual account', amount: 290_000, state: 'Settled (demo)' },
  { id: 'PMT-9039', order: 'MKT-24029', method: 'Marketplace escrow', amount: 349_000, state: 'Held by marketplace' },
  { id: 'PMT-9038', order: 'SOC-24026', method: '—', amount: 320_000, state: 'Awaiting payment' },
  { id: 'PMT-9037', order: 'WEB-24024', method: 'Virtual account', amount: 140_000, state: 'Expired' },
];
export const RETURNS = [
  { id: 'RMA-310', order: 'MKT-24025', reason: 'Pump damaged in transit', amount: 320_000, state: 'Refund needs approval' },
  { id: 'RMA-309', order: 'POS-24012', reason: 'Wrong scent chosen', amount: 145_000, state: 'Exchanged (demo)' },
];

/* ---------- Commerce channel report (Rp juta, Jan–Mar 2027 to date) ---------- */
export const CHANNEL_REPORT = [
  { channel: 'Website', gmv: 48.6, orders: 162 },
  { channel: 'Marketplace', gmv: 61.2, orders: 228 },
  { channel: 'Retail POS', gmv: 27.9, orders: 94 },
  { channel: 'Social Commerce', gmv: 18.4, orders: 71 },
  { channel: 'Partner wholesale', gmv: 96.5, orders: 18 },
];
/** Assumed marketplace fee rate used only to illustrate GMV vs. Jaens net revenue. */
export const MARKETPLACE_FEE_ASSUMPTION = 0.08;
/** Assumed average wholesale discount on partner sales, to show retail-reference GMV vs. invoiced revenue. */
export const AVG_WHOLESALE_DISCOUNT_ASSUMPTION = 0.36;
