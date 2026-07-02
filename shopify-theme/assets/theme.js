/* ============================================================
   LIVVRA AYURVEDIC THEME — theme.js
   ============================================================ */

document.addEventListener('DOMContentLoaded', function () {

  /* --- Search Toggle --- */
  var searchToggle = document.querySelector('.search-toggle');
  var searchBar    = document.getElementById('search-bar');
  var searchClose  = document.getElementById('search-close');
  var searchInput  = searchBar ? searchBar.querySelector('.search-input') : null;

  if (searchToggle && searchBar) {
    searchToggle.addEventListener('click', function () {
      searchBar.classList.toggle('open');
      if (searchBar.classList.contains('open') && searchInput) {
        searchInput.focus();
      }
    });
  }

  if (searchClose && searchBar) {
    searchClose.addEventListener('click', function () {
      searchBar.classList.remove('open');
    });
  }

  /* --- Header scroll shadow --- */
  var header = document.getElementById('site-header');
  if (header) {
    window.addEventListener('scroll', function () {
      if (window.scrollY > 8) {
        header.style.boxShadow = '0 4px 20px rgba(0,0,0,0.10)';
      } else {
        header.style.boxShadow = '0 2px 12px rgba(0,0,0,0.06)';
      }
    }, { passive: true });
  }

  /* --- Cart count live update (Shopify AJAX API) --- */
  function updateCartCount() {
    fetch('/cart.js')
      .then(function (r) { return r.json(); })
      .then(function (cart) {
        var counts = document.querySelectorAll('.cart-count');
        counts.forEach(function (el) {
          el.textContent = cart.item_count;
          el.style.display = cart.item_count > 0 ? 'flex' : 'none';
        });
      })
      .catch(function () {});
  }

  updateCartCount();

  /* --- Expose global add-to-cart helper --- */
  window.livvraAddToCart = function (variantId, quantity, callback) {
    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: variantId, quantity: quantity || 1 })
    })
      .then(function (r) { return r.json(); })
      .then(function (item) {
        updateCartCount();
        if (typeof callback === 'function') callback(null, item);
      })
      .catch(function (err) {
        if (typeof callback === 'function') callback(err);
      });
  };

});
