// Hearthbook — state + persistence. The whole book lives in one object:
// month, transactions, categories, bills, goals. It is held in memory and
// mirrored to localStorage, so a refresh keeps the household's edits.
// In screenshot mode persistence is switched off (setShotMode).

import { seedData, DATA_START, DATA_END } from './data.js';

const KEY = 'hearthbook.v1';
let state = null;
let shotMode = false;
const listeners = new Set();

export function setShotMode(on) {
  shotMode = on;
}

function byDateThenId(a, b) {
  return a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.transactions) && d.transactions.length && d.month) return d;
    }
  } catch {
    // Corrupt storage: fall through to the seed.
  }
  return null;
}

function persist() {
  if (shotMode) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage blocked or full: the in-memory book still works for the session.
  }
}

function emit() {
  for (const fn of [...listeners]) fn();
}

/** The month to show on first load: the current one if it has data, else the last month that does. */
function defaultMonth() {
  const t = new Date();
  const mk = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0');
  const has = (m) => state.transactions.some((tx) => tx.date.startsWith(m));
  if (has(mk)) return mk;
  let m = DATA_END;
  while (m >= DATA_START && !has(m)) m = shift(m, -1);
  return m >= DATA_START ? m : DATA_START;
}

function shift(mk, delta) {
  const [y, m] = mk.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0');
}

export function init() {
  state = load() || seedData();
  state.month = defaultMonth();
  if (!shotMode) persist();
  return state;
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function resetToSeed() {
  state = seedData();
  state.month = defaultMonth();
  persist();
  emit();
}

export function setMonth(mk) {
  state.month = mk;
  persist();
  emit();
}

function nextId() {
  return state.transactions.reduce((mx, t) => Math.max(mx, t.id), 0) + 1;
}

function resort() {
  state.transactions.sort(byDateThenId);
}

/* ---- transactions ---- */

export function addTx(tx) {
  tx.id = nextId();
  state.transactions.push(tx);
  resort();
  persist();
  emit();
  return tx;
}

export function updateTx(id, patch) {
  const t = state.transactions.find((x) => x.id === id);
  if (!t) return null;
  Object.assign(t, patch);
  if (patch.date) resort();
  persist();
  emit();
  return t;
}

export function deleteTx(id) {
  const i = state.transactions.findIndex((x) => x.id === id);
  if (i < 0) return null;
  const [removed] = state.transactions.splice(i, 1);
  persist();
  emit();
  return removed;
}

export function restoreTx(tx) {
  state.transactions.push(tx);
  resort();
  persist();
  emit();
}

/* ---- budgets ---- */

export function setLimit(catId, limit) {
  const c = state.categories.find((x) => x.id === catId);
  if (c) c.limit = Math.max(0, Math.round(limit * 100) / 100);
  persist();
  emit();
}

/* ---- bills ---- */

export function addBill(bill) {
  bill.id = 'bill-' + nextId();
  state.bills.push(bill);
  persist();
  emit();
  return bill;
}

export function deleteBill(id) {
  const i = state.bills.findIndex((b) => b.id === id);
  if (i < 0) return false;
  state.bills.splice(i, 1);
  persist();
  emit();
  return true;
}

/** Mark a bill paid in the shown month: creates the matching expense transaction.
 *  If the bill is already paid that month, returns the existing transaction
 *  instead of double-charging. */
export function markBillPaid(billId, dateStr) {
  const b = state.bills.find((x) => x.id === billId);
  if (!b) return null;
  const already = state.transactions.find((t) => t.bill === billId && t.date.startsWith(state.month) && t.type === 'expense');
  if (already) return already;
  const tx = { id: nextId(), date: dateStr, desc: b.name, amount: b.amount, type: 'expense', cat: b.cat, bill: billId };
  state.transactions.push(tx);
  resort();
  persist();
  emit();
  return tx;
}

/* ---- goals ---- */

export function addGoal(name, target, note) {
  const goal = { id: 'goal-' + nextId(), name, target: Math.max(1, target), note: note || '' };
  state.goals.push(goal);
  persist();
  emit();
  return goal;
}

export function deleteGoal(id) {
  const i = state.goals.findIndex((g) => g.id === id);
  if (i < 0) return false;
  state.goals.splice(i, 1);
  persist();
  emit();
  return true;
}

export function addDeposit(goalId, amount, dateStr) {
  const g = state.goals.find((x) => x.id === goalId);
  if (!g) return null;
  const tx = { id: nextId(), date: dateStr, desc: 'Deposit — ' + g.name, amount: Math.round(amount * 100) / 100, type: 'saving', cat: null, goal: goalId };
  state.transactions.push(tx);
  resort();
  persist();
  emit();
  return tx;
}
