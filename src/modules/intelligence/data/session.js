/**
 * In-memory session state for Batch 4 demo interactions (approval states, drafts, confirmed matches).
 * Deep copies of the mock data; reset on page reload. Nothing is persisted or sent anywhere.
 */
import { JOURNALS, PAYABLES, CAMPAIGNS } from './mock.js';

const clone = (x) => JSON.parse(JSON.stringify(x));

export const session = {
  journals: clone(JOURNALS),
  payables: clone(PAYABLES),
  campaigns: clone(CAMPAIGNS),
  confirmedMatches: new Set(),
};

export function resetSession() {
  session.journals = clone(JOURNALS);
  session.payables = clone(PAYABLES);
  session.campaigns = clone(CAMPAIGNS);
  session.confirmedMatches = new Set();
}
