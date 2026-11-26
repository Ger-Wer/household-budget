// Hearthbook — screenshot mode. A ?shot=name query takes the site to a known,
// seeded state: fresh demo data, November 2026, one specific view. Nothing is
// persisted while a shot is active.

import { setShotMode, resetToSeed, setMonth } from './store.js';

const SHOT_ROUTES = {
  overview: '/',
  transactions: '/transactions',
  budgets: '/budgets',
  bills: '/bills',
  reports: '/reports',
  phone: '/',
};

export function applyShot() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot) return false;
  setShotMode(true);
  resetToSeed();
  setMonth('2026-11');
  const route = SHOT_ROUTES[shot] || '/';
  if ((location.hash || '#/') !== '#' + route) {
    location.hash = route;
  }
  return true;
}
