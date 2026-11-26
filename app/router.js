// Hearthbook — hash router. Five views, each a module with one job;
// the router only decides which one is on screen and paints the nav.

import { renderOverview } from './views/overview.js';
import { renderTransactions } from './views/transactions.js';
import { renderBudgets } from './views/budgets.js';
import { renderBills } from './views/bills.js';
import { renderReports } from './views/reports.js';

const ROUTES = {
  '/': renderOverview,
  '/transactions': renderTransactions,
  '/budgets': renderBudgets,
  '/bills': renderBills,
  '/reports': renderReports,
};

const TITLES = {
  '/': 'Overview',
  '/transactions': 'Transactions',
  '/budgets': 'Budgets',
  '/bills': 'Bills & Goals',
  '/reports': 'Reports',
};

export function currentRoute() {
  const h = (location.hash || '#/').replace(/^#/, '');
  return Object.prototype.hasOwnProperty.call(ROUTES, h) ? h : '/';
}

export function startRouter(viewEl) {
  const draw = () => {
    const route = currentRoute();
    // An unknown hash (a typed link, a stale bookmark) is canonicalised to the
    // overview, so the address bar and the highlighted nav never disagree.
    if ((location.hash || '#/') !== '#' + route) location.hash = route;
    for (const a of document.querySelectorAll('#nav a')) {
      a.classList.toggle('active', a.dataset.route === route);
    }
    document.title = 'Hearthbook — ' + TITLES[route];
    viewEl.replaceChildren();
    ROUTES[route](viewEl);
    window.scrollTo(0, 0);
  };
  window.addEventListener('hashchange', draw);
  draw();
}
