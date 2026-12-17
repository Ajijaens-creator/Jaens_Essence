import { esc } from '../ui/dom.js';
import { askAiButton, demoButton, demoPill } from '../ui/components.js';

/**
 * Standard page header for module screens.
 * `actions` may be `true` (default demo actions), `false`, or an HTML string of custom actions. */
export function pageHead({ portal, module, description, actions = true, newLabel = 'New record', badge = 'DEMO SHELL · LATER BATCH' }) {
  return `<header class="page-head">
    <div>
      <div class="row" style="gap:8px"><span class="eyebrow">${esc(portal.name)} / ${esc(module.name)}</span>${demoPill(badge)}</div>
      <h1 id="page-title" tabindex="-1">${esc(module.name)}</h1>
      <p>${esc(description ?? 'Interface preview with representative interactions. All values are simulated; no real records are created or changed.')}</p>
    </div>
    ${typeof actions === 'string' ? `<div class="row">${actions}</div>` : actions ? `<div class="row">
      ${demoButton(newLabel, { icon: 'plus', variant: 'primary', action: `${newLabel} — ${module.name}` })}
      ${demoButton('Export', { icon: 'download', action: `Export — ${module.name}` })}
      ${askAiButton(`Help me with ${module.name}`, 'AI Copilot')}
    </div>` : ''}
  </header>`;
}
