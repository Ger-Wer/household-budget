// Hearthbook — Reports: the five-month view. Monthly flow (grouped bars),
// where the shown month's money went (donut + legend), a ledger table,
// the biggest single expenses, and a few plain-English observations.

import { el } from '../ui.js';
import { money, monthShort, monthTitle, monthName, pct } from '../format.js';
import { getState } from '../store.js';
import { monthlySeries, spentByCat, topExpenses, totalsOfMonth } from '../selectors.js';
import { catById } from '../data.js';
import { groupedBars, donut, legendRows } from '../charts.js';

export function renderReports(viewEl) {
  const state = getState();
  const mk = state.month;
  const series = monthlySeries(mk, 5);
  const t = totalsOfMonth(mk);
  const rows = spentByCat(mk).filter((r) => r.spent > 0.004);
  const sorted = [...rows].sort((a, b) => b.spent - a.spent);
  const top7 = sorted.slice(0, 7);
  const rest = sorted.slice(7).reduce((s, r) => s + r.spent, 0);
  const donutItems = top7.map((r) => ({ label: r.cat.name, value: r.spent, color: r.cat.color }));
  if (rest > 0.004) donutItems.push({ label: 'Everything else', value: rest, color: '#b9b29c' });
  const donutTotal = donutItems.reduce((s, it) => s + it.value, 0);

  viewEl.replaceChildren(
    el('div', { class: 'report-grid' },
      el('div', { class: 'card' },
        el('h3', {}, 'Monthly flow — income vs expenses'),
        el('div', { class: 'chart', innerHTML: groupedBars({
          labels: series.map((s) => monthShort(s.mk)),
          series: [
            { name: 'Income', color: '#1e6b4f', values: series.map((s) => s.income) },
            { name: 'Expenses', color: '#b0492f', values: series.map((s) => s.expense) },
          ],
        }) }),
        el('div', { class: 'legend', style: 'flex-direction:row; gap:18px; margin-top:8px' },
          el('div', { class: 'legend-row', style: 'margin:0' }, el('span', { class: 'dot', style: 'background:#1e6b4f' }), 'Income'),
          el('div', { class: 'legend-row', style: 'margin:0' }, el('span', { class: 'dot', style: 'background:#b0492f' }), 'Expenses'),
        ),
      ),
      el('div', { class: 'card' },
        el('h3', {}, 'Where it went — ' + monthTitle(mk)),
        el('div', { class: 'chart', style: 'max-width:230px; margin:0 auto', innerHTML: donut({ items: donutItems, centerLabel: money(t.expense) }) }),
        el('div', { class: 'legend', innerHTML: legendRows(donutItems, donutTotal, money) }),
      ),
    ),
    ledgerCard(series),
    el('div', { class: 'grid-2', style: 'margin-top:14px' },
      topExpensesCard(mk),
      insightsCard(series, t, sorted, mk),
    ),
  );
}

function ledgerCard(series) {
  const tot = series.reduce((a, s) => ({
    income: a.income + s.income,
    expense: a.expense + s.expense,
    saved: a.saved + s.saved,
  }), { income: 0, expense: 0, saved: 0 });
  const rows = series.map((s) => {
    const rate = s.income ? s.saved / s.income : 0;
    return el('tr', {},
      el('td', {}, monthShort(s.mk)),
      el('td', { class: 'pos' }, money(s.income)),
      el('td', {}, money(s.expense)),
      el('td', { class: 'mut' }, money(s.saved)),
      el('td', { class: s.net >= 0 ? 'pos' : 'neg' }, money(s.net, { signed: true })),
      el('td', {}, pct(rate) + '%'),
    );
  });
  return el('div', { class: 'card', style: 'margin-top:14px' },
    el('h3', {}, 'The last ' + series.length + ' months'),
    el('table', { class: 'ledger' },
      el('thead', {},
        el('tr', {},
          el('th', {}, 'Month'),
          el('th', {}, 'Income'),
          el('th', {}, 'Expenses'),
          el('th', {}, 'Saved'),
          el('th', {}, 'Left over'),
          el('th', {}, 'Saved rate'),
        ),
      ),
      el('tbody', {},
        rows,
        el('tr', { class: 'total' },
          el('td', {}, 'Total'),
          el('td', {}, money(tot.income)),
          el('td', {}, money(tot.expense)),
          el('td', {}, money(tot.saved)),
          el('td', { class: 'pos' }, money(tot.income - tot.expense, { signed: true })),
          el('td', {}, pct(tot.income ? tot.saved / tot.income : 0) + '%'),
        ),
      ),
    ),
  );
}

function topExpensesCard(mk) {
  const state = getState();
  const top = topExpenses(mk, 6);
  return el('div', { class: 'card' },
    el('h3', {}, 'Biggest single expenses — ' + monthTitle(mk)),
    top.map((t, i) => {
      const cat = catById(state, t.cat);
      return el('div', { class: 'bill-row' },
        el('span', { class: 'mut', style: 'width:18px; text-align:center; font-weight:700' }, String(i + 1)),
        el('span', { class: 'dot', style: 'background:' + cat.color }),
        el('div', { class: 'bill-info' },
          el('div', { class: 'bill-name' }, t.desc),
          el('div', { class: 'bill-meta' }, cat.name),
        ),
        el('span', { class: 'num', style: 'font-weight:700' }, money(t.amount)),
      );
    }),
  );
}

function insightsCard(series, t, sorted, mk) {
  const month = monthName(mk);
  const insights = [];

  const biggest = sorted[0];
  if (biggest && t.expense) {
    insights.push(biggest.cat.name + ' is the biggest spend in ' + month + ' — ' + money(biggest.spent) +
      ', ' + pct(biggest.spent / t.expense) + '% of everything the household spent.');
  }

  const best = [...series].sort((a, b) => (b.income ? b.saved / b.income : 0) - (a.income ? a.saved / a.income : 0))[0];
  if (best && best.income) {
    insights.push(monthShort(best.mk) + ' was the best month to save: ' + money(best.saved) +
      ' moved to goals, ' + pct(best.saved / best.income) + '% of that month\'s income.');
  }

  const over = sorted.filter((r) => r.over > 0.005);
  if (over.length) {
    insights.push(over.map((r) => r.cat.name).join(' and ') +
      (over.length === 1 ? ' ran' : 's ran') + ' over the limit in ' + month + ' — ' +
      money(over.reduce((s, r) => s + r.over, 0)) + ' over in all. Nudge the limit or trim the next week.');
  } else {
    insights.push('Every category stayed within its limit in ' + month + ' — the plan held.');
  }

  return el('div', { class: 'card' },
    el('h3', {}, 'In plain words'),
    el('div', { class: 'insights' },
      insights.map((text) => el('div', { class: 'insight' }, el('span', { class: 'ins-ico' }, '◆'), el('span', {}, text))),
    ),
  );
}
