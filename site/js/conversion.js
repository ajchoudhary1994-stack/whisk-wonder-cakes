/* ===== Whisk & Wonder: Phase 3 conversion, WhatsApp ordering & custom cake enquiry ===== */
(function () {
  'use strict';

  var PRIMARY_WA = '919459755408';
  var ALT_WA = '918219938169';

  function waUrl(num, msg) {
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
  }

  function todayIso() {
    var d = new Date();
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  function copyText(text) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) {
        return false;
      }
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    }
    return Promise.resolve(fallback());
  }

  /* ---------- 1. Enhance Cake Cards with dynamic WhatsApp Quick-Order CTA ---------- */
  function buildCardWaMsg(card) {
    var titleEl = card.querySelector('h3');
    var activePill = card.querySelector('.size-pill.active');
    var priceEl = card.querySelector('.shop-price');
    var name = titleEl ? titleEl.textContent.trim() : 'Eggless Cake';
    var size = activePill ? (activePill.getAttribute('data-size') || activePill.textContent.trim()) : '1 lb (500 g)';
    var price = priceEl ? priceEl.textContent.trim() : '';
    var lines = [
      'Hi Whisk & Wonder Cakes! I would like to order a cake:',
      '',
      'Cake Flavour: ' + name + ' (100% Eggless)',
      'Weight: ' + size + (price ? ' (' + price + ')' : ''),
      'Occasion: ',
      'Preferred Date & Time: ',
      'Delivery / Pickup: '
    ];
    return lines.join('\n');
  }

  function syncCardWaButton(card) {
    var body = card.querySelector('.shop-body');
    if (!body) return;
    var btn = card.querySelector('.shop-wa-btn');
    var msg = buildCardWaMsg(card);
    if (!btn) {
      var row = document.createElement('div');
      row.className = 'shop-wa-row';
      btn = document.createElement('a');
      btn.className = 'shop-wa-btn js-contact';
      btn.setAttribute('data-contact', 'wa');
      btn.target = '_blank';
      btn.rel = 'noopener';
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 20l1.4-4.2A8 8 0 1 1 9 18.5L4 20Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span>Order on WhatsApp</span>';
      row.appendChild(btn);
      body.appendChild(row);
    }
    btn.setAttribute('data-msg', msg);
    btn.href = waUrl(PRIMARY_WA, msg);
  }

  function enhanceShopGrid() {
    var grid = document.getElementById('shopGrid');
    if (!grid) return;
    var cards = grid.querySelectorAll('.shop-card');
    cards.forEach(syncCardWaButton);
  }

  /* ---------- 2. Quick Cake Enquiry Strip inside #shop ---------- */
  function initQuickEnquiry() {
    var form = document.getElementById('quickEnquiryForm');
    if (!form) return;
    var err = document.getElementById('qeErr');
    var dateInput = document.getElementById('qeDate');
    var altBtn = document.getElementById('qeAltWa');
    if (dateInput) dateInput.min = todayIso();

    function buildQuickMsg() {
      var flavour = document.getElementById('qeFlavour').value;
      var weight = document.getElementById('qeWeight').value;
      var date = dateInput ? dateInput.value : '';
      var mode = document.getElementById('qeMode').value;
      if (!flavour) {
        err.textContent = 'Please select a cake flavour.';
        err.hidden = false;
        document.getElementById('qeFlavour').focus();
        return null;
      }
      if (!date) {
        err.textContent = 'Please select your preferred date.';
        err.hidden = false;
        dateInput.focus();
        return null;
      }
      err.hidden = true;
      return [
        'Hi Whisk & Wonder Cakes! Quick Cake Enquiry:',
        '',
        'Cake Flavour: ' + flavour,
        'Weight: ' + weight,
        'Preferred Date: ' + date,
        'Fulfilment: ' + mode,
        '',
        'Please confirm availability and total price.'
      ].join('\n');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = buildQuickMsg();
      if (!msg) return;
      window.open(waUrl(PRIMARY_WA, msg), '_blank', 'noopener');
    });

    if (altBtn) {
      altBtn.addEventListener('click', function () {
        var msg = buildQuickMsg();
        if (!msg) return;
        window.open(waUrl(ALT_WA, msg), '_blank', 'noopener');
      });
    }
  }

  /* ---------- 3. Dedicated Custom Cake Enquiry Form (#customCakeForm) ---------- */
  function initCustomCakeForm() {
    var form = document.getElementById('customCakeForm');
    if (!form) return;
    var err = document.getElementById('ccErr');
    var status = document.getElementById('ccStatus');
    var dateInput = document.getElementById('ccDate');
    var copyBtn = document.getElementById('ccCopyBtn');
    var altBtn = document.getElementById('ccAltBtn');
    if (dateInput) dateInput.min = todayIso();

    function fail(msg, el) {
      if (status) status.hidden = true;
      err.textContent = msg;
      err.hidden = false;
      if (el) el.focus();
      return null;
    }

    function validateAndBuild() {
      var occ = document.getElementById('ccOccasion');
      var flav = document.getElementById('ccFlavour');
      var wt = document.getElementById('ccWeight');
      var cakeMsg = document.getElementById('ccMessage');
      var slot = document.getElementById('ccSlot');
      var mode = document.getElementById('ccMode');
      var notes = document.getElementById('ccNotes');

      if (!occ.value) return fail('Please select the occasion for your custom cake.', occ);
      if (!flav.value) return fail('Please select a base flavour (or choose Discuss on WhatsApp).', flav);
      if (!wt.value) return fail('Please select the cake weight / size.', wt);
      if (!dateInput.value) return fail('Please choose your preferred date.', dateInput);
      if (!mode.value) return fail('Please choose Home delivery or Self-pickup.', mode);

      err.hidden = true;
      var lines = [
        'Hi Whisk & Wonder Cakes! Custom Cake Enquiry:',
        '',
        'Occasion: ' + occ.value,
        'Base Flavour: ' + flav.value,
        'Weight / Size: ' + wt.value,
        'Preferred Date: ' + dateInput.value,
        'Preferred Time Slot: ' + (slot.value || 'Flexible'),
        'Fulfilment: ' + mode.value
      ];
      if (cakeMsg && cakeMsg.value.trim()) {
        lines.push('Message on Cake: ' + cakeMsg.value.trim());
      }
      if (notes && notes.value.trim()) {
        lines.push('Design Notes: ' + notes.value.trim());
      }
      lines.push('', '(I can also share a reference photo here on WhatsApp.)');
      return lines.join('\n');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = validateAndBuild();
      if (!msg) return;
      window.open(waUrl(PRIMARY_WA, msg), '_blank', 'noopener');
      if (status) {
        status.textContent = 'WhatsApp opened with your custom cake details. Attach any reference photo directly in the chat and tap Send.';
        status.hidden = false;
      }
    });

    if (altBtn) {
      altBtn.addEventListener('click', function () {
        var msg = validateAndBuild();
        if (!msg) return;
        window.open(waUrl(ALT_WA, msg), '_blank', 'noopener');
        if (status) {
          status.textContent = 'WhatsApp opened to our alternate number (+91 82199 38169).';
          status.hidden = false;
        }
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var msg = validateAndBuild();
        if (!msg) return;
        copyText(msg).then(function (ok) {
          if (status) {
            status.textContent = ok
              ? 'Custom cake enquiry copied! Paste it in WhatsApp to +91 94597 55408 (or +91 82199 38169).'
              : 'Could not copy automatically. Please tap Send Custom Cake Enquiry on WhatsApp.';
            status.hidden = false;
          }
          toast(ok ? 'Custom cake enquiry copied' : 'Please use WhatsApp button');
        });
      });
    }
  }

  /* ---------- 4. Sticky Mobile Action Bar visibility ---------- */
  function initMobileActionBar() {
    var bar = document.getElementById('mobileActionBar');
    if (!bar) return;
    var footer = document.querySelector('footer.footer');
    var footerVisible = false;
    var formFocused = false;

    function isOverlayOpen() {
      var cart = document.getElementById('cartDrawer');
      var lb = document.getElementById('lightbox');
      var sheet = document.getElementById('contactSheet');
      var info = document.getElementById('infoModal');
      var plan = document.getElementById('planModal');
      var menu = document.getElementById('mobileMenu');
      var ccBanner = document.querySelector('.cc-banner');
      return (cart && cart.classList.contains('open')) ||
        (lb && lb.classList.contains('open')) ||
        (sheet && sheet.classList.contains('open')) ||
        (info && info.classList.contains('open')) ||
        (plan && !plan.hidden) ||
        (menu && menu.classList.contains('open')) ||
        (ccBanner && !ccBanner.hidden);
    }

    function updateBar() {
      var narrow = window.innerWidth <= 640;
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      var show = narrow && y > 420 && !footerVisible && !formFocused && !isOverlayOpen() && !document.documentElement.classList.contains('fb-only');
      bar.classList.toggle('is-visible', show);
      bar.setAttribute('aria-hidden', show ? 'false' : 'true');
      document.body.classList.toggle('has-mobile-bar', show);
    }

    if ('IntersectionObserver' in window && footer) {
      var io = new IntersectionObserver(function (entries) {
        footerVisible = entries.some(function (en) { return en.isIntersecting; });
        updateBar();
      }, { threshold: 0.05 });
      io.observe(footer);
    }

    document.addEventListener('focusin', function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') {
        formFocused = true;
        updateBar();
      }
    });
    document.addEventListener('focusout', function () {
      formFocused = false;
      setTimeout(updateBar, 120);
    });

    document.addEventListener('scroll', updateBar, { passive: true });
    window.addEventListener('resize', updateBar, { passive: true });
    document.addEventListener('click', function () { setTimeout(updateBar, 80); });
    updateBar();
  }

  document.addEventListener('DOMContentLoaded', function () {
    enhanceShopGrid();
    var grid = document.getElementById('shopGrid');
    if (grid) {
      if ('MutationObserver' in window) {
        var mo = new MutationObserver(function () { enhanceShopGrid(); });
        mo.observe(grid, { childList: true });
      }
      grid.addEventListener('click', function (e) {
        var card = e.target.closest('.shop-card');
        if (card && e.target.closest('.size-pill')) {
          setTimeout(function () { syncCardWaButton(card); }, 0);
        }
      });
    }
    initQuickEnquiry();
    initCustomCakeForm();
    initMobileActionBar();
  });
})();
