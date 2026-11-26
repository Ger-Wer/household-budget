// Hearthbook — boot. Wires the store, the router, the month switch and the
// global actions (add transaction, reset demo data).

import { init, getState, subscribe, setMonth, resetToSeed } from './store.js';
import { applyShot } from './shots.js';
import { startRouter } from './router.js';
import { monthTitle, shiftMonth } from './format.js';
import { el, confirmDialog, toast } from './ui.js';
import { openTxModal } from './views/transactions.js';
import { DATA_START, DATA_END } from './data.js';

init();
const shot = applyShot();

const viewEl = document.getElementById('view');
startRouter(viewEl);

/* ---- the month switch in the topbar ---- */

const monthEl = document.getElementById('monthSwitch');
function drawMonth() {
  const mk = getState().month;
  monthEl.replaceChildren(
    el('button', { class: 'month-btn', type: 'button', title: 'Previous month', disabled: shot || mk <= DATA_START, onclick: () => setMonth(shiftMonth(mk, -1)) }, '←'),
    el('div', { class: 'month-title' }, monthTitle(mk)),
    el('button', { class: 'month-btn', type: 'button', title: 'Next month', disabled: shot || mk >= DATA_END, onclick: () => setMonth(shiftMonth(mk, 1)) }, '→'),
  );
}
drawMonth();
subscribe(drawMonth);

/* ---- global buttons ---- */

document.getElementById('addBtn').addEventListener('click', () => openTxModal());

const fab = document.getElementById('fabBtn');
if (fab) fab.addEventListener('click', () => openTxModal());

// Keyboard: "a" (or numpad "+") opens the entry form, unless the user is
// typing in a field or a modal is open.
window.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (document.getElementById('modalRoot').children.length) return;
  const tag = (e.target && e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
  if (e.key === 'a' || e.key === '+') openTxModal();
});

document.getElementById('resetData').addEventListener('click', () => {
  confirmDialog('Replace everything with the fresh five-month demo book? Your edits will be lost.', 'Reset')
    .then((yes) => {
      if (!yes) return;
      resetToSeed();
      toast('Fresh demo book loaded');
    });
});
