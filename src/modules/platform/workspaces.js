/**
 * Batch 5 (F14–F15) cross-portal platform workspaces.
 * They live in the Management portal (Owner / Director) as two grouped workspaces, not as a seventh portal.
 * Metadata only (no view imports) so data/portals.js, router, search and Node tests can use it.
 */
const p = (id, name, icon) => ({ id, name, icon });

export const PLATFORM_GROUP = 'Platform · F14–F15';

export const PLATFORM_WORKSPACES = {
  integration: {
    name: 'Integration & Automation', icon: 'link', feature: 'F14',
    pages: [p('overview', 'Overview', 'grid'), p('registry', 'Integration Registry', 'link'), p('workflows', 'Workflow Builder', 'layers'),
      p('agents', 'AI Agent Registry', 'sparkles'), p('events', 'Event & Webhook Monitor', 'bell'), p('runs', 'Automation Runs', 'trend'),
      p('queue', 'Approval & Exception Queue', 'inbox'), p('vault', 'Credential Vault', 'lock'), p('health', 'Integration Health', 'heart')],
  },
  launch: {
    name: 'QA, UAT & Launch', icon: 'shield', feature: 'F15',
    pages: [p('overview', 'Overview', 'grid'), p('tests', 'Test Case Library', 'clipboard'), p('uat', 'UAT Test Runs', 'check'),
      p('defects', 'Issue & Defect Tracker', 'info'), p('matrix', 'Regression Matrix', 'layers'), p('checklist', 'Release Checklist', 'file'),
      p('training', 'Training & Adoption', 'users'), p('environments', 'Environment Readiness', 'building'),
      p('golive', 'Go-Live Decision', 'crown'), p('monitoring', 'Post-Launch & Rollback', 'trend')],
  },
};
