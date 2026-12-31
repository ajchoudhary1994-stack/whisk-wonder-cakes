/*
 * Analytics with consent.
 * 1. Set GA_ID below to your Google Analytics 4 Measurement ID (looks like G-XXXXXXXXXX).
 * 2. While GA_ID is empty, nothing is loaded and no banner is shown.
 * 3. When GA_ID is set, the banner asks the visitor. Google Analytics loads only after "Accept".
 *    "Reject" loads nothing. The choice is kept in this browser (localStorage), and can be changed
 *    any time with the "Cookie settings" link in the footer.
 */
(function () {
  'use strict';
  var GA_ID = 'G-9Z2W2QGJDB';         // Google Analytics 4 Measurement ID
  var KEY = 'ww_consent';
  var banner = null;

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: ask again next visit */ } }

  function loadGA() {
    if (!GA_ID || window.__wwGA) return;
    window.__wwGA = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    // Feedback URLs contain a signed bearer token in the query string. Never send query/hash data to GA.
    window.gtag('config', GA_ID, { anonymize_ip: true, page_location: window.location.origin + window.location.pathname });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  var phone = !!(window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
  var autoTimer = null;
  function relayout() { setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 0); }
  function hideBanner() { clearTimeout(autoTimer); if (banner) banner.hidden = true; relayout(); }

  function buildBanner(fromSettings) {
    banner = document.createElement('div');
    banner.className = 'cc-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML =
      '<p>' + (phone ? 'Allow analytics cookies? <a href="/privacy">Privacy</a>' : 'We use Google Analytics to see which pages people visit, so we can improve the site. It loads only if you accept. <a href="/privacy">Privacy policy</a>') + '</p>' +
      '<div class="cc-actions"><button type="button" class="cc-btn cc-reject">Reject</button><button type="button" class="cc-btn cc-accept">Accept</button></div>';
    document.body.appendChild(banner);
    relayout();
    try { sessionStorage.setItem('ww_cc_seen', '1'); } catch (e) { /* private mode: fine */ }
    if (phone && !fromSettings) {
      // Ignored for 30 s on a phone means "not now": hide it. Analytics stays off, nothing is saved, and it is not shown again in this visit.
      autoTimer = setTimeout(function () { if (banner && !banner.hidden) hideBanner(); }, 30000);
    }
    banner.querySelector('.cc-accept').addEventListener('click', function () { save('granted'); hideBanner(); loadGA(); });
    banner.querySelector('.cc-reject').addEventListener('click', function () { save('denied'); hideBanner(); });
  }

  function track(eventName, params) {
    if (saved() !== 'granted' || !window.__wwGA || typeof window.gtag !== 'function') return;
    window.gtag('event', eventName, params || {});
  }

  function inferLocation(el) {
    if (!el || !el.closest) return 'other';
    if (el.closest('.whatsapp-float, .call-float')) return 'floating';
    if (el.closest('.hero')) return 'hero';
    if (el.closest('header, .site-header, .mobile-menu')) return 'header';
    if (el.closest('#shop, .shop')) return 'shop';
    if (el.closest('#delivery, .delivery-banner, #hdResult')) return 'delivery';
    if (el.closest('#contact, .contact')) return 'contact';
    if (el.closest('#celebration, .celebration')) return 'feedback';
    if (el.closest('#lightbox, .lightbox')) return 'lightbox';
    if (el.closest('#infoModal, #partyDetail')) return 'modal';
    if (el.closest('#viewDone, .cart-drawer')) return 'checkout_done';
    if (el.closest('#party, .party')) return 'party';
    if (el.closest('footer')) return 'footer';
    if (window.location && window.location.pathname && window.location.pathname !== '/') return 'service_page';
    return 'other';
  }

  function bindTracking() {
    if (window.__wwTrackBound) return;
    window.__wwTrackBound = true;

    document.addEventListener('click', function (e) {
      var target = e.target;
      if (!target || !target.closest) return;

      // Skip secondary number-chooser links inside #contactSheet (trigger already tracked)
      if (target.closest('#contactSheet')) return;

      // 1. Add to cart (cake flavour & weight / item name & variant only — no PII)
      var addBtn = target.closest('.shop-card .add-btn');
      if (addBtn) {
        var card = addBtn.closest('.shop-card');
        var nameEl = card && card.querySelector('h3');
        var pill = card && card.querySelector('.size-pill.active');
        track('add_to_cart', {
          item_name: nameEl ? nameEl.textContent.trim() : '',
          item_variant: pill ? (pill.getAttribute('data-size') || '').trim() : ''
        });
        return;
      }

      var bundleBtn = target.closest('.bundle-card .bundle-add');
      if (bundleBtn) {
        var bCard = bundleBtn.closest('.bundle-card');
        var bName = bCard && bCard.querySelector('h4');
        var bSel = bCard && bCard.querySelector('.b-opt');
        track('add_to_cart', {
          item_name: bName ? bName.textContent.trim() : '',
          item_variant: bSel ? bSel.value : 'Bundle'
        });
        return;
      }

      var partyBtn = target.closest('.party-card .party-add');
      if (partyBtn) {
        var pCard = partyBtn.closest('.party-card');
        var pName = pCard && pCard.querySelector('h3, h4');
        track('add_to_cart', {
          item_name: pName ? pName.textContent.trim() : (pCard ? (pCard.getAttribute('data-pid') || '') : ''),
          item_variant: 'party_item'
        });
        return;
      }

      var infoAdd = target.closest('#infoAdd');
      if (infoAdd) {
        if (infoAdd.getAttribute('data-go') === 'shop') {
          track('order_online_click', { location: 'modal' });
        } else {
          var iTitle = document.getElementById('infoTitle');
          var iPill = document.querySelector('#infoBuy .size-pill.active');
          var iOpt = document.getElementById('infoOpt');
          track('add_to_cart', {
            item_name: iTitle ? iTitle.textContent.trim() : '',
            item_variant: iPill ? (iPill.getAttribute('data-size') || '').trim() : (iOpt ? iOpt.value : '')
          });
        }
        return;
      }

      var lbAdd = target.closest('#lbAdd');
      if (lbAdd) {
        var lbTitle = document.getElementById('lbTitle');
        track('add_to_cart', {
          item_name: lbTitle ? lbTitle.textContent.trim() : '',
          item_variant: '1 lb (500 g)'
        });
        return;
      }

      // 2. Begin checkout (item count only — no PII)
      if (target.closest('#goCheckout')) {
        var countEl = document.getElementById('cartCount');
        var count = parseInt(countEl ? countEl.textContent : '0', 10) || 0;
        if (count > 0) track('begin_checkout', { item_count: count });
        return;
      }

      // 3. Google review CTA click
      var revLink = target.closest('a[href*="g.page/r/"], #celebGoogle, .celeb-gform-btn');
      if (revLink) {
        track('google_review_click', { location: inferLocation(revLink) });
        return;
      }

      // 4. WhatsApp CTA click
      var waEl = target.closest('.js-contact[data-contact="wa"], a[href*="wa.me"]');
      if (waEl) {
        track('whatsapp_cta_click', { location: inferLocation(waEl) });
        return;
      }

      // 5. Call CTA click
      var callEl = target.closest('.js-contact[data-contact="call"], a[href^="tel:"]');
      if (callEl) {
        track('call_cta_click', { location: inferLocation(callEl) });
        return;
      }

      // 6. Order online CTA click
      var shopEl = target.closest('a[href="#shop"], a[href="/#shop"]');
      if (shopEl) {
        track('order_online_click', { location: inferLocation(shopEl) });
      }
    });

    // 7. Delivery check result (deliverable vs out_of_range only — never reads address/PII)
    var hdResult = document.getElementById('hdResult');
    if (hdResult && typeof MutationObserver === 'function') {
      var obs = new MutationObserver(function () {
        if (!hdResult.classList.contains('show')) return;
        if (hdResult.classList.contains('ok')) {
          track('delivery_check', { result: 'deliverable' });
        } else if (hdResult.classList.contains('maybe')) {
          track('delivery_check', { result: 'out_of_range' });
        }
      });
      obs.observe(hdResult, { childList: true });
    }
  }

  function init() {
    if (!GA_ID) return;                 // analytics not configured: nothing to ask, nothing loaded
    var choice = saved();
    if (choice === 'granted') loadGA();
    bindTracking();
    var seen = false;
    try { seen = sessionStorage.getItem('ww_cc_seen') === '1'; } catch (e) { /* ignore */ }
    if (!choice && !(phone && seen)) {
      if (phone) {
        // On phones the banner appears after the visitor scrolls a little (or after 9 s), so it never hides the first buttons.
        var shown = false;
        var show = function () { if (shown) return; shown = true; window.removeEventListener('scroll', onScroll); buildBanner(); };
        var onScroll = function () { if (window.scrollY > 250) show(); };
        window.addEventListener('scroll', onScroll, { passive: true });
        setTimeout(show, 9000);
      } else { buildBanner(); }
    }
    var link = document.getElementById('cookieSettings');
    if (link) link.addEventListener('click', function (e) {
      e.preventDefault();
      clearTimeout(autoTimer);
      if (!banner) buildBanner(true);
      banner.hidden = false;
      relayout();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
