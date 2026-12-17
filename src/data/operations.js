/**
 * ESSENCE Batch 2 (F03–F05) — Operations DEMO dataset.
 *
 * Extends the Batch 1 catalog (data/catalog.js) instead of duplicating it: SKU ids, names, sizes
 * and retail prices come from there. This file adds the operational attributes from
 * NB-JE-OS-B2-001 v1.0 (HPP, boxes, BOM, lots, warehouses, procurement and fulfilment records).
 *
 * Everything here is SIMULATED. Nothing is persisted, posted or sent anywhere.
 * Warehouses/outlets are illustrative and not confirmed by the Owner.
 */
import { SINGLES, BUNDLES } from './catalog.js';

/** Individual product box cost assumption (NB-JE-OS-B2-001). */
export const INDIVIDUAL_BOX_COST = 3000;

/** Planning assumption from NB: 4% of Jaens net sales — not a verified courier rate. */
export const SHIPPING_SUBSIDY_RATE = 0.04;

/** Reference "today" so demo expiry/age maths is deterministic. */
export const DEMO_TODAY = '2026-12-17';

export const CATEGORIES = ['Body Care', 'Hair Care', 'Fragrance', 'Gift Set'];
export const PRODUCT_STATUSES = ['Active', 'Draft', 'Inactive'];

/** Operational attributes per single SKU (keyed by the Batch 1 SKU id). */
const SINGLE_OPS = {
  'YLS-LOT-100': { category: 'Body Care', baseHpp: 25500, barcode: '8990000100011', status: 'Active', reorderPoint: 80, note: 'Verify unit 100 g vs 100 ml before final SKU lock (NB).' },
  'YLS-SCR-100': { category: 'Body Care', baseHpp: 30500, barcode: '8990000100028', status: 'Active', reorderPoint: 70 },
  'YLS-MST-030': { category: 'Fragrance', baseHpp: 26000, barcode: '8990000100035', status: 'Active', reorderPoint: 90 },
  'YLS-WSH-250': { category: 'Body Care', baseHpp: 32250, barcode: '8990000100042', status: 'Active', reorderPoint: 70 },
  'YLS-SHP-250': { category: 'Hair Care', baseHpp: 34750, barcode: '8990000100059', status: 'Draft', reorderPoint: 60 },
  'YLS-CND-250': { category: 'Hair Care', baseHpp: 37250, barcode: '8990000100066', status: 'Draft', reorderPoint: 60 },
};

/** Gift box cost per bundle (added exactly once per bundle). */
const BUNDLE_OPS = {
  'YLS-RIT-CMP': { giftBox: 30000, giftBoxSku: 'PKG-GFT-L', barcode: '8990000100103', status: 'Active' },
  'YLS-RIT-SHW': { giftBox: 15000, giftBoxSku: 'PKG-GFT-M', barcode: '8990000100110', status: 'Active' },
  'YLS-RIT-SKN': { giftBox: 15000, giftBoxSku: 'PKG-GFT-M', barcode: '8990000100127', status: 'Active' },
};

/** Six single SKUs with operational fields. `retail` mirrors the Batch 1 planning price. */
export const OPS_SINGLES = SINGLES.map((p) => ({
  ...p, retail: p.price, supplier: 'SUP-MKL-A', leadTimeDays: 21, ...SINGLE_OPS[p.sku],
}));

/** Three bundle SKUs. `bom` maps component SKU → quantity (one of each, per NB). */
export const OPS_BUNDLES = BUNDLES.map((b) => ({
  ...b, retail: b.price, category: 'Gift Set', bomVersion: 'v1.0',
  bom: Object.fromEntries(b.components.map((sku) => [sku, 1])), ...BUNDLE_OPS[b.sku],
}));

export const OPS_PRODUCTS = [...OPS_SINGLES, ...OPS_BUNDLES];

/** Illustrative only — not confirmed (NB-JE-OS-B2-001). */
export const WAREHOUSES = [
  { id: 'WH-UBD', name: 'Ubud Central', type: 'Main warehouse' },
  { id: 'WH-SPC', name: 'Jaens Spa Center', type: 'Outlet' },
  { id: 'WH-SHN', name: 'Jaens Spa Shanti', type: 'Outlet' },
  { id: 'WH-TRL', name: 'Jaens Spa Triloka', type: 'Outlet' },
  { id: 'WH-BSM', name: 'Jaens Spa Bisma', type: 'Outlet' },
];

/** Lots per SKU per warehouse. Bundles hold no stock of their own: they consume components. */
export const LOTS = [
  { sku: 'YLS-LOT-100', wh: 'WH-UBD', lot: 'LOT-2611-A', expiry: '2028-06-30', onHand: 160, reserved: 12 },
  { sku: 'YLS-LOT-100', wh: 'WH-SPC', lot: 'LOT-2611-A', expiry: '2028-06-30', onHand: 24, reserved: 2 },
  { sku: 'YLS-SCR-100', wh: 'WH-UBD', lot: 'LOT-2610-B', expiry: '2027-03-31', onHand: 58, reserved: 6 },
  { sku: 'YLS-SCR-100', wh: 'WH-SHN', lot: 'LOT-2610-B', expiry: '2027-03-31', onHand: 14, reserved: 0 },
  { sku: 'YLS-MST-030', wh: 'WH-UBD', lot: 'LOT-2612-C', expiry: '2029-01-31', onHand: 210, reserved: 18 },
  { sku: 'YLS-MST-030', wh: 'WH-TRL', lot: 'LOT-2612-C', expiry: '2029-01-31', onHand: 30, reserved: 4 },
  { sku: 'YLS-WSH-250', wh: 'WH-UBD', lot: 'LOT-2609-D', expiry: '2027-01-15', onHand: 44, reserved: 9 },
  { sku: 'YLS-WSH-250', wh: 'WH-BSM', lot: 'LOT-2609-D', expiry: '2027-01-15', onHand: 12, reserved: 1 },
  { sku: 'YLS-SHP-250', wh: 'WH-UBD', lot: 'LOT-2611-E', expiry: '2028-02-28', onHand: 140, reserved: 8 },
  { sku: 'YLS-CND-250', wh: 'WH-UBD', lot: 'LOT-2611-F', expiry: '2028-02-28', onHand: 52, reserved: 10 },
];

export const MOVEMENT_TYPES = ['Receipt', 'Transfer in', 'Transfer out', 'Sale pick', 'Adjustment', 'Return in'];

export const MOVEMENTS = [
  { id: 'MOV-DEMO-0108', at: '2026-12-16 15:42', type: 'Receipt', sku: 'YLS-MST-030', wh: 'WH-UBD', qty: 120, ref: 'RCV-DEMO-000', by: 'Warehouse Staff' },
  { id: 'MOV-DEMO-0107', at: '2026-12-16 11:05', type: 'Transfer out', sku: 'YLS-LOT-100', wh: 'WH-UBD', qty: -24, ref: 'TRF-DEMO-014', by: 'Warehouse Staff' },
  { id: 'MOV-DEMO-0106', at: '2026-12-16 11:05', type: 'Transfer in', sku: 'YLS-LOT-100', wh: 'WH-SPC', qty: 24, ref: 'TRF-DEMO-014', by: 'Outlet Lead' },
  { id: 'MOV-DEMO-0105', at: '2026-12-15 17:20', type: 'Sale pick', sku: 'YLS-WSH-250', wh: 'WH-UBD', qty: -6, ref: 'ORD-DEMO-003', by: 'Picker' },
  { id: 'MOV-DEMO-0104', at: '2026-12-15 09:12', type: 'Adjustment', sku: 'YLS-SCR-100', wh: 'WH-SHN', qty: -2, ref: 'ADJ-DEMO-006', by: 'Ops Manager' },
  { id: 'MOV-DEMO-0103', at: '2026-12-14 14:30', type: 'Return in', sku: 'YLS-MST-030', wh: 'WH-UBD', qty: 1, ref: 'RTN-DEMO-002', by: 'QC Officer' },
];

export const OPNAME = [
  { id: 'OPN-DEMO-012', wh: 'WH-SHN', date: '2026-12-15', status: 'Variance review', lines: 6, variance: -2 },
  { id: 'OPN-DEMO-011', wh: 'WH-UBD', date: '2026-11-30', status: 'Approved', lines: 6, variance: 0 },
];

export const SUPPLIERS = [
  { id: 'SUP-MKL-A', name: 'Maklon Partner A', category: 'Contract manufacturing', leadTimeDays: 21, rating: 4.6, terms: 'NET 30', status: 'Active' },
  { id: 'SUP-PKG-C', name: 'Packaging Supplier C', category: 'Bottles & boxes', leadTimeDays: 35, rating: 4.2, terms: 'DP 50%', status: 'Active' },
  { id: 'SUP-GFT-B', name: 'Gift Box Atelier B', category: 'Gift boxes', leadTimeDays: 14, rating: 4.8, terms: 'NET 14', status: 'Under evaluation' },
];

/** Non-sellable packaging items referenced by POs. */
export const PACKAGING = [
  { sku: 'PKG-BOX-IND', name: 'Individual product box', unitCost: INDIVIDUAL_BOX_COST },
  { sku: 'PKG-GFT-L', name: 'Gift box — large (Complete Ritual)', unitCost: 30000 },
  { sku: 'PKG-GFT-M', name: 'Gift box — medium (3-item rituals)', unitCost: 15000 },
];

export const PURCHASE_ORDERS = [
  { id: 'PO-DEMO-001', supplier: 'SUP-MKL-A', date: '2026-12-02', eta: '2026-12-18', status: 'Pending receiving', approval: 'Approved',
    lines: [{ sku: 'YLS-SCR-100', qty: 200, unitCost: 30500 }, { sku: 'YLS-WSH-250', qty: 200, unitCost: 32250 }] },
  { id: 'PO-DEMO-002', supplier: 'SUP-PKG-C', date: '2026-12-05', eta: '2027-01-09', status: 'In transit', approval: 'Approved',
    lines: [{ sku: 'PKG-BOX-IND', qty: 1500, unitCost: 3000 }] },
  { id: 'PO-DEMO-003', supplier: 'SUP-GFT-B', date: '2026-12-16', eta: '2026-12-30', status: 'Draft', approval: 'Awaiting Owner approval',
    lines: [{ sku: 'PKG-GFT-L', qty: 100, unitCost: 30000 }, { sku: 'PKG-GFT-M', qty: 200, unitCost: 15000 }] },
];

export const RECEIPTS = [
  { id: 'RCV-DEMO-001', po: 'PO-DEMO-001', date: '2026-12-16', status: 'Partial receipt', qc: 'Pending inspection',
    lines: [{ sku: 'YLS-SCR-100', ordered: 200, received: 200, lot: 'LOT-2612-G', expiry: '2028-12-31' }, { sku: 'YLS-WSH-250', ordered: 200, received: 168, lot: 'LOT-2612-H', expiry: '2028-12-31' }] },
  { id: 'RCV-DEMO-000', po: 'PO-DEMO-000', date: '2026-12-10', status: 'Completed', qc: 'Passed',
    lines: [{ sku: 'YLS-MST-030', ordered: 120, received: 120, lot: 'LOT-2612-C', expiry: '2029-01-31' }] },
];

export const QC_CHECKS = [
  'Quantity matches delivery note', 'Packaging intact (no leak or dent)', 'Label and barcode readable', 'Lot number recorded',
  'Expiry at least 18 months away', 'Scent and texture sample check', 'Supporting document (COA) attached',
];

export const ORDERS = [
  { id: 'ORD-DEMO-001', channel: 'Distributor', customer: 'Distributor Bali (demo)', items: [{ sku: 'YLS-RIT-SKN', qty: 2 }], payment: 'Paid', stage: 'Picking', priority: 'Normal' },
  { id: 'ORD-DEMO-002', channel: 'Commerce', customer: 'Customer #1042 (demo)', items: [{ sku: 'YLS-MST-030', qty: 2 }], payment: 'Paid', stage: 'Packing', priority: 'High' },
  { id: 'ORD-DEMO-003', channel: 'Agent & Seller', customer: 'Agent Denpasar (demo)', items: [{ sku: 'YLS-RIT-SHW', qty: 1 }, { sku: 'YLS-WSH-250', qty: 6 }], payment: 'Paid', stage: 'Ready to ship', priority: 'Normal' },
  { id: 'ORD-DEMO-004', channel: 'Dropship Seller', customer: 'Dropship #77 (demo)', items: [{ sku: 'YLS-RIT-CMP', qty: 1 }], payment: 'Awaiting payment', stage: 'On hold', priority: 'Normal' },
  { id: 'ORD-DEMO-005', channel: 'Commerce', customer: 'Customer #1047 (demo)', items: [{ sku: 'YLS-LOT-100', qty: 1 }, { sku: 'YLS-SCR-100', qty: 1 }], payment: 'Paid', stage: 'Picking', priority: 'Normal' },
];

export const FULFILLMENT_STAGES = ['On hold', 'Picking', 'Packing', 'Ready to ship'];

export const PACKING_CHECKS = [
  'Items match pick list (scan barcodes)', 'Earliest-expiry lot picked (FEFO)', 'Each product in its individual box',
  'Bundles: one dedicated gift box per ritual', 'Protective wrap and filler added', 'Packing slip and shipping label attached',
];

export const SHIPMENTS = [
  { id: 'SHP-DEMO-001', order: 'ORD-DEMO-003', courier: 'Courier A (demo)', awb: 'AWB-DEMO-55120', channel: 'Agent & Seller', costPolicy: 'Subsidized', status: 'Ready to ship', eta: '2026-12-19' },
  { id: 'SHP-DEMO-002', order: 'ORD-DEMO-000', courier: 'Courier B (demo)', awb: 'AWB-DEMO-55098', channel: 'Commerce', costPolicy: 'Customer pays', status: 'In transit', eta: '2026-12-18' },
  { id: 'SHP-DEMO-003', order: 'ORD-DEMO-099', courier: 'Courier A (demo)', awb: 'AWB-DEMO-54977', channel: 'Distributor', costPolicy: 'Subsidized', status: 'Delivered', eta: '2026-12-14' },
];

export const TRACKING_STEPS = ['Label created', 'Picked up', 'In transit', 'Out for delivery', 'Delivered'];

export const RETURNS = [
  { id: 'RTN-DEMO-003', order: 'ORD-DEMO-090', sku: 'YLS-WSH-250', qty: 1, reason: 'Leaking cap on arrival', status: 'Awaiting approval', disposition: 'Pending QC' },
  { id: 'RTN-DEMO-002', order: 'ORD-DEMO-081', sku: 'YLS-MST-030', qty: 1, reason: 'Wrong item sent', status: 'Approved', disposition: 'Restock (QC passed)' },
];

/** Seed audit trail. `area` lets each module show its own history. */
export const AUDIT_LOG = [
  { at: '2026-12-16 16:02', area: 'inventory', actor: 'AI Copilot', action: 'Drafted reorder suggestion for Body Wash', status: 'Awaiting review' },
  { at: '2026-12-16 15:42', area: 'receiving', actor: 'Warehouse Staff', action: 'Recorded receipt RCV-DEMO-001 (partial)', status: 'Recorded' },
  { at: '2026-12-16 10:20', area: 'purchasing', actor: 'Ops Manager', action: 'Submitted PO-DEMO-003 for Owner approval', status: 'Pending Owner' },
  { at: '2026-12-15 17:20', area: 'fulfillment', actor: 'Picker', action: 'Picked ORD-DEMO-003 (FEFO lot LOT-2609-D)', status: 'Recorded' },
  { at: '2026-12-15 09:12', area: 'inventory', actor: 'Ops Manager', action: 'Approved adjustment ADJ-DEMO-006 (−2 Body Scrub)', status: 'Approved' },
  { at: '2026-12-14 14:30', area: 'shipping', actor: 'QC Officer', action: 'Approved return RTN-DEMO-002 → restock', status: 'Approved' },
  { at: '2026-12-12 11:00', area: 'products', actor: 'Ops Manager', action: 'Set Shampoo and Conditioner to Draft pending formula sign-off', status: 'Recorded' },
  { at: '2026-12-11 09:30', area: 'bundling', actor: 'Ops Manager', action: 'Published BOM v1.0 for three rituals', status: 'Recorded' },
];

export const findOpsProduct = (sku) => OPS_PRODUCTS.find((p) => p.sku === sku);
export const findSupplier = (id) => SUPPLIERS.find((s) => s.id === id);
export const findWarehouse = (id) => WAREHOUSES.find((w) => w.id === id);
/** Display name for any SKU used in operations (sellable product or packaging). */
export const itemName = (sku) => findOpsProduct(sku)?.name ?? PACKAGING.find((p) => p.sku === sku)?.name ?? sku;
