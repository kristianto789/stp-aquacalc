import { renderHome, renderMenu, renderCalculator } from './ui-render.js';

const state = {
  species: localStorage.getItem('stp_species') || 'vannamei',
  theme: localStorage.getItem('stp_theme') || 'bright'
};

const mainEl = document.getElementById('app-main');
const netBadge = document.getElementById('network-badge');
const modalEl = document.getElementById('info-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const toastEl = document.getElementById('toast');

function applyTheme(theme) {
  state.theme = theme;
  localStorage.setItem('stp_theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
  document.querySelectorAll('.theme-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.themeVal === theme);
  });
}

function updateNetworkStatus() {
  const online = navigator.onLine;
  netBadge.textContent = online ? 'Online' : 'Offline';
  netBadge.className = `net-badge ${online ? 'online' : 'offline'}`;
}

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.add('hidden'), 2400);
}

function copyWhatsAppSummary(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast('WhatsApp summary copied!'))
      .catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
  showToast('WhatsApp summary copied!');
}

function showInfo(title, body) {
  modalTitle.textContent = title;
  modalBody.textContent = body;
  modalEl.classList.remove('hidden');
}

function toggleSpecies() {
  state.species = state.species === 'vannamei' ? 'monodon' : 'vannamei';
  localStorage.setItem('stp_species', state.species);
  route();
}

function route() {
  const hash = (window.location.hash || '#home').toLowerCase();
  if (hash === '#menu') {
    renderMenu(mainEl, state, toggleSpecies);
  } else if (hash.startsWith('#calc/')) {
    const modId = hash.replace('#calc/', '');
    renderCalculator(mainEl, modId, state, showInfo, copyWhatsAppSummary);
  } else {
    renderHome(mainEl, state, toggleSpecies);
  }
}

document.querySelectorAll('.theme-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyTheme(btn.dataset.themeVal));
});

document.getElementById('modal-close').addEventListener('click', () => modalEl.classList.add('hidden'));
modalEl.addEventListener('click', (e) => {
  if (e.target === modalEl) modalEl.classList.add('hidden');
});

window.addEventListener('hashchange', route);
window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);

applyTheme(state.theme);
updateNetworkStatus();
route();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}