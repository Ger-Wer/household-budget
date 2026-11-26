// Hearthbook — the demo book: five months (July–November 2026) of one family's
// money. Two salaries, one flat, one car, one child. The generator is fully
// deterministic (fixed seeds, no wall clock), so "Reset demo data" and the
// screenshots always produce the same book.

export const DATA_START = '2026-07';
export const DATA_END = '2026-11';
export const SEED_TODAY = '2026-11-26';

export const CATEGORIES = [
  { id: 'salary',        name: 'Salary',           color: '#1e6b4f', kind: 'income',  limit: 0 },
  { id: 'extra',         name: 'Extra income',     color: '#4c8a68', kind: 'income',  limit: 0 },
  { id: 'housing',       name: 'Housing',          color: '#4a6fa5', kind: 'expense', limit: 1300 },
  { id: 'utilities',     name: 'Utilities',        color: '#7a5ca8', kind: 'expense', limit: 220 },
  { id: 'groceries',     name: 'Groceries',        color: '#3d8a5f', kind: 'expense', limit: 700 },
  { id: 'transport',     name: 'Transport',        color: '#b07d3e', kind: 'expense', limit: 280 },
  { id: 'subscriptions', name: 'Subscriptions',    color: '#a06a9a', kind: 'expense', limit: 60 },
  { id: 'dining',        name: 'Dining out',       color: '#c25b4e', kind: 'expense', limit: 200 },
  { id: 'health',        name: 'Health & fitness', color: '#3e8f8a', kind: 'expense', limit: 140 },
  { id: 'kids',          name: 'Kids',             color: '#d0a13e', kind: 'expense', limit: 180 },
  { id: 'shopping',      name: 'Shopping',         color: '#b0568a', kind: 'expense', limit: 220 },
  { id: 'leisure',       name: 'Leisure',          color: '#5f8fae', kind: 'expense', limit: 140 },
];

export const BILLS = [
  { id: 'rent',     name: 'Rent — flat 12B',    amount: 1150,   cat: 'housing',       day: 1 },
  { id: 'transit',  name: 'City transit pass',  amount: 30,     cat: 'transport',     day: 2 },
  { id: 'internet', name: 'Internet',           amount: 35,     cat: 'utilities',     day: 6 },
  { id: 'electric', name: 'Electricity',        amount: 132,    cat: 'utilities',     day: 8,  flex: true },
  { id: 'netflix',  name: 'Netflix',            amount: 13.98,  cat: 'subscriptions', day: 9 },
  { id: 'mobile',   name: 'Mobile (2 lines)',   amount: 22,     cat: 'utilities',     day: 12 },
  { id: 'carins',   name: 'Car insurance',      amount: 68,     cat: 'transport',     day: 15 },
  { id: 'spotify',  name: 'Spotify',            amount: 11.99,  cat: 'subscriptions', day: 17 },
  { id: 'icloud',   name: 'iCloud+',            amount: 2.99,   cat: 'subscriptions', day: 24 },
  { id: 'gym',      name: 'Gym membership',     amount: 35,     cat: 'health',        day: 28 },
];

export const GOALS = [
  { id: 'sofa',      name: 'New sofa',          target: 900,  note: 'The old one creaks in every storm.' },
  { id: 'emergency', name: 'Emergency fund',    target: 3000, note: 'Three months of essentials, growing.' },
  { id: 'trip',      name: 'Family trip 2027',  target: 2500, note: 'Two weeks on the coast. Flights first.' },
];

/* Small deterministic PRNG (mulberry32) — same seed, same month, same book. */
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DINING_POOL = ['Dinner — Osteria Fiore', 'Lunch with friends', 'Sunday brunch', 'Pizza night', 'Takeaway — Thai', 'Coffee & pastries'];
const KIDS_POOL = ['School supplies', 'Bookshop', 'Toy store', 'Birthday gift', 'Art classes top-up'];
const SHOP_POOL = ['Hardware store', 'New sneakers', 'Home goods — kitchen', 'Bookstore', 'Winter coat'];
const LEISURE_POOL = ['Cinema', 'Museum tickets', 'Board games night', 'Concert', 'Picnic supplies'];
const MAINT_POOL = ['Plumber — dripping tap', 'Door handle & hinges', 'Gutter cleaning', 'Boiler service'];
const HEALTH_POOL = ['Pharmacy', 'Dentist', 'Physio session', 'Optician'];

const EXTRA_INCOME = {
  7: ['Tutoring payout', 220, 19],
  8: ['Furniture repair (side job)', 260, 14],
  9: ['Photography gig', 340, 21],
  10: ['Christmas market — stall share', 480, 24],
  11: ['Tutoring payout', 180, 12],
};

const GROCERY_RUNS = { 7: [4, 8, 11, 18, 25, 28], 8: [4, 11, 14, 18, 25, 28], 9: [4, 11, 18, 25], 10: [4, 8, 11, 18, 25, 28], 11: [4, 11, 18, 25] };
const GROCERY_NAMES = ['Weekly shop — GreenMarket', 'Superstore run', 'Weekly shop — GreenMarket', 'Farmers market & deli', 'Weekly shop — GreenMarket', 'Superstore run'];

/** Build the whole demo book: transactions + categories + bills + goals. */
export function seedData() {
  const transactions = [];
  let nextId = 1;
  const push = (date, desc, amount, type, cat, extra = {}) => {
    transactions.push({ id: nextId++, date, desc, amount: Math.round(amount * 100) / 100, type, cat, ...extra });
  };

  for (let m = 7; m <= 11; m++) {
    const mk = '2026-' + String(m).padStart(2, '0');
    const rnd = mulberry32(20260000 + m * 77);
    const lastDay = m === 11 ? 26 : new Date(Date.UTC(2026, m, 0)).getUTCDate();
    const D = (d) => mk + '-' + String(Math.min(d, lastDay)).padStart(2, '0');
    const between = (lo, hi, dp = 2) => {
      const v = lo + rnd() * (hi - lo);
      const f = 10 ** dp;
      return Math.round(v * f) / f;
    };
    const chance = (p) => rnd() < p;
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const day = () => 2 + Math.floor(rnd() * 24); // 2..25

    // Recurring bills — paid when the due day has come (November: only through the 26th).
    for (const b of BILLS) {
      if (b.day <= lastDay) {
        const amount = b.flex ? between(108, 162) : b.amount;
        push(D(b.day), b.name, amount, 'expense', b.cat, { bill: b.id });
      }
    }

    // Income.
    push(D(1), 'Mark — salary', 3250, 'income', 'salary');
    push(D(5), 'Anna — salary (part-time)', 1250, 'income', 'salary');
    const [extraDesc, extraAmt, extraDay] = EXTRA_INCOME[m];
    push(D(extraDay), extraDesc, extraAmt, 'income', 'extra');

    // Groceries — the household's biggest running cost.
    GROCERY_RUNS[m].forEach((d, i) => push(D(d), GROCERY_NAMES[i % GROCERY_NAMES.length], between(92, 168), 'expense', 'groceries'));

    // Dining out, fuel, shopping, leisure — the soft money.
    const nDining = 4 + Math.floor(rnd() * 3); // 4..6
    for (let i = 0; i < nDining; i++) push(D(day()), pick(DINING_POOL), between(16, 62), 'expense', 'dining');

    const nFuel = 2 + (chance(0.4) ? 1 : 0); // 2..3
    for (let i = 0; i < nFuel; i++) push(D(day()), 'Fuel', between(44, 78), 'expense', 'transport');

    const nShop = 2 + (chance(0.5) ? 1 : 0); // 2..3
    for (let i = 0; i < nShop; i++) push(D(day()), pick(SHOP_POOL), between(24, 115), 'expense', 'shopping');

    const nLeisure = 1 + (chance(0.6) ? 1 : 0); // 1..2
    for (let i = 0; i < nLeisure; i++) push(D(day()), pick(LEISURE_POOL), between(14, 55), 'expense', 'leisure');

    // Health: the gym is a bill; add pharmacy / occasional care on top.
    push(D(day()), 'Pharmacy', between(8, 34), 'expense', 'health');
    if (chance(0.4)) push(D(day()), pick(HEALTH_POOL), between(30, 90), 'expense', 'health');

    // Kids — a steady drip, with one special item a few months.
    const nKids = 1 + (chance(0.7) ? 1 : 0); // 1..2
    for (let i = 0; i < nKids; i++) push(D(day()), pick(KIDS_POOL), between(15, 95), 'expense', 'kids');
    if (m === 9) push(D(3), 'Back-to-school supplies', 96, 'expense', 'kids');
    if (m === 10) push(D(13), 'Birthday gift — school friend', 45, 'expense', 'kids');

    // Housing maintenance — sometimes.
    if (chance(0.45)) push(D(day()), pick(MAINT_POOL), between(28, 120), 'expense', 'housing');

    // Savings: automatic transfers to the goals.
    push(D(3), 'Deposit — Emergency fund', 150, 'saving', null, { goal: 'emergency' });
    push(D(10), 'Deposit — Family trip 2027', 150, 'saving', null, { goal: 'trip' });
    push(D(17), 'Deposit — Emergency fund', 100, 'saving', null, { goal: 'emergency' });
    if (m === 9) push(D(20), 'Deposit — New sofa', 250, 'saving', null, { goal: 'sofa' });
    if (m === 10) push(D(20), 'Deposit — New sofa', 170, 'saving', null, { goal: 'sofa' });

    // November touches: the last days, so "recent" looks lived-in.
    if (m === 11) {
      push(D(24), 'Pharmacy', 18.4, 'expense', 'health');
      push(D(26), 'Coffee & pastries', 12.5, 'expense', 'dining');
    }
  }

  transactions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id - b.id));
  return {
    month: DATA_END,
    transactions,
    categories: JSON.parse(JSON.stringify(CATEGORIES)),
    bills: JSON.parse(JSON.stringify(BILLS)),
    goals: JSON.parse(JSON.stringify(GOALS)),
  };
}

export function catById(state, id) {
  return state.categories.find((c) => c.id === id) || { id, name: id, color: '#888', kind: 'expense', limit: 0 };
}
