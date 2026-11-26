// Hearthbook — derived numbers. Every view reads the same selectors, so the
// dashboard, budgets, bills and reports always agree with each other: there
// is one book, and these functions are just different readings of it.

import { getState } from './store.js';
import { shiftMonth } from './format.js';
import { DATA_START } from './data.js';

export function txsOfMonth(mk) {
  return getState().transactions.filter((t) => t.date.startsWith(mk));
}

/** Income, expenses and savings moved, for one month. */
export function totalsOfMonth(mk) {
  let income = 0, expense = 0, saved = 0;
  for (const t of txsOfMonth(mk)) {
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'expense') expense += t.amount;
    else saved += t.amount;
  }
  return { income, expense, saved, net: income - expense };
}

/** Expense categories with spent vs limit, in the book's category order. */
export function spentByCat(mk) {
  const state = getState();
  const spent = {};
  for (const t of txsOfMonth(mk)) if (t.type === 'expense') spent[t.cat] = (spent[t.cat] || 0) + t.amount;
  return state.categories
    .filter((c) => c.kind === 'expense')
    .map((c) => {
      const s = spent[c.id] || 0;
      return { cat: c, spent: s, limit: c.limit, pct: c.limit ? s / c.limit : 0, over: c.limit ? s - c.limit : 0 };
    });
}

export function budgetTotals(mk) {
  const rows = spentByCat(mk);
  const limit = rows.reduce((s, r) => s + r.limit, 0);
  const spent = rows.reduce((s, r) => s + r.spent, 0);
  return { limit, spent, overCount: rows.filter((r) => r.over > 0.005).length, rows };
}

/** For each bill: whether it is paid in the shown month, and its due date. */
export function billStatuses(mk) {
  const state = getState();
  return state.bills
    .map((b) => {
      const paidTx = state.transactions.find((t) => t.bill === b.id && t.date.startsWith(mk) && t.type === 'expense');
      return { bill: b, paidTx, due: mk + '-' + String(b.day).padStart(2, '0') };
    })
    .sort((a, b) => a.bill.day - b.bill.day);
}

/** Bills not yet paid in the shown month, plus the next month's — what is coming. */
export function upcomingBills(mk, count = 5) {
  const rows = billStatuses(mk);
  const open = rows.filter((r) => !r.paidTx);
  if (open.length < count) {
    const next = billStatuses(shiftMonth(mk, 1));
    for (const r of next) if (!r.paidTx) open.push({ ...r, monthAhead: true });
  }
  return open.slice(0, count);
}

/** All-time deposits into one goal (savings never expire). */
export function goalProgress(goalId) {
  const saved = getState().transactions
    .filter((t) => t.type === 'saving' && t.goal === goalId)
    .reduce((s, t) => s + t.amount, 0);
  return saved;
}

export function recentTxs(mk, n = 6) {
  return [...txsOfMonth(mk)].sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : b.id - a.id)).slice(0, n);
}

/** Months with data, ending at endMk, up to count of them (for the reports). */
export function monthlySeries(endMk, count = 5) {
  const out = [];
  let mk = endMk;
  while (mk >= DATA_START && out.length < count) {
    out.unshift({ mk, ...totalsOfMonth(mk) });
    mk = shiftMonth(mk, -1);
  }
  return out;
}

export function topExpenses(mk, n = 5) {
  return txsOfMonth(mk)
    .filter((t) => t.type === 'expense')
    .sort((a, b) => b.amount - a.amount || a.id - b.id)
    .slice(0, n);
}

/** The last day with data in the book (used to date new entries sensibly). */
export function bookToday() {
  const ts = getState().transactions;
  if (!ts.length) return '2026-11-26';
  let max = ts[0].date;
  for (const t of ts) if (t.date > max) max = t.date;
  return max;
}
