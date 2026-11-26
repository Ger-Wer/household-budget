// Hearthbook — Overview: the household's month at a glance.
// KPIs (income, expenses, net, saved), then a three-card row — spending by
// category, upcoming bills, goal progress — and the most recent entries
// across the bottom. Every block links onward.

import { el, catDot, progressBar } from '../ui.js';
import { money, monthTitle, monthName, pct, inDays, shortDate } from '../format.js';
import { shiftMonth, todayISO } from '../format.js';
import { getState } from '../store.js';
import {
  totalsOfMonth, budgetTotals, upcomingBills, goalProgress, recentTxs,
} from '../selectors.js';
import { catById } from '../data.js';

export function renderOverview(viewEl) {
  const state = getState();
  const mk = state.month;
  const t = totalsOfMonth(mk);
  const prev = totalsOfMonth(shiftMonth(mk, -1));
  const budget = budgetTotals(mk);
  const upcoming = upcomingBills(mk, 5);
  const recent = recentTxs(mk, 6);
  const openSoon = upcoming.reduce((s, u) => {
    const d = dayDiff(u.due);
    return d >= 0 && d <= 14 ? s + u.bill.amount : s;
  }, 0);

  viewEl.replaceChildren(
    kpis(t, prev),
    el('div', { class: 'grid-3' },
      categoryCard(budget.rows),
      billsCard(upcoming, openSoon),
      goalsCard(state.goals),
    ),
    el('div', { class: 'card', style: 'margin-top:12px' },
      el('h3', {}, 'Recent — ' + monthTitle(mk), el('a', { href: '#/transactions' }, 'All transactions →')),
      recent.length
        ? el('div', { class: 'tx-cols' }, recent.map((x) => recentLine(x)))
        : el('div', { class: 'tx-empty' }, 'Nothing recorded this month yet.'),
    ),
  );
}

function dayDiff(dueDateStr) {
  const today = todayISO();
  const a = new Date(dueDateStr + 'T00:00:00Z').getTime();
  const b = new Date(today + 'T00:00:00Z').getTime();
  return Math.round((a - b) / 86400000);
}

function delta(cur, prevV, upIsGood = true) {
  if (!prevV) return el('span', {}, 'first month in the book');
  const d = ((cur - prevV) / prevV) * 100;
  const up = d >= 0;
  const good = up === upIsGood;
  return el('span', { class: good ? 'pos' : 'neg' }, (up ? '↑ ' : '↓ ') + pct(Math.abs(d) / 100) + '% vs ' + monthName(shiftMonth(getState().month, -1)));
}

function kpis(t, prev) {
  const rate = t.income ? t.saved / t.income : 0;
  const netClass = t.net >= 0 ? 'pos' : 'neg';
  return el('div', { class: 'kpis' },
    el('div', { class: 'card kpi kpi-income' },
      el('div', { class: 'kpi-label' }, 'Income'),
      el('div', { class: 'kpi-value num' }, money(t.income)),
      el('div', { class: 'kpi-sub' }, delta(t.income, prev.income)),
    ),
    el('div', { class: 'card kpi kpi-expense' },
      el('div', { class: 'kpi-label' }, 'Expenses'),
      el('div', { class: 'kpi-value num' }, money(t.expense)),
      el('div', { class: 'kpi-sub' }, delta(t.expense, prev.expense, false)),
    ),
    el('div', { class: 'card kpi kpi-net' },
      el('div', { class: 'kpi-label' }, 'Left after spending'),
      el('div', { class: 'kpi-value num ' + netClass }, money(t.net, { signed: true })),
      el('div', { class: 'kpi-sub' }, t.income ? pct(t.net / t.income) + '% of income' : '—'),
    ),
    el('div', { class: 'card kpi kpi-saved' },
      el('div', { class: 'kpi-label' }, 'Saved to goals'),
      el('div', { class: 'kpi-value num' }, money(t.saved)),
      el('div', { class: 'kpi-sub' }, t.income ? pct(rate) + '% of income' : '—'),
    ),
  );
}

function categoryCard(rows) {
  const top = [...rows].sort((a, b) => b.spent - a.spent).slice(0, 5);
  return el('div', { class: 'card' },
    el('h3', {}, 'Spending by category', el('a', { href: '#/budgets' }, 'All →')),
    top.map((r) => el('div', { class: 'budget-row' },
      el('div', { class: 'budget-head' },
        el('span', { class: 'budget-name' }, catDot(r.cat), r.cat.name),
        el('span', { class: 'budget-nums' },
          el('b', { class: 'num' }, money(r.spent)),
          ' / ' + money(r.limit),
        ),
      ),
      progressBar(r.pct),
    )),
  );
}

function billsCard(upcoming, openSoon) {
  return el('div', { class: 'card' },
    el('h3', {}, 'Upcoming bills', el('a', { href: '#/bills' }, 'Manage →')),
    upcoming.length
      ? upcoming.map((u) => {
        const d = dayDiff(u.due);
        const dueText = u.monthAhead ? shortDate(u.due) + ' · next month' : inDays(d);
        return el('div', { class: 'bill-row' },
          el('div', { class: 'bill-info' },
            el('div', { class: 'bill-name' }, u.bill.name),
            el('div', { class: 'bill-meta' }, dueText),
          ),
          el('span', { class: 'num', style: 'font-weight:700' }, money(u.bill.amount)),
        );
      })
      : el('div', { class: 'tx-empty' }, 'Nothing due — every bill is paid.'),
    el('div', { class: 'bill-meta', style: 'margin-top:10px' },
      'Due in the next 14 days: ',
      el('b', { class: 'num' }, money(openSoon)),
    ),
  );
}

function goalsCard(goals) {
  return el('div', { class: 'card' },
    el('h3', {}, 'Savings goals', el('a', { href: '#/bills' }, 'Fund →')),
    goals.map((g) => {
      const saved = goalProgress(g.id);
      const p = saved / g.target;
      return el('div', { class: 'budget-row' },
        el('div', { class: 'budget-head' },
          el('span', { class: 'budget-name' }, g.name),
          el('span', { class: 'budget-nums' }, el('b', { class: 'num' }, money(saved)), ' / ' + money(g.target)),
        ),
        progressBar(Math.min(1, p)),
      );
    }),
  );
}

/** One line of the recent list: dot, description with category inline, amount. */
function recentLine(t) {
  const state = getState();
  const cat = t.type === 'saving' ? null : catById(state, t.cat);
  const goal = t.goal ? state.goals.find((g) => g.id === t.goal) : null;
  const sub = t.type === 'saving' ? (goal ? goal.name : 'Savings') : (cat ? cat.name : '');
  const cls = t.type === 'income' ? 'income' : t.type === 'saving' ? 'saving' : 'expense';
  const sign = t.type === 'income' ? '+' : t.type === 'saving' ? '→ ' : '−';
  return el('div', { class: 'tx-compact' },
    el('span', { class: 'dot', style: 'background:' + (cat ? cat.color : '#3f6d8e') }),
    el('span', { class: 'tx-c-desc' }, t.desc, ' ', el('span', { class: 'tx-c-cat' }, sub)),
    el('span', { class: 'tx-amount num ' + cls }, sign + money(t.amount)),
  );
}
