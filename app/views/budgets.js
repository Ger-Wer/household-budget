// Hearthbook — Budgets: every expense category against its monthly limit,
// with progress, remaining (or over) money, and editable limits.

import { el, modal, catDot, progressBar, field } from '../ui.js';
import { money, pct } from '../format.js';
import { getState, setLimit } from '../store.js';
import { spentByCat, budgetTotals } from '../selectors.js';

export function renderBudgets(viewEl) {
  const mk = getState().month;
  const { limit, spent, overCount, rows } = budgetTotals(mk);

  viewEl.replaceChildren(
    el('div', { class: 'card', style: 'margin-bottom:14px' },
      el('h3', {}, 'Monthly budget'),
      el('div', { class: 'budget-head' },
        el('span', { class: 'budget-nums', style: 'font-size:14px' },
          el('b', { class: 'num' }, money(spent)),
          ' spent of ',
          el('b', { class: 'num' }, money(limit)),
          ' budgeted',
        ),
        el('span', { class: 'budget-nums' },
          limit ? pct(Math.min(1, spent / limit)) + '% used' : '—',
          overCount ? ' · ' + overCount + (overCount === 1 ? ' category' : ' categories') + ' over' : ' · all within limits',
        ),
      ),
      progressBar(spent / limit || 0),
    ),
    el('div', { class: 'card' },
      el('h3', {}, 'Category limits', el('span', { class: 'mut', style: 'font-weight:500; text-transform:none; letter-spacing:0' }, 'click a limit to change it')),
      rows.map((r) => budgetRow(r, mk)),
    ),
  );
}

function statusChip(r) {
  if (r.limit === 0) return null;
  if (r.over > 0.005) return el('span', { class: 'pill pill-over' }, 'over by ' + money(r.over));
  if (r.pct >= 0.85) return el('span', { class: 'pill pill-due' }, 'close to limit');
  return el('span', { class: 'pill pill-paid' }, money(r.limit - r.spent) + ' left');
}

function budgetRow(r, mk) {
  const remaining = r.limit - r.spent;
  return el('div', { class: 'budget-row' },
    el('div', { class: 'budget-head' },
      el('span', { class: 'budget-name' }, catDot(r.cat), r.cat.name),
      el('span', { class: 'budget-nums' },
        el('b', { class: 'num' }, money(r.spent)),
        ' / ',
        el('button', {
          class: 'linklike',
          type: 'button',
          style: 'font-weight:700; color:var(--ink)',
          title: 'Edit limit for ' + r.cat.name,
          onclick: () => openLimitModal(r),
        }, money(r.limit)),
      ),
    ),
    progressBar(r.pct),
    el('div', { style: 'display:flex; justify-content:space-between; margin-top:7px; align-items:center' },
      statusChip(r) || el('span'),
      el('span', { class: 'mut', style: 'font-size:11.5px' },
        r.limit ? (remaining >= 0 ? pct(remaining / r.limit) + '% of the limit is free' : 'over the limit') : 'no limit set'),
    ),
  );
}

function openLimitModal(r) {
  const input = el('input', { type: 'number', min: '0', step: '10', value: r.limit || '' });
  const err = el('div', { class: 'form-err' });
  const body = el('div', {},
    field('Monthly limit (€)', input, r.spent + ' already spent in the shown month.'),
    err,
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: save }, 'Save limit'),
    ),
  );
  const close = modal({ title: r.cat.name + ' — monthly limit', body });

  function save() {
    const v = parseFloat(input.value);
    if (!isFinite(v) || v < 0) return (err.textContent = 'The limit must be a number of 0 or more.');
    setLimit(r.cat.id, v);
    close();
  }
}
