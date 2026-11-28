// DealBeacon — tiny hash router + filter state. No framework, no network.
import { deals, CATEGORIES } from './data.js';
import { renderRoute } from './views.js';

export const ROUTES = [
  { path: '#/', label: 'All Deals' },
  { path: '#/top', label: 'Top Deals' },
  { path: '#/how', label: 'How We Check' },
];

// Filter state lives in data.js (imported by views.js too).
const nav = document.getElementById('nav');
const app = document.getElementById('app');

function buildNav(active) {
  nav.innerHTML = ROUTES.map(
    (r) => `<a href="${r.path}" class="${r.path === active ? 'active' : ''}" ${r.path === active ? 'aria-current="page"' : ''}>${r.label}</a>`,
  ).join('');
}

function route() {
  const hash = window.location.hash || '#/';
  let active = '#/';
  if (hash === '#/top' || hash === '#/how') active = hash;
  buildNav(active);
  renderRoute(app, hash, deals, CATEGORIES);
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', route);
route();
