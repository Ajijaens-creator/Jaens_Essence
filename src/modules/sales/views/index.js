/** Batch 3 (F06–F09) view kinds, merged into views/registry.js. */
import { posView, retailOrdersView, crmView, promotionsView, paymentsView, salesReportView } from './commerce.js';
import { partnerPurchaseView, partnerStockView, partnerSalesView, partnerCustomersView, partnerTargetsView } from './partner.js';
import { shareCatalogView, referralLinksView, dropshipOrderView, trackingView, walletView, payoutsView } from './dropship.js';

export const SALES_VIEWS = {
  'sales-pos': posView,
  'sales-orders': retailOrdersView,
  'sales-crm': crmView,
  'sales-promotions': promotionsView,
  'sales-payments': paymentsView,
  'sales-reports': salesReportView,
  'partner-purchase': partnerPurchaseView,
  'partner-stock': partnerStockView,
  'partner-sales': partnerSalesView,
  'partner-customers': partnerCustomersView,
  'partner-targets': partnerTargetsView,
  'dropship-catalog': shareCatalogView,
  'dropship-referrals': referralLinksView,
  'dropship-order': dropshipOrderView,
  'dropship-tracking': trackingView,
  'dropship-wallet': walletView,
  'dropship-payouts': payoutsView,
};
