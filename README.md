# Ger-Wer/household-budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Ger-Wer/household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Ger-Wer/household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Hearthbook — the household money book. A working household budget site: a
dashboard with the month's income, expenses, balance and savings, a full
transaction list with search, type and category filters plus add, edit and
undo-able delete, category budgets with editable limits and progress,
recurring bills you can mark paid (which writes a real transaction), savings
goals you can fund with deposits, and a five-month report with hand-rolled
SVG charts. It is plain static files — no framework, no build step, no
network request — and keeps the book in the browser's localStorage.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 (or serve the `app/` folder with any static
HTTP server and open `index.html`).

The site ships with five months (July–November 2026) of a demo family's
budget; "Reset demo data" in the sidebar restores the fresh book.

## Layout

```
app/            the site: index.html + one module per job
  data.js         categories, bills, goals and the seeded five-month book
  store.js        state + localStorage persistence + every action
  selectors.js    the derived numbers (totals, budgets, upcoming, series)
  format.js       money, dates and month-key helpers
  charts.js       hand-rolled SVG: grouped bars and donut
  ui.js           small DOM kit: elements, modals, toasts
  router.js       hash routes for the five views
  shots.js        ?shot=… screenshot mode (seeded state, no persistence)
  views/          overview, transactions, budgets, bills, reports
main.ts         hands app/ + screenshots/ to /output and writes dossier.json
serve.ts        local dev server (not used by the grader)
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
