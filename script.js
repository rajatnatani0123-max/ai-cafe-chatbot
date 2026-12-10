import { initAtelier3D } from './js/scene3d.js';
import { MENU_DOSSIERS, RITUAL_STAGES, MOOD_META } from './js/menu-data.js';

/* =========================================
   Preloader Curtain
========================================= */
const preloader = document.getElementById('preloader');
const preloaderBar = document.getElementById('preloaderBar');

function finishPreloader() {
  if (!preloader) return;
  if (preloaderBar) preloaderBar.style.transform = 'scaleX(1)';
  setTimeout(() => {
    preloader.classList.add('is-done');
  }, 420);
}

if (preloaderBar) {
  requestAnimationFrame(() => {
    preloaderBar.style.transform = 'scaleX(0.72)';
  });
}

if (document.readyState === 'complete') {
  finishPreloader();
} else {
  window.addEventListener('load', finishPreloader, { once: true });
  setTimeout(finishPreloader, 1600);
}

/* =========================================
   Initialize 3D WebGL Stage
========================================= */
const canvas = document.getElementById('atelierCanvas');
const fallbackEl = document.getElementById('webglFallback');
const heroStage = document.getElementById('heroStage');

const scene3d = initAtelier3D(canvas, fallbackEl);
if (scene3d && heroStage) {
  scene3d.bindHeroStage(heroStage);
}

// Mood switcher buttons
const moodButtons = [...document.querySelectorAll('.mood-btn')];
const moodLabelEl = document.getElementById('moodLabel');
const moodSpecEl = document.getElementById('moodSpec');

moodButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mood = btn.dataset.mood;
    moodButtons.forEach((b) => b.classList.toggle('active', b === btn));
    if (scene3d) scene3d.setMood(mood);
    const meta = MOOD_META[mood];
    if (meta && moodLabelEl && moodSpecEl) {
      moodLabelEl.textContent = meta.label;
      moodSpecEl.textContent = meta.spec;
    }
  });
});

/* =========================================
   Scroll Progress, Header & 3D Scroll Sync
========================================= */
const scrollProgressEl = document.getElementById('scrollProgress');
const headerEl = document.getElementById('siteHeader');

function handleScroll() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
  if (scrollProgressEl) {
    scrollProgressEl.style.transform = `scaleX(${progress})`;
  }
  if (headerEl) {
    headerEl.classList.toggle('scrolled', window.scrollY > 36);
  }
  if (scene3d) {
    scene3d.setScrollProgress(progress);
  }
}

window.addEventListener('scroll', handleScroll, { passive: true });
handleScroll();

/* =========================================
   Interactive Ritual Stage Selector
========================================= */
const ritualButtons = [...document.querySelectorAll('.ritual-step')];
const ritualBadge = document.getElementById('ritualStageBadge');
const ritualSpecTitle = document.getElementById('ritualSpecTitle');
const ritualSpecSub = document.getElementById('ritualSpecSub');
const ritualHint = document.getElementById('ritual3dHint');
const ritualPhoto = document.querySelector('.aperture-photo-card img');

function setRitualStage(index) {
  const idx = Number(index) || 0;
  const stage = RITUAL_STAGES[idx];
  if (!stage) return;

  ritualButtons.forEach((b, i) => {
    const active = i === idx;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
  });

  if (ritualBadge) ritualBadge.textContent = stage.badge;
  if (ritualSpecTitle) ritualSpecTitle.textContent = stage.specTitle;
  if (ritualSpecSub) ritualSpecSub.textContent = stage.specSub;
  if (ritualHint) ritualHint.textContent = stage.hint;
  if (ritualPhoto && ritualPhoto.src !== stage.image) {
    ritualPhoto.src = stage.image;
  }

  if (scene3d) scene3d.setRitualStage(idx);
}

ritualButtons.forEach((btn) => {
  btn.addEventListener('click', () => setRitualStage(btn.dataset.ritualStage));
});

/* =========================================
   Menu Filtering, Search & 3D Tilt Cards
========================================= */
const cards = [...document.querySelectorAll('.menu-card')];
const filters = [...document.querySelectorAll('.filter')];
const searchInput = document.getElementById('menuSearch');
const menuEmpty = document.getElementById('menuEmpty');
let activeFilter = 'all';

function filterMenu() {
  const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
  let visibleCount = 0;

  cards.forEach((card) => {
    const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
    const matchesSearch = (card.dataset.name || '').includes(query);
    const show = matchesCategory && matchesSearch;
    card.classList.toggle('hidden', !show);
    if (show) visibleCount++;
  });

  if (menuEmpty) {
    menuEmpty.classList.toggle('hidden', visibleCount > 0);
  }
}

filters.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    filters.forEach((f) => f.classList.toggle('active', f === btn));
    filterMenu();
  });
});

if (searchInput) {
  searchInput.addEventListener('input', filterMenu);
}

// Subtle pointer-tracked 3D card tilt on fine-pointer devices
const finePointer = window.matchMedia('(pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (finePointer && !reducedMotion) {
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-6px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

/* =========================================
   Toast Notification
========================================= */
const toastEl = document.getElementById('toast');
function notify(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

/* =========================================
   Tasting Bag (Cart Drawer)
========================================= */
const cart = new Map();
const drawer = document.getElementById('cartDrawer');
const overlay = document.getElementById('overlay');

function syncOverlay() {
  const modalOpen = dossierModal && dossierModal.classList.contains('open');
  const drawerOpen = drawer && drawer.classList.contains('open');
  if (overlay) overlay.classList.toggle('visible', Boolean(modalOpen || drawerOpen));
}

function openCart() {
  if (!drawer) return;
  closeDossier();
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  syncOverlay();
}

function closeCart() {
  if (!drawer) return;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  syncOverlay();
}

function addItemToBag(name, price) {
  const item = cart.get(name) || { price: Number(price), qty: 0 };
  item.qty += 1;
  cart.set(name, item);
  renderCart();
  notify(`${name} added to your bag`);
}

function renderCart() {
  const box = document.getElementById('cartItems');
  const countEl = document.getElementById('cartCount');
  const totalEl = document.getElementById('cartTotal');
  if (!box) return;

  let total = 0;
  let count = 0;

  if (!cart.size) {
    box.innerHTML = '<p class="empty-cart">Your bag is waiting for something extraordinary.</p>';
  } else {
    box.innerHTML = '';
    cart.forEach((item, name) => {
      total += item.price * item.qty;
      count += item.qty;

      const row = document.createElement('div');
      row.className = 'cart-row';

      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = name;
      const each = document.createElement('small');
      each.textContent = `₹${item.price} each`;
      info.append(title, each);

      const controls = document.createElement('div');
      controls.className = 'qty-controls';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.dataset.action = 'minus';
      minusBtn.dataset.name = name;
      minusBtn.setAttribute('aria-label', `Decrease ${name} quantity`);
      minusBtn.textContent = '−';

      const qtySpan = document.createElement('span');
      qtySpan.textContent = String(item.qty);

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.dataset.action = 'plus';
      plusBtn.dataset.name = name;
      plusBtn.setAttribute('aria-label', `Increase ${name} quantity`);
      plusBtn.textContent = '+';

      controls.append(minusBtn, qtySpan, plusBtn);
      row.append(info, controls);
      box.appendChild(row);
    });
  }

  if (countEl) countEl.textContent = String(count);
  if (totalEl) totalEl.textContent = `₹${total}`;
}

document.getElementById('cartOpen')?.addEventListener('click', openCart);
document.getElementById('cartClose')?.addEventListener('click', closeCart);

document.querySelectorAll('.add-item').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    addItemToBag(btn.dataset.item, btn.dataset.price);
  });
});

document.getElementById('cartItems')?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const name = btn.dataset.name;
  const item = cart.get(name);
  if (!item) return;
  item.qty += btn.dataset.action === 'plus' ? 1 : -1;
  if (item.qty <= 0) cart.delete(name);
  renderCart();
});

document.getElementById('checkout')?.addEventListener('click', () => {
  notify(cart.size ? 'Demo checkout complete — no payment is processed.' : 'Add an item to your bag first.');
});

/* =========================================
   Tasting Dossier Modal
========================================= */
const dossierModal = document.getElementById('dossierModal');
const dossierClose = document.getElementById('dossierClose');
const dossierImg = document.getElementById('dossierImg');
const dossierOrigin = document.getElementById('dossierOrigin');
const dossierCategory = document.getElementById('dossierCategory');
const dossierTitle = document.getElementById('dossierTitle');
const dossierDesc = document.getElementById('dossierDesc');
const dossierNotes = document.getElementById('dossierNotes');
const dossierIntensityVal = document.getElementById('dossierIntensityVal');
const dossierIntensityBar = document.getElementById('dossierIntensityBar');
const dossierBodyVal = document.getElementById('dossierBodyVal');
const dossierBodyBar = document.getElementById('dossierBodyBar');
const dossierPairing = document.getElementById('dossierPairing');
const dossierPrice = document.getElementById('dossierPrice');
const dossierAddBtn = document.getElementById('dossierAddBtn');

let activeDossierItem = null;

function openDossier(id) {
  const item = MENU_DOSSIERS[id];
  if (!item || !dossierModal) return;
  activeDossierItem = item;

  dossierImg.src = item.image;
  dossierImg.alt = item.name;
  dossierOrigin.textContent = item.origin;
  dossierCategory.textContent = item.categoryLabel;
  dossierTitle.textContent = item.name;
  dossierDesc.textContent = item.description;
  dossierIntensityVal.textContent = item.intensityLabel;
  dossierIntensityBar.style.width = `${item.intensity}%`;
  dossierBodyVal.textContent = item.bodyLabel;
  dossierBodyBar.style.width = `${item.body}%`;
  dossierPairing.textContent = item.pairing;
  dossierPrice.textContent = `₹${item.price}`;

  dossierNotes.innerHTML = '';
  item.notes.forEach((note) => {
    const tag = document.createElement('span');
    tag.textContent = note;
    dossierNotes.appendChild(tag);
  });

  dossierModal.classList.add('open');
  dossierModal.setAttribute('aria-hidden', 'false');
  syncOverlay();
}

function closeDossier() {
  if (!dossierModal) return;
  dossierModal.classList.remove('open');
  dossierModal.setAttribute('aria-hidden', 'true');
  syncOverlay();
}

document.querySelectorAll('[data-open-dossier]').forEach((el) => {
  el.addEventListener('click', () => openDossier(el.dataset.openDossier));
});

dossierClose?.addEventListener('click', closeDossier);
dossierAddBtn?.addEventListener('click', () => {
  if (!activeDossierItem) return;
  addItemToBag(activeDossierItem.name, activeDossierItem.price);
  closeDossier();
});

overlay?.addEventListener('click', () => {
  closeCart();
  closeDossier();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeCart();
    closeDossier();
  }
});

/* =========================================
   Mobile Navigation
========================================= */
const menuToggle = document.getElementById('menuToggle');
const mainNav = document.getElementById('mainNav');

if (menuToggle && mainNav) {
  menuToggle.addEventListener('click', () => {
    const opened = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(opened));
    menuToggle.textContent = opened ? '×' : '☰';
  });

  mainNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.textContent = '☰';
    });
  });
}

/* =========================================
   Table Reservation Form
========================================= */
const bookingForm = document.getElementById('booking');
const bookingConfirmation = document.getElementById('bookingConfirmation');

if (bookingForm) {
  const dateInput = bookingForm.querySelector('input[type="date"]');
  const todayStr = new Date().toISOString().split('T')[0];
  if (dateInput) dateInput.min = todayStr;

  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = bookingForm.elements.name.value.trim();
    if (!name) return;

    const guests = bookingForm.elements.guests.value;
    const dateVal = bookingForm.elements.date.value;
    const timeVal = bookingForm.elements.time.value;
    const zoneVal = bookingForm.elements.zone.value;

    if (bookingConfirmation) {
      bookingConfirmation.textContent = `Demo Pass Reserved for ${name} (${guests}) on ${dateVal} at ${timeVal} · ${zoneVal}.`;
      bookingConfirmation.classList.remove('hidden');
    }

    notify(`Table request noted for ${name}!`);
    bookingForm.reset();
    if (dateInput) dateInput.min = todayStr;
  });
}

/* =========================================
   Scroll Reveal Observer
========================================= */
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );
  revealEls.forEach((el) => observer.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('visible'));
}

renderCart();
