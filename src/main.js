import { createAudioPlayer } from './lib/audio.js';
import { getState, setSoundEnabled } from './lib/storage.js';
import { renderGameView } from './views/game.js';
import { renderGuideView } from './views/guide.js';
import { renderHomeView } from './views/home.js';
import { renderParentView } from './views/parent.js';
import { renderQuizView } from './views/quiz.js';

const viewEl = document.getElementById('app-view');
const hudStarsEl = document.getElementById('hud-stars');
const hudStreakEl = document.getElementById('hud-streak');
const soundBtn = document.getElementById('btn-sound-toggle');
const soundIcon = document.getElementById('sound-icon');
const navEl = document.querySelector('.bottom-nav');
const navItems = Array.from(document.querySelectorAll('.nav-item'));
const brandLink = document.getElementById('brand-link');
const confettiLayer = document.getElementById('confetti-layer');
const toastEl = document.getElementById('toast');
const installBanner = document.getElementById('install-banner');
const installBtn = document.getElementById('btn-install-app');
const installCloseBtn = document.getElementById('btn-install-close');

const audio = createAudioPlayer(() => getState().soundEnabled);

const routes = {
  home: renderHomeView,
  guide: renderGuideView,
  quiz: renderQuizView,
  game: renderGameView,
  parent: renderParentView
};

let currentCleanup = null;
let currentRoute = null;
let toastTimer = null;
let deferredInstallPrompt = null;
let navLocked = false;
let navLockMessage = '🔒 Menu terkunci selama latihan. Tekan ← Pengaturan untuk keluar.';

function setNavLocked(locked, message) {
  navLocked = Boolean(locked);
  if (message) navLockMessage = message;
  if (navEl) {
    navEl.classList.toggle('is-locked', navLocked);
    navEl.setAttribute('aria-disabled', navLocked ? 'true' : 'false');
  }
  navItems.forEach((btn) => {
    btn.setAttribute('aria-disabled', navLocked ? 'true' : 'false');
  });
  if (brandLink) {
    brandLink.setAttribute('aria-disabled', navLocked ? 'true' : 'false');
  }
}

function updateHud(animate = false) {
  const s = getState();
  hudStarsEl.textContent = String(s.stars);
  hudStreakEl.textContent = String(s.streak);
  soundIcon.textContent = s.soundEnabled ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-label', s.soundEnabled ? 'Matikan suara' : 'Nyalakan suara');

  if (animate) {
    hudStarsEl.parentElement.classList.remove('bump');
    hudStreakEl.parentElement.classList.remove('bump');
    // Force reflow to replay animation
    void hudStarsEl.parentElement.offsetWidth;
    hudStarsEl.parentElement.classList.add('bump');
    if (s.streak > 0) hudStreakEl.parentElement.classList.add('bump');
  }
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2400);
}

function launchConfetti(count = 24) {
  const colors = ['#0EA5E9', '#FF7A18', '#10B981', '#FBBF24', '#F43F5E'];
  const frag = document.createDocumentFragment();
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDuration = `${1.4 + Math.random() * 1.1}s`;
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    frag.appendChild(piece);
    setTimeout(() => piece.remove(), 2900);
  }
  confettiLayer.appendChild(frag);
}

function navigate(route, params = {}) {
  const target = routes[route] ? route : 'home';
  if (typeof currentCleanup === 'function') {
    currentCleanup();
    currentCleanup = null;
  }
  setNavLocked(false);

  currentRoute = target;
  if (window.location.hash !== `#${target}`) {
    window.history.replaceState(null, '', `#${target}`);
  }

  navItems.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === target);
  });

  viewEl.classList.remove('view-enter');
  void viewEl.offsetWidth;
  viewEl.classList.add('view-enter');

  currentCleanup = routes[target](viewEl, ctx, params) || null;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

const ctx = {
  navigate,
  setNavLocked,
  updateHud,
  showToast,
  launchConfetti,
  audio
};

// Navigation bindings
navItems.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (navLocked) {
      showToast(navLockMessage);
      return;
    }
    audio.tap();
    navigate(btn.dataset.route);
  });
});

brandLink.addEventListener('click', (e) => {
  e.preventDefault();
  if (navLocked) {
    showToast(navLockMessage);
    return;
  }
  audio.tap();
  navigate('home');
});

soundBtn.addEventListener('click', () => {
  const next = !getState().soundEnabled;
  setSoundEnabled(next);
  updateHud();
  if (next) audio.tap();
  showToast(next ? 'Suara dinyalakan 🔊' : 'Suara dimatikan 🔇');
});

window.addEventListener('hashchange', () => {
  const hashRoute = window.location.hash.replace('#', '').trim();
  if (navLocked && hashRoute !== currentRoute) {
    window.history.replaceState(null, '', `#${currentRoute}`);
    showToast(navLockMessage);
    return;
  }
  if (hashRoute && routes[hashRoute] && hashRoute !== currentRoute) {
    navigate(hashRoute);
  }
});

// PWA Install prompt handling (Android Chrome)
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installBanner.classList.remove('hidden');
});

installBtn.addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  if (choice.outcome === 'accepted') {
    showToast('Hore! Aplikasi terpasang di layar utama 🎉');
  }
  deferredInstallPrompt = null;
  installBanner.classList.add('hidden');
});

installCloseBtn.addEventListener('click', () => {
  installBanner.classList.add('hidden');
});

window.addEventListener('appinstalled', () => {
  installBanner.classList.add('hidden');
  deferredInstallPrompt = null;
});

// Register Service Worker gracefully (skips quietly if insecure LAN origin)
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service Worker belum aktif:', err.message);
    });
  });
}

// Initial boot
updateHud();
const initialHash = window.location.hash.replace('#', '').trim();
navigate(routes[initialHash] ? initialHash : 'home');
