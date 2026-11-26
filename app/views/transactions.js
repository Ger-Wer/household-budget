// Hearthbook — Transactions: the full list for the shown month with filters
// (text, type, category), day groups, and add / edit / delete. The modal
// here is the one shared entry form for all three kinds of movement.

import { el, modal, confirmDialog, toast, field } from '../ui.js';
import { money, dayLabel, todayISO, shortDate } from '../format.js';
import { getState, addTx, updateTx, deleteTx, restoreTx, setMonth } from '../store.js';
import { txsOfMonth, totalsOfMonth } from '../selectors.js';
import { catById } from '../data.js';

let filters = { q: '', type: 'all', cat: 'all' };

export function renderTransactions(viewEl) {
  viewEl.replaceChildren(
    toolbar(viewEl),
    el('div', { class: 'card', id: 'txListCard' }),
  );
  renderList(viewEl.querySelector('#txListCard'));
}

function toolbar(viewEl) {
  const state = getState();
  const mk = state.month;
  const q = el('input', { type: 'text', placeholder: 'Search — try “rent” or “GreenMarket”', value: filters.q, style: 'flex:1' });
  const type = el('select', {},
    option('all', 'All types'),
    option('expense', 'Expenses'),
    option('income', 'Income'),
    option('saving', 'Savings'),
  );
  type.value = filters.type;
  const cat = el('select', {}, option('all', 'All categories'));
  for (const c of state.categories) cat.append(option(c.id, c.name));
  cat.value = filters.cat;

  const apply = () => {
    filters.q = q.value.trim().toLowerCase();
    filters.type = type.value;
    filters.cat = cat.value;
    renderList(viewEl.querySelector('#txListCard'));
  };
  q.addEventListener('input', apply);
  type.addEventListener('change', apply);
  cat.addEventListener('change', apply);

  return el('div', { class: 'card toolbar' },
    q,
    type,
    cat,
    el('button', { class: 'btn btn-quiet btn-sm', type: 'button', onclick: () => { filters = { q: '', type: 'all', cat: 'all' }; renderTransactions(viewEl); } }, 'Reset'),
  );
}

function option(value, label) {
  const o = el('option', { value }, label);
  return o;
}

function filtered(mk) {
  const state = getState();
  let rows = txsOfMonth(mk);
  if (filters.type !== 'all') rows = rows.filter((t) => t.type === filters.type);
  if (filters.cat !== 'all') rows = rows.filter((t) => t.cat === filters.cat);
  if (filters.q) rows = rows.filter((t) => t.desc.toLowerCase().includes(filters.q) || (catById(state, t.cat) || {}).name?.toLowerCase().includes(filters.q));
  return rows;
}

function renderList(card) {
  const state = getState();
  const mk = state.month;
  const rows = filtered(mk);
  const t = totalsOfMonth(mk);

  card.replaceChildren(
    el('div', { class: 'summary-strip' },
      el('span', {}, 'This month: '),
      el('b', {}, 'in ' + money(t.income)),
      el('span', {}, '·'),
      el('b', {}, 'out ' + money(t.expense)),
      el('span', {}, '·'),
      el('b', {}, 'saved ' + money(t.saved)),
      el('span', { style: 'margin-left:auto; color:var(--ink-faint)' }, rows.length + (rows.length === 1 ? ' entry' : ' entries')),
    ),
    rows.length ? listBody(rows) : el('div', { class: 'tx-empty' },
      'No transactions match.',
      el('br'),
      el('span', { style: 'font-size:12.5px' }, 'Try clearing the filters, or add a new entry.'),
    ),
  );
}

function listBody(rows) {
  const byDay = new Map();
  for (const t of [...rows].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : b.id - a.id))) {
    if (!byDay.has(t.date)) byDay.set(t.date, []);
    byDay.get(t.date).push(t);
  }
  const wrap = el('div');
  for (const [date, dayRows] of byDay) {
    let net = 0;
    for (const t of dayRows) net += t.type === 'income' ? t.amount : t.type === 'expense' ? -t.amount : 0;
    wrap.append(
      el('div', { class: 'day-group' },
        el('div', { class: 'day-head' },
          el('span', {}, dayLabel(date)),
          el('span', { class: 'num', style: 'text-transform:none; letter-spacing:0' },
            (net >= 0 ? '+' : '−') + money(Math.abs(net)) + ' that day'),
        ),
        dayRows.map((t) => txLine(t, true)),
      ),
    );
  }
  return wrap;
}

/** One full row of the list: dot, description with the category beneath,
 *  amount, and edit/delete buttons that appear on hover. */
function txLine(t) {
  const state = getState();
  const cat = t.type === 'saving' ? null : catById(state, t.cat);
  const goal = t.goal ? state.goals.find((g) => g.id === t.goal) : null;
  const amountClass = t.type === 'income' ? 'income' : t.type === 'saving' ? 'saving' : 'expense';
  const sign = t.type === 'income' ? '+' : t.type === 'saving' ? '→ ' : '−';
  const sub = t.type === 'saving' ? (goal ? goal.name : 'Savings') : (cat ? cat.name : '');
  return el('div', { class: 'tx-row' },
    el('span', { class: 'dot', style: 'background:' + (cat ? cat.color : '#3f6d8e') }),
    el('div', { class: 'tx-main' },
      el('div', { class: 'tx-desc' }, t.desc),
      el('div', { class: 'tx-cat' }, sub),
    ),
    el('span', { class: 'tx-amount num ' + amountClass }, sign + money(t.amount)),
    el('div', { class: 'tx-actions' },
      el('button', { class: 'icon-btn', type: 'button', title: 'Edit', onclick: () => openTxModal(t) }, '✎'),
      el('button', { class: 'icon-btn danger', type: 'button', title: 'Delete', onclick: () => removeTx(t) }, '✕'),
    ),
  );
}

function removeTx(t) {
  confirmDialog('Delete “' + t.desc + '” (' + money(t.amount) + ')? You can undo right after.')
    .then((yes) => {
      if (!yes) return;
      const gone = deleteTx(t.id);
      if (gone) toast('Deleted “' + gone.desc + '”', { actionLabel: 'Undo', onAction: () => restoreTx(gone), ms: 6000 });
    });
}

/** The one form for adding or editing a movement. */
export function openTxModal(existing) {
  const state = getState();
  let type = existing ? existing.type : 'expense';
  let editing = existing || null;

  const typeSeg = el('div', { class: 'segmented' },
    segBtn('expense', 'Expense'),
    segBtn('income', 'Income'),
    segBtn('saving', 'Saving'),
  );
  const paintSeg = () => {
    for (const b of typeSeg.children) b.classList.toggle('on', b.dataset.v === type);
  };
  function segBtn(v, label) {
    return el('button', { type: 'button', dataset: { v }, onclick: () => { type = v; paintSeg(); paintCats(); } }, label);
  }

  const descIn = el('input', { type: 'text', placeholder: 'e.g. Weekly shop — GreenMarket', value: existing ? existing.desc : '' });
  const amountIn = el('input', { type: 'number', step: '0.01', min: '0', placeholder: '0.00', value: existing ? existing.amount : '' });
  const dateIn = el('input', { type: 'date', value: existing ? existing.date : defaultDate() });
  const catSel = el('select');
  const goalSel = el('select');
  const catWrap = el('div');
  const goalWrap = el('div', { class: 'field' }, el('label', {}, 'Goal'), goalSel);

  for (const g of state.goals) goalSel.append(el('option', { value: g.id }, g.name));

  function paintCats() {
    catWrap.innerHTML = '';
    if (type === 'saving') {
      goalWrap.style.display = '';
      catWrap.style.display = 'none';
      return;
    }
    goalWrap.style.display = 'none';
    catWrap.style.display = '';
    catSel.innerHTML = '';
    const kinds = type === 'income' ? 'income' : 'expense';
    for (const c of state.categories.filter((c) => c.kind === kinds)) {
      catSel.append(el('option', { value: c.id }, c.name));
    }
    if (editing && editing.cat) catSel.value = editing.cat;
    catWrap.append(field('Category', catSel));
  }

  function defaultDate() {
    return todayISO();
  }

  const err = el('div', { class: 'form-err' });
  paintSeg();
  paintCats();

  const body = el('div', {},
    typeSeg,
    field('Description', descIn),
    el('div', { style: 'display:flex; gap:10px' },
      el('div', { style: 'flex:1' }, field('Amount (€)', amountIn)),
      el('div', { style: 'flex:1' }, field('Date', dateIn)),
    ),
    catWrap,
    goalWrap,
    err,
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: save }, existing ? 'Save changes' : 'Add'),
    ),
  );

  const close = modal({ title: existing ? 'Edit transaction' : 'Add transaction', body });

  function save() {
    const desc = descIn.value.trim();
    const amount = parseFloat(amountIn.value);
    const date = dateIn.value;
    if (!desc) return showErr('Give it a short description.');
    if (!isFinite(amount) || amount <= 0) return showErr('Amount must be a number above zero.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showErr('Pick a date.');
    if (type === 'saving' && !state.goals.find((g) => g.id === goalSel.value)) return showErr('Pick a goal to save into.');

    const patch = { desc, amount: Math.round(amount * 100) / 100, type, date };
    if (type === 'saving') {
      patch.cat = null;
      patch.goal = goalSel.value;
      patch.desc = 'Deposit — ' + (state.goals.find((g) => g.id === goalSel.value)?.name || 'Goal');
    } else {
      patch.cat = catSel.value || (type === 'income' ? 'extra' : 'groceries');
      patch.goal = null;
      patch.bill = null;
    }
    if (editing) {
      updateTx(editing.id, patch);
      toast('Updated “' + patch.desc + '”');
    } else {
      addTx(patch);
      toast('Added “' + patch.desc + '” — ' + money(patch.amount));
    }
    // Keep the eye on the month the entry landed in.
    if (date.slice(0, 7) !== state.month) setMonth(date.slice(0, 7));
    close();
  }

  function showErr(msg) {
    err.textContent = msg;
  }
}
