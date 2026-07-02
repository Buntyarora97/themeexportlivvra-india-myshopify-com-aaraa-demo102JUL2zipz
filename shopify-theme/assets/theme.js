/* ============================================================
   LIVVRA THEME — theme.js
   ============================================================ */

/* ── HERO SLIDER ── */
let heroIndex = 0;
let heroTimer;

function heroSlide(dir) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots   = document.querySelectorAll('.hero-dot');
  if (!slides.length) return;
  slides[heroIndex].classList.remove('active');
  if (dots[heroIndex]) dots[heroIndex].classList.remove('active');
  heroIndex = (heroIndex + dir + slides.length) % slides.length;
  slides[heroIndex].classList.add('active');
  if (dots[heroIndex]) dots[heroIndex].classList.add('active');
  resetHeroTimer();
}

function goToSlide(n) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots   = document.querySelectorAll('.hero-dot');
  if (!slides.length) return;
  slides[heroIndex].classList.remove('active');
  if (dots[heroIndex]) dots[heroIndex].classList.remove('active');
  heroIndex = n;
  slides[heroIndex].classList.add('active');
  if (dots[heroIndex]) dots[heroIndex].classList.add('active');
  resetHeroTimer();
}

function resetHeroTimer() {
  clearInterval(heroTimer);
  heroTimer = setInterval(() => heroSlide(1), 5000);
}

/* ── SEARCH TOGGLE ── */
function toggleSearch() {
  const bar = document.getElementById('search-bar');
  if (!bar) return;
  const isHidden = bar.style.display === 'none' || bar.style.display === '';
  bar.style.display = isHidden ? 'block' : 'none';
  if (isHidden) {
    const inp = document.getElementById('search-input');
    if (inp) inp.focus();
  }
}

/* ── MEGA MENU ── */
function initMegaMenu() {
  const btn  = document.querySelector('.nav-products-btn');
  const menu = document.querySelector('.mega-menu');
  if (!btn || !menu) return;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = menu.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  document.addEventListener('click', () => {
    menu.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  });

  menu.addEventListener('click', (e) => e.stopPropagation());
}

/* ── PRODUCT IMAGE SWAP (PDP) ── */
function swapMainImg(thumb, src) {
  const main = document.getElementById('pdpMainImg');
  if (!main) return;
  document.querySelectorAll('.pdp-thumb').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
  main.src = src;
}

/* ── QUANTITY CONTROL (PDP) ── */
function changeQty(delta) {
  const inp = document.getElementById('pdpQty');
  if (!inp) return;
  const newVal = Math.max(1, parseInt(inp.value || 1) + delta);
  inp.value = newVal;
}

/* ── CART (AJAX — mini drawer) ── */
async function addToCartAjax(variantId, title, imgSrc, price, event) {
  if (event) { event.preventDefault(); event.stopPropagation(); }
  try {
    const res = await fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: variantId, quantity: 1 })
    });
    if (!res.ok) throw new Error('Add to cart failed');
    await refreshCartDrawer();
    openCartDrawer();
    showToast('✓ Added to cart!');
  } catch (e) {
    showToast('Could not add to cart. Please try again.');
  }
}

async function refreshCartDrawer() {
  try {
    const res  = await fetch('/cart.js');
    const cart = await res.json();
    const countEls = document.querySelectorAll('#header-cart-count, #cart-count');
    countEls.forEach(el => { el.textContent = cart.item_count; });

    const itemsEl  = document.getElementById('cart-items');
    const footerEl = document.getElementById('cart-footer');
    const emptyEl  = document.getElementById('cart-empty');

    if (cart.item_count === 0) {
      if (itemsEl)  itemsEl.innerHTML = '';
      if (footerEl) footerEl.style.display = 'none';
      if (emptyEl)  emptyEl.style.display  = 'flex';
      return;
    }
    if (emptyEl)  emptyEl.style.display  = 'none';
    if (footerEl) footerEl.style.display = 'block';

    if (itemsEl) {
      itemsEl.innerHTML = cart.items.map(item => `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.title}" class="ci-img"
               onerror="this.style.display='none'">
          <div class="ci-body">
            <p class="ci-name">${item.product_title}</p>
            ${item.variant_title !== 'Default Title' ? `<p class="ci-variant">${item.variant_title}</p>` : ''}
            <div class="ci-price-row">
              <span class="ci-price">${formatMoney(item.line_price)}</span>
              <div class="ci-qty">
                <button class="qty-btn" onclick="updateCartItem('${item.key}', ${item.quantity - 1})">−</button>
                <span>${item.quantity}</span>
                <button class="qty-btn" onclick="updateCartItem('${item.key}', ${item.quantity + 1})">+</button>
              </div>
            </div>
          </div>
          <button class="ci-remove" onclick="updateCartItem('${item.key}', 0)" aria-label="Remove">✕</button>
        </div>
      `).join('');
    }

    const subtotalEl = document.getElementById('cart-subtotal');
    if (subtotalEl) subtotalEl.textContent = formatMoney(cart.total_price);
  } catch (e) { /* silent */ }
}

async function updateCartItem(key, qty) {
  try {
    await fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: key, quantity: qty })
    });
    await refreshCartDrawer();
  } catch (e) { /* silent */ }
}

function formatMoney(cents) {
  return '₹' + (cents / 100).toLocaleString('en-IN', { minimumFractionDigits: 0 });
}

function openCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (!drawer) return;
  drawer.classList.add('open');
  drawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeCartDrawer() {
  const drawer = document.getElementById('cart-drawer');
  if (!drawer) return;
  drawer.classList.remove('open');
  drawer.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

/* ── UPDATE CART QUANTITY (cart page) ── */
function updateQty(key, qty) {
  fetch('/cart/change.js', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: key, quantity: qty })
  }).then(() => window.location.reload());
}

/* ── TOAST ── */
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
}

/* ── HEADER SCROLL EFFECT ── */
function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

/* ── SCROLL REVEAL ── */
function initScrollReveal() {
  if (!('IntersectionObserver' in window)) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => obs.observe(el));
}

/* ── VARIANT SELECTOR (PDP) ── */
function initVariantSelector() {
  const radios = document.querySelectorAll('[name^="option"]');
  const select = document.getElementById('variantSelect');
  if (!radios.length || !select) return;

  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      const options = {};
      radios.forEach(r => { if (r.checked) options[r.name] = r.value; });
      const selected = Object.values(options).join(' / ');
      for (const opt of select.options) {
        if (opt.text === selected || opt.text.includes(selected)) {
          opt.selected = true;
          break;
        }
      }
    });
  });
}

/* ── INIT ── */
document.addEventListener('DOMContentLoaded', () => {
  initMegaMenu();
  initHeaderScroll();
  initScrollReveal();
  initVariantSelector();
  refreshCartDrawer();
  resetHeroTimer();
});
