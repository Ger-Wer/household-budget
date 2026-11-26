// Hearthbook — Bills & Goals. Two halves of the same money: the recurring
// bills that leave the house, and the savings goals it grows. "Mark paid"
// writes a real transaction, so the books always balance.

import { el, modal, confirmDialog, toast, field, catDot, progressBar } from '../ui.js';
import { money, monthTitle, inDays, todayISO, shortDate } from '../format.js';
import { getState, markBillPaid, addBill, deleteBill, addGoal, deleteGoal, addDeposit } from '../store.js';
import { billStatuses, goalProgress } from '../selectors.js';

export function renderBills(viewEl) {
  const state = getState();
  const mk = state.month;

  viewEl.replaceChildren(
    el('div', { class: 'grid-2' },
      billsCard(mk),
      goalsCard(),
    ),
  );
}

function billsCard(mk) {
  const state = getState();
  const rows = billStatuses(mk);
  const paid = rows.filter((r) => r.paidTx);
  const total = rows.reduce((s, r) => s + r.bill.amount, 0);
  const paidSum = paid.reduce((s, r) => s + (r.paidTx ? r.paidTx.amount : r.bill.amount), 0);
  const today = todayISO();

  return el('div', { class: 'card' },
    el('h3', {}, 'Recurring bills — ' + monthTitle(mk),
      el('span', { class: 'mut', style: 'font-weight:500; text-transform:none; letter-spacing:0' },
        paid.length + ' of ' + rows.length + ' paid · ' + money(paidSum) + ' of ' + money(total))),
    rows.map((r) => {
      const b = r.bill;
      const cat = state.categories.find((c) => c.id === b.cat);
      const due = mk + '-' + String(b.day).padStart(2, '0');
      let status;
      if (r.paidTx) {
        status = el('span', { class: 'pill pill-paid' }, 'paid ' + shortDate(r.paidTx.date));
      } else {
        const days = Math.round((new Date(due + 'T00:00:00Z') - new Date(today + 'T00:00:00Z')) / 86400000);
        status = days < 0
          ? el('span', { class: 'pill pill-over' }, 'overdue')
          : el('span', { class: 'pill ' + (days <= 3 ? 'pill-due' : 'pill-soon') }, inDays(days));
      }
      return el('div', { class: 'bill-row' },
        el('span', { class: 'dot', style: 'background:' + (cat ? cat.color : '#888') }),
        el('div', { class: 'bill-info' },
          el('div', { class: 'bill-name' }, b.name),
          el('div', { class: 'bill-meta' }, 'due ' + shortDate(due) + ' · ' + (cat ? cat.name : '')),
        ),
        el('span', { class: 'num', style: 'font-weight:700' }, money(b.amount)),
        status,
        r.paidTx ? null : el('button', { class: 'btn btn-sm', type: 'button', onclick: () => {
          const tx = markBillPaid(b.id, today);
          if (tx) toast(b.name + ' marked paid — ' + money(tx.amount) + ' added to the transactions');
        } }, 'Mark paid'),
        el('button', { class: 'icon-btn danger', type: 'button', title: 'Remove bill', onclick: () => {
          confirmDialog('Remove the “' + b.name + '” bill? Its past payments stay in the transactions.')
            .then((yes) => yes && deleteBill(b.id));
        } }, '✕'),
      );
    }),
    el('div', { style: 'margin-top:12px' },
      el('button', { class: 'btn btn-sm', type: 'button', onclick: () => openBillModal() }, '+ Add bill'),
    ),
  );
}

function openBillModal() {
  const state = getState();
  const nameIn = el('input', { type: 'text', placeholder: 'e.g. Broadband' });
  const amountIn = el('input', { type: 'number', min: '0.01', step: '0.01', placeholder: '0.00' });
  const catSel = el('select');
  for (const c of state.categories.filter((c) => c.kind === 'expense')) catSel.append(el('option', { value: c.id }, c.name));
  const daySel = el('select');
  for (let d = 1; d <= 28; d++) daySel.append(el('option', { value: d }, 'on the ' + d + (d === 1 ? 'st' : d === 2 ? 'nd' : d === 3 ? 'rd' : 'th')));
  const err = el('div', { class: 'form-err' });

  const body = el('div', {},
    field('Name', nameIn),
    el('div', { style: 'display:flex; gap:10px' },
      el('div', { style: 'flex:1' }, field('Amount (€)', amountIn)),
      el('div', { style: 'flex:1' }, field('Due on', daySel)),
    ),
    field('Category', catSel),
    err,
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: save }, 'Add bill'),
    ),
  );
  const close = modal({ title: 'New recurring bill', body });

  function save() {
    const name = nameIn.value.trim();
    const amount = parseFloat(amountIn.value);
    if (!name) return (err.textContent = 'Give the bill a name.');
    if (!isFinite(amount) || amount <= 0) return (err.textContent = 'The amount must be above zero.');
    addBill({ name, amount: Math.round(amount * 100) / 100, cat: catSel.value, day: Number(daySel.value) });
    toast('Bill “' + name + '” added — it will appear as due ' + shortDate(state.month + '-' + String(daySel.value).padStart(2, '0')));
    close();
  }
}

function goalsCard() {
  const state = getState();
  return el('div', { class: 'card' },
    el('h3', {}, 'Savings goals',
      el('span', { class: 'mut', style: 'font-weight:500; text-transform:none; letter-spacing:0' },
        money(state.goals.reduce((s, g) => s + goalProgress(g.id), 0)) + ' set aside')),
    state.goals.length ? state.goals.map((g) => goalRow(g)) : el('div', { class: 'tx-empty' }, 'No goals yet — pick the first one worth saving for.'),
    el('div', { style: 'margin-top:12px' },
      el('button', { class: 'btn btn-sm', type: 'button', onclick: () => openGoalModal() }, '+ New goal'),
    ),
  );
}

function goalRow(g) {
  const saved = goalProgress(g.id);
  const p = saved / g.target;
  const left = g.target - saved;
  return el('div', { class: 'goal-card', style: 'border:1px solid var(--line-soft); border-radius:12px; margin-bottom:10px' },
    el('div', { class: 'goal-head' },
      el('span', { class: 'goal-name' }, g.name),
      el('span', { class: 'goal-nums' }, money(saved), ' of ', el('b', {}, money(g.target))),
    ),
    g.note ? el('div', { class: 'bill-meta', style: 'margin-bottom:8px' }, g.note) : null,
    progressBar(Math.min(1, p)),
    el('div', { class: 'goal-foot' },
      el('span', { class: 'goal-nums' },
        Math.round(p * 100) + '% there' + (left > 0.005 ? ' · ' + money(left) + ' to go' : ' · funded!')),
      el('div', { style: 'display:flex; gap:4px; align-items:center' },
        el('button', { class: 'btn btn-sm', type: 'button', onclick: () => openDepositModal(g) }, '+ Add deposit'),
        el('button', { class: 'icon-btn danger', type: 'button', title: 'Remove goal', onclick: () => {
          confirmDialog('Remove the goal “' + g.name + '”? Its deposits stay in the transactions.')
            .then((yes) => yes && deleteGoal(g.id));
        } }, '✕'),
      ),
    ),
  );
}

function openDepositModal(g) {
  const input = el('input', { type: 'number', min: '1', step: '10', value: '50' });
  const err = el('div', { class: 'form-err' });
  const body = el('div', {},
    el('p', { style: 'margin:0 0 12px; color:var(--ink-soft); font-size:13px' },
      'Move money into ', el('b', {}, g.name),
      '. This writes a saving entry to today — it is not counted as an expense.'),
    field('Amount (€)', input),
    err,
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: save }, 'Deposit'),
    ),
  );
  const close = modal({ title: 'Deposit — ' + g.name, body });

  function save() {
    const v = parseFloat(input.value);
    if (!isFinite(v) || v <= 0) return (err.textContent = 'The deposit must be above zero.');
    const tx = addDeposit(g.id, v, todayISO());
    if (tx) toast(money(v) + ' moved into ' + g.name);
    close();
  }
}

function openGoalModal() {
  const nameIn = el('input', { type: 'text', placeholder: 'e.g. New kitchen' });
  const targetIn = el('input', { type: 'number', min: '10', step: '50', placeholder: '2000' });
  const noteIn = el('input', { type: 'text', placeholder: 'why it matters (optional)' });
  const err = el('div', { class: 'form-err' });
  const body = el('div', {},
    field('Name', nameIn),
    el('div', { style: 'display:flex; gap:10px' },
      el('div', { style: 'flex:1' }, field('Target (€)', targetIn)),
      el('div', { style: 'flex:2' }, field('Note', noteIn)),
    ),
    err,
    el('div', { class: 'modal-actions' },
      el('button', { class: 'btn', type: 'button', onclick: () => close() }, 'Cancel'),
      el('button', { class: 'btn btn-primary', type: 'button', onclick: save }, 'Create goal'),
    ),
  );
  const close = modal({ title: 'New savings goal', body });

  function save() {
    const name = nameIn.value.trim();
    const target = parseFloat(targetIn.value);
    if (!name) return (err.textContent = 'Give the goal a name.');
    if (!isFinite(target) || target <= 0) return (err.textContent = 'The target must be above zero.');
    addGoal(name, target, noteIn.value.trim());
    toast('Goal “' + name + '” created');
    close();
  }
}
