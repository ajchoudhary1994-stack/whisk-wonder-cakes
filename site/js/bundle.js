var fbState = { id: '', t: '' };   /* order id + token from the feedback link */
function rewardApi(action, body) {
  var payload = Object.assign({ action: action }, body || {});
  return fetch('/api/rewards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    .then(function (r) { return r.json().catch(function () { return {}; }); });
}
function makeCode(prefix) {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', buf = new Uint32Array(6), out = '';
  (window.crypto || window.msCrypto).getRandomValues(buf);
  for (var i = 0; i < 6; i++) { out += chars[buf[i] % chars.length]; }
  return prefix + '-' + out;
}
document.addEventListener('DOMContentLoaded', function () {

  /* Preloader */
  var preloader = document.getElementById('preloader');
  window.addEventListener('load', function () {
    setTimeout(function () { preloader.classList.add('hide'); }, 700);
  });
  setTimeout(function () { preloader.classList.add('hide'); }, 2200);

  /* Sticky header + scroll progress */
  var header = document.getElementById('siteHeader');
  var progress = document.getElementById('progressRibbon');
  var backToTop = document.getElementById('backToTop');
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    header.classList.toggle('scrolled', y > 60);
    backToTop.classList.toggle('show', y > 500);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = h > 0 ? (y / h * 100) + '%' : '0%';
  }
  document.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  backToTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* Mobile menu: accessible drawer with focus management & Escape to close */
  var hamburger = document.getElementById('hamburgerBtn');
  var mobileMenu = document.getElementById('mobileMenu');
  var mobileClose = document.getElementById('mobileClose');
  function setMobileMenu(open) {
    mobileMenu.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      var target = mobileClose || mobileMenu.querySelector('a');
      if (target) { target.focus(); }
    } else {
      hamburger.focus();
    }
  }
  hamburger.addEventListener('click', function () {
    setMobileMenu(!mobileMenu.classList.contains('open'));
  });
  if (mobileClose) {
    mobileClose.addEventListener('click', function () { setMobileMenu(false); });
  }
  mobileMenu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      mobileMenu.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      mobileMenu.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    });
  });

  /* Gallery category filter tabs (touch & keyboard accessible) */
  var galTabs = document.querySelectorAll('.gallery-tab');
  var galItems = document.querySelectorAll('#galleryGrid .gallery-item');
  var galStatus = document.getElementById('galleryStatus');
  function applyGalleryFilter(cat) {
    var shown = 0;
    galTabs.forEach(function (tab) {
      var active = tab.getAttribute('data-filter') === cat;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
    galItems.forEach(function (item) {
      var cats = (item.getAttribute('data-cats') || 'all').split(/\s+/);
      var match = cat === 'all' || cats.indexOf(cat) !== -1;
      item.hidden = !match;
      item.classList.toggle('is-filtered-out', !match);
      if (match) {
        shown++;
        item.classList.add('in-view');
      }
    });
    if (galStatus) {
      var label = cat === 'all' ? 'all categories' : cat.replace(/-/g, ' ');
      galStatus.textContent = 'Showing ' + shown + ' cake' + (shown === 1 ? '' : 's') + ' in ' + label + '.';
    }
  }
  if (galTabs.length && galItems.length) {
    var tabList = Array.prototype.slice.call(galTabs);
    tabList.forEach(function (tab, idx) {
      tab.addEventListener('click', function () {
        applyGalleryFilter(tab.getAttribute('data-filter') || 'all');
      });
      tab.addEventListener('keydown', function (e) {
        var next = -1;
        if (e.key === 'ArrowRight') { next = (idx + 1) % tabList.length; }
        else if (e.key === 'ArrowLeft') { next = (idx - 1 + tabList.length) % tabList.length; }
        else if (e.key === 'Home') { next = 0; }
        else if (e.key === 'End') { next = tabList.length - 1; }
        if (next !== -1) {
          e.preventDefault();
          tabList[next].focus();
          applyGalleryFilter(tabList[next].getAttribute('data-filter') || 'all');
        }
      });
    });
  }

  /* Reveal on scroll */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in-view'); });
  }

  /* FAQ accordion */
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var q = item.querySelector('.faq-q');
    var a = item.querySelector('.faq-a');
    if (item.classList.contains('open')) { a.style.maxHeight = a.scrollHeight + 'px'; }
    q.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(function (other) {
        other.classList.remove('open');
        other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-a').style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('open');
        q.setAttribute('aria-expanded', 'true');
        a.style.maxHeight = a.scrollHeight + 'px';
      }
    });
  });

  if (document.getElementById('reviewsTrack')) {
  /* Reviews slider */
  var track = document.getElementById('reviewsTrack');
  var cards = track.querySelectorAll('.review-card');
  var dotsWrap = document.getElementById('revDots');
  var idx = 0;
  cards.forEach(function (_, i) {
    var d = document.createElement('button');
    if (i === 0) d.classList.add('active');
    d.setAttribute('aria-label', 'Go to review ' + (i + 1));
    d.addEventListener('click', function () { goTo(i); });
    dotsWrap.appendChild(d);
  });
  function goTo(i) {
    idx = (i + cards.length) % cards.length;
    track.style.transform = 'translateX(-' + (idx * 100) + '%)';
    dotsWrap.querySelectorAll('button').forEach(function (d, di) { d.classList.toggle('active', di === idx); });
  }
  document.getElementById('revPrev').addEventListener('click', function () { goTo(idx - 1); });
  document.getElementById('revNext').addEventListener('click', function () { goTo(idx + 1); });
  var autoplay = setInterval(function () { goTo(idx + 1); }, 6000);
  track.closest('.reviews-wrap').addEventListener('mouseenter', function () { clearInterval(autoplay); });

  }

  /* Gallery: cake details lightbox */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  var lbOrder = document.getElementById('lbOrder');
  var lastFocus = null;
  function lockScroll(on) { document.body.style.overflow = on ? 'hidden' : ''; }
  function openLightbox(item) {
    var name = item.getAttribute('data-name') || '';
    var img = item.querySelector('img');
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt;
    document.getElementById('lbTag').textContent = item.getAttribute('data-tag') || '';
    document.getElementById('lbTitle').textContent = name;
    document.getElementById('lbDesc').textContent = item.getAttribute('data-desc') || '';
    document.getElementById('lbFlavour').textContent = item.getAttribute('data-flavour') || '';
    document.getElementById('lbBest').textContent = item.getAttribute('data-best') || '';
    document.getElementById('lbFinish').textContent = item.getAttribute('data-finish') || '';
    var msg = "Hi Whisk & Wonder, I'd like to order a " + name + ".";
    lbOrder.setAttribute('data-msg', msg);
    lbOrder.href = 'https://wa.me/919459755408?text=' + encodeURIComponent(msg);
    lastFocus = item;
    lightbox.classList.add('open');
    lockScroll(true);
    lightbox.querySelector('.lb-card').scrollTop = 0;
    document.getElementById('lightboxClose').focus();
  }
  function closeLightbox() {
    lightbox.classList.remove('open');
    lightboxImg.src = '';
    lockScroll(false);
    if (lastFocus) { lastFocus.focus(); }
  }
  document.querySelectorAll('.gallery-item').forEach(function (item) {
    item.addEventListener('click', function () { openLightbox(item); });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(item); }
    });
  });
  document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });

  /* Contact chooser: shows both numbers together */
  var sheet = document.getElementById('contactSheet');
  var NUM_A = '919459755408', NUM_B = '918219938169';
  var ICO_CALL = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 5c0 8 7 15 15 15l3-4-6-3-2 2c-2-1-4-3-5-5l2-2-3-6-4 3Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  var ICO_WAP = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 20l1.4-4.2A8 8 0 1 1 9 18.5L4 20Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  function openSheet(type, msg) {
    var isWa = type === 'wa';
    var text = msg || "Hi Whisk & Wonder, I'd like to order a cake";
    document.getElementById('sheetTitle').textContent = isWa ? 'Chat on WhatsApp' : 'Call Us';
    var a = document.getElementById('sheetPrimary'), b = document.getElementById('sheetAlt');
    if (isWa) {
      a.href = 'https://wa.me/' + NUM_A + '?text=' + encodeURIComponent(text);
      b.href = 'https://wa.me/' + NUM_B + '?text=' + encodeURIComponent(text);
      a.target = b.target = '_blank'; a.rel = b.rel = 'noopener';
    } else {
      a.href = 'tel:+' + NUM_A; b.href = 'tel:+' + NUM_B;
      a.removeAttribute('target'); b.removeAttribute('target');
    }
    a.querySelector('.s-ico').innerHTML = b.querySelector('.s-ico').innerHTML = isWa ? ICO_WAP : ICO_CALL;
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    lockScroll(true);
  }
  function closeSheet() {
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
    if (!lightbox.classList.contains('open')) { lockScroll(false); }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('.js-contact');
    if (t) { e.preventDefault(); openSheet(t.getAttribute('data-contact'), t.getAttribute('data-msg')); return; }
    if (e.target.closest('[data-close]') && sheet.contains(e.target)) { closeSheet(); }
  });
  sheet.querySelectorAll('.sheet-link').forEach(function (l) { l.addEventListener('click', function () { setTimeout(closeSheet, 150); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') { return; }
    if (sheet.classList.contains('open')) { closeSheet(); }
    else if (lightbox.classList.contains('open')) { closeLightbox(); }
    else if (mobileMenu.classList.contains('open')) { setMobileMenu(false); }
  });

  if (document.getElementById('reviewsTrack')) {
  /* Reviews: swipe on touch screens */
  (function () {
    var wrap = track.closest('.reviews-wrap'), sx = null;
    wrap.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    wrap.addEventListener('touchend', function (e) {
      if (sx === null) { return; }
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 45) { clearInterval(autoplay); goTo(idx + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
  })();

  }

  /* Celebration & Feedback form */
  var celebForm = document.getElementById('celebForm');
  if (celebForm) {
    var celebOccasionSelect = document.getElementById('celebOccasion');
    var celebSuccess = document.getElementById('celebSuccess');
    var celebError = document.getElementById('celebError');
    var celebCodeEl = document.getElementById('celebCode');
    var rewardCodeField = document.getElementById('rewardCode');
    var celebOtherWrap = document.getElementById('celebOtherWrap');
    var celebOtherInput = document.getElementById('celebOtherOccasion');

    /* Show the "Other occasion" box only when "Other" is picked */
    function syncOtherOccasion() {
      var isOther = celebOccasionSelect.value === 'Other';
      celebOtherWrap.hidden = !isOther;
      celebOtherInput.disabled = !isOther;
      celebOtherInput.required = isOther;
      if (!isOther) { celebOtherInput.value = ''; }
    }
    celebOccasionSelect.addEventListener('change', syncOtherOccasion);
    syncOtherOccasion();

    /* Show the "Other relation" box only when "Other" is picked */
    var celebRelationSelect = document.getElementById('celebRelation');
    var celebOtherRelationWrap = document.getElementById('celebOtherRelationWrap');
    var celebOtherRelationInput = document.getElementById('celebOtherRelation');
    function syncOtherRelation() {
      var isOther = celebRelationSelect.value === 'Other';
      celebOtherRelationWrap.hidden = !isOther;
      celebOtherRelationInput.disabled = !isOther;
      celebOtherRelationInput.required = isOther;
      if (!isOther) { celebOtherRelationInput.value = ''; }
    }
    celebRelationSelect.addEventListener('change', syncOtherRelation);
    syncOtherRelation();

    /* Feedback opens only from the link sent after the order is confirmed */
    var celebLocked = document.getElementById('celebLocked');
    var fbParams = new URLSearchParams(window.location.search);
    var fbId = fbParams.get('feedback'), fbT = fbParams.get('t');
    if (fbId && fbT) {
      rewardApi('feedbackInfo', { orderId: fbId, token: fbT }).then(function (j) {
        if (j && j.ok && j.done) {
          celebLocked.innerHTML = '';
          var p = document.createElement('p'); p.style.margin = '0';
          p.textContent = 'Thank you, your feedback is already saved. Your reward code is ' + j.code + ' (₹30 to ₹100 OFF (by cake weight) on any future order).';
          celebLocked.appendChild(p);
          var gr = document.createElement('a'); gr.className = 'btn btn-gold'; gr.style.marginTop = '1rem';
          gr.href = 'https://g.page/r/CZ0mtWwT_jKaEBM/review'; gr.target = '_blank'; gr.rel = 'noopener'; gr.textContent = 'Review us on Google';
          celebLocked.appendChild(gr);
        } else if (j && j.ok) {
          fbState = { id: fbId, t: fbT };
          if (j.name) { document.getElementById('celebName').value = j.name; }
          celebLocked.hidden = true;
          celebForm.classList.remove('is-hidden-init'); celebForm.style.display = '';
        } else {
          celebLocked.querySelector('p').textContent = (j && j.message) || 'This feedback link is not valid.';
        }
      }).catch(function () {
        celebLocked.querySelector('p').textContent = 'Could not open the feedback form right now. Please try again in a minute.';
      });
    }

    function encodeFormData(data) {
      return Object.keys(data).map(function (key) {
        return encodeURIComponent(key) + '=' + encodeURIComponent(data[key]);
      }).join('&');
    }

    var OWNER_WHATSAPP = '919459755408';

    function buildWhatsAppLink(fields, code) {
      var lines = [
        '🎂 *New Celebration Feedback - Whisk & Wonder Cakes*',
        '',
        '👤 Name: ' + fields.name,
        '📱 Phone: ' + fields.phone,
        '🎉 Occasion: ' + fields.occasion,
        '📅 Celebration Date: ' + fields.date,
        '🎁 Cake For: ' + fields.recipient + ' (' + fields.relation + ')',
        '⭐ Rating: ' + fields.rating + '/5',
        '💬 Feedback: ' + fields.feedback,
        '🏷️ Reward Code: ' + code
      ];
      return 'https://wa.me/' + OWNER_WHATSAPP + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    celebForm.addEventListener('submit', function (e) {
      e.preventDefault();
      celebError.classList.remove('show');

      var starChecked = celebForm.querySelector('input[name="Rating"]:checked');
      if (!starChecked) {
        celebError.textContent = 'Please select a star rating before submitting.';
        celebError.classList.add('show');
        return;
      }

      var occasion = celebOccasionSelect.value;
      var otherOccasion = celebOtherInput.value.trim();
      if (occasion === 'Other' && !otherOccasion) {
        celebError.textContent = 'Please tell us the occasion in the box that appeared under "This Cake Was For".';
        celebError.classList.add('show');
        celebOtherInput.focus();
        return;
      }
      var relation = celebRelationSelect.value;
      var otherRelation = celebOtherRelationInput.value.trim();
      if (relation === 'Other' && !otherRelation) {
        celebError.textContent = 'Please tell us the exact relation in the box that appeared under "Their Relation To You".';
        celebError.classList.add('show');
        celebOtherRelationInput.focus();
        return;
      }
      var relationLabel = relation === 'Other' ? 'Other - ' + otherRelation : relation;
      var occasionLabel = occasion === 'Other' ? 'Other - ' + otherOccasion : occasion;
      var occasionDisplay = occasion === 'Other' ? otherOccasion : occasion;

      var fields = {
        name: document.getElementById('celebName').value,
        phone: document.getElementById('celebPhone').value,
        occasion: occasionLabel,
        date: document.getElementById('celebDate').value,
        recipient: document.getElementById('celebRecipient').value,
        relation: relationLabel,
        rating: starChecked.value,
        feedback: document.getElementById('celebMessage').value
      };

      var submitBtn = celebForm.querySelector('.celeb-submit');
      submitBtn.disabled = true;

      /* Open a blank tab right now, on the tap, so mobile browsers do not block it.
         It is sent to WhatsApp once the server has issued the code. */
      var waWin = window.open('', '_blank');
      /* Best effort: also open the Google review page. WhatsApp is opened first because it matters most,
         so a browser that allows only one new tab still gives us the WhatsApp message. If this one is blocked,
         the Google buttons on the page are still there. */
      var gBtn = document.getElementById('celebGoogle');
      var gWin = (gBtn && gBtn.href) ? window.open(gBtn.href, '_blank') : null;
      if (gWin) { try { gWin.opener = null; } catch (e1) { /* fine */ } }

      rewardApi('feedbackSubmit', { orderId: fbState.id, token: fbState.t, rating: starChecked.value, feedback: fields.feedback, occasion: occasionLabel, date: fields.date, recipient: fields.recipient, relation: relationLabel }).then(function (j) {
        if (!j || !j.code) { throw new Error((j && j.message) || 'Something went wrong. Please try again, or message us directly on WhatsApp.'); }
        var code = j.code;
        rewardCodeField.value = code;

        var link = buildWhatsAppLink(fields, code);
        if (waWin) { waWin.location.href = link; } else { window.open(link, '_blank'); }

        var formData = new FormData(celebForm);
        var payload = {};
        formData.forEach(function (value, key) { payload[key] = value; });

        /* The feedback is already saved on the server (and emailed to the owner) by feedbackSubmit above. */
        return Promise.resolve().then(function () {
          celebCodeEl.textContent = code;
          var grt = document.getElementById('celebReviewText');
          if (gWin && grt) { grt.textContent = 'Your Google review page is open in another tab. It is optional and has no link to your reward code.'; }
          celebForm.classList.add('hide');
          celebSuccess.classList.add('show');
        });
      }).catch(function (err) {
        if (waWin) { waWin.close(); }
        if (gWin) { gWin.close(); }
        submitBtn.disabled = false;
        celebError.textContent = (err && err.message) || 'Something went wrong. Please try again, or message us directly on WhatsApp.';
        celebError.classList.add('show');
      });
    });
  }

  /* Location map: Map / Satellite toggle */
  var mapFrame = document.getElementById('mapFrame');
  if (mapFrame) {
    var mapBtns = document.querySelectorAll('.map-btn');
    mapBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var view = btn.getAttribute('data-view');
        mapFrame.src = view === 'satellite' ? mapFrame.getAttribute('data-sat-src') : mapFrame.getAttribute('data-map-src');
        mapBtns.forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });
  }

});
;
// Extras: sale-pings toast, "Us vs Others" reveal, and the order-success animation.
// Loaded before site-2.js. No libraries. Only transform and opacity are animated.
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- 1. Sale pings toast ---------- */
  var toastEl = document.getElementById('pingToast');
  var showSamples = toastEl && toastEl.getAttribute('data-show-samples') === 'true';
  var GAP_MIN = 6000, GAP_MAX = 9000, STAY = 4000, OUT = 350;
  var closed = false;
  try { closed = sessionStorage.getItem('ww-pings-closed') === '1'; } catch (e) { closed = false; }

  function timeAgo(iso) {
    var mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
    if (mins < 1) return 'just now';
    if (mins < 60) return mins + ' min ago';
    var h = Math.round(mins / 60);
    if (h < 24) return h + (h === 1 ? ' hour' : ' hours') + ' ago';
    var d = Math.round(h / 24);
    return d + (d === 1 ? ' day' : ' days') + ' ago';
  }

  function startPings(entries) {
    var textEl = document.getElementById('pingText');
    var closeBtn = document.getElementById('pingClose');
    var timer = null, last = -1, stopped = false;

    function schedule(delay) {
      if (stopped) return;
      clearTimeout(timer);
      timer = setTimeout(show, delay);
    }
    function show() {
      if (stopped) return;
      if (document.hidden) { schedule(2000); return; }   // do not stack toasts in a background tab
      var i = Math.floor(Math.random() * entries.length);
      if (entries.length > 1 && i === last) i = (i + 1) % entries.length;
      last = i;
      var e = entries[i];
      textEl.textContent = '';
      var strong = document.createElement('strong');
      strong.textContent = e.name + ' from ' + e.city;
      textEl.appendChild(strong);
      textEl.appendChild(document.createTextNode(' just bought ' + e.product + ' '));
      var small = document.createElement('small');
      small.textContent = timeAgo(e.at);
      textEl.appendChild(small);

      toastEl.hidden = false;
      requestAnimationFrame(function () { requestAnimationFrame(function () { toastEl.classList.add('is-in'); }); });
      timer = setTimeout(hide, STAY);
    }
    function hide() {
      toastEl.classList.remove('is-in');
      timer = setTimeout(function () {
        toastEl.hidden = true;
        schedule(GAP_MIN + Math.random() * (GAP_MAX - GAP_MIN) - STAY - OUT);
      }, OUT);
    }
    closeBtn.addEventListener('click', function () {
      stopped = true;
      clearTimeout(timer);
      toastEl.classList.remove('is-in');
      toastEl.hidden = true;
      try { sessionStorage.setItem('ww-pings-closed', '1'); } catch (err) { /* private mode: still hidden for this page */ }
    });
    schedule(4000 + Math.random() * 2000);   // first toast a few seconds after the page settles
  }

  if (toastEl && !closed) {
    fetch('data/sale-pings.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (all) {
        var entries = (Array.isArray(all) ? all : []).filter(function (e) {
          return e && e.name && e.city && e.product && e.at && (showSamples || e.sample !== true);
        });
        if (entries.length) { startPings(entries); }
      })
      .catch(function () { /* no data file: no toast, page unaffected */ });
  }

  /* ---------- 2. Us vs Others: rows reveal one by one ---------- */
  var table = document.getElementById('cmpTable');
  function revealRows() {
    var rows = table.querySelectorAll('tbody tr');
    rows.forEach(function (row, i) {
      setTimeout(function () {
        row.classList.add('is-in');
        var marks = row.querySelectorAll('.mk');
        marks.forEach(function (m) { m.classList.add(m.classList.contains('yes') ? 'pop' : 'shake'); });
      }, reduce ? 0 : i * 180);
    });
  }
  if (table) {
    if (!('IntersectionObserver' in window) || reduce) {
      table.querySelectorAll('tbody tr').forEach(function (r) { r.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries, obs) {
        if (entries[0].isIntersecting) { revealRows(); obs.disconnect(); }
      }, { threshold: 0.25 });
      io.observe(table);
    }
  }

  /* ---------- 3. Order success: spinner -> check -> confetti ---------- */
  var confettiCanvas = null;
  function confetti(originEl) {
    if (reduce) return;
    var r = originEl.getBoundingClientRect();
    if (!confettiCanvas) {
      confettiCanvas = document.createElement('canvas');
      confettiCanvas.className = 'fx-confetti';
      confettiCanvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(confettiCanvas);
    }
    var c = confettiCanvas, dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr;
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var colors = ['#D4AF37', '#ECD48C', '#4B2E2B', '#E7AFC3', '#F7D6DF', '#FFFDF8'];
    var ox = r.left + r.width / 2, oy = r.top + r.height / 2;
    var parts = [];
    for (var i = 0; i < 80; i++) {
      parts.push({
        x: ox, y: oy,
        vx: (Math.random() - 0.5) * 9, vy: -(Math.random() * 9 + 4),
        w: 5 + Math.random() * 5, h: 3 + Math.random() * 4,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3,
        col: colors[i % colors.length]
      });
    }
    var start = performance.now(), DUR = 1200;
    (function frame(now) {
      var t = now - start;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      var alpha = t > DUR - 300 ? Math.max(0, (DUR - t) / 300) : 1;
      ctx.globalAlpha = alpha;
      parts.forEach(function (p) {
        p.vy += 0.32; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (t < DUR) { requestAnimationFrame(frame); }
      else { ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); c.remove(); confettiCanvas = null; }
    })(start);
  }

  window.WWFx = {
    spin: function (btn) {
      btn.dataset.label = btn.textContent;
      btn.classList.add('fx-loading');
      btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = '<span class="fx-ring" aria-hidden="true"></span><span class="sr-only">Placing your order</span>';
    },
    reset: function (btn) {
      btn.classList.remove('fx-loading', 'fx-ok');
      btn.removeAttribute('aria-busy');
      if (btn.dataset.label) { btn.textContent = btn.dataset.label; }
      var m = btn.parentNode && btn.parentNode.querySelector('.fx-msg');
      if (m) { m.remove(); }
    },
    success: function (btn, message, done) {
      btn.classList.remove('fx-loading');
      btn.classList.add('fx-ok');
      btn.removeAttribute('aria-busy');
      btn.innerHTML = '<svg class="fx-check" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span class="sr-only">Order placed</span>';
      var msg = document.createElement('p');
      msg.className = 'fx-msg';
      msg.setAttribute('role', 'status');
      msg.textContent = message;
      btn.insertAdjacentElement('afterend', msg);
      confetti(btn);
      setTimeout(done, reduce ? 300 : 1400);
    }
  };
})();
;
/* ===== Whisk & Wonder: shop + party store + bundles + cart + checkout + payments + delivery check ===== */
(function () {
  'use strict';
  var OWNER_WA = '919459755408';       /* primary WhatsApp */
  var ALT_WA = '918219938169';         /* alternate WhatsApp */
  var EXTRAS_NOTE = 'Payment is taken for cakes only. Bundles and party supplies are added to your order with no payment now. We confirm them on WhatsApp and deliver them together with your cake.';
  var UPI_ID = '8219938169@axl';   /* PUBLIC: anyone can read this in view-source. Use a business UPI ID, not a personal number. Blank = hide UPI option */
  var UPI_NAME = 'Whisk & Wonder Cakes';
  var STORE_KEY = 'wnw_cart_v2';
  var KITCHEN = { lat: 32.083754, lon: 76.498323 };   /* Our kitchen, Arla */
  var RADIUS_KM = 10;

  /* Fallback menu. On the live site /catalog.json is loaded and overrides this. */
  var CATALOG = {
  "products": [
    {
      "id": "black-forest",
      "kind": "cake",
      "name": "Black Forest",
      "tag": "Timeless Classic",
      "perLb": 525,
      "badge": "Chef's Special",
      "shortDesc": "Moist eggless cocoa sponge layered with airy fresh whipped cream, juicy dark cherries, and generous couverture chocolate shavings.",
      "flavourProfile": "Rich cocoa sponge, lightly sweetened fresh cream & tangy dark cherries",
      "occasions": "Birthdays, family dinners & timeless celebrations",
      "servings": "1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18",
      "details": [
        "Sponge & cream: Feather-light dark cocoa sponge layered with fresh whipped cream and juicy dark cherries",
        "Finish: Hand-curled chocolate shavings, piped cream rosettes and glossy cherries",
        "Ideal for: Birthdays, family get-togethers and chocolate-cherry lovers",
        "Serving guide: 1 lb (4–6 guests), 2 lb (8–12 guests), 3 lb (14–18 guests)"
      ],
      "sizes": {
        "1 lb (500 g)": 525,
        "2 lb (1 kg)": 1050,
        "3 lb (1.5 kg)": 1575
      }
    },
    {
      "id": "pineapple",
      "kind": "cake",
      "name": "Pineapple",
      "tag": "Fruity Favourite",
      "perLb": 375,
      "shortDesc": "Pillow-soft vanilla sponge soaked in bright pineapple syrup, layered with whipped cream and golden fruit tidbits.",
      "flavourProfile": "Light vanilla sponge, tropical pineapple chunks & cloud-soft cream",
      "occasions": "Family birthdays, festive lunches & daytime gatherings",
      "servings": "1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18",
      "details": [
        "Sponge & cream: Tender eggless vanilla sponge layered with chilled whipped cream and juicy pineapple pieces",
        "Finish: Golden pineapple slices, glazed cherries and textured ivory cream sides",
        "Ideal for: Family birthdays, elders' celebrations and warm afternoon parties",
        "Serving guide: 1 lb (4–6 guests), 2 lb (8–12 guests), 3 lb (14–18 guests)"
      ],
      "sizes": {
        "1 lb (500 g)": 375,
        "2 lb (1 kg)": 750,
        "3 lb (1.5 kg)": 1125
      }
    },
    {
      "id": "strawberry",
      "kind": "cake",
      "name": "Strawberry",
      "tag": "Fresh & Fruity",
      "perLb": 425,
      "shortDesc": "Delicate berry-kissed sponge wrapped in silky pink cream, finished with a rosy glaze drip and piped rosettes.",
      "flavourProfile": "Sweet strawberry crush, soft berry cream & glossy pink glaze",
      "occasions": "Kids' birthdays, baby showers & cheerful surprises",
      "servings": "1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18",
      "details": [
        "Sponge & cream: Fluffy eggless sponge layered with light strawberry cream and sweet strawberry crush",
        "Finish: Soft pink glaze drip, hand-piped cream rosettes and fresh strawberry accents",
        "Ideal for: Kids' parties, baby showers and cheerful birthday tables",
        "Serving guide: 1 lb (4–6 guests), 2 lb (8–12 guests), 3 lb (14–18 guests)"
      ],
      "sizes": {
        "1 lb (500 g)": 425,
        "2 lb (1 kg)": 850,
        "3 lb (1.5 kg)": 1275
      }
    },
    {
      "id": "butterscotch",
      "kind": "cake",
      "name": "Butterscotch",
      "tag": "Rich & Indulgent",
      "perLb": 425,
      "shortDesc": "Warm buttery vanilla sponge paired with silky butterscotch cream, a golden caramel drip, and crunchy butterscotch bits.",
      "flavourProfile": "Silky butterscotch cream, buttery vanilla sponge & crunchy butterscotch bits",
      "occasions": "Kids' birthdays, milestone dinners & housewarmings",
      "servings": "1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18",
      "details": [
        "Sponge & cream: Rich eggless vanilla sponge filled with velvety butterscotch cream and crunchy butterscotch bits",
        "Finish: Glossy golden caramel drip with crunchy butterscotch bits around the base",
        "Ideal for: Family celebrations, kids' parties and caramel enthusiasts",
        "Serving guide: 1 lb (4–6 guests), 2 lb (8–12 guests), 3 lb (14–18 guests)"
      ],
      "sizes": {
        "1 lb (500 g)": 425,
        "2 lb (1 kg)": 850,
        "3 lb (1.5 kg)": 1275
      }
    },
    {
      "id": "red-velvet",
      "kind": "cake",
      "name": "Red Velvet",
      "tag": "Signature Layers",
      "perLb": 575,
      "badge": "Customer Favourite",
      "shortDesc": "Plush crimson cocoa-kissed sponge with velvety smooth cream frosting, dressed in fine red velvet crumb and piped swirls.",
      "flavourProfile": "Subtle cocoa crimson sponge & lush, balanced vanilla cream frosting",
      "occasions": "Anniversaries, engagements, date nights & milestone birthdays",
      "servings": "1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18",
      "details": [
        "Sponge & cream: Plush, tender crimson sponge with a delicate cocoa note and smooth cream frosting",
        "Finish: Signature red velvet crumb sides topped with artisanal piped cream swirls",
        "Ideal for: Anniversaries, engagements, Valentine's Day and romantic surprises",
        "Serving guide: 1 lb (4–6 guests), 2 lb (8–12 guests), 3 lb (14–18 guests)"
      ],
      "sizes": {
        "1 lb (500 g)": 575,
        "2 lb (1 kg)": 1150,
        "3 lb (1.5 kg)": 1725
      }
    },
    {
      "id": "vanilla",
      "kind": "cake",
      "name": "Vanilla",
      "tag": "Classic & Elegant",
      "perLb": 375,
      "badge": "Most Demanding",
      "shortDesc": "Our purest, cloud-soft eggless vanilla sponge with silky cream frosting, adorned with hand-piped roses and gold pearls.",
      "flavourProfile": "Classic aromatic vanilla sponge & silky ivory whipped cream",
      "occasions": "Weddings, anniversaries, classic birthdays & custom themes",
      "servings": "1 lb serves 4 to 6 · 2 lb serves 8 to 12 · 3 lb serves 14 to 18",
      "details": [
        "Sponge & cream: Soft, melt-in-mouth eggless vanilla sponge layered with smooth, lightly sweetened cream",
        "Finish: Hand-piped rosettes, blush floral accents and delicate edible gold pearls",
        "Ideal for: Weddings, anniversaries, classic birthdays and custom colour themes",
        "Serving guide: 1 lb (4–6 guests), 2 lb (8–12 guests), 3 lb (14–18 guests)"
      ],
      "sizes": {
        "1 lb (500 g)": 375,
        "2 lb (1 kg)": 750,
        "3 lb (1.5 kg)": 1125
      }
    },
    {
      "id": "metallic-balloons",
      "kind": "party",
      "name": "Metallic Balloons",
      "tag": "Party Store",
      "desc": "Shiny gold, rose-gold and silver foil balloons, rounds, stars and hearts that make every photo pop.",
      "details": [
        "Gold, rose-gold and silver finishes",
        "Rounds, stars and hearts",
        "Great for backdrops and photo corners"
      ],
      "sizes": {
        "Pack of 5": null,
        "Pack of 10": null
      }
    },
    {
      "id": "pastel-balloons",
      "kind": "party",
      "name": "Pastel Balloons",
      "tag": "Party Store",
      "desc": "Soft pink, mint, lavender and cream latex balloons for dreamy, Instagram-ready decor.",
      "details": [
        "Pink, mint, lavender and cream mix",
        "Latex balloons",
        "Perfect for kids' parties and baby showers"
      ],
      "sizes": {
        "Pack of 20": null,
        "Pack of 50": null
      }
    },
    {
      "id": "candles",
      "kind": "party",
      "name": "Candles",
      "tag": "Party Store",
      "desc": "Birthday candles in plain, striped and themed styles to match your cake.",
      "details": [
        "Plain and striped styles",
        "Matches any cake from our menu",
        "Tell us the theme in the order notes"
      ],
      "sizes": {
        "Pack of 12": null,
        "Pack of 24": null
      }
    },
    {
      "id": "banners",
      "kind": "party",
      "name": "Banners & Bunting",
      "tag": "Party Store",
      "desc": "Happy Birthday, Anniversary and theme banners to dress up your wall or cake table.",
      "details": [
        "Happy Birthday, Anniversary and theme banners",
        "Easy to hang, light-weight",
        "Mention the name or theme in the notes"
      ],
      "sizes": {
        "Single banner": null,
        "Banner + bunting": null
      }
    },
    {
      "id": "party-caps",
      "kind": "party",
      "name": "Party Caps & Hats",
      "tag": "Party Store",
      "desc": "Colourful cone caps and hats for kids and grown-ups, because everyone should wear one.",
      "details": [
        "Colourful cone caps",
        "Sizes for kids and adults",
        "Mixed colours unless you ask for a theme"
      ],
      "sizes": {
        "Pack of 6": null,
        "Pack of 12": null
      }
    },
    {
      "id": "poppers",
      "kind": "party",
      "name": "Popper, Confetti & More",
      "tag": "Party Store",
      "desc": "Party poppers, confetti, streamers and sparkle for the big moment.",
      "details": [
        "Party poppers and confetti",
        "Streamers and sparkle extras",
        "Ideal for the cake-cutting moment"
      ],
      "sizes": {
        "Popper + confetti set": null,
        "Party pack": null
      }
    },
    {
      "id": "bundle-birthday",
      "kind": "bundle",
      "name": "Birthday Starter",
      "tag": "Simple & sweet",
      "emoji": "🎂",
      "desc": "Everything for a lovely home birthday, a 1 kg cake with the essentials to set the mood.",
      "details": [
        "1 kg cake of your choice",
        "10 pastel balloons",
        "Candles (pack of 12)",
        "Happy Birthday banner"
      ],
      "opts": [
        "Black Forest",
        "Pineapple",
        "Strawberry",
        "Butterscotch",
        "Red Velvet"
      ],
      "sizes": {
        "Bundle": null
      }
    },
    {
      "id": "bundle-kids",
      "kind": "bundle",
      "name": "Kids Party Pack",
      "tag": "Colourful & fun",
      "emoji": "🎈",
      "badge": "Most popular",
      "desc": "A colourful kids' party in one box, cake, loads of balloons, caps and poppers.",
      "details": [
        "1 kg cake of your choice",
        "20 pastel balloons",
        "6 party caps",
        "Candles (pack of 12)",
        "Popper + confetti set"
      ],
      "opts": [
        "Black Forest",
        "Pineapple",
        "Strawberry",
        "Butterscotch",
        "Red Velvet"
      ],
      "sizes": {
        "Bundle": null
      }
    },
    {
      "id": "bundle-anniversary",
      "kind": "bundle",
      "name": "Glam Anniversary",
      "tag": "Elegant & shiny",
      "emoji": "✨",
      "desc": "A glamorous set-up for anniversaries and date nights, with metallic balloons that glow in photos.",
      "details": [
        "1 kg cake of your choice",
        "5 metallic balloons",
        "Candles (pack of 12)",
        "Anniversary banner"
      ],
      "opts": [
        "Black Forest",
        "Pineapple",
        "Strawberry",
        "Butterscotch",
        "Red Velvet"
      ],
      "sizes": {
        "Bundle": null
      }
    },
    {
      "id": "bundle-grand",
      "kind": "bundle",
      "name": "Grand Celebration",
      "tag": "For big gatherings",
      "emoji": "🎉",
      "desc": "Our biggest bundle for milestone birthdays and family functions, a 2 kg cake and the full decor set.",
      "details": [
        "2 kg cake of your choice",
        "10 metallic + 20 pastel balloons",
        "Banner + bunting",
        "12 party caps",
        "Popper + confetti set",
        "Candles (pack of 24)"
      ],
      "opts": [
        "Black Forest",
        "Pineapple",
        "Strawberry",
        "Butterscotch",
        "Red Velvet"
      ],
      "sizes": {
        "Bundle": null
      }
    }
  ]
};

  /* Cakes are priced per 1 lb and sold by weight. Default selection is the smallest weight. */
  var DEFAULT_SIZE = '1 lb (500 g)';

  /* Weight pill: pounds big, grams small. '2 lb (1 kg)' -> '2 lb' over '1 kg' */
  function sizeHtml(s) {
    var m = /^(.+?)\s*\((.+)\)$/.exec(s);
    return m ? '<span class="sz-main">' + esc(m[1]) + '</span><span class="sz-sub">' + esc(m[2]) + '</span>'
             : '<span class="sz-main">' + esc(s) + '</span>';
  }

  /* Details for things that are not priced products */
  var INFO = {
    celebration: { art: '🎂', name: 'Celebration Cakes', tag: 'Celebrate', cta: 'shop',
      desc: 'Birthdays, promotions, farewells and every small win deserve a cake baked just for the moment.',
      details: ['Baked fresh only after you order', '100% eggless, premium ingredients', 'Any flavour from our menu', 'Name or message on the cake on request'] },
    anniversary: { art: '💞', name: 'Anniversary Cakes', tag: 'Cherish', cta: 'shop',
      desc: 'Elegant cakes for couples and families, soft cream, rosettes and a finish that looks as good as it tastes.',
      details: ['Rosette, floral and drip finishes', 'Names and messages piped on request', 'Pairs well with metallic balloons from our Party Store'] },
    wedding: { art: '💍', name: 'Wedding Cakes', tag: 'Forever', cta: 'wa',
      desc: 'Wedding and engagement cakes are made to order. Share the date, number of guests and your design idea on WhatsApp and we will confirm what is possible and the price.',
      details: ['Designed from your reference photo', 'Weight depends on number of guests', 'Please book as early as you can'] },
    kids: { art: '🧸', name: 'Kids Theme Cakes', tag: 'Delight', cta: 'shop',
      desc: 'Cartoon, colour or character themes for your little one’s big day, made fresh and fun.',
      details: ['Theme and colours of your choice', 'Share a reference photo on WhatsApp', 'Add caps, balloons and poppers from the Party Store'] },
    custom: { art: '🎨', name: 'Custom Design Cakes', tag: 'Made for you', cta: 'wa',
      desc: 'Have a design in mind? Share a reference photo or theme and we will recreate it in fondant, buttercream or a semi-naked finish.',
      details: ['Send a reference image on WhatsApp', 'Fondant, buttercream or semi-naked finish', 'Price depends on design and weight, confirmed before you pay'] },
    'foil-balloons': { art: '🔢', name: 'Foil Number & Letter Balloons', tag: 'Available on request', cta: 'wa',
      desc: 'Big foil numbers and letters to spell out an age, a name or a message.',
      details: ['Numbers and letters on request', 'Gold, rose-gold and silver colours', 'Tell us the name or age and we confirm availability and price'] },
    'cake-toppers': { art: '🎂', name: 'Cake Toppers', tag: 'Available on request', cta: 'wa',
      desc: 'Toppers for the top of your cake, Happy Birthday, Anniversary, names and themes.',
      details: ['Message and theme toppers', 'Matches the cake design you order', 'Availability and price confirmed on WhatsApp'] },
    streamers: { art: '🎀', name: 'Streamers & Curtains', tag: 'Available on request', cta: 'wa',
      desc: 'Foil curtains and streamers for a shimmering photo backdrop.',
      details: ['Foil fringe curtains and paper streamers', 'Colours to match your theme', 'Availability and price confirmed on WhatsApp'] },
    sparklers: { art: '🎇', name: 'Sparkler Candles', tag: 'Available on request', cta: 'wa',
      desc: 'Sparkling candles that light up the cake-cutting moment.',
      details: ['Fountain and stick styles on request', 'Please use with adult supervision', 'Availability and price confirmed on WhatsApp'] },
    sashes: { art: '👑', name: 'Sashes & Crowns', tag: 'Available on request', cta: 'wa',
      desc: 'Birthday boy or girl sashes and crowns to make the celebrant feel like royalty.',
      details: ['Sashes and crowns for kids and adults', 'Colour and message on request', 'Availability and price confirmed on WhatsApp'] },
    'photo-props': { art: '📸', name: 'Photo Props', tag: 'Available on request', cta: 'wa',
      desc: 'Fun props and signs for photo-booth moments with family and friends.',
      details: ['Masks, signs and speech bubbles', 'Light-weight and easy to hold', 'Availability and price confirmed on WhatsApp'] },
    'fairy-lights': { art: '✨', name: 'Fairy Lights', tag: 'Available on request', cta: 'wa',
      desc: 'Warm fairy lights that make any corner or backdrop feel magical in the evening.',
      details: ['Warm-white string lights', 'Great for backdrops and cake tables', 'Availability and price confirmed on WhatsApp'] },
    tableware: { art: '🍽️', name: 'Plates, Cups & Napkins', tag: 'Available on request', cta: 'wa',
      desc: 'Disposable party plates, cups and napkins so serving is quick and clean-up is easy.',
      details: ['Plain and themed designs', 'Quantity as per your guest count', 'Availability and price confirmed on WhatsApp'] },
    'theme-kits': { art: '🎁', name: 'Theme Decor Kits', tag: 'Available on request', cta: 'wa',
      desc: 'Matching decor sets built around one theme, so everything on the table looks like it belongs together.',
      details: ['Tell us the theme and budget', 'We put the kit together for you', 'Price confirmed on WhatsApp'] }
  };
  var CAT_KEYS = { 'Celebration Cakes': 'celebration', 'Anniversary Cakes': 'anniversary', 'Wedding Cakes': 'wedding', 'Kids Theme Cakes': 'kids' };

  var $ = function (id) { return document.getElementById(id); };
  var cart = [];
  var picked = {};
  var infoP = null, infoSel = {};

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rupee(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
  function kindOf(p) { return p.kind || 'cake'; }
  function byKind(k) { return CATALOG.products.filter(function (p) { return kindOf(p) === k; }); }
  function findProduct(id) { return CATALOG.products.filter(function (p) { return p.id === id; })[0]; }
  /* Cakes are sold by weight: price per 1 lb x pounds. The + button lets customers go above 3 lb (up to 10 lb). */
  var MAX_LB = 10;
  var extraLb = {};   /* per cake id: heaviest weight shown in the picker. Starts at 3 lb. */
  function lbKey(n) { return n + ' lb (' + (n === 1 ? '500 g' : (n / 2) + ' kg') + ')'; }
  function lbOf(key) { var m = /^(\d+) lb \(/.exec(key || ''); return m ? parseInt(m[1], 10) : 0; }
  function isCake(p) { return !!(p && p.perLb > 0); }
  function cakeMax(id) { return Math.min(MAX_LB, Math.max(3, extraLb[id] || 3)); }
  function cakeWeightKeys(p) { var out = []; for (var i = 1; i <= cakeMax(p.id); i++) { out.push(lbKey(i)); } return out; }
  function sizeValue(p, key) {
    if (!p) { return 0; }
    if (isCake(p)) { var n = lbOf(key); return (n > 0 && n <= MAX_LB && lbKey(n) === key) ? p.perLb * n : 0; }
    return p.sizes[key] || 0;
  }
  function priceOf(l) { return sizeValue(findProduct(l.id), l.size); }
  function minPrice(p) { var v = Object.keys(p.sizes).map(function (k) { return p.sizes[k]; }).filter(function (n) { return n > 0; }); return v.length ? Math.min.apply(null, v) : 0; }
  function showsPrice(p) { return p.showPrice !== false; }
  function isQuote(l) { return priceOf(l) <= 0; }
  function hasQuote() { return cart.some(isQuote); }
  function imgFor(name) {
    var im = document.querySelector('.gallery-item[data-name="' + name + '"] img');
    if (im) return im.src;
    // cake without its own gallery photo: use the matching cake-collection photo
    var cards = document.querySelectorAll('.cat-card');
    for (var i = 0; i < cards.length; i++) {
      var h = cards[i].querySelector('h3'), ci = cards[i].querySelector('img');
      if (h && ci && h.textContent.trim() === name) return ci.src;
    }
    return '';
  }
  function partyArtEl(id) { return document.querySelector('.party-card[data-pid="' + id + '"] .party-art'); }
  function lineLabel(l) {
    var p = findProduct(l.id);
    return p.name + (l.size !== 'Bundle' ? ' (' + l.size + ')' : '') + (l.opt ? ' – ' + l.opt + ' cake' : '');
  }
  function thumb(p) {
    var k = kindOf(p);
    if (k === 'cake') { return '<div class="cart-thumb"><img src="' + imgFor(p.name) + '" alt=""></div>'; }
    if (k === 'party') { var a = partyArtEl(p.id), sv = a && a.querySelector('svg'); return '<div class="cart-thumb">' + (sv ? sv.outerHTML : '🎈') + '</div>'; }
    return '<div class="cart-thumb">' + esc(p.emoji || '🎁') + '</div>';
  }

  function load() { try { cart = JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch (e) { cart = []; } }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(cart)); } catch (e) {} }
  function clean() { cart = cart.filter(function (l) { var p = findProduct(l.id); return p && (isCake(p) ? sizeValue(p, l.size) > 0 : Object.prototype.hasOwnProperty.call(p.sizes, l.size)) && l.qty > 0; }); }
  function total() { return cart.reduce(function (s, l) { return s + priceOf(l) * l.qty; }, 0); }
  function count() { return cart.reduce(function (s, l) { return s + l.qty; }, 0); }

  var toastT;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 2400); }

  /* ---------- cake shop grid ---------- */
  /* The + button: adds 1 lb to the weight picker. Stops at MAX_LB. */
  function plusHtml(p) {
    if (cakeMax(p.id) >= MAX_LB) {
      return '<button type="button" class="size-plus" data-act="more" disabled title="Maximum 10 lb. For bigger cakes, message us on WhatsApp.">+</button>';
    }
    return '<button type="button" class="size-plus" data-act="more" aria-label="Add 1 lb" title="Add 1 lb">+</button>';
  }

  function renderShop() {
    var grid = $('shopGrid'); if (!grid) return;
    grid.innerHTML = byKind('cake').map(function (p) {
      var sizes = cakeWeightKeys(p);
      if (!picked[p.id] || sizes.indexOf(picked[p.id]) < 0) picked[p.id] = DEFAULT_SIZE;
      var descHtml = p.shortDesc ? '<p class="shop-desc">' + esc(p.shortDesc) + '</p>' : '';
      var metaHtml = (p.occasions || p.servings)
        ? '<div class="shop-meta">' +
            (p.occasions ? '<span class="shop-meta-line"><strong>Ideal for:</strong> ' + esc(p.occasions) + '</span>' : '') +
            (p.servings ? '<span class="shop-meta-line"><strong>Serves:</strong> ' + esc(p.servings) + '</span>' : '') +
          '</div>'
        : '';
      return '<article class="shop-card" data-id="' + esc(p.id) + '">' +
        '<div class="shop-img"><img width="780" height="585" decoding="async" src="' + imgFor(p.name) + '" alt="' + esc(p.name) + ' eggless cake" loading="lazy">' + (p.badge ? '<span class="ribbon">' + esc(p.badge) + '</span>' : '') + '</div>' +
        '<div class="shop-body"><div class="shop-top"><span class="tag">' + esc(p.tag || '') + '</span><button type="button" class="shop-info-btn" data-act="info" aria-label="View tasting notes for ' + esc(p.name) + '">Tasting notes</button></div><h3>' + esc(p.name) + '</h3>' +
        descHtml + metaHtml +
        '<div class="size-row">' + sizes.map(function (s) { return '<button type="button" class="size-pill' + (s === picked[p.id] ? ' active' : '') + '" data-size="' + esc(s) + '" aria-pressed="' + (s === picked[p.id] ? 'true' : 'false') + '">' + sizeHtml(s) + '</button>'; }).join('') + plusHtml(p) + '</div>' +
        '<div class="shop-foot"><span class="shop-price-wrap"><span class="shop-price">' + rupee(sizeValue(p, picked[p.id])) + '</span><small class="per-lb">' + rupee(p.perLb || 0) + ' per 1 lb</small></span><button type="button" class="btn btn-gold add-btn">Add to Cart</button></div></div></article>';
    }).join('');
  }

  /* ---------- party store prices ---------- */
  function renderParty() {
    document.querySelectorAll('.party-card[data-pid]').forEach(function (c) {
      var p = findProduct(c.getAttribute('data-pid')); if (!p) return;
      var el = c.querySelector('.party-from'); if (el) { var m = minPrice(p); el.textContent = (m && showsPrice(p)) ? 'From ' + rupee(m) : ''; }
    });
  }

  /* ---------- bundles ---------- */
  function renderBundles() {
    var g = $('bundleGrid'); if (!g) return;
    g.innerHTML = byKind('bundle').map(function (p) {
      return '<article class="bundle-card" data-id="' + esc(p.id) + '" role="button" tabindex="0" aria-label="View details: ' + esc(p.name) + '">' +
        (p.badge ? '<span class="b-badge">' + esc(p.badge) + '</span>' : '') +
        '<div class="b-emoji" aria-hidden="true">' + esc(p.emoji || '🎁') + '</div><h4>' + esc(p.name) + '</h4><span class="b-tag">' + esc(p.tag || '') + '</span>' +
        '<ul>' + (p.details || []).map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
        (p.opts ? '<label class="b-opt-l">Cake flavour<select class="b-opt">' + p.opts.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></label>' : '') +
        '<div class="b-foot">' + (minPrice(p) && showsPrice(p) ? '<strong>' + rupee(minPrice(p)) + '</strong>' : '') + '<button type="button" class="btn btn-gold bundle-add">Add to Cart</button></div></article>';
    }).join('');
  }

  /* ---------- cart ---------- */
  function add(id, size, qty, opt) {
    var p = findProduct(id); if (!p) return false;
    size = size || (p.sizes[DEFAULT_SIZE] ? DEFAULT_SIZE : Object.keys(p.sizes)[0]);
    opt = opt || '';
    var ex = cart.filter(function (l) { return l.id === id && l.size === size && (l.opt || '') === opt; })[0];
    if (ex) { ex.qty = Math.min(20, ex.qty + (qty || 1)); } else { cart.push({ id: id, size: size, qty: qty || 1, opt: opt }); }
    save(); renderCart();
    var c = $('cartCount'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump');
    toast(p.name + ' added to cart');
    return true;
  }

  function renderCart() {
    clean();
    var n = count(), badge = $('cartCount');
    badge.textContent = n; badge.classList.toggle('show', n > 0);
    var box = $('cartLines');
    if (!cart.length) {
      box.innerHTML = '<div class="cart-empty"><p>Your cart is empty.</p><a class="btn btn-gold" href="#shop" id="emptyShop">Browse Cakes</a></div>';
      $('cartFoot').style.display = 'none';
    } else {
      $('cartFoot').style.display = '';
      box.innerHTML = cart.map(function (l, i) {
        var p = findProduct(l.id);
        var sub = [(l.size !== 'Bundle' ? esc(l.size) : ''), (l.opt ? esc(l.opt) + ' cake' : ''), (isQuote(l) ? '' : rupee(priceOf(l)))].filter(Boolean).join(' · ');
        return '<div class="cart-line">' + thumb(p) +
          '<div><strong>' + esc(p.name) + '</strong><small>' + sub + '</small>' +
          '<div class="qty"><button type="button" data-act="dec" data-i="' + i + '" aria-label="Decrease">−</button><span>' + (parseInt(l.qty, 10) || 1) + '</span><button type="button" data-act="inc" data-i="' + i + '" aria-label="Increase">+</button></div></div>' +
          '<div class="cart-line-right"><div class="lp">' + (isQuote(l) ? '<small class="st-js-1">No payment now</small>' : rupee(priceOf(l) * l.qty)) + '</div><button type="button" class="rm" data-act="rm" data-i="' + i + '">Remove</button></div></div>';
      }).join('');
    }
    var t = total(), q = hasQuote();
    $('cartSubtotal').textContent = rupee(t);
    $('cartFine').textContent = q ? EXTRAS_NOTE : 'Delivery: Free in Arla and on pickup. Within 2 km ₹50, 5 km ₹75, 8 km ₹100, 10 km ₹120. Beyond 10 km we confirm the charge on WhatsApp or call.';
  }

  var drawer, overlay;
  /* ---------- bot check (Cloudflare Turnstile). Paste the public Site Key in index.html: <div id="coTurnstile" data-sitekey="..."> ---------- */
  var tsId = null, tsLoading = false;
  function tsKey() { var el = $('coTurnstile'); return el ? (el.getAttribute('data-sitekey') || '') : ''; }
  function tsToken() { try { return (window.turnstile && tsId !== null) ? (window.turnstile.getResponse(tsId) || '') : ''; } catch (e) { return ''; } }
  function tsReset() { try { if (window.turnstile && tsId !== null) { window.turnstile.reset(tsId); } } catch (e) { /* ignore */ } }
  function tsInit() {
    var key = tsKey();
    if (!key || tsId !== null || tsLoading) { return; }
    var draw = function () {
      if (!window.turnstile || tsId !== null) { return; }
      tsId = window.turnstile.render('#coTurnstile', { sitekey: key, appearance: 'interaction-only' });
    };
    if (window.turnstile) { draw(); return; }
    tsLoading = true;
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.defer = true;
    s.onload = function () { tsLoading = false; draw(); };
    s.onerror = function () { tsLoading = false; };
    document.head.appendChild(s);
  }

  function view(name) {
    if (name === 'viewCheckout') { tsInit(); }
    ['viewCart', 'viewCheckout', 'viewDone'].forEach(function (v) { $(v).classList.toggle('active', v === name); });
    $('cartFoot').style.display = (name === 'viewCart' && cart.length) ? '' : 'none';
    $('cartTitle').textContent = name === 'viewCheckout' ? 'Checkout' : name === 'viewDone' ? 'Order Confirmed' : 'Your Cart';
    $('viewCheckout').scrollTop = 0;
  }
  function openCart(v) {
    renderCart(); view(v || 'viewCart');
    drawer.classList.add('open'); overlay.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    drawer.classList.remove('open'); overlay.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* ---------- details modal (cakes, party items, bundles, categories, "on request" items) ---------- */
  function openInfo(key) {
    var p = findProduct(key), d, priced = false;
    if (p && kindOf(p) === 'cake') {
      d = { name: p.name + ' Cake', tag: (p.tag || '100% Eggless') + ' · ' + rupee(p.perLb) + ' per 1 lb', desc: p.shortDesc || '', details: p.details || [] };
      priced = true;
    } else if (p && kindOf(p) !== 'cake') {
      d = { name: p.name, tag: p.tag || '', desc: p.desc || '', details: p.details || [] };
      priced = true;
    } else {
      d = INFO[key];
    }
    if (!d) return;
    infoP = priced ? p : null;
    infoSel = priced ? { size: (kindOf(p) === 'cake' && picked[p.id]) ? picked[p.id] : Object.keys(p.sizes)[0], opt: p.opts ? p.opts[0] : '' } : {};

    var art = $('infoArt');
    art.className = 'info-art';
    if (priced && kindOf(p) === 'cake') {
      art.innerHTML = '<img width="780" height="585" decoding="async" src="' + imgFor(p.name) + '" alt="' + esc(p.name) + ' eggless cake">';
    } else if (priced && kindOf(p) === 'party' && partyArtEl(key)) {
      var src = partyArtEl(key); art.className = src.className + ' info-art'; art.innerHTML = src.innerHTML;
    } else { art.textContent = (priced ? p.emoji : d.art) || '🎁'; }

    $('infoTag').textContent = d.tag || '';
    $('infoTitle').textContent = d.name;
    $('infoDesc').textContent = d.desc || '';
    $('infoList').innerHTML = (d.details || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    renderBuy();
    $('infoAdd').style.display = priced ? '' : 'none';
    if (!priced && d.cta === 'shop') {
      $('infoAdd').style.display = ''; $('infoAdd').textContent = 'Browse Our Cakes'; $('infoAdd').setAttribute('data-go', 'shop');
    } else { $('infoAdd').textContent = 'Add to Cart'; $('infoAdd').removeAttribute('data-go'); }
    var wa = $('infoWa');
    wa.setAttribute('data-msg', 'Hi Whisk & Wonder, I want to know about ' + d.name);
    wa.textContent = priced ? 'Ask on WhatsApp' : (d.cta === 'wa' ? 'Ask on WhatsApp' : 'Ask on WhatsApp');
    $('infoFine').textContent = priced ? (minPrice(p) ? 'The price is shown in your cart. Delivery charges, if any, are confirmed on WhatsApp.' : 'Add it to your cart with no payment now. We confirm the details on WhatsApp and deliver it together with your cake.') : (key in INFO && INFO[key].tag === 'Available on request' ? 'Availability and price are confirmed on WhatsApp.' : '');
    $('infoModal').classList.add('open'); $('infoModal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('infoModal').querySelector('.info-card').scrollTop = 0;
    $('infoClose').focus();
  }
  function closeInfo() {
    $('infoModal').classList.remove('open'); $('infoModal').setAttribute('aria-hidden', 'true');
    if (!drawer.classList.contains('open')) { document.body.style.overflow = ''; }
  }
  function renderBuy() {
    var box = $('infoBuy'); if (!infoP) { box.innerHTML = ''; return; }
    var sizes = Object.keys(infoP.sizes), h = '';
    if (sizes.length > 1) {
      h += '<div class="size-row">' + sizes.map(function (s) { return '<button type="button" class="size-pill' + (s === infoSel.size ? ' active' : '') + '" data-size="' + esc(s) + '">' + sizeHtml(s) + '</button>'; }).join('') + '</div>';
    }
    if (infoP.opts) {
      h += '<label class="st-js-2 b-opt-l">Cake flavour<select id="infoOpt">' + infoP.opts.map(function (o) { return '<option' + (o === infoSel.opt ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>';
    }
    if (infoP.sizes[infoSel.size] > 0 && showsPrice(infoP)) { h += '<div class="st-js-3 info-price">' + rupee(infoP.sizes[infoSel.size]) + '</div>'; }
    box.innerHTML = h;
  }

  /* ---------- checkout ---------- */
  function coErr(msg) { var e = $('coErr'); e.textContent = msg || ''; e.classList.toggle('show', !!msg); if (msg) { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
  /* ---------- delivery: simple rule, charge confirmed on WhatsApp ---------- */
  /* Charge is not calculated on the site. The owner checks the address and confirms the exact
     charge on WhatsApp (slabs by area, beyond 10 km by agreement). */
  function areaVal() { return $('coMode').value === 'delivery' ? $('coArea').value : ''; }
  function deliveryPending() { return areaVal() === 'far'; }
  function deliveryAmt() { return Number(areaVal()) || 0; }
  function rewardFor() {
    var lb = 0;
    cart.forEach(function (l) { if (!isQuote(l)) lb = Math.max(lb, parseInt(l.size, 10) || 0); });
    return lb >= 6 ? 100 : lb >= 4 ? 75 : lb >= 2 ? 50 : lb === 1 ? 30 : 0;
  }

  /* Reward codes are checked on the server (functions/api/rewards.js) */
  var appliedReward = null;  /* {code, amount} once the server confirms the code */
  function discountAmt() { return appliedReward ? Math.min(rewardFor(), total()) : 0; }
  function checkRewardCode() {
    var code = $('coCode').value.trim().toUpperCase(), msg = $('coCodeMsg');
    appliedReward = null;
    if (!code) { msg.textContent = ''; fillSummary(); return; }
    if (code.indexOf('ORD-') === 0) { msg.style.color = '#b23b3b'; msg.textContent = 'This is your order ID. Enter the reward code you got after giving feedback.'; fillSummary(); return; }
    msg.style.color = ''; msg.textContent = 'Checking code…';
    rewardApi('check', { code: code }).then(function (j) {
      if (j && j.valid) {
        appliedReward = { code: code };
        msg.style.color = '#2f6b3a';
        msg.textContent = (rewardFor() ? '✓ ₹' + rewardFor() + ' OFF will be applied to your cakes.' : 'Reward codes work on cakes only.');
      } else {
        msg.style.color = '#b23b3b';
        msg.textContent = (j && j.message) || 'This code is not valid.';
      }
      fillSummary();
    }).catch(function () {
      msg.textContent = 'Could not check the code right now. We will check it when you place the order.';
    });
  }
  function fillSummary() {
    var t = total(), disc = discountAmt(), dlv = deliveryAmt(), x = hasQuote();
    $('coSummary').innerHTML = cart.map(function (l) { return '<div><span>' + esc(lineLabel(l)) + ' × ' + l.qty + '</span><span>' + (isQuote(l) ? 'On WhatsApp' : rupee(priceOf(l) * l.qty)) + '</span></div>'; }).join('') +
      (disc ? '<div><span>Reward ' + esc(appliedReward.code) + '</span><span>− ' + rupee(disc) + '</span></div>' : '') + (dlv ? '<div><span>Delivery</span><span>+ ' + rupee(dlv) + '</span></div>' : '<div><span>Delivery</span><span>' + (deliveryPending() ? 'To confirm on WhatsApp / call' : $('coMode').value === 'pickup' || areaVal() === '0' ? 'Free' : 'Select your area') + '</span></div>') + '<div class="sum-total"><span>Pay now</span><span>' + rupee(t - disc + dlv) + '</span></div>' + (x ? '<p class="sum-note">' + esc(EXTRAS_NOTE) + '</p>' : '');
    var upiOk = !!UPI_ID && (t - disc + dlv) > 0;
    $('payUpiOpt').hidden = !upiOk;
    var cur = document.querySelector('input[name="pay"]:checked');
    if (!upiOk) { document.querySelector('input[name="pay"][value="cod"]').checked = true; }
    else if (!cur || cur.closest('label').hidden) { document.querySelector('input[name="pay"][value="upi"]').checked = true; }
    $('payUpiSub').textContent = x ? 'Pay for your cakes now. Bundles and party items are confirmed on WhatsApp.' : 'Opens your UPI app with the amount filled in, or scan our QR code.';
    $('payCodSub').textContent = (t - disc + dlv) > 0 ? 'Pay 50% now by UPI, the rest on delivery or pickup' : 'No payment now. We confirm everything on WhatsApp.';
  }
  function itemsText() { return cart.map(function (l) { return lineLabel(l) + ' x' + l.qty; }).join(', '); }
  function newOrderId() { return makeCode('ORD'); }

  function readForm() {
    return {
      name: $('coName').value.trim(), phone: $('coPhone').value.trim(), email: $('coEmail').value.trim(), mode: $('coMode').value,
      addr: $('coAddr').value.trim(), date: $('coDate').value, slot: $('coSlot').value,
      msg: $('coMsg').value.trim(), notes: [$('coOcc').value && 'Occasion: ' + $('coOcc').value + '.', $('coNotes').value.trim()].filter(Boolean).join(' '), code: $('coCode').value.trim().toUpperCase(),
      pay: (document.querySelector('input[name="pay"]:checked') || {}).value || 'cod'
    };
  }

  function waText(o, payLine) {
    var L = ['🛒 *New Order - Whisk & Wonder Cakes*', '', '🧾 Order ID: ' + o.id, '👤 Name: ' + o.f.name, '📱 Phone: ' + o.f.phone,
      o.f.mode === 'pickup' ? '🏠 Pickup from kitchen, Arla' : '📍 Address: ' + o.f.addr,
      '📅 When: ' + o.f.date + ', ' + o.f.slot, ''];
    o.lines.forEach(function (l) { L.push('• ' + l.label + ' × ' + l.qty + (l.amount > 0 ? ' = ' + rupee(l.amount) : ' (no payment now, details on WhatsApp)')); });
    var cakesOnly = o.total - (o.delivery || 0);
    L.push('', '💰 Cakes total: ' + (cakesOnly ? rupee(cakesOnly) : 'none') + (o.extras ? ' (bundles / party items: confirmed on WhatsApp, delivered with the cake)' : ''));
    if (o.deliveryPending) L.push('🚚 Delivery (home delivery): charge to be confirmed with customer on WhatsApp');
    L.push('💳 Total payable: ' + rupee(o.total), '💳 Payment: ' + payLine);
    if (o.discount) L.push('🏷️ Reward ' + o.f.code + ': -' + rupee(o.discount) + ' (cakes total above is after discount)');
    if (o.f.msg) L.push('🎂 Message on cake: ' + o.f.msg);
    if (o.f.notes) L.push('📝 Notes: ' + o.f.notes);
    if (o.f.email) L.push('✉️ Email: ' + o.f.email);
    if (o.f.code) L.push('🏷️ Reward code: ' + o.f.code);
    return L.join('\n');
  }

  var lastOrderText = '';
  function copyText(t) {
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return fallback(); });
    return Promise.resolve(fallback());
  }

  function finish(o, payLine, status) {
    var text = waText(o, payLine), enc = encodeURIComponent(text);
    lastOrderText = text;
    var isUpi = status === 'UPI PENDING';
    $('doneId').textContent = o.id;
    $('doneWa').href = 'https://wa.me/' + OWNER_WA + '?text=' + enc;
    $('doneWaAlt').href = 'https://wa.me/' + ALT_WA + '?text=' + enc;
    $('doneTitle').textContent = isUpi ? (o.balance > 0 ? 'Order placed! Pay 50% now by UPI' : 'Order placed! Now pay by UPI') : 'Order placed!';
    $('doneText').textContent = (isUpi
      ? (o.balance > 0
        ? 'Pay the 50% advance now with the button or QR code below, then send your order and the payment screenshot on WhatsApp. The remaining 50% is paid on delivery or pickup. Your order is confirmed once we see the advance payment.'
        : 'Pay for your cakes with the button or QR code below, then send your order and the payment screenshot on WhatsApp. Your order is confirmed once we see the payment.')
      : 'Tap the button below to send your order on WhatsApp. We will confirm the timing and delivery there.') + (o.extras ? ' ' + EXTRAS_NOTE : '') + ' Once we confirm your payment, we will WhatsApp you a link to share feedback and get your reward code.';
    var panel = $('upiPanel'); panel.hidden = !isUpi;
    if (isUpi) {
      $('upiAmt').textContent = rupee(o.advance);
      $('upiAmtNote').textContent = (o.balance > 0 ? 'Balance ' + rupee(o.balance) + ' on delivery / pickup.' : '') + (o.extras ? ' Bundles and party supplies are confirmed on WhatsApp.' : '');
      $('upiPayBtn').href = 'upi://pay?pa=' + encodeURIComponent(UPI_ID) + '&pn=' + encodeURIComponent(UPI_NAME) + '&tn=' + encodeURIComponent('Order ' + o.id) + '&am=' + o.advance + '&cu=INR';
    }
    cart = []; appliedReward = null; $('coCodeMsg').textContent = ''; save(); renderCart(); view('viewDone');
  }

  function onPlace(e) {
    e.preventDefault(); coErr('');
    if (!cart.length) { return; }
    var f = readForm();
    if (f.name.length < 2) { coErr('Please enter your name.'); return; }
    if (!/^[0-9+\s-]{10,15}$/.test(f.phone)) { coErr('Please enter a valid phone number.'); return; }
    if (f.mode === 'delivery' && f.addr.length < 8) { coErr('Please enter your full delivery address.'); return; }
    if (f.mode === 'delivery' && !areaVal()) { coErr('Please select your delivery area.'); return; }
    if (!f.date) { coErr('Please choose a delivery / pickup date.'); return; }
    if (tsKey() && !tsToken()) { coErr('The security check is still loading. Please wait a moment and tap Place Order again, or message us on WhatsApp.'); return; }
    var cakes = cart.filter(function (l) { return !isQuote(l); }), extras = cart.filter(isQuote);
    var o = {
      id: newOrderId(), f: f, total: total(), discount: 0, delivery: deliveryAmt(), deliveryPending: deliveryPending(), deliveryKm: 0, extras: extras.length > 0,
      cakesText: cakes.map(function (l) { return lineLabel(l) + ' x' + l.qty; }).join(', '),
      extrasText: extras.map(function (l) { return lineLabel(l) + ' x' + l.qty; }).join(', '),
      lines: cart.map(function (l) { return { label: lineLabel(l), qty: l.qty, amount: priceOf(l) * l.qty }; })
    };
    if (!f.code) { placeOrder(o, f); return; }

    /* Reward code: checked here (read only). The server applies and marks it used only when the order is saved. */
    var btn = $('coPlace'); btn.disabled = true;
    rewardApi('check', { code: f.code.toUpperCase() }).then(function (j) {
      btn.disabled = false;
      if (!j || !j.valid) { coErr((j && j.message) || 'This reward code could not be used. Please check it or remove it.'); return; }
      o.discount = Math.min(rewardFor(), o.total);
      o.total = o.total - o.discount;
      o.f.code = f.code.toUpperCase();
      placeOrder(o, f);
    }).catch(function () {
      btn.disabled = false;
      coErr('Could not check the reward code right now. Please try again.');
    });
  }
  function placeOrder(o, f) {
    o.total = o.total + o.delivery;   /* cakes (after reward) + delivery */
    var canUpi = o.total > 0 && !!UPI_ID;
    var payLine, status;
    if (canUpi && f.pay === 'cod') {
      /* Pay on delivery / pickup option: 50% now by UPI, 50% on delivery or pickup */
      o.advance = Math.ceil(o.total / 2);
      o.balance = o.total - o.advance;
      payLine = '50% advance by UPI now: ' + rupee(o.advance) + ', balance ' + rupee(o.balance) + ' on delivery / pickup';
      status = 'UPI PENDING';
    } else if (canUpi) {
      /* UPI option: full payment now */
      o.advance = o.total;
      o.balance = 0;
      payLine = 'Full payment by UPI now: ' + rupee(o.total);
      status = 'UPI PENDING';
    } else {
      o.advance = 0; o.balance = o.total;
      payLine = 'Pay on delivery / pickup';
      status = 'COD';
    }
    /* The order is saved on the server first. If that fails, the customer is told and nothing is lost. */
    var btn = $('coPlace'); btn.disabled = true;
    if (window.WWFx) { WWFx.spin(btn); }
    var saveErr = 'We could not place your order right now. Please try again, or message us on WhatsApp.';
    rewardApi('createOrder', {
      orderId: o.id, turnstileToken: tsToken(), name: f.name, phone: f.phone, email: f.email,
      items: cart.map(function (l) { return { id: l.id, size: l.size, qty: l.qty, opt: l.opt || '' }; }),
      total: o.total, delivery: o.delivery,
      rewardCode: o.f.code ? o.f.code.toUpperCase() : '',
      cakes: o.cakesText, extras: o.extrasText, date: f.date, payment: payLine,
      address: f.mode === 'pickup' ? 'PICKUP' : '[' + $('coArea').options[$('coArea').selectedIndex].text + '] ' + f.addr, slot: f.slot, message: f.msg, notes: f.notes
    }).then(function (j) {
      tsReset();
      if (!j || !j.ok) {
        if (window.WWFx) { WWFx.reset(btn); }
        btn.disabled = false;
        coErr((j && j.message) || saveErr);
        return;
      }
      /* Saved on the server: now the success animation, then the done screen */
      var go = function () { if (window.WWFx) { WWFx.reset(btn); } btn.disabled = false; finish(o, payLine, status); };
      if (window.WWFx) { WWFx.success(btn, 'Order placed! We will confirm on WhatsApp.', go); } else { go(); }
    }).catch(function () {
      tsReset();
      if (window.WWFx) { WWFx.reset(btn); }
      btn.disabled = false;
      coErr(saveErr);
    });
  }

  /* ---------- delivery check ---------- */
  function haversine(a, b, c, d) {
    var R = 6371, rad = Math.PI / 180, dLat = (c - a) * rad, dLon = (d - b) * rad;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function showErr(msg) {
    var r = $('hdResult'); r.className = 'hd-result show err';
    r.innerHTML = '<h4>We couldn’t check that</h4><p>' + esc(msg) + '</p><div class="hd-acts"><a class="btn btn-gold js-contact" data-contact="wa" data-msg="Hi Whisk &amp; Wonder, can you deliver to my area? I will share my location here." href="https://wa.me/' + OWNER_WA + '">Ask on WhatsApp</a></div>';
  }
  function showResult(lat, lon, label) {
    var d = haversine(KITCHEN.lat, KITCHEN.lon, lat, lon), dTxt = d < 10 ? d.toFixed(1) : Math.round(d);
    var inside = d <= RADIUS_KM;
    var title = inside ? 'Yes, we deliver to you!' : 'Outside our 10 km radius, but you can still order';
    var body = inside
      ? 'You are about ' + dTxt + ' km from our kitchen in Arla (straight-line), inside our ' + RADIUS_KM + ' km home-delivery radius. ' + (d <= 2 ? 'Delivery charge: ₹50.' : d <= 5 ? 'Delivery charge: ₹75.' : d <= 8 ? 'Delivery charge: ₹100.' : 'Delivery charge: ₹120.') + ' Free within Arla.'
      : 'You are about ' + dTxt + ' km from our kitchen (straight-line). Your order can still be placed. We will confirm the delivery charge with you on WhatsApp.';
    var msg = 'Hi Whisk & Wonder, delivery check: ' + label + ' is about ' + dTxt + ' km from your kitchen. Please confirm delivery.';
    var mapLink = 'https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lon;
    var acts = '<a class="btn btn-gold" href="#shop">Order Now</a>' +
      '<a class="btn btn-dark js-contact" data-contact="wa" data-msg="' + esc(msg) + '" href="https://wa.me/' + OWNER_WA + '">Confirm on WhatsApp</a>';
    var state = inside ? 'ok' : 'maybe';
    var r = $('hdResult'); r.className = 'hd-result show ' + state;
    r.innerHTML = '<h4>' + title + '</h4><p>' + esc(body) + '</p><p class="hd-place">Checked for: ' + esc(label) + '. Not the right place? Add your village and nearest town or PIN code.</p>' +
      '<div class="hd-acts">' + acts + '</div><p class="hd-place"><a href="' + mapLink + '" target="_blank" rel="noopener">View your location on the map</a></p>';
  }
  /* Arla is our home area: always inside the delivery radius, no map lookup needed */
  function showLocalResult(label) {
    var r = $('hdResult'); r.className = 'hd-result show ok';
    var msg = 'Hi Whisk & Wonder, delivery check: ' + label + ' (Arla area). Please confirm delivery.';
    r.innerHTML = '<h4>Yes, we deliver to you!</h4>' +
      '<p>' + esc('Arla is our home area, inside our ' + RADIUS_KM + ' km home-delivery radius. Delivery in Arla is free.') + '</p>' +
      '<p class="hd-place">Checked for: ' + esc(label) + '.</p>' +
      '<div class="hd-acts"><a class="btn btn-gold" href="#shop">Order Now</a>' +
      '<a class="btn btn-dark js-contact" data-contact="wa" data-msg="' + esc(msg) + '" href="https://wa.me/' + OWNER_WA + '">Confirm on WhatsApp</a></div>';
  }
  function checkArea() {
    var q = $('hdArea').value.trim();
    if (q.length < 3) { $('hdArea').focus(); $('hdArea').style.borderColor = '#b23b3b'; return; }
    if (/\barla/i.test(q)) { showLocalResult(q); return; }
    var btn = $('hdCheckBtn'); btn.disabled = true; btn.firstChild.nodeValue = 'Checking…';
    var query = /himachal|kangra|palampur|\bhp\b/i.test(q) ? q : q + ', Himachal Pradesh';
    var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&viewbox=75.9,32.6,77.1,31.6&q=' + encodeURIComponent(query);
    fetch(url, { headers: { Accept: 'application/json' } }).then(function (r) { if (!r.ok) { throw new Error('geo'); } return r.json(); })
      .then(function (res) {
        if (!res.length) { showErr('We couldn’t find “' + q + '” on the map. Try your nearest town or PIN code, or use your current location.'); return; }
        var lat = parseFloat(res[0].lat), lon = parseFloat(res[0].lon);
        if (haversine(KITCHEN.lat, KITCHEN.lon, lat, lon) > 150) { showErr('That search matched a place far from us. Please add your village and town (for example “Village, Palampur”) or your PIN code.'); return; }
        showResult(lat, lon, res[0].display_name.split(',').slice(0, 3).join(',').trim());
      }).catch(function () { showErr('The map lookup is not working right now. Please use “Use my current location” or ask us on WhatsApp.'); })
      .then(function () { btn.disabled = false; btn.firstChild.nodeValue = 'Check'; });
  }
  /* ---------- wire up ---------- */
  function rerender() { renderShop(); renderParty(); renderBundles(); renderCart(); }

  document.addEventListener('DOMContentLoaded', function () {
    drawer = $('cartDrawer'); overlay = $('cartOverlay');
    load();
    var d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    $('coDate').min = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    if (UPI_ID) { $('payUpiOpt').hidden = false; }
    $('coCode').addEventListener('blur', checkRewardCode);

    rerender();
    /* Prices come from the built-in CATALOG and are checked again on the server. No remote override. */

    /* cakes */
    $('shopGrid').addEventListener('click', function (e) {
      var card = e.target.closest('.shop-card'); if (!card) return;
      var id = card.getAttribute('data-id'), p = findProduct(id);
      var pill = e.target.closest('.size-pill');
      if (pill) {
        picked[id] = pill.getAttribute('data-size');
        card.querySelectorAll('.size-pill').forEach(function (b) {
          var on = b === pill;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        card.querySelector('.shop-price').textContent = rupee(sizeValue(p, picked[id]));
        return;
      }
      var plus = e.target.closest('.size-plus');
      if (plus && !plus.disabled) {
        extraLb[id] = Math.min(MAX_LB, cakeMax(id) + 1);
        picked[id] = lbKey(cakeMax(id));
        renderShop();
        return;
      }
      if (e.target.closest('.add-btn')) { add(id, picked[id], 1); return; }
      if (e.target.closest('[data-act="info"]') || e.target.closest('.shop-img') || e.target.closest('h3')) {
        openInfo(id);
      }
    });

    /* party cards: click = details, button = add */
    document.querySelectorAll('.party-card[data-pid]').forEach(function (c) {
      c.addEventListener('click', function (e) {
        var id = c.getAttribute('data-pid');
        if (e.target.closest('.party-add')) { var p = findProduct(id); if (p) { add(id, Object.keys(p.sizes)[0], 1); } return; }
        openInfo(id);
      });
      c.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); openInfo(c.getAttribute('data-pid')); }
      });
    });

    /* bundles */
    var bg = $('bundleGrid') || document.createElement('div');
    bg.addEventListener('click', function (e) {
      var card = e.target.closest('.bundle-card'); if (!card) return;
      var id = card.getAttribute('data-id');
      if (e.target.closest('select')) { return; }
      if (e.target.closest('.bundle-add')) {
        var sel = card.querySelector('.b-opt');
        add(id, 'Bundle', 1, sel ? sel.value : ''); return;
      }
      openInfo(id);
    });
    bg.addEventListener('keydown', function (e) {
      var card = e.target.closest('.bundle-card');
      if (card && e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openInfo(card.getAttribute('data-id')); }
    });

    /* "available on request" chips, cake flavour chips, category cards */
    document.addEventListener('click', function (e) {
      var chip = e.target.closest('.chip[data-info]');
      if (chip) { openInfo(chip.getAttribute('data-info')); return; }
      var fl = e.target.closest('.chip[data-flavour]');
      if (fl) {
        var name = fl.getAttribute('data-flavour');
        if (name === 'custom') { openInfo('custom'); return; }
        var gi = document.querySelector('.gallery-item[data-name="' + name + '"]'); if (gi) { gi.click(); }
        return;
      }
      var cat = e.target.closest('.cat-card');
      if (cat) {
        var h = cat.querySelector('h3'), key = h && CAT_KEYS[h.textContent.trim()];
        if (key) { e.preventDefault(); openInfo(key); }
      }
    });

    /* details modal controls */
    $('infoClose').addEventListener('click', closeInfo);
    $('infoModal').addEventListener('click', function (e) { if (e.target === $('infoModal')) { closeInfo(); } });
    $('infoBuy').addEventListener('click', function (e) {
      var pill = e.target.closest('.size-pill'); if (!pill || !infoP) return;
      infoSel.size = pill.getAttribute('data-size'); renderBuy();
    });
    $('infoBuy').addEventListener('change', function (e) { if (e.target.id === 'infoOpt') { infoSel.opt = e.target.value; } });
    $('infoAdd').addEventListener('click', function () {
      if (this.getAttribute('data-go') === 'shop') { closeInfo(); var s = $('shop'); if (s) { s.scrollIntoView({ behavior: 'smooth' }); } return; }
      if (infoP) { add(infoP.id, infoSel.size, 1, infoSel.opt); closeInfo(); }
    });

    /* cart drawer */
    $('cartBtn').addEventListener('click', function () { openCart('viewCart'); });
    $('cartClose').addEventListener('click', closeCart);
    overlay.addEventListener('click', closeCart);
    $('doneClose').addEventListener('click', closeCart);
    $('doneCopy').addEventListener('click', function () {
      copyText(lastOrderText).then(function (ok) { toast(ok ? 'Order details copied' : 'Could not copy. Please use Send Order on WhatsApp.'); });
    });
    $('goCheckout').addEventListener('click', function () { fillSummary(); coErr(''); view('viewCheckout'); });
    $('coBack').addEventListener('click', function () { view('viewCart'); });
    $('coForm').addEventListener('submit', onPlace);
    $('coArea').addEventListener('change', fillSummary);
    $('coMode').addEventListener('change', function () {
      $('coAreaWrap').hidden = this.value !== 'delivery';
      var pick = this.value === 'pickup';
      $('coAddrWrap').style.display = pick ? 'none' : '';
      $('coDelWrap').style.display = pick ? 'none' : '';
      fillSummary();
    });
    $('cartLines').addEventListener('click', function (e) {
      if (e.target.closest('#emptyShop')) { closeCart(); return; }
      var b = e.target.closest('[data-act]'); if (!b) return;
      var i = +b.getAttribute('data-i'), act = b.getAttribute('data-act'), l = cart[i]; if (!l) return;
      if (act === 'inc') { l.qty = Math.min(20, l.qty + 1); }
      if (act === 'dec') { l.qty -= 1; if (l.qty < 1) { cart.splice(i, 1); } }
      if (act === 'rm') { cart.splice(i, 1); }
      save(); renderCart();
    });

    /* lightbox: add to cart */
    var lbAdd = $('lbAdd');
    if (lbAdd) {
      lbAdd.addEventListener('click', function () {
        var name = $('lbTitle').textContent.trim();
        var p = byKind('cake').filter(function (x) { return x.name === name; })[0];
        if (p) { add(p.id, p.sizes[DEFAULT_SIZE] ? DEFAULT_SIZE : Object.keys(p.sizes)[0], 1); }
        else {
          $('lightboxClose').click();
          var s = $('shop'); if (s) { s.scrollIntoView({ behavior: 'smooth' }); }
          toast('Pick a flavour below and add it to your cart');
        }
      });
    }

    /* delivery check */
    $('hdCheckBtn').addEventListener('click', checkArea);
    $('hdArea').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); checkArea(); } });
    $('hdArea').addEventListener('input', function () { this.style.borderColor = ''; });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if ($('infoModal').classList.contains('open')) { closeInfo(); }
      else if (drawer.classList.contains('open')) { closeCart(); }
    });
  });
})();
;
/*!
 * GSAP 3.15.1
 * https://gsap.com
 * 
 * @license Copyright 2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license.
 * @author: Jack Doyle, jack@greensock.com
 */

!function(t,e){"object"==typeof exports&&"undefined"!=typeof module?e(exports):"function"==typeof define&&define.amd?define(["exports"],e):e((t=t||self).window=t.window||{})}(this,function(e){"use strict";function _inheritsLoose(t,e){t.prototype=Object.create(e.prototype),(t.prototype.constructor=t).__proto__=e}function _assertThisInitialized(t){if(void 0===t)throw new ReferenceError("this hasn't been initialised - super() hasn't been called");return t}function r(t){return"string"==typeof t}function s(t){return"function"==typeof t}function t(t){return"number"==typeof t}function u(t){return void 0===t}function v(t){return"object"==typeof t}function w(t){return!1!==t}function x(){return"undefined"!=typeof window}function y(t){return s(t)||r(t)}function R(t){return(i=bt(t,ht))&&Fe}function S(t,e){return console.warn("Invalid property",t,"set to",e,"Missing plugin? gsap.registerPlugin()")}function T(t,e){return!e&&console.warn(t)}function U(t,e){return t&&(ht[t]=e)&&i&&(i[t]=e)||ht}function V(){return 0}function ga(t){var e,r,i=t[0];if(v(i)||s(i)||(t=[t]),!(e=(i._gsap||{}).harness)){for(r=yt.length;r--&&!yt[r].targetTest(i););e=yt[r]}for(r=t.length;r--;)t[r]&&(t[r]._gsap||(t[r]._gsap=new qt(t[r],e)))||t.splice(r,1);return t}function ha(t){return t._gsap||ga(Pt(t))[0]._gsap}function ia(t,e,r){return(r=t[e])&&s(r)?t[e]():u(r)&&t.getAttribute&&t.getAttribute(e)||r}function ja(t,e){return(t=t.split(",")).forEach(e)||t}function ka(t){return Math.round(1e5*t)/1e5||0}function la(t){return Math.round(1e7*t)/1e7||0}function ma(t,e){var r=e.charAt(0),i=parseFloat(e.substr(2));return t=parseFloat(t),"+"===r?t+i:"-"===r?t-i:"*"===r?t*i:t/i}function na(t,e){for(var r=e.length,i=0;t.indexOf(e[i])<0&&++i<r;);return i<r}function oa(){var t,e,r=pt.length,i=pt.slice(0);for(_t={},t=pt.length=0;t<r;t++)(e=i[t])&&e._lazy&&(e.render(e._lazy[0],e._lazy[1],!0)._lazy=0)}function pa(t){return!!(t._initted||t._startAt||t.add)}function qa(t,e,r,i){pt.length&&!L&&oa(),t.render(e,r,i||!!(L&&e<0&&pa(t))),pt.length&&!L&&oa()}function ra(t){var e=parseFloat(t);return(e||0===e)&&(t+"").match(ot).length<2?e:r(t)?t.trim():t}function sa(t){return t}function ta(t,e){for(var r in e)r in t||(t[r]=e[r]);return t}function wa(t,e){for(var r in e)"__proto__"!==r&&"constructor"!==r&&"prototype"!==r&&(t[r]=v(e[r])?wa(t[r]||(t[r]={}),e[r]):e[r]);return t}function xa(t,e){var r,i={};for(r in t)r in e||(i[r]=t[r]);return i}function ya(t){var e=t.parent||I,r=t.keyframes?function _setKeyframeDefaults(i){return function(t,e){for(var r in e)r in t||"duration"===r&&i||"ease"===r||(t[r]=e[r])}}(K(t.keyframes)):ta;if(w(t.inherit))for(;e;)r(t,e.vars.defaults),e=e.parent||e._dp;return t}function Aa(t,e,r,i,n){void 0===r&&(r="_first"),void 0===i&&(i="_last");var a,s=t[i];if(n)for(a=e[n];s&&s[n]>a;)s=s._prev;return s?(e._next=s._next,s._next=e):(e._next=t[r],t[r]=e),e._next?e._next._prev=e:t[i]=e,e._prev=s,e.parent=e._dp=t,e}function Ba(t,e,r,i){void 0===r&&(r="_first"),void 0===i&&(i="_last");var n=e._prev,a=e._next;n?n._next=a:t[r]===e&&(t[r]=a),a?a._prev=n:t[i]===e&&(t[i]=n),e._next=e._prev=e.parent=null}function Ca(t,e){t.parent&&(!e||t.parent.autoRemoveChildren)&&t.parent.remove&&t.parent.remove(t),t._act=0}function Da(t,e){if(t&&(!e||e._end>t._dur||e._start<0))for(var r=t;r;)r._dirty=1,r=r.parent;return t}function Fa(t,e,r,i){return t._startAt&&(L?t._startAt.revert(ft):t.vars.immediateRender&&!t.vars.autoRevert||t._startAt.render(e,!0,i))}function Ha(t){return t._repeat?wt(t._tTime,t=t.duration()+t._rDelay)*t:0}function Ja(t,e){return(t-e._start)*e._ts+(0<=e._ts?0:e._dirty?e.totalDuration():e._tDur)}function Ka(t){return t._end=la(t._start+(t._tDur/Math.abs(t._ts||t._rts||X)||0))}function La(t,e){var r=t._dp;return r&&r.smoothChildTiming&&t._ts&&(t._start=la(r._time-(0<t._ts?e/t._ts:((t._dirty?t.totalDuration():t._tDur)-e)/-t._ts)),Ka(t),r._dirty||Da(r,t)),t}function Ma(t,e){var r;if((e._time||!e._dur&&e._initted||e._start<t._time&&(e._dur||!e.add))&&(r=Ja(t.rawTime(),e),(!e._dur||Mt(0,e.totalDuration(),r)-e._tTime>X)&&e.render(r,!0)),Da(t,e)._dp&&t._initted&&t._time>=t._dur&&t._ts){if(t._dur<t.duration())for(r=t;r._dp;)0<=r.rawTime()&&r.totalTime(r._tTime),r=r._dp;t._zTime=-X}}function Na(e,r,i,n){return r.parent&&Ca(r),r._start=la((t(i)?i:!i&&xt(r)&&(!e._last||e._last._start>=e._time)?e._last?e._last._start:e._time:i||e!==I?Ot(e,i,r):e._time)+r._delay),r._end=la(r._start+(r.totalDuration()/Math.abs(r.timeScale())||0)),Aa(e,r,"_first","_last",e._sort?"_start":0),xt(r)||(e._recent=r),n||Ma(e,r),e._ts<0&&La(e,e._tTime),e}function Oa(t,e){return(ht.ScrollTrigger||S("scrollTrigger",e))&&ht.ScrollTrigger.create(e,t)}function Pa(t,e,r,i,n){return $t(t,e,n),t._initted?!r&&t._pt&&!L&&(t._dur&&!1!==t.vars.lazy||!t._dur&&t.vars.lazy)&&f!==Lt.frame?(pt.push(t),t._lazy=[n,i],1):void 0:1}function Ua(t,e,r,i){var n=t._repeat,a=la(e)||0,s=t._tTime/t._tDur;return s&&!i&&(t._time*=a/t._dur),t._dur=a,t._tDur=n?n<0?1e10:la(a*(n+1)+t._rDelay*n):a,0<s&&!i&&La(t,t._tTime=t._tDur*s),t.parent&&Ka(t),r||Da(t.parent,t),t}function Va(t){return t instanceof Gt?Da(t):Ua(t,t._dur)}function Ya(e,r,i){var n,a,s=t(r[1]),o=(s?2:1)+(e<2?0:1),u=r[o];if(s&&(u.duration=r[1]),u.parent=i,e){for(n=u,a=i;a&&!("immediateRender"in n);)n=a.vars.defaults||{},a=w(a.vars.inherit)&&a.parent;u.immediateRender=w(n.immediateRender),e<2?u.runBackwards=1:u.startAt=r[o-1]}return new te(r[0],u,r[1+o])}function Za(t,e){return t||0===t?e(t):e}function _a(t,e){return r(t)&&(e=ut.exec(t))?e[1]:""}function cb(t,e){return t&&v(t)&&"length"in t&&(!e&&!t.length||t.length-1 in t&&v(t[0]))&&!t.nodeType&&t!==h}function fb(r){return r=Pt(r)[0]||T("Invalid scope")||{},function(t){var e=r.current||r.nativeElement||r;return Pt(t,e.querySelectorAll?e:e===r?T("Invalid scope")||a.createElement("div"):r)}}function gb(t){return t.sort(function(){return.5-Math.random()})}function hb(t){if(s(t))return t;var p=v(t)?t:{each:t},_=jt(p.ease),m=p.from||0,g=parseFloat(p.base)||0,y={},e=0<m&&m<1,T=isNaN(m)||e,b=p.axis,w=m,x=m;return r(m)?w=x={center:.5,edges:.5,end:1}[m]||0:!e&&T&&(w=m[0],x=m[1]),function(t,e,r){var i,n,a,s,o,u,h,l,f,c=(r||p).length,d=y[c];if(!d){if(!(f="auto"===p.grid?0:(p.grid||[1,q])[1])){for(h=-q;h<(h=r[f++].getBoundingClientRect().left)&&f<c;);f<c&&f--}for(d=y[c]=[],i=T?Math.min(f,c)*w-.5:m%f,n=f===q?0:T?c*x/f-.5:m/f|0,l=q,u=h=0;u<c;u++)a=u%f-i,s=n-(u/f|0),d[u]=o=b?Math.abs("y"===b?s:a):H(a*a+s*s),h<o&&(h=o),o<l&&(l=o);"random"===m&&gb(d),d.max=h-l,d.min=l,d.v=c=(parseFloat(p.amount)||parseFloat(p.each)*(c<f?c-1:b?"y"===b?c/f:f:Math.max(f,c/f))||0)*("edges"===m?-1:1),d.b=c<0?g-c:g,d.u=_a(p.amount||p.each)||0,_=_&&c<0?Yt(_):_}return c=(d[t]-d.min)/d.max||0,la(d.b+(_?_(c):c)*d.v)+d.u}}function ib(i){var n=Math.pow(10,((i+"").split(".")[1]||"").length);return function(e){var r=la(Math.round(parseFloat(e)/i)*i*n);return(r-r%1)/n+(t(e)?0:_a(e))}}function jb(h,e){var l,f,r=K(h);return!r&&v(h)&&(l=r=h.radius||q,h.values?(h=Pt(h.values),(f=!t(h[0]))&&(l*=l)):h=ib(h.increment)),Za(e,r?s(h)?function(t){return f=h(t),Math.abs(f-t)<=l?f:t}:function(e){for(var r,i,n=parseFloat(f?e.x:e),a=parseFloat(f?e.y:0),s=q,o=0,u=h.length;u--;)(r=f?(r=h[u].x-n)*r+(i=h[u].y-a)*i:Math.abs(h[u]-n))<s&&(s=r,o=u);return o=!l||s<=l?h[o]:e,f||o===e||t(e)?o:o+_a(e)}:ib(h))}function kb(t,e,r,i){return Za(K(t)?!e:!0===r?!!(r=0):!i,function(){return K(t)?t[~~(Math.random()*t.length)]:(r=r||1e-5)&&(i=r<1?Math.pow(10,(r+"").length-2):1)&&Math.floor(Math.round((t-r/2+Math.random()*(e-t+.99*r))/r)*r*i)/i})}function ob(e,r,t){return Za(t,function(t){return e[~~r(t)]})}function rb(t){return t.replace(tt,function(t){var e=t.indexOf("[")+1,r=t.substring(e||7,e?t.indexOf("]"):t.length-1).split(et);return kb(e?r:+r[0],e?0:+r[1],+r[2]||1e-5)})}function ub(t,e,r){var i,n,a,s=t.labels,o=q;for(i in s)(n=s[i]-e)<0==!!r&&n&&o>(n=Math.abs(n))&&(a=i,o=n);return a}function wb(t){return Ca(t),t.scrollTrigger&&t.scrollTrigger.kill(!!L),t.progress()<1&&At(t,"onInterrupt"),t}function zb(t){if(t)if(t=!t.name&&t.default||t,x()||t.headless){var e=t.name,r=s(t),i=e&&!r&&t.init?function(){this._props=[]}:t,n={init:V,render:_e,add:Ht,kill:Te,modifier:ve,rawVars:0},a={targetTest:0,get:0,getSetter:ue,aliases:{},register:0};if(It(),t!==i){if(mt[e])return;ta(i,ta(xa(t,n),a)),bt(i.prototype,bt(n,xa(t,a))),mt[i.prop=e]=i,t.targetTest&&(yt.push(i),dt[e]=1),e=("css"===e?"CSS":e.charAt(0).toUpperCase()+e.substr(1))+"Plugin"}U(e,i),t.register&&t.register(Fe,i,we)}else Dt.push(t)}function Cb(t,e,r){return(6*(t+=t<0?1:1<t?-1:0)<1?e+(r-e)*t*6:t<.5?r:3*t<2?e+(r-e)*(2/3-t)*6:e)*zt+.5|0}function Db(e,r,i){var n,a,s,o,u,h,l,f,c,d,p=e?t(e)?[e>>16,e>>8&zt,e&zt]:0:Rt.black;if(!p){if(","===e.substr(-1)&&(e=e.substr(0,e.length-1)),Rt[e])p=Rt[e];else if("#"===e.charAt(0)){if(e.length<6&&(e="#"+(n=e.charAt(1))+n+(a=e.charAt(2))+a+(s=e.charAt(3))+s+(5===e.length?e.charAt(4)+e.charAt(4):"")),9===e.length)return[(p=parseInt(e.substr(1,6),16))>>16,p>>8&zt,p&zt,parseInt(e.substr(7),16)/255];p=[(e=parseInt(e.substr(1),16))>>16,e>>8&zt,e&zt]}else if("hsl"===e.substr(0,3))if(p=d=e.match(rt),r){if(~e.indexOf("="))return p=e.match(it),i&&p.length<4&&(p[3]=1),p}else o=+p[0]%360/360,u=p[1]/100,n=2*(h=p[2]/100)-(a=h<=.5?h*(u+1):h+u-h*u),3<p.length&&(p[3]*=1),p[0]=Cb(o+1/3,n,a),p[1]=Cb(o,n,a),p[2]=Cb(o-1/3,n,a);else p=e.match(rt)||Rt.transparent;p=p.map(Number)}return r&&!d&&(n=p[0]/zt,a=p[1]/zt,s=p[2]/zt,h=((l=Math.max(n,a,s))+(f=Math.min(n,a,s)))/2,l===f?o=u=0:(c=l-f,u=.5<h?c/(2-l-f):c/(l+f),o=l===n?(a-s)/c+(a<s?6:0):l===a?(s-n)/c+2:(n-a)/c+4,o*=60),p[0]=~~(o+.5),p[1]=~~(100*u+.5),p[2]=~~(100*h+.5)),i&&p.length<4&&(p[3]=1),p}function Eb(t){var r=[],i=[],n=-1;return t.split(Et).forEach(function(t){var e=t.match(nt)||[];r.push.apply(r,e),i.push(n+=e.length+1)}),r.c=i,r}function Fb(t,e,r){var i,n,a,s,o="",u=(t+o).match(Et),h=e?"hsla(":"rgba(",l=0;if(!u)return t;if(u=u.map(function(t){return(t=Db(t,e,1))&&h+(e?t[0]+","+t[1]+"%,"+t[2]+"%,"+t[3]:t.join(","))+")"}),r&&(a=Eb(t),(i=r.c).join(o)!==a.c.join(o)))for(s=(n=t.replace(Et,"1").split(nt)).length-1;l<s;l++)o+=n[l]+(~i.indexOf(l)?u.shift()||h+"0,0,0,0)":(a.length?a:u.length?u:r).shift());if(!n)for(s=(n=t.split(Et)).length-1;l<s;l++)o+=n[l]+u[l];return o+n[s]}function Ib(t){var e,r=t.join(" ");if(Et.lastIndex=0,Et.test(r))return e=Ft.test(r),t[1]=Fb(t[1],e),t[0]=Fb(t[0],e,Eb(t[1])),!0}function Rb(t){var e=(t+"").split("("),r=Bt[e[0]];return r&&1<e.length&&r.config?r.config.apply(null,~t.indexOf("{")?[function _parseObjectInString(t){for(var e,r,i,n={},a=t.substr(1,t.length-3).split(":"),s=a[0],o=1,u=a.length;o<u;o++)r=a[o],e=o!==u-1?r.lastIndexOf(","):r.length,i=r.substr(0,e),n[s]=isNaN(i)?i.replace(Ut,"").trim():+i,s=r.substr(e+1).trim();return n}(e[1])]:function _valueInParentheses(t){var e=t.indexOf("(")+1,r=t.indexOf(")"),i=t.indexOf("(",e);return t.substring(e,~i&&i<r?t.indexOf(")",r+1):r)}(t).split(",").map(ra)):Bt._CE&&Nt.test(t)?Bt._CE("",t):r}function Ub(t,e,r,i){void 0===r&&(r=function easeOut(t){return 1-e(1-t)}),void 0===i&&(i=function easeInOut(t){return t<.5?e(2*t)/2:1-e(2*(1-t))/2});var n,a={easeIn:e,easeOut:r,easeInOut:i};return ja(t,function(t){for(var e in Bt[t]=ht[t]=a,Bt[n=t.toLowerCase()]=r,a)Bt[n+("easeIn"===e?".in":"easeOut"===e?".out":".inOut")]=Bt[t+"."+e]=a[e]}),a}function Vb(e){return function(t){return t<.5?(1-e(1-2*t))/2:.5+e(2*(t-.5))/2}}function Wb(r,t,e){function Gm(t){return 1===t?1:i*Math.pow(2,-10*t)*Q((t-a)*n)+1}var i=1<=t?t:1,n=(e||(r?.3:.45))/(t<1?t:1),a=n/G*(Math.asin(1/i)||0),s="out"===r?Gm:"in"===r?function(t){return 1-Gm(1-t)}:Vb(Gm);return n=G/n,s.config=function(t,e){return Wb(r,t,e)},s}function Xb(e,r){function Om(t){return t?--t*t*((r+1)*t+r)+1:0}void 0===r&&(r=1.70158);var t="out"===e?Om:"in"===e?function(t){return 1-Om(1-t)}:Vb(Om);return t.config=function(t){return Xb(e,t)},t}var F,L,l,I,h,n,a,i,o,f,c,d,p,_,m,g,b,k,O,M,C,P,A,D,z,E,B,N,Y={autoSleep:120,force3D:"auto",nullTargetWarn:1,units:{lineHeight:""}},j={duration:.5,overwrite:!1,delay:0},q=1e8,X=1/q,G=2*Math.PI,Z=G/4,W=0,H=Math.sqrt,$=Math.cos,Q=Math.sin,J="function"==typeof ArrayBuffer&&ArrayBuffer.isView||function(){},K=Array.isArray,tt=/random\([^)]+\)/g,et=/,\s*/g,rt=/(?:-?\.?\d|\.)+/gi,it=/[-+=.]*\d+[.e\-+]*\d*[e\-+]*\d*/g,nt=/[-+=.]*\d+[.e-]*\d*[a-z%]*/g,at=/[-+=.]*\d+\.?\d*(?:e-|e\+)?\d*/gi,st=/[+-]=-?[.\d]+/,ot=/[^,'"\[\]\s]+/gi,ut=/^[+\-=e\s\d]*\d+[.\d]*([a-z]*|%)\s*$/i,ht={},lt={suppressEvents:!0,isStart:!0,kill:!1},ft={suppressEvents:!0,kill:!1},ct={suppressEvents:!0},dt={},pt=[],_t={},mt={},gt={},vt=30,yt=[],Tt="",bt=function _merge(t,e){for(var r in e)t[r]=e[r];return t},wt=function _animationCycle(t,e){var r=Math.floor(t=la(t/e));return t&&r===t?r-1:r},xt=function _isFromOrFromStart(t){var e=t.data;return"isFromStart"===e||"isStart"===e},kt={_start:0,endTime:V,totalDuration:V},Ot=function _parsePosition(t,e,i){var n,a,s,o=t.labels,u=t._recent||kt,h=t.duration()>=q?u.endTime(!1):t._dur;return r(e)&&(isNaN(e)||e in o)?(a=e.charAt(0),s="%"===e.substr(-1),n=e.indexOf("="),"<"===a||">"===a?(0<=n&&(e=e.replace(/=/,"")),("<"===a?u._start:u.endTime(0<=u._repeat))+(parseFloat(e.substr(1))||0)*(s?(n<0?u:i).totalDuration()/100:1)):n<0?(e in o||(o[e]=h),o[e]):(a=parseFloat(e.charAt(n-1)+e.substr(n+1)),s&&i&&(a=a/100*(K(i)?i[0]:i).totalDuration()),1<n?_parsePosition(t,e.substr(0,n-1),i)+a:h+a)):null==e?h:+e},Mt=function _clamp(t,e,r){return r<t?t:e<r?e:r},Ct=[].slice,Pt=function toArray(t,e,i){return l&&!e&&l.selector?l.selector(t):!r(t)||i||!n&&It()?K(t)?function _flatten(t,e,i){return void 0===i&&(i=[]),t.forEach(function(t){return r(t)&&!e||cb(t,1)?i.push.apply(i,Pt(t)):i.push(t)})||i}(t,i):cb(t)?Ct.call(t,0):t?[t]:[]:Ct.call((e||a).querySelectorAll(t),0)},St=function mapRange(e,t,r,i,n){var a=t-e,s=i-r;return Za(n,function(t){return r+((t-e)/a*s||0)})},At=function _callback(t,e,r){var i,n,a,s=t.vars,o=s[e],u=l,h=t._ctx;if(o)return i=s[e+"Params"],n=s.callbackScope||t,r&&pt.length&&oa(),h&&(l=h),a=i?o.apply(n,i):o.call(n),l=u,a},Dt=[],zt=255,Rt={aqua:[0,zt,zt],lime:[0,zt,0],silver:[192,192,192],black:[0,0,0],maroon:[128,0,0],teal:[0,128,128],blue:[0,0,zt],navy:[0,0,128],white:[zt,zt,zt],olive:[128,128,0],yellow:[zt,zt,0],orange:[zt,165,0],gray:[128,128,128],purple:[128,0,128],green:[0,128,0],red:[zt,0,0],pink:[zt,192,203],cyan:[0,zt,zt],transparent:[zt,zt,zt,0]},Et=function(){var t,e="(?:\\b(?:(?:rgb|rgba|hsl|hsla)\\(.+?\\))|\\B#(?:[0-9a-f]{3,4}){1,2}\\b";for(t in Rt)e+="|"+t+"\\b";return new RegExp(e+")","gi")}(),Ft=/hsl[a]?\(/,Lt=(O=Date.now,M=500,C=33,P=O(),A=P,z=D=1e3/240,g={time:0,frame:0,tick:function tick(){zl(!0)},deltaRatio:function deltaRatio(t){return b/(1e3/(t||60))},wake:function wake(){o&&(!n&&x()&&(h=n=window,a=h.document||{},ht.gsap=Fe,(h.gsapVersions||(h.gsapVersions=[])).push(Fe.version),R(i||h.GreenSockGlobals||!h.gsap&&h||{}),Dt.forEach(zb)),m="undefined"!=typeof requestAnimationFrame&&requestAnimationFrame,p&&g.sleep(),_=m||function(t){return setTimeout(t,z-1e3*g.time+1|0)},d=1,zl(2))},sleep:function sleep(){(m?cancelAnimationFrame:clearTimeout)(p),d=0,_=V},lagSmoothing:function lagSmoothing(t,e){M=t||1/0,C=Math.min(e||33,M)},fps:function fps(t){D=1e3/(t||240),z=1e3*g.time+D},add:function add(n,t,e){var a=t?function(t,e,r,i){n(t,e,r,i),g.remove(a)}:n;return g.remove(n),E[e?"unshift":"push"](a),It(),a},remove:function remove(t,e){~(e=E.indexOf(t))&&E.splice(e,1)&&e<=k&&k--},_listeners:E=[]}),It=function _wake(){return!d&&Lt.wake()},Bt={},Nt=/^[\d.\-M][\d.\-,\s]/,Ut=/["']/g,Yt=function _invertEase(e){return function(t){return 1-e(1-t)}},jt=function _parseEase(t,e){return t&&(s(t)?t:Bt[t]||Rb(t))||e};function zl(t){var e,r,i,n,a=O()-A,s=!0===t;if((M<a||a<0)&&(P+=a-C),(0<(e=(i=(A+=a)-P)-z)||s)&&(n=++g.frame,b=i-1e3*g.time,g.time=i/=1e3,z+=e+(D<=e?0:D-e),r=1),s||(p=_(zl)),r)for(k=0;k<E.length;k++)E[k](i,b,n,t)}function dn(t){return t<N?B*t*t:t<.7272727272727273?B*Math.pow(t-1.5/2.75,2)+.75:t<.9090909090909092?B*(t-=2.25/2.75)*t+.9375:B*Math.pow(t-2.625/2.75,2)+.984375}ja("Linear,Quad,Cubic,Quart,Quint,Strong",function(t,e){var r=e<5?e+1:e;Ub(t+",Power"+(r-1),e?function(t){return Math.pow(t,r)}:function(t){return t},function(t){return 1-Math.pow(1-t,r)},function(t){return t<.5?Math.pow(2*t,r)/2:1-Math.pow(2*(1-t),r)/2})}),Bt.Linear.easeNone=Bt.none=Bt.Linear.easeIn,Ub("Elastic",Wb("in"),Wb("out"),Wb()),B=7.5625,N=1/2.75,Ub("Bounce",function(t){return 1-dn(1-t)},dn),Ub("Expo",function(t){return Math.pow(2,10*(t-1))*t+t*t*t*t*t*t*(1-t)}),Ub("Circ",function(t){return-(H(1-t*t)-1)}),Ub("Sine",function(t){return 1===t?1:1-$(t*Z)}),Ub("Back",Xb("in"),Xb("out"),Xb()),Bt.SteppedEase=Bt.steps=ht.SteppedEase={config:function config(t,e){void 0===t&&(t=1);var r=1/t,i=t+(e?0:1),n=e?1:0;return function(t){return((i*Mt(0,.99999999,t)|0)+n)*r}}},j.ease=Bt["quad.out"],ja("onComplete,onUpdate,onStart,onRepeat,onReverseComplete,onInterrupt",function(t){return Tt+=t+","+t+"Params,"});var Vt,qt=function GSCache(t,e){this.id=W++,(t._gsap=this).target=t,this.harness=e,this.get=e?e.get:ia,this.set=e?e.getSetter:ue},Xt=((Vt=Animation.prototype).delay=function delay(t){return t||0===t?(this.parent&&this.parent.smoothChildTiming&&this.startTime(this._start+t-this._delay),this._delay=t,this):this._delay},Vt.duration=function duration(t){return arguments.length?this.totalDuration(0<this._repeat?t+(t+this._rDelay)*this._repeat:t):this.totalDuration()&&this._dur},Vt.totalDuration=function totalDuration(t){return arguments.length?(this._dirty=0,Ua(this,this._repeat<0?t:(t-this._repeat*this._rDelay)/(this._repeat+1))):this._tDur},Vt.totalTime=function totalTime(t,e){if(It(),!arguments.length)return this._tTime;var r=this._dp;if(r&&r.smoothChildTiming&&this._ts){for(La(this,t),!r._dp||r.parent||Ma(r,this);r&&r.parent;)r.parent._time!==r._start+(0<=r._ts?r._tTime/r._ts:(r.totalDuration()-r._tTime)/-r._ts)&&r.totalTime(r._tTime,!0),r=r.parent;!this.parent&&this._dp.autoRemoveChildren&&(0<this._ts&&t<this._tDur||this._ts<0&&0<t||!this._tDur&&!t)&&Na(this._dp,this,this._start-this._delay)}return(this._tTime!==t||!this._dur&&!e||this._initted&&Math.abs(this._zTime)===X||!this._initted&&this._dur&&t||!t&&!this._initted&&(this.add||this._ptLookup))&&(this._ts||(this._pTime=t),qa(this,t,e)),this},Vt.time=function time(t,e){return arguments.length?this.totalTime(Math.min(this.totalDuration(),t+Ha(this))%(this._dur+this._rDelay)||(t?this._dur:0),e):this._time},Vt.totalProgress=function totalProgress(t,e){return arguments.length?this.totalTime(this.totalDuration()*t,e):this.totalDuration()?Math.min(1,this._tTime/this._tDur):0<=this.rawTime()&&this._initted?1:0},Vt.progress=function progress(t,e){return arguments.length?this.totalTime(this.duration()*(!this._yoyo||1&this.iteration()?t:1-t)+Ha(this),e):this.duration()?Math.min(1,this._time/this._dur):0<this.rawTime()?1:0},Vt.iteration=function iteration(t,e){var r=this.duration()+this._rDelay;return arguments.length?this.totalTime(this._time+(t-1)*r,e):this._repeat?wt(this._tTime,r)+1:1},Vt.timeScale=function timeScale(t,e){if(!arguments.length)return this._rts===-X?0:this._rts;if(this._rts===t)return this;var r=this.parent&&this._ts?Ja(this.parent._time,this):this._tTime,i=this._rts<0;this._rts=+t||0,this._ts=this._ps||t===-X?0:this._rts;var n=this.totalDuration();return(i!=this._rts<0||0<r&&r<n)&&this.totalTime(Mt(-Math.abs(this._delay),n,r),!1!==e),Ka(this),function _recacheAncestors(t){for(var e=t.parent;e&&e.parent;)e._dirty=1,e.totalDuration(),e=e.parent;return t}(this)},Vt.paused=function paused(t){if(!arguments.length)return this._ps;if(this._ps!==t)if(this._ps=t)this._pTime=this._tTime||Math.max(-this._delay,this.rawTime()),this._ts=this._act=0;else{It(),this._ts=this._rts;var e,r=this.parent&&!this.parent.smoothChildTiming?this.rawTime():this._tTime||this._pTime,i=1===this.progress()&&Math.abs(this._zTime)!==X;if(i)for(this._tTime-=X,e=this._first;e;){if(!e._dur&&e._zTime<0&&e._ts&&e._start<=r+X){i=!1;break}e=e._next}this.totalTime(r,i)}return this},Vt.startTime=function startTime(t){if(arguments.length){this._start=la(t);var e=this.parent||this._dp;return!e||!e._sort&&this.parent||Na(e,this,this._start-this._delay),this}return this._start},Vt.endTime=function endTime(t){return this._start+(w(t)?this.totalDuration():this.duration())/Math.abs(this._ts||1)},Vt.rawTime=function rawTime(t){var e=this.parent||this._dp;return e?t&&(!this._ts||this._repeat&&this._time&&this.totalProgress()<1)?this._tTime%(this._dur+this._rDelay):this._ts?Ja(e.rawTime(t),this):this._tTime:this._tTime},Vt.revert=function revert(t){void 0===t&&(t=ct);var e=L;return L=t,pa(this)&&(this.timeline&&this.timeline.revert(t),this.totalTime(-.01,t.suppressEvents)),"nested"!==this.data&&!1!==t.kill&&this.kill(),L=e,this},Vt.globalTime=function globalTime(t){for(var e=this,r=arguments.length?t:e.rawTime();e;)r=e._start+r/(Math.abs(e._ts)||1),e=e._dp;return!this.parent&&this._sat?this._sat.globalTime(t):r},Vt.repeat=function repeat(t){return arguments.length?(this._repeat=t===1/0?-2:t,Va(this)):-2===this._repeat?1/0:this._repeat},Vt.repeatDelay=function repeatDelay(t){if(arguments.length){var e=this._time;return this._rDelay=t,Va(this),e?this.time(e):this}return this._rDelay},Vt.yoyo=function yoyo(t){return arguments.length?(this._yoyo=t,this):this._yoyo},Vt.seek=function seek(t,e){return this.totalTime(Ot(this,t),w(e))},Vt.restart=function restart(t,e){return this.play().totalTime(t?-this._delay:0,w(e)),this._dur||(this._zTime=-X),this},Vt.play=function play(t,e){return null!=t&&this.seek(t,e),this.reversed(!1).paused(!1)},Vt.reverse=function reverse(t,e){return null!=t&&this.seek(t||this.totalDuration(),e),this.reversed(!0).paused(!1)},Vt.pause=function pause(t,e){return null!=t&&this.seek(t,e),this.paused(!0)},Vt.resume=function resume(){return this.paused(!1)},Vt.reversed=function reversed(t){return arguments.length?(!!t!==this.reversed()&&this.timeScale(-this._rts||(t?-X:0)),this):this._rts<0},Vt.invalidate=function invalidate(){return this._initted=this._act=0,this._zTime=-X,this},Vt.isActive=function isActive(){var t,e=this.parent||this._dp,r=this._start;return!(e&&!(this._ts&&this._initted&&e.isActive()&&(t=e.rawTime(!0))>=r&&t<this.endTime(!0)-X))},Vt.eventCallback=function eventCallback(t,e,r){var i=this.vars;return 1<arguments.length?(e?(i[t]=e,r&&(i[t+"Params"]=r),"onUpdate"===t&&(this._onUpdate=e)):delete i[t],this):i[t]},Vt.then=function then(t){var i=this,n=i._prom;return new Promise(function(e){function Fo(){var t=i.then;i.then=null,n&&n(),s(r)&&(r=r(i))&&(r.then||r===i)&&(i.then=t),e(r),i.then=t}var r=s(t)?t:sa;i._initted&&1===i.totalProgress()&&0<=i._ts||!i._tTime&&i._ts<0?Fo():i._prom=Fo})},Vt.kill=function kill(){wb(this)},Animation);function Animation(t){this.vars=t,this._delay=+t.delay||0,(this._repeat=t.repeat===1/0?-2:t.repeat||0)&&(this._rDelay=t.repeatDelay||0,this._yoyo=!!t.yoyo||!!t.yoyoEase),this._ts=1,Ua(this,+t.duration,1,1),this.data=t.data,l&&(this._ctx=l).data.push(this),d||Lt.wake()}ta(Xt.prototype,{_time:0,_start:0,_end:0,_tTime:0,_tDur:0,_dirty:0,_repeat:0,_yoyo:!1,parent:null,_initted:!1,_rDelay:0,_ts:1,_dp:0,ratio:0,_zTime:-X,_prom:0,_ps:!1,_rts:1});var Gt=function(i){function Timeline(t,e){var r;return void 0===t&&(t={}),(r=i.call(this,t)||this).labels={},r.smoothChildTiming=!!t.smoothChildTiming,r.autoRemoveChildren=!!t.autoRemoveChildren,r._sort=w(t.sortChildren),I&&Na(t.parent||I,_assertThisInitialized(r),e),t.reversed&&r.reverse(),t.paused&&r.paused(!0),t.scrollTrigger&&Oa(_assertThisInitialized(r),t.scrollTrigger),r}_inheritsLoose(Timeline,i);var e=Timeline.prototype;return e.to=function to(t,e,r){return Ya(0,arguments,this),this},e.from=function from(t,e,r){return Ya(1,arguments,this),this},e.fromTo=function fromTo(t,e,r,i){return Ya(2,arguments,this),this},e.set=function set(t,e,r){return e.duration=0,e.parent=this,ya(e).repeatDelay||(e.repeat=0),e.immediateRender=!!e.immediateRender,new te(t,e,Ot(this,r),1),this},e.call=function call(t,e,r){return Na(this,te.delayedCall(0,t,e),r)},e.staggerTo=function staggerTo(t,e,r,i,n,a,s){return r.duration=e,r.stagger=r.stagger||i,r.onComplete=a,r.onCompleteParams=s,r.parent=this,new te(t,r,Ot(this,n)),this},e.staggerFrom=function staggerFrom(t,e,r,i,n,a,s){return r.runBackwards=1,ya(r).immediateRender=w(r.immediateRender),this.staggerTo(t,e,r,i,n,a,s)},e.staggerFromTo=function staggerFromTo(t,e,r,i,n,a,s,o){return i.startAt=r,ya(i).immediateRender=w(i.immediateRender),this.staggerTo(t,e,i,n,a,s,o)},e.render=function render(t,e,r){var i,n,a,s,o,u,h,l,f,c,d,p,_=this._time,m=this._dirty?this.totalDuration():this._tDur,g=this._dur,v=t<=0?0:la(t),y=this._zTime<0!=t<0&&(this._initted||!g);if(this!==I&&m<v&&0<=t&&(v=m),v!==this._tTime||r||y){if(_!==this._time&&g&&(v+=this._time-_,t+=this._time-_),i=v,f=this._start,u=!(l=this._ts),y&&(g||(_=this._zTime),!t&&e||(this._zTime=t)),this._repeat){if(d=this._yoyo,o=g+this._rDelay,this._repeat<-1&&t<0)return this.totalTime(100*o+t,e,r);if(i=la(v%o),v===m?(s=this._repeat,i=g):((s=~~(c=la(v/o)))&&s===c&&(i=g,s--),g<i&&(i=g)),c=wt(this._tTime,o),!_&&this._tTime&&c!==s&&this._tTime-c*o-this._dur<=0&&(c=s),d&&1&s&&(i=g-i,p=1),s!==c&&!this._lock){var T=d&&1&c,b=T===(d&&1&s);if(s<c&&(T=!T),_=T?0:v%g?g:v,this._lock=1,this.render(_||(p?0:la(s*o)),e,!g)._lock=0,this._tTime=v,!e&&this.parent&&At(this,"onRepeat"),this.vars.repeatRefresh&&!p&&(this.invalidate()._lock=1,c=s),_&&_!==this._time||u!=!this._ts||this.vars.onRepeat&&!this.parent&&!this._act)return this;if(g=this._dur,m=this._tDur,b&&(this._lock=2,_=T?g:-1e-4,this.render(_,!0),this.vars.repeatRefresh&&!p&&this.invalidate()),this._lock=0,!this._ts&&!u)return this}}if(this._hasPause&&!this._forcing&&this._lock<2&&(h=function _findNextPauseTween(t,e,r){var i;if(e<r)for(i=t._first;i&&i._start<=r;){if("isPause"===i.data&&i._start>e)return i;i=i._next}else for(i=t._last;i&&i._start>=r;){if("isPause"===i.data&&i._start<e)return i;i=i._prev}}(this,la(_),la(i)))&&(v-=i-(i=h._start)),this._tTime=v,this._time=i,this._act=!!l,this._initted||(this._onUpdate=this.vars.onUpdate,this._initted=1,this._zTime=t,_=0),!_&&v&&g&&!e&&!c&&(At(this,"onStart"),this._tTime!==v))return this;if(_<=i&&0<=t)for(n=this._first;n;){if(a=n._next,(n._act||i>=n._start)&&n._ts&&h!==n){if(n.parent!==this)return this.render(t,e,r);if(n.render(0<n._ts?(i-n._start)*n._ts:(n._dirty?n.totalDuration():n._tDur)+(i-n._start)*n._ts,e,r),i!==this._time||!this._ts&&!u){h=0,a&&(v+=this._zTime=-X);break}}n=a}else{n=this._last;for(var w=t<0?t:i;n;){if(a=n._prev,(n._act||w<=n._end)&&n._ts&&h!==n){if(n.parent!==this)return this.render(t,e,r);if(n.render(0<n._ts?(w-n._start)*n._ts:(n._dirty?n.totalDuration():n._tDur)+(w-n._start)*n._ts,e,r||L&&pa(n)),i!==this._time||!this._ts&&!u){h=0,a&&(v+=this._zTime=w?-X:X);break}}n=a}}if(h&&!e&&(this.pause(),h.render(_<=i?0:-X)._zTime=_<=i?1:-1,this._ts))return this._start=f,Ka(this),this.render(t,e,r);this._onUpdate&&!e&&At(this,"onUpdate",!0),(v===m&&this._tTime>=this.totalDuration()||!v&&_)&&(f!==this._start&&Math.abs(l)===Math.abs(this._ts)||this._lock||(!t&&g||!(v===m&&0<this._ts||!v&&this._ts<0)||Ca(this,1),e||t<0&&!_||!v&&!_&&m||(At(this,v===m&&0<=t?"onComplete":"onReverseComplete",!0),!this._prom||v<m&&0<this.timeScale()||this._prom())))}return this},e.add=function add(e,i){var n=this;if(t(i)||(i=Ot(this,i,e)),!(e instanceof Xt)){if(K(e))return e.forEach(function(t){return n.add(t,i)}),this;if(r(e))return this.addLabel(e,i);if(!s(e))return this;e=te.delayedCall(0,e)}return this!==e?Na(this,e,i):this},e.getChildren=function getChildren(t,e,r,i){void 0===t&&(t=!0),void 0===e&&(e=!0),void 0===r&&(r=!0),void 0===i&&(i=-q);for(var n=[],a=this._first;a;)a._start>=i&&(a instanceof te?e&&n.push(a):(r&&n.push(a),t&&n.push.apply(n,a.getChildren(!0,e,r)))),a=a._next;return n},e.getById=function getById(t){for(var e=this.getChildren(1,1,1),r=e.length;r--;)if(e[r].vars.id===t)return e[r]},e.remove=function remove(t){return r(t)?this.removeLabel(t):s(t)?this.killTweensOf(t):(t.parent===this&&Ba(this,t),t===this._recent&&(this._recent=this._last),Da(this))},e.totalTime=function totalTime(t,e){return arguments.length?(this._forcing=1,!this._dp&&this._ts&&(this._start=la(Lt.time-(0<this._ts?t/this._ts:(this.totalDuration()-t)/-this._ts))),i.prototype.totalTime.call(this,t,e),this._forcing=0,this):this._tTime},e.addLabel=function addLabel(t,e){return this.labels[t]=Ot(this,e),this},e.removeLabel=function removeLabel(t){return delete this.labels[t],this},e.addPause=function addPause(t,e,r){var i=te.delayedCall(0,e||V,r);return i.data="isPause",this._hasPause=1,Na(this,i,Ot(this,t))},e.removePause=function removePause(t){var e=this._first;for(t=Ot(this,t);e;)e._start===t&&"isPause"===e.data&&Ca(e),e=e._next},e.killTweensOf=function killTweensOf(t,e,r){for(var i=this.getTweensOf(t,r),n=i.length;n--;)Zt!==i[n]&&i[n].kill(t,e);return this},e.getTweensOf=function getTweensOf(e,r){for(var i,n=[],a=Pt(e),s=this._first,o=t(r);s;)s instanceof te?na(s._targets,a)&&(o?(!Zt||s._initted&&s._ts)&&s.globalTime(0)<=r&&s.globalTime(s.totalDuration())>r:!r||s.isActive())&&n.push(s):(i=s.getTweensOf(a,r)).length&&n.push.apply(n,i),s=s._next;return n},e.tweenTo=function tweenTo(t,e){e=e||{};var r,i=this,n=Ot(i,t),a=e.startAt,s=e.onStart,o=e.onStartParams,u=e.immediateRender,h=te.to(i,ta({ease:e.ease||"none",lazy:!1,immediateRender:!1,time:n,overwrite:"auto",duration:e.duration||Math.abs((n-(a&&"time"in a?a.time:i._time))/i.timeScale())||X,onStart:function onStart(){if(i.pause(),!r){var t=e.duration||Math.abs((n-(a&&"time"in a?a.time:i._time))/i.timeScale());h._dur!==t&&Ua(h,t,0,1).render(h._time,!0,!0),r=1}s&&s.apply(h,o||[])}},e));return u?h.render(0):h},e.tweenFromTo=function tweenFromTo(t,e,r){return this.tweenTo(e,ta({startAt:{time:Ot(this,t)}},r))},e.recent=function recent(){return this._recent},e.nextLabel=function nextLabel(t){return void 0===t&&(t=this._time),ub(this,Ot(this,t))},e.previousLabel=function previousLabel(t){return void 0===t&&(t=this._time),ub(this,Ot(this,t),1)},e.currentLabel=function currentLabel(t){return arguments.length?this.seek(t,!0):this.previousLabel(this._time+X)},e.shiftChildren=function shiftChildren(t,e,r){void 0===r&&(r=0);var i,n=this._first,a=this.labels;for(t=la(t);n;)n._start>=r&&(n._start+=t,n._end+=t),n=n._next;if(e)for(i in a)a[i]>=r&&(a[i]+=t);return Da(this)},e.invalidate=function invalidate(t){var e=this._first;for(this._lock=0;e;)e.invalidate(t),e=e._next;return i.prototype.invalidate.call(this,t)},e.clear=function clear(t){void 0===t&&(t=!0);for(var e,r=this._first;r;)e=r._next,this.remove(r),r=e;return this._dp&&(this._time=this._tTime=this._pTime=0),t&&(this.labels={}),Da(this)},e.totalDuration=function totalDuration(t){var e,r,i,n=0,a=this,s=a._last,o=q;if(arguments.length)return a.timeScale((a._repeat<0?a.duration():a.totalDuration())/(a.reversed()?-t:t));if(a._dirty){for(i=a.parent;s;)e=s._prev,s._dirty&&s.totalDuration(),o<(r=s._start)&&a._sort&&s._ts&&!a._lock?(a._lock=1,Na(a,s,r-s._delay,1)._lock=0):o=r,r<0&&s._ts&&(n-=r,(!i&&!a._dp||i&&i.smoothChildTiming)&&(a._start+=la(r/a._ts),a._time-=r,a._tTime-=r),a.shiftChildren(-r,!1,-Infinity),o=0),s._end>n&&s._ts&&(n=s._end),s=e;Ua(a,a===I&&a._time>n?a._time:n,1,1),a._dirty=0}return a._tDur},Timeline.updateRoot=function updateRoot(t){if(I._ts&&(qa(I,Ja(t,I)),f=Lt.frame),Lt.frame>=vt){vt+=Y.autoSleep||120;var e=I._first;if((!e||!e._ts)&&Y.autoSleep&&Lt._listeners.length<2){for(;e&&!e._ts;)e=e._next;e||Lt.sleep()}}},Timeline}(Xt);ta(Gt.prototype,{_lock:0,_hasPause:0,_forcing:0});function cc(t,e,i,n,a,o){var u,h,l,f;if(mt[t]&&!1!==(u=new mt[t]).init(a,u.rawVars?e[t]:function _processVars(t,e,i,n,a){if(s(t)&&(t=Qt(t,a,e,i,n)),!v(t)||t.style&&t.nodeType||K(t)||J(t))return r(t)?Qt(t,a,e,i,n):t;var o,u={};for(o in t)u[o]=Qt(t[o],a,e,i,n);return u}(e[t],n,a,o,i),i,n,o)&&(i._pt=h=new we(i._pt,a,t,0,1,u.render,u,0,u.priority),i!==c))for(l=i._ptLookup[i._targets.indexOf(a)],f=u._props.length;f--;)l[u._props[f]]=h;return u}function ic(t,r,e,i){var n,a,s=r.ease||i||"power1.inOut";if(K(r))a=e[t]||(e[t]=[]),r.forEach(function(t,e){return a.push({t:e/(r.length-1)*100,v:t,e:s})});else for(n in r)a=e[n]||(e[n]=[]),"ease"===n||a.push({t:parseFloat(t),v:r[n],e:s})}var Zt,Wt,Ht=function _addPropTween(t,e,i,n,a,o,u,h,l,f){s(n)&&(n=n(a||0,t,o));var c,d=t[e],p="get"!==i?i:s(d)?l?t[e.indexOf("set")||!s(t["get"+e.substr(3)])?e:"get"+e.substr(3)](l):t[e]():d,_=s(d)?l?se:ae:ie;if(r(n)&&(~n.indexOf("random(")&&(n=rb(n)),"="===n.charAt(1)&&(!(c=ma(p,n)+(_a(p)||0))&&0!==c||(n=c))),!f||p!==n||Wt)return isNaN(p*n)||""===n?(d||e in t||S(e,n),function _addComplexStringPropTween(t,e,r,i,n,a,s){var o,u,h,l,f,c,d,p,_=new we(this._pt,t,e,0,1,pe,null,n),m=0,g=0;for(_.b=r,_.e=i,r+="",(d=~(i+="").indexOf("random("))&&(i=rb(i)),a&&(a(p=[r,i],t,e),r=p[0],i=p[1]),u=r.match(at)||[];o=at.exec(i);)l=o[0],f=i.substring(m,o.index),h?h=(h+1)%5:"rgba("===f.substr(-5)&&(h=1),l!==u[g++]&&(c=parseFloat(u[g-1])||0,_._pt={_next:_._pt,p:f||1===g?f:",",s:c,c:"="===l.charAt(1)?ma(c,l)-c:parseFloat(l)-c,m:h&&h<4?Math.round:0},m=at.lastIndex);return _.c=m<i.length?i.substring(m,i.length):"",_.fp=s,(st.test(i)||d)&&(_.e=0),this._pt=_}.call(this,t,e,p,n,_,h||Y.stringFilter,l)):(c=new we(this._pt,t,e,+p||0,n-(p||0),"boolean"==typeof d?de:fe,0,_),l&&(c.fp=l),u&&c.modifier(u,this,t),this._pt=c)},$t=function _initTween(t,e,r){var i,n,a,s,o,u,h,l,f,c,d,p,_,m=t.vars,g=m.ease,v=m.startAt,y=m.immediateRender,T=m.lazy,b=m.onUpdate,x=m.runBackwards,k=m.yoyoEase,O=m.keyframes,M=m.autoRevert,C=t._dur,P=t._startAt,S=t._targets,A=t.parent,D=A&&"nested"===A.data?A.vars.targets:S,z="auto"===t._overwrite&&!F,R=t.timeline,E=m.easeReverse||k;if(!R||O&&g||(g="none"),t._ease=jt(g,j.ease),t._rEase=E&&(jt(E)||t._ease),t._from=!R&&!!m.runBackwards,t._from&&(t.ratio=1),!R||O&&!m.stagger){if(p=(l=S[0]?ha(S[0]).harness:0)&&m[l.prop],i=xa(m,dt),P&&(P._zTime<0&&P.progress(1),e<0&&x&&y&&!M?P.render(-1,!0):P.revert(x&&C?ft:lt),P._lazy=0),v){if(Ca(t._startAt=te.set(S,ta({data:"isStart",overwrite:!1,parent:A,immediateRender:!0,lazy:!P&&w(T),startAt:null,delay:0,onUpdate:b&&function(){return At(t,"onUpdate")},stagger:0},v))),t._startAt._dp=0,t._startAt._sat=t,e<0&&(L||!y&&!M)&&t._startAt.revert(ft),y&&C&&e<=0&&r<=0)return void(e&&(t._zTime=e))}else if(x&&C&&!P)if(e&&(y=!1),a=ta({overwrite:!1,data:"isFromStart",lazy:y&&!P&&w(T),immediateRender:y,stagger:0,parent:A},i),p&&(a[l.prop]=p),Ca(t._startAt=te.set(S,a)),t._startAt._dp=0,t._startAt._sat=t,e<0&&(L?t._startAt.revert(ft):t._startAt.render(-1,!0)),t._zTime=e,y){if(!e)return}else _initTween(t._startAt,X,X);for(t._pt=t._ptCache=0,T=C&&w(T)||T&&!C,n=0;n<S.length;n++){if(h=(o=S[n])._gsap||ga(S)[n]._gsap,t._ptLookup[n]=c={},_t[h.id]&&pt.length&&oa(),d=D===S?n:D.indexOf(o),l&&!1!==(f=new l).init(o,p||i,t,d,D)&&(t._pt=s=new we(t._pt,o,f.name,0,1,f.render,f,0,f.priority),f._props.forEach(function(t){c[t]=s}),f.priority&&(u=1)),!l||p)for(a in i)mt[a]&&(f=cc(a,i,t,d,o,D))?f.priority&&(u=1):c[a]=s=Ht.call(t,o,a,"get",i[a],d,D,0,m.stringFilter);t._op&&t._op[n]&&t.kill(o,t._op[n]),z&&t._pt&&(Zt=t,I.killTweensOf(o,c,t.globalTime(e)),_=!t.parent,Zt=0),t._pt&&T&&(_t[h.id]=1)}u&&be(t),t._onInit&&t._onInit(t)}t._onUpdate=b,t._initted=(!t._op||t._pt)&&!_,O&&e<=0&&R.render(q,!0,!0)},Qt=function _parseFuncOrString(t,e,i,n,a){return s(t)?t.call(e,i,n,a):r(t)&&~t.indexOf("random(")?rb(t):t},Jt=Tt+"repeat,repeatDelay,yoyo,repeatRefresh,yoyoEase,easeReverse,autoRevert",Kt={};ja(Jt+",id,stagger,delay,duration,paused,scrollTrigger",function(t){return Kt[t]=1}),Jt=Jt.split(",");var te=function(E){function Tween(e,r,i,n){var a;"number"==typeof r&&(i.duration=r,r=i,i=null);var s,o,u,h,l,f,c,d,p=(a=E.call(this,n?r:ya(r))||this).vars,_=p.duration,m=p.delay,g=p.immediateRender,b=p.stagger,x=p.overwrite,k=p.keyframes,O=p.defaults,M=p.scrollTrigger,C=r.parent||I,P=(K(e)||J(e)?t(e[0]):"length"in r)?[e]:Pt(e);if(a._targets=P.length?ga(P):T("GSAP target "+e+" not found. https://gsap.com",!Y.nullTargetWarn)||[],a._ptLookup=[],a._overwrite=x,k||b||y(_)||y(m)){var S=(r=a.vars).easeReverse||r.yoyoEase;if((s=a.timeline=new Gt({data:"nested",defaults:O||{},targets:C&&"nested"===C.data?C.vars.targets:P})).kill(),s.parent=s._dp=_assertThisInitialized(a),s._start=0,b||y(_)||y(m)){if(h=P.length,c=b&&hb(b),v(b))for(l in b)~Jt.indexOf(l)&&((d=d||{})[l]=b[l]);for(o=0;o<h;o++)(u=xa(r,Kt)).stagger=0,S&&(u.easeReverse=S),d&&bt(u,d),f=P[o],u.duration=+Qt(_,_assertThisInitialized(a),o,f,P),u.delay=(+Qt(m,_assertThisInitialized(a),o,f,P)||0)-a._delay,!b&&1===h&&u.delay&&(a._delay=m=u.delay,a._start+=m,u.delay=0),s.to(f,u,c?c(o,f,P):0),s._ease=Bt.none;s.duration()?_=m=0:a.timeline=0}else if(k){ya(ta(s.vars.defaults,{ease:"none"})),s._ease=jt(k.ease||r.ease||"none");var A,D,z,R=0;if(K(k))k.forEach(function(t){return s.to(P,t,">")}),s.duration();else{for(l in u={},k)"ease"===l||"easeEach"===l||ic(l,k[l],u,k.easeEach);for(l in u)for(A=u[l].sort(function(t,e){return t.t-e.t}),o=R=0;o<A.length;o++)(z={ease:(D=A[o]).e,duration:(D.t-(o?A[o-1].t:0))/100*_})[l]=D.v,s.to(P,z,R),R+=z.duration;s.duration()<_&&s.to({},{duration:_-s.duration()})}}_||a.duration(_=s.duration())}else a.timeline=0;return!0!==x||F||(Zt=_assertThisInitialized(a),I.killTweensOf(P),Zt=0),Na(C,_assertThisInitialized(a),i),r.reversed&&a.reverse(),r.paused&&a.paused(!0),(g||!_&&!k&&a._start===la(C._time)&&w(g)&&function _hasNoPausedAncestors(t){return!t||t._ts&&_hasNoPausedAncestors(t.parent)}(_assertThisInitialized(a))&&"nested"!==C.data)&&(a._tTime=-X,a.render(Math.max(0,-m)||0)),M&&Oa(_assertThisInitialized(a),M),a}_inheritsLoose(Tween,E);var e=Tween.prototype;return e.render=function render(t,e,r){var i,n,a,s,o,u,h,l,f=this._time,c=this._tDur,d=this._dur,p=t<0,_=c-X<t&&!p?c:t<X?0:t;if(d){if(_!==this._tTime||!t||r||!this._initted&&this._tTime||this._startAt&&this._zTime<0!=p||this._lazy){if(i=_,l=this.timeline,this._repeat){if(s=d+this._rDelay,this._repeat<-1&&p)return this.totalTime(100*s+t,e,r);if(i=la(_%s),_===c?(a=this._repeat,i=d):(a=~~(o=la(_/s)))&&a===o?(i=d,a--):d<i&&(i=d),(u=this._yoyo&&1&a)&&(i=d-i),o=wt(this._tTime,s),i===f&&!r&&this._initted&&a===o)return this._tTime=_,this;a!==o&&this.vars.repeatRefresh&&!u&&!this._lock&&i!==s&&this._initted&&(this._lock=r=1,this.render(la(s*a),!0).invalidate()._lock=0)}if(!this._initted){if(Pa(this,p?t:i,r,e,_))return this._tTime=0,this;if(!(f===this._time||r&&this.vars.repeatRefresh&&a!==o))return this;if(d!==this._dur)return this.render(t,e,r)}if(this._rEase){var m=i<f;if(m!==this._inv){var g=m?f:d-f;this._inv=m,this._from&&(this.ratio=1-this.ratio),this._invRatio=this.ratio,this._invTime=f,this._invRecip=g?(m?-1:1)/g:0,this._invScale=m?-this.ratio:1-this.ratio,this._invEase=m?this._rEase:this._ease}this.ratio=h=this._invRatio+this._invScale*this._invEase((i-this._invTime)*this._invRecip)}else this.ratio=h=this._ease(i/d);if(this._from&&(this.ratio=h=1-h),this._tTime=_,this._time=i,!this._act&&this._ts&&(this._act=1,this._lazy=0),!f&&_&&!e&&!o&&(At(this,"onStart"),this._tTime!==_))return this;for(n=this._pt;n;)n.r(h,n.d),n=n._next;l&&l.render(t<0?t:l._dur*l._ease(i/this._dur),e,r)||this._startAt&&(this._zTime=t),this._onUpdate&&!e&&(p&&Fa(this,t,0,r),At(this,"onUpdate")),this._repeat&&a!==o&&this.vars.onRepeat&&!e&&this.parent&&At(this,"onRepeat"),_!==this._tDur&&_||this._tTime!==_||(p&&!this._onUpdate&&Fa(this,t,0,!0),!t&&d||!(_===this._tDur&&0<this._ts||!_&&this._ts<0)||Ca(this,1),e||p&&!f||!(_||f||u)||(At(this,_===c?"onComplete":"onReverseComplete",!0),!this._prom||_<c&&0<this.timeScale()||this._prom()))}}else!function _renderZeroDurationTween(t,e,r,i){var n,a,s,o=t.ratio,u=e<0||!e&&(!t._start&&function _parentPlayheadIsBeforeStart(t){var e=t.parent;return e&&e._ts&&e._initted&&!e._lock&&(e.rawTime()<0||_parentPlayheadIsBeforeStart(e))}(t)&&(t._initted||!xt(t))||(t._ts<0||t._dp._ts<0)&&!xt(t))?0:1,h=t._rDelay,l=0;if(h&&t._repeat&&(l=Mt(0,t._tDur,e),a=wt(l,h),t._yoyo&&1&a&&(u=1-u),a!==wt(t._tTime,h)&&(o=1-u,t.vars.repeatRefresh&&t._initted&&t.invalidate())),u!==o||L||i||t._zTime===X||!e&&t._zTime){if(!t._initted&&Pa(t,e,i,r,l))return;for(s=t._zTime,t._zTime=e||(r?X:0),r=r||e&&!s,t.ratio=u,t._from&&(u=1-u),t._time=0,t._tTime=l,n=t._pt;n;)n.r(u,n.d),n=n._next;e<0&&Fa(t,e,0,!0),t._onUpdate&&!r&&At(t,"onUpdate"),l&&t._repeat&&!r&&t.parent&&At(t,"onRepeat"),(e>=t._tDur||e<0)&&t.ratio===u&&(u&&Ca(t,1),r||L||(At(t,u?"onComplete":"onReverseComplete",!0),t._prom&&t._prom()))}else t._zTime||(t._zTime=e)}(this,t,e,r);return this},e.targets=function targets(){return this._targets},e.invalidate=function invalidate(t){return t&&this.vars.runBackwards||(this._startAt=0),this._pt=this._op=this._onUpdate=this._lazy=this.ratio=0,this._ptLookup=[],this.timeline&&this.timeline.invalidate(t),E.prototype.invalidate.call(this,t)},e.resetTo=function resetTo(t,e,r,i,n){d||Lt.wake(),this._ts||this.play();var a,s=Math.min(this._dur,(this._dp._time-this._start)*this._ts);return this._initted||$t(this,s),a=this._ease(s/this._dur),function _updatePropTweens(t,e,r,i,n,a,s,o){var u,h,l,f,c=(t._pt&&t._ptCache||(t._ptCache={}))[e];if(!c)for(c=t._ptCache[e]=[],l=t._ptLookup,f=t._targets.length;f--;){if((u=l[f][e])&&u.d&&u.d._pt)for(u=u.d._pt;u&&u.p!==e&&u.fp!==e;)u=u._next;if(!u)return Wt=1,t.vars[e]="+=0",$t(t,s),Wt=0,o?T(e+" not eligible for reset. Try splitting into individual properties"):1;c.push(u)}for(f=c.length;f--;)(u=(h=c[f])._pt||h).s=!i&&0!==i||n?u.s+(i||0)+a*u.c:i,u.c=r-u.s,h.e&&(h.e=ka(r)+_a(h.e)),h.b&&(h.b=u.s+_a(h.b))}(this,t,e,r,i,a,s,n)?this.resetTo(t,e,r,i,1):(La(this,0),this.parent||Aa(this._dp,this,"_first","_last",this._dp._sort?"_start":0),this.render(0))},e.kill=function kill(t,e){if(void 0===e&&(e="all"),!(t||e&&"all"!==e))return this._lazy=this._pt=0,this.parent?wb(this):this.scrollTrigger&&this.scrollTrigger.kill(!!L),this;if(this.timeline){var i=this.timeline.totalDuration();return this.timeline.killTweensOf(t,e,Zt&&!0!==Zt.vars.overwrite)._first||wb(this),this.parent&&i!==this.timeline.totalDuration()&&Ua(this,this._dur*this.timeline._tDur/i,0,1),this}var n,a,s,o,u,h,l,f=this._targets,c=t?Pt(t):f,d=this._ptLookup,p=this._pt;if((!e||"all"===e)&&function _arraysMatch(t,e){for(var r=t.length,i=r===e.length;i&&r--&&t[r]===e[r];);return r<0}(f,c))return"all"===e&&(this._pt=0),wb(this);for(n=this._op=this._op||[],"all"!==e&&(r(e)&&(u={},ja(e,function(t){return u[t]=1}),e=u),e=function _addAliasesToVars(t,e){var r,i,n,a,s=t[0]?ha(t[0]).harness:0,o=s&&s.aliases;if(!o)return e;for(i in r=bt({},e),o)if(i in r)for(n=(a=o[i].split(",")).length;n--;)r[a[n]]=r[i];return r}(f,e)),l=f.length;l--;)if(~c.indexOf(f[l]))for(u in a=d[l],"all"===e?(n[l]=e,o=a,s={}):(s=n[l]=n[l]||{},o=e),o)(h=a&&a[u])&&("kill"in h.d&&!0!==h.d.kill(u)||Ba(this,h,"_pt"),delete a[u]),"all"!==s&&(s[u]=1);return this._initted&&!this._pt&&p&&wb(this),this},Tween.to=function to(t,e,r){return new Tween(t,e,r)},Tween.from=function from(t,e){return Ya(1,arguments)},Tween.delayedCall=function delayedCall(t,e,r,i){return new Tween(e,0,{immediateRender:!1,lazy:!1,overwrite:!1,delay:t,onComplete:e,onReverseComplete:e,onCompleteParams:r,onReverseCompleteParams:r,callbackScope:i})},Tween.fromTo=function fromTo(t,e,r){return Ya(2,arguments)},Tween.set=function set(t,e){return e.duration=0,e.repeatDelay||(e.repeat=0),new Tween(t,e)},Tween.killTweensOf=function killTweensOf(t,e,r){return I.killTweensOf(t,e,r)},Tween}(Xt);ta(te.prototype,{_targets:[],_lazy:0,_startAt:0,_op:0,_onInit:0}),ja("staggerTo,staggerFrom,staggerFromTo",function(r){te[r]=function(){var t=new Gt,e=Ct.call(arguments,0);return e.splice("staggerFromTo"===r?5:4,0,0),t[r].apply(t,e)}});function qc(t,e,r){return t.setAttribute(e,r)}function yc(t,e,r,i){i.mSet(t,e,i.m.call(i.tween,r,i.mt),i)}var ie=function _setterPlain(t,e,r){return t[e]=r},ae=function _setterFunc(t,e,r){return t[e](r)},se=function _setterFuncWithParam(t,e,r,i){return t[e](i.fp,r)},ue=function _getSetter(t,e){return s(t[e])?ae:u(t[e])&&t.setAttribute?qc:ie},fe=function _renderPlain(t,e){return e.set(e.t,e.p,Math.round(1e6*(e.s+e.c*t))/1e6,e)},de=function _renderBoolean(t,e){return e.set(e.t,e.p,!!(e.s+e.c*t),e)},pe=function _renderComplexString(t,e){var r=e._pt,i="";if(!t&&e.b)i=e.b;else if(1===t&&e.e)i=e.e;else{for(;r;)i=r.p+(r.m?r.m(r.s+r.c*t):Math.round(1e4*(r.s+r.c*t))/1e4)+i,r=r._next;i+=e.c}e.set(e.t,e.p,i,e)},_e=function _renderPropTweens(t,e){for(var r=e._pt;r;)r.r(t,r.d),r=r._next},ve=function _addPluginModifier(t,e,r,i){for(var n,a=this._pt;a;)n=a._next,a.p===i&&a.modifier(t,e,r),a=n},Te=function _killPropTweensOf(t){for(var e,r,i=this._pt;i;)r=i._next,i.p===t&&!i.op||i.op===t?Ba(this,i,"_pt"):i.dep||(e=1),i=r;return!e},be=function _sortPropTweensByPriority(t){for(var e,r,i,n,a=t._pt;a;){for(e=a._next,r=i;r&&r.pr>a.pr;)r=r._next;(a._prev=r?r._prev:n)?a._prev._next=a:i=a,(a._next=r)?r._prev=a:n=a,a=e}t._pt=i},we=(PropTween.prototype.modifier=function modifier(t,e,r){this.mSet=this.mSet||this.set,this.set=yc,this.m=t,this.mt=r,this.tween=e},PropTween);function PropTween(t,e,r,i,n,a,s,o,u){this.t=e,this.s=i,this.c=n,this.p=r,this.r=a||fe,this.d=s||this,this.set=o||ie,this.pr=u||0,(this._next=t)&&(t._prev=this)}ja(Tt+"parent,duration,ease,delay,overwrite,runBackwards,startAt,yoyo,immediateRender,repeat,repeatDelay,data,paused,reversed,lazy,callbackScope,stringFilter,id,yoyoEase,stagger,inherit,repeatRefresh,keyframes,autoRevert,scrollTrigger,easeReverse",function(t){return dt[t]=1}),ht.TweenMax=ht.TweenLite=te,ht.TimelineLite=ht.TimelineMax=Gt,I=new Gt({sortChildren:!1,defaults:j,autoRemoveChildren:!0,id:"root",smoothChildTiming:!0}),Y.stringFilter=Ib;function Gc(t){return(Oe[t]||Me).map(function(t){return t()})}function Hc(){var t=Date.now(),o=[];2<t-Ce&&(Gc("matchMediaInit"),ke.forEach(function(t){var e,r,i,n,a=t.queries,s=t.conditions;for(r in a)(e=h.matchMedia(a[r]).matches)&&(i=1),e!==s[r]&&(s[r]=e,n=1);n&&(t.revert(),i&&o.push(t))}),Gc("matchMediaRevert"),o.forEach(function(e){return e.onMatch(e,function(t){return e.add(null,t)})}),Ce=t,Gc("matchMedia"))}var xe,ke=[],Oe={},Me=[],Ce=0,Pe=0,Se=((xe=Context.prototype).add=function add(t,i,n){function Lw(){var t,e=l,r=a.selector;return e&&e!==a&&e.data.push(a),n&&(a.selector=fb(n)),l=a,t=i.apply(a,arguments),s(t)&&a._r.push(t),l=e,a.selector=r,a.isReverted=!1,t}s(t)&&(n=i,i=t,t=s);var a=this;return a.last=Lw,t===s?Lw(a,function(t){return a.add(null,t)}):t?a[t]=Lw:Lw},xe.ignore=function ignore(t){var e=l;l=null,t(this),l=e},xe.getTweens=function getTweens(){var e=[];return this.data.forEach(function(t){return t instanceof Context?e.push.apply(e,t.getTweens()):t instanceof te&&!(t.parent&&"nested"===t.parent.data)&&e.push(t)}),e},xe.clear=function clear(){this._r.length=this.data.length=0},xe.kill=function kill(i,t){var n=this;if(i?function(){for(var t,e=n.getTweens(),r=n.data.length;r--;)"isFlip"===(t=n.data[r]).data&&(t.revert(),t.getChildren(!0,!0,!1).forEach(function(t){return e.splice(e.indexOf(t),1)}));for(e.map(function(t){return{g:t._dur||t._delay||t._sat&&!t._sat.vars.immediateRender?t.globalTime(0):-1/0,t:t}}).sort(function(t,e){return e.g-t.g||-1/0}).forEach(function(t){return t.t.revert(i)}),r=n.data.length;r--;)(t=n.data[r])instanceof Gt?"nested"!==t.data&&(t.scrollTrigger&&t.scrollTrigger.revert(),t.kill()):t instanceof te||!t.revert||t.revert(i);n._r.forEach(function(t){return t(i,n)}),n.isReverted=!0}():this.data.forEach(function(t){return t.kill&&t.kill()}),this.clear(),t){for(var e=ke.length;e--;)ke[e].id===this.id&&ke.splice(e,1);this._mqs&&this._mqs.forEach(function(t){return t.removeListener?t.removeListener(Hc):t.removeEventListener("change",Hc)}),this._mqs=null}},xe.revert=function revert(t){this.kill(t||{})},Context);function Context(t,e){this.selector=e&&fb(e),this.data=[],this._r=[],this.isReverted=!1,this.id=Pe++,t&&this.add(t)}var De,Re=((De=MatchMedia.prototype).add=function add(t,e,r){v(t)||(t={matches:t});var i,n,a,s=new Se(0,r||this.scope),o=s.conditions={};for(n in l&&!s.selector&&(s.selector=l.selector),this.contexts.push(s),e=s.add("onMatch",e),s.queries=t)"all"===n?a=1:(i=h.matchMedia(t[n]))&&(ke.indexOf(s)<0&&ke.push(s),(o[n]=i.matches)&&(a=1),i.addListener?i.addListener(Hc):i.addEventListener("change",Hc),(s._mqs||(s._mqs=[])).push(i));return a&&e(s,function(t){return s.add(null,t)}),this},De.revert=function revert(t){this.kill(t||{})},De.kill=function kill(e){this.contexts.forEach(function(t){return t.kill(e,!0)})},MatchMedia);function MatchMedia(t){this.contexts=[],this.scope=t,l&&l.data.push(this)}var Ee={registerPlugin:function registerPlugin(){for(var t=arguments.length,e=new Array(t),r=0;r<t;r++)e[r]=arguments[r];e.forEach(function(t){return zb(t)})},timeline:function timeline(t){return new Gt(t)},getTweensOf:function getTweensOf(t,e){return I.getTweensOf(t,e)},getProperty:function getProperty(i,t,e,n){r(i)&&(i=Pt(i)[0]);var a=ha(i||{}).get,s=e?sa:ra;return"native"===e&&(e=""),i?t?s((mt[t]&&mt[t].get||a)(i,t,e,n)):function(t,e,r){return s((mt[t]&&mt[t].get||a)(i,t,e,r))}:i},quickSetter:function quickSetter(r,e,i){if(1<(r=Pt(r)).length){var n=r.map(function(t){return Fe.quickSetter(t,e,i)}),a=n.length;return function(t){for(var e=a;e--;)n[e](t)}}r=r[0]||{};var s=mt[e],o=ha(r),u=o.harness&&(o.harness.aliases||{})[e]||e,h=s?function(t){var e=new s;c._pt=0,e.init(r,i?t+i:t,c,0,[r]),e.render(1,e),c._pt&&_e(1,c)}:o.set(r,u);return s?h:function(t){return h(r,u,i?t+i:t,o,1)}},quickTo:function quickTo(t,i,e){function ey(t,e,r){return n.resetTo(i,t,e,r)}var r,n=Fe.to(t,ta(((r={})[i]="+=0.1",r.paused=!0,r.stagger=0,r),e||{}));return ey.tween=n,ey},isTweening:function isTweening(t){return 0<I.getTweensOf(t,!0).length},defaults:function defaults(t){return t&&t.ease&&(t.ease=jt(t.ease,j.ease)),wa(j,t||{})},config:function config(t){return wa(Y,t||{})},registerEffect:function registerEffect(t){var i=t.name,n=t.effect,e=t.plugins,a=t.defaults,r=t.extendTimeline;(e||"").split(",").forEach(function(t){return t&&!mt[t]&&!ht[t]&&T(i+" effect requires "+t+" plugin.")}),gt[i]=function(t,e,r){return n(Pt(t),ta(e||{},a),r)},r&&(Gt.prototype[i]=function(t,e,r){return this.add(gt[i](t,v(e)?e:(r=e)&&{},this),r)})},registerEase:function registerEase(t,e){Bt[t]=jt(e)},parseEase:function parseEase(t,e){return arguments.length?jt(t,e):Bt},getById:function getById(t){return I.getById(t)},exportRoot:function exportRoot(t,e){void 0===t&&(t={});var r,i,n=new Gt(t);for(n.smoothChildTiming=w(t.smoothChildTiming),I.remove(n),n._dp=0,n._time=n._tTime=I._time,r=I._first;r;)i=r._next,!e&&!r._dur&&r instanceof te&&r.vars.onComplete===r._targets[0]||Na(n,r,r._start-r._delay),r=i;return Na(I,n,0),n},context:function context(t,e){return t?new Se(t,e):l},matchMedia:function matchMedia(t){return new Re(t)},matchMediaRefresh:function matchMediaRefresh(){return ke.forEach(function(t){var e,r,i=t.conditions;for(r in i)i[r]&&(i[r]=!1,e=1);e&&t.revert()})||Hc()},addEventListener:function addEventListener(t,e){var r=Oe[t]||(Oe[t]=[]);~r.indexOf(e)||r.push(e)},removeEventListener:function removeEventListener(t,e){var r=Oe[t],i=r&&r.indexOf(e);0<=i&&r.splice(i,1)},utils:{wrap:function wrap(e,t,r){var i=t-e;return K(e)?ob(e,wrap(0,e.length),t):Za(r,function(t){return(i+(t-e)%i)%i+e})},wrapYoyo:function wrapYoyo(e,t,r){var i=t-e,n=2*i;return K(e)?ob(e,wrapYoyo(0,e.length-1),t):Za(r,function(t){return e+(i<(t=(n+(t-e)%n)%n||0)?n-t:t)})},distribute:hb,random:kb,snap:jb,normalize:function normalize(t,e,r){return St(t,e,0,1,r)},getUnit:_a,clamp:function clamp(e,r,t){return Za(t,function(t){return Mt(e,r,t)})},splitColor:Db,toArray:Pt,selector:fb,mapRange:St,pipe:function pipe(){for(var t=arguments.length,e=new Array(t),r=0;r<t;r++)e[r]=arguments[r];return function(t){return e.reduce(function(t,e){return e(t)},t)}},unitize:function unitize(e,r){return function(t){return e(parseFloat(t))+(r||_a(t))}},interpolate:function interpolate(e,i,t,n){var a=isNaN(e+i)?0:function(t){return(1-t)*e+t*i};if(!a){var s,o,u,h,l,f=r(e),c={};if(!0===t&&(n=1)&&(t=null),f)e={p:e},i={p:i};else if(K(e)&&!K(i)){for(u=[],h=e.length,l=h-2,o=1;o<h;o++)u.push(interpolate(e[o-1],e[o]));h--,a=function func(t){t*=h;var e=Math.min(l,~~t);return u[e](t-e)},t=i}else n||(e=bt(K(e)?[]:{},e));if(!u){for(s in i)Ht.call(c,e,s,"get",i[s]);a=function func(t){return _e(t,c)||(f?e.p:e)}}}return Za(t,a)},shuffle:gb},install:R,effects:gt,ticker:Lt,updateRoot:Gt.updateRoot,plugins:mt,globalTimeline:I,core:{PropTween:we,globals:U,Tween:te,Timeline:Gt,Animation:Xt,getCache:ha,_removeLinkedListItem:Ba,reverting:function reverting(){return L},context:function context(t){return t&&l&&(l.data.push(t),t._ctx=l),l},suppressOverwrites:function suppressOverwrites(t){return F=t}}};ja("to,from,fromTo,delayedCall,set,killTweensOf",function(t){return Ee[t]=te[t]}),Lt.add(Gt.updateRoot),c=Ee.to({},{duration:0});function Lc(t,e){for(var r=t._pt;r&&r.p!==e&&r.op!==e&&r.fp!==e;)r=r._next;return r}function Nc(t,a){return{name:t,headless:1,rawVars:1,init:function init(t,n,e){e._onInit=function(t){var e,i;if(r(n)&&(e={},ja(n,function(t){return e[t]=1}),n=e),a){for(i in e={},n)e[i]=a(n[i]);n=e}!function _addModifiers(t,e){var r,i,n,a=t._targets;for(r in e)for(i=a.length;i--;)(n=(n=t._ptLookup[i][r])&&n.d)&&(n._pt&&(n=Lc(n,r)),n&&n.modifier&&n.modifier(e[r],t,a[i],r))}(t,n)}}}}var Fe=Ee.registerPlugin({name:"attr",init:function init(t,e,r,i,n){var a,s,o;for(a in this.tween=r,e)o=t.getAttribute(a)||"",(s=this.add(t,"setAttribute",(o||0)+"",e[a],i,n,0,0,a)).op=a,s.b=o,this._props.push(a)},render:function render(t,e){for(var r=e._pt;r;)L?r.set(r.t,r.p,r.b,r):r.r(t,r.d),r=r._next}},{name:"endArray",headless:1,init:function init(t,e){for(var r=e.length;r--;)this.add(t,r,t[r]||0,e[r],0,0,0,0,0,1)}},Nc("roundProps",ib),Nc("modifiers"),Nc("snap",jb))||Ee;te.version=Gt.version=Fe.version="3.15.1",o=1,x()&&It();function xd(t,e){return e.set(e.t,e.p,Math.round(1e4*(e.s+e.c*t))/1e4+e.u,e)}function yd(t,e){return e.set(e.t,e.p,1===t?e.e:Math.round(1e4*(e.s+e.c*t))/1e4+e.u,e)}function zd(t,e){return e.set(e.t,e.p,t?Math.round(1e4*(e.s+e.c*t))/1e4+e.u:e.b,e)}function Ad(t,e){return e.set(e.t,e.p,1===t?e.e:t?Math.round(1e4*(e.s+e.c*t))/1e4+e.u:e.b,e)}function Bd(t,e){var r=e.s+e.c*t;e.set(e.t,e.p,~~(r+(r<0?-.5:.5))+e.u,e)}function Cd(t,e){return e.set(e.t,e.p,t?e.e:e.b,e)}function Dd(t,e){return e.set(e.t,e.p,1!==t?e.b:e.e,e)}function Ed(t,e,r){return t.style[e]=r}function Fd(t,e,r){return t.style.setProperty(e,r)}function Gd(t,e,r){return t._gsap[e]=r}function Hd(t,e,r){return t._gsap.scaleX=t._gsap.scaleY=r}function Id(t,e,r,i,n){var a=t._gsap;a.scaleX=a.scaleY=r,a.renderTransform(n,a)}function Jd(t,e,r,i,n){var a=t._gsap;a[e]=r,a.renderTransform(n,a)}function Md(t,e){var r=this,i=this.target,n=i.style,a=i._gsap;if(t in ur&&n){if(this.tfm=this.tfm||{},"transform"===t)return _r.transform.split(",").forEach(function(t){return Md.call(r,t,e)});if(~(t=_r[t]||t).indexOf(",")?t.split(",").forEach(function(t){return r.tfm[t]=wr(i,t)}):this.tfm[t]=a.x?a[t]:wr(i,t),t===gr&&(this.tfm.zOrigin=a.zOrigin),0<=this.props.indexOf(mr))return;a.svg&&(this.svgo=i.getAttribute("data-svg-origin"),this.props.push(gr,e,"")),t=mr}(n||e)&&this.props.push(t,e,n[t])}function Nd(t){t.translate&&(t.removeProperty("translate"),t.removeProperty("scale"),t.removeProperty("rotate"))}function Od(){var t,e,r=this.props,i=this.target,n=i.style,a=i._gsap;for(t=0;t<r.length;t+=3)r[t+1]?2===r[t+1]?i[r[t]](r[t+2]):i[r[t]]=r[t+2]:r[t+2]?n[r[t]]=r[t+2]:n.removeProperty("--"===r[t].substr(0,2)?r[t]:r[t].replace(cr,"-$1").toLowerCase());if(this.tfm){for(e in this.tfm)a[e]=this.tfm[e];a.svg&&(a.renderTransform(),i.setAttribute("data-svg-origin",this.svgo||"")),(t=je())&&t.isStart||n[mr]||(Nd(n),a.zOrigin&&n[gr]&&(n[gr]+=" "+a.zOrigin+"px",a.zOrigin=0,a.renderTransform()),a.uncache=1)}}function Pd(t,e){var r={target:t,props:[],revert:Od,save:Md};return t._gsap||Fe.core.getCache(t),e&&t.style&&t.nodeType&&e.split(",").forEach(function(t){return r.save(t)}),r}function Rd(t,e){var r=Ie.createElementNS?Ie.createElementNS((e||"http://www.w3.org/1999/xhtml").replace(/^https/,"http"),t):Ie.createElement(t);return r&&r.style?r:Ie.createElement(t)}function Sd(t,e,r){var i=getComputedStyle(t);return i[e]||i.getPropertyValue(e.replace(cr,"-$1").toLowerCase())||i.getPropertyValue(e)||!r&&Sd(t,yr(e)||e,1)||""}function Vd(){(function _windowExists(){return"undefined"!=typeof window})()&&window.document&&(Le=window,Ie=Le.document,Be=Ie.documentElement,Ue=Rd("div")||{style:{}},Rd("div"),mr=yr(mr),gr=mr+"Origin",Ue.style.cssText="border-width:0;line-height:0;position:absolute;padding:0",Ve=!!yr("perspective"),je=Fe.core.reverting,Ne=1)}function Wd(t){var e,r=t.ownerSVGElement,i=Rd("svg",r&&r.getAttribute("xmlns")||"http://www.w3.org/2000/svg"),n=t.cloneNode(!0);n.style.display="block",i.appendChild(n),Be.appendChild(i);try{e=n.getBBox()}catch(t){}return i.removeChild(n),Be.removeChild(i),e}function Xd(t,e){for(var r=e.length;r--;)if(t.hasAttribute(e[r]))return t.getAttribute(e[r])}function Yd(e){var r,i;try{r=e.getBBox()}catch(t){r=Wd(e),i=1}return r&&(r.width||r.height)||i||(r=Wd(e)),!r||r.width||r.x||r.y?r:{x:+Xd(e,["x","cx","x1"])||0,y:+Xd(e,["y","cy","y1"])||0,width:0,height:0}}function Zd(t){return!(!t.getCTM||t.parentNode&&!t.ownerSVGElement||!Yd(t))}function $d(t,e){if(e){var r,i=t.style;e in ur&&e!==gr&&(e=mr),i.removeProperty?("ms"!==(r=e.substr(0,2))&&"webkit"!==e.substr(0,6)||(e="-"+e),i.removeProperty("--"===r?e:e.replace(cr,"-$1").toLowerCase())):i.removeAttribute(e)}}function _d(t,e,r,i,n,a){var s=new we(t._pt,e,r,0,1,a?Dd:Cd);return(t._pt=s).b=i,s.e=n,t._props.push(r),s}function ce(t,e,r,i){var n,a,s,o,u=parseFloat(r)||0,h=(r+"").trim().substr((u+"").length)||"px",l=Ue.style,f=dr.test(e),c="svg"===t.tagName.toLowerCase(),d=(c?"client":"offset")+(f?"Width":"Height"),p="px"===i,_="%"===i;if(i===h||!u||Tr[i]||Tr[h])return u;if("px"===h||p||(u=ce(t,e,r,"px")),o=t.getCTM&&Zd(t),(_||"%"===h)&&(ur[e]||~e.indexOf("adius")))return n=o?t.getBBox()[f?"width":"height"]:t[d],ka(_?u/n*100:u/100*n);if(l[f?"width":"height"]=100+(p?h:i),a="rem"!==i&&~e.indexOf("adius")||"em"===i&&t.appendChild&&!c?t:t.parentNode,o&&(a=(t.ownerSVGElement||{}).parentNode),a&&a!==Ie&&a.appendChild||(a=Ie.body),(s=a._gsap)&&_&&s.width&&f&&s.time===Lt.time&&!s.uncache)return ka(u/s.width*100);if(!_||"height"!==e&&"width"!==e)!_&&"%"!==h||br[Sd(a,"display")]||(l.position=Sd(t,"position")),a===t&&(l.position="static"),a.appendChild(Ue),n=Ue[d],a.removeChild(Ue),l.position="absolute";else{var m=t.style[e];t.style[e]=100+i,n=t[d],m?t.style[e]=m:$d(t,e)}return f&&_&&((s=ha(a)).time=Lt.time,s.width=a[d]),ka(p?n*u/100:n&&u?100/n*u:0)}function ee(t,e,r,i){if(!r||"none"===r){var n=yr(e,t,1),a=n&&Sd(t,n,1);a&&a!==r?(e=n,r=a):"borderColor"===e&&(r=Sd(t,"borderTopColor"))}var s,o,u,h,l,f,c,d,p,_,m,g=new we(this._pt,t.style,e,0,1,pe),v=0,y=0;if(g.b=r,g.e=i,r+="","var(--"===(i+="").substring(0,6)&&(i=Sd(t,i.substring(4,i.indexOf(")")))),"auto"===i&&(f=t.style[e],t.style[e]=i,i=Sd(t,e)||i,f?t.style[e]=f:$d(t,e)),Ib(s=[r,i]),i=s[1],u=(r=s[0]).match(nt)||[],(i.match(nt)||[]).length){for(;o=nt.exec(i);)c=o[0],p=i.substring(v,o.index),l?l=(l+1)%5:"rgba("!==p.substr(-5)&&"hsla("!==p.substr(-5)||(l=1),c!==(f=u[y++]||"")&&(h=parseFloat(f)||0,m=f.substr((h+"").length),"="===c.charAt(1)&&(c=ma(h,c)+m),d=parseFloat(c),_=c.substr((d+"").length),v=nt.lastIndex-_.length,_||(_=_||Y.units[e]||m,v===i.length&&(i+=_,g.e+=_)),m!==_&&(h=ce(t,e,f,_)||0),g._pt={_next:g._pt,p:p||1===y?p:",",s:h,c:d-h,m:l&&l<4||"zIndex"===e?Math.round:0});g.c=v<i.length?i.substring(v,i.length):""}else g.r="display"===e&&"none"===i?Dd:Cd;return st.test(i)&&(g.e=0),this._pt=g}function ge(t){var e=t.split(" "),r=e[0],i=e[1]||"50%";return"top"!==r&&"bottom"!==r&&"left"!==i&&"right"!==i||(t=r,r=i,i=t),e[0]=xr[r]||r,e[1]=xr[i]||i,e.join(" ")}function he(t,e){if(e.tween&&e.tween._time===e.tween._dur){var r,i,n,a=e.t,s=a.style,o=e.u,u=a._gsap;if("all"===o||!0===o)s.cssText="",i=1;else for(n=(o=o.split(",")).length;-1<--n;)r=o[n],ur[r]&&(i=1,r="transformOrigin"===r?gr:mr),$d(a,r);i&&($d(a,mr),u&&(u.svg&&a.removeAttribute("transform"),s.scale=s.rotate=s.translate="none",Cr(a,1),u.uncache=1,Nd(s)))}}function le(t){return"matrix(1, 0, 0, 1, 0, 0)"===t||"none"===t||!t}function me(t){var e=Sd(t,mr);return le(e)?Or:e.substr(7).match(it).map(ka)}function ne(t,e){var r,i,n,a,s=t._gsap||ha(t),o=t.style,u=me(t);return s.svg&&t.getAttribute("transform")?"1,0,0,1,0,0"===(u=[(n=t.transform.baseVal.consolidate().matrix).a,n.b,n.c,n.d,n.e,n.f]).join(",")?Or:u:(u!==Or||t.offsetParent||t===Be||s.svg||(n=o.display,o.display="block",(r=t.parentNode)&&(t.offsetParent||t.getBoundingClientRect().width)||(a=1,i=t.nextElementSibling,Be.appendChild(t)),u=me(t),n?o.display=n:$d(t,"display"),a&&(i?r.insertBefore(t,i):r?r.appendChild(t):Be.removeChild(t))),e&&6<u.length?[u[0],u[1],u[4],u[5],u[12],u[13]]:u)}function oe(t,e,r,i,n,a){var s,o,u,h=t._gsap,l=n||ne(t,!0),f=h.xOrigin||0,c=h.yOrigin||0,d=h.xOffset||0,p=h.yOffset||0,_=l[0],m=l[1],g=l[2],v=l[3],y=l[4],T=l[5],b=e.split(" "),w=parseFloat(b[0])||0,x=parseFloat(b[1])||0;r?l!==Or&&(o=_*v-m*g)&&(u=w*(-m/o)+x*(_/o)-(_*T-m*y)/o,w=w*(v/o)+x*(-g/o)+(g*T-v*y)/o,x=u):(w=(s=Yd(t)).x+(~b[0].indexOf("%")?w/100*s.width:w),x=s.y+(~(b[1]||b[0]).indexOf("%")?x/100*s.height:x)),i||!1!==i&&h.smooth?(y=w-f,T=x-c,h.xOffset=d+(y*_+T*g)-y,h.yOffset=p+(y*m+T*v)-T):h.xOffset=h.yOffset=0,h.xOrigin=w,h.yOrigin=x,h.smooth=!!i,h.origin=e,h.originIsAbsolute=!!r,t.style[gr]="0px 0px",a&&(_d(a,h,"xOrigin",f,w),_d(a,h,"yOrigin",c,x),_d(a,h,"xOffset",d,h.xOffset),_d(a,h,"yOffset",p,h.yOffset)),t.setAttribute("data-svg-origin",w+" "+x)}function re(t,e,r){var i=_a(e);return ka(parseFloat(e)+parseFloat(ce(t,"x",r+"px",i)))+i}function ye(t,e,i,n,a){var s,o,u=360,h=r(a),l=parseFloat(a)*(h&&~a.indexOf("rad")?hr:1)-n,f=n+l+"deg";return h&&("short"===(s=a.split("_")[1])&&(l%=u)!==l%180&&(l+=l<0?u:-u),"cw"===s&&l<0?l=(l+36e9)%u-~~(l/u)*u:"ccw"===s&&0<l&&(l=(l-36e9)%u-~~(l/u)*u)),t._pt=o=new we(t._pt,e,i,n,l,yd),o.e=f,o.u="deg",t._props.push(i),o}function ze(t,e){for(var r in e)t[r]=e[r];return t}function Ae(t,e,r){var i,n,a,s,o,u,h,l=ze({},r._gsap),f=r.style;for(n in l.svg?(a=r.getAttribute("transform"),r.setAttribute("transform",""),f[mr]=e,i=Cr(r,1),$d(r,mr),r.setAttribute("transform",a)):(a=getComputedStyle(r)[mr],f[mr]=e,i=Cr(r,1),f[mr]=a),ur)(a=l[n])!==(s=i[n])&&"perspective,force3D,transformOrigin,svgOrigin".indexOf(n)<0&&(o=_a(a)!==(h=_a(s))?ce(r,n,a,h):parseFloat(a),u=parseFloat(s),t._pt=new we(t._pt,i,n,o,u-o,xd),t._pt.u=h||0,t._props.push(n));ze(i,l)}var Le,Ie,Be,Ne,Ue,Ye,je,Ve,qe=Bt.Power0,Xe=Bt.Power1,Ge=Bt.Power2,Ze=Bt.Power3,We=Bt.Power4,He=Bt.Linear,$e=Bt.Quad,Qe=Bt.Cubic,Je=Bt.Quart,Ke=Bt.Quint,tr=Bt.Strong,er=Bt.Elastic,rr=Bt.Back,ir=Bt.SteppedEase,nr=Bt.Bounce,ar=Bt.Sine,sr=Bt.Expo,or=Bt.Circ,ur={},hr=180/Math.PI,lr=Math.PI/180,fr=Math.atan2,cr=/([A-Z])/g,dr=/(left|right|width|margin|padding|x)/i,pr=/[\s,\(]\S/,_r={autoAlpha:"opacity,visibility",scale:"scaleX,scaleY",alpha:"opacity"},mr="transform",gr=mr+"Origin",vr="O,Moz,ms,Ms,Webkit".split(","),yr=function _checkPropPrefix(t,e,r){var i=(e||Ue).style,n=5;if(t in i&&!r)return t;for(t=t.charAt(0).toUpperCase()+t.substr(1);n--&&!(vr[n]+t in i););return n<0?null:(3===n?"ms":0<=n?vr[n]:"")+t},Tr={deg:1,rad:1,turn:1},br={grid:1,flex:1},wr=function _get(t,e,r,i){var n;return Ne||Vd(),e in _r&&"transform"!==e&&~(e=_r[e]).indexOf(",")&&(e=e.split(",")[0]),ur[e]&&"transform"!==e?(n=Cr(t,i),n="transformOrigin"!==e?n[e]:n.svg?n.origin:Pr(Sd(t,gr))+" "+n.zOrigin+"px"):(n=t.style[e])&&"auto"!==n&&!i&&!~(n+"").indexOf("calc(")||(n=kr[e]&&kr[e](t,e,r)||Sd(t,e)||ia(t,e)||("opacity"===e?1:0)),r&&!~(n+"").trim().indexOf(" ")?ce(t,e,n,r)+r:n},xr={top:"0%",bottom:"100%",left:"0%",right:"100%",center:"50%"},kr={clearProps:function clearProps(t,e,r,i,n){if("isFromStart"!==n.data){var a=t._pt=new we(t._pt,e,r,0,0,he);return a.u=i,a.pr=-10,a.tween=n,t._props.push(r),1}}},Or=[1,0,0,1,0,0],Mr={},Cr=function _parseTransform(t,e){var r=t._gsap||new qt(t);if("x"in r&&!e&&!r.uncache)return r;var i,n,a,s,o,u,h,l,f,c,d,p,_,m,g,v,y,T,b,w,x,k,O,M,C,P,S,A,D,z,R,E,F=t.style,L=r.scaleX<0,I="deg",B=getComputedStyle(t),N=Sd(t,gr)||"0";return i=n=a=u=h=l=f=c=d=0,s=o=1,r.svg=!(!t.getCTM||!Zd(t)),B.translate&&("none"===B.translate&&"none"===B.scale&&"none"===B.rotate||(F[mr]=("none"!==B.translate?"translate3d("+(B.translate+" 0 0").split(" ").slice(0,3).join(", ")+") ":"")+("none"!==B.rotate?"rotate("+B.rotate+") ":"")+("none"!==B.scale?"scale("+B.scale.split(" ").join(",")+") ":"")+("none"!==B[mr]?B[mr]:"")),F.scale=F.rotate=F.translate="none"),m=ne(t,r.svg),r.svg&&(M=r.uncache?(C=t.getBBox(),N=r.xOrigin-C.x+"px "+(r.yOrigin-C.y)+"px",""):!e&&t.getAttribute("data-svg-origin"),oe(t,M||N,!!M||r.originIsAbsolute,!1!==r.smooth,m)),p=r.xOrigin||0,_=r.yOrigin||0,m!==Or&&(T=m[0],b=m[1],w=m[2],x=m[3],i=k=m[4],n=O=m[5],6===m.length?(s=Math.sqrt(T*T+b*b),o=Math.sqrt(x*x+w*w),u=T||b?fr(b,T)*hr:0,(f=w||x?fr(w,x)*hr+u:0)&&(o*=Math.abs(Math.cos(f*lr))),r.svg&&(i-=p-(p*T+_*w),n-=_-(p*b+_*x))):(E=m[6],z=m[7],S=m[8],A=m[9],D=m[10],R=m[11],i=m[12],n=m[13],a=m[14],h=(g=fr(E,D))*hr,g&&(M=k*(v=Math.cos(-g))+S*(y=Math.sin(-g)),C=O*v+A*y,P=E*v+D*y,S=k*-y+S*v,A=O*-y+A*v,D=E*-y+D*v,R=z*-y+R*v,k=M,O=C,E=P),l=(g=fr(-w,D))*hr,g&&(v=Math.cos(-g),R=x*(y=Math.sin(-g))+R*v,T=M=T*v-S*y,b=C=b*v-A*y,w=P=w*v-D*y),u=(g=fr(b,T))*hr,g&&(M=T*(v=Math.cos(g))+b*(y=Math.sin(g)),C=k*v+O*y,b=b*v-T*y,O=O*v-k*y,T=M,k=C),h&&359.9<Math.abs(h)+Math.abs(u)&&(h=u=0,l=180-l),s=ka(Math.sqrt(T*T+b*b+w*w)),o=ka(Math.sqrt(O*O+E*E)),g=fr(k,O),f=2e-4<Math.abs(g)?g*hr:0,d=R?1/(R<0?-R:R):0),r.svg&&(M=t.getAttribute("transform"),r.forceCSS=t.setAttribute("transform","")||!le(Sd(t,mr)),M&&t.setAttribute("transform",M))),90<Math.abs(f)&&Math.abs(f)<270&&(L?(s*=-1,f+=u<=0?180:-180,u+=u<=0?180:-180):(o*=-1,f+=f<=0?180:-180)),e=e||r.uncache,r.x=i-((r.xPercent=i&&(!e&&r.xPercent||(Math.round(t.offsetWidth/2)===Math.round(-i)?-50:0)))?t.offsetWidth*r.xPercent/100:0)+"px",r.y=n-((r.yPercent=n&&(!e&&r.yPercent||(Math.round(t.offsetHeight/2)===Math.round(-n)?-50:0)))?t.offsetHeight*r.yPercent/100:0)+"px",r.z=a+"px",r.scaleX=ka(s),r.scaleY=ka(o),r.rotation=ka(u)+I,r.rotationX=ka(h)+I,r.rotationY=ka(l)+I,r.skewX=f+I,r.skewY=c+I,r.transformPerspective=d+"px",(r.zOrigin=parseFloat(N.split(" ")[2])||!e&&r.zOrigin||0)&&(F[gr]=Pr(N)),r.xOffset=r.yOffset=0,r.force3D=Y.force3D,r.renderTransform=r.svg?Er:Ve?Rr:Sr,r.uncache=0,r},Pr=function _firstTwoOnly(t){return(t=t.split(" "))[0]+" "+t[1]},Sr=function _renderNon3DTransforms(t,e){e.z="0px",e.rotationY=e.rotationX="0deg",e.force3D=0,Rr(t,e)},Ar="0deg",Dr="0px",zr=") ",Rr=function _renderCSSTransforms(t,e){var r=e||this,i=r.xPercent,n=r.yPercent,a=r.x,s=r.y,o=r.z,u=r.rotation,h=r.rotationY,l=r.rotationX,f=r.skewX,c=r.skewY,d=r.scaleX,p=r.scaleY,_=r.transformPerspective,m=r.force3D,g=r.target,v=r.zOrigin,y="",T="auto"===m&&t&&1!==t||!0===m;if(v&&(l!==Ar||h!==Ar)){var b,w=parseFloat(h)*lr,x=Math.sin(w),k=Math.cos(w);w=parseFloat(l)*lr,b=Math.cos(w),a=re(g,a,x*b*-v),s=re(g,s,-Math.sin(w)*-v),o=re(g,o,k*b*-v+v)}_!==Dr&&(y+="perspective("+_+zr),(i||n)&&(y+="translate("+i+"%, "+n+"%) "),!T&&a===Dr&&s===Dr&&o===Dr||(y+=o!==Dr||T?"translate3d("+a+", "+s+", "+o+") ":"translate("+a+", "+s+zr),u!==Ar&&(y+="rotate("+u+zr),h!==Ar&&(y+="rotateY("+h+zr),l!==Ar&&(y+="rotateX("+l+zr),f===Ar&&c===Ar||(y+="skew("+f+", "+c+zr),1===d&&1===p||(y+="scale("+d+", "+p+zr),g.style[mr]=y||"translate(0, 0)"},Er=function _renderSVGTransforms(t,e){var r,i,n,a,s,o=e||this,u=o.xPercent,h=o.yPercent,l=o.x,f=o.y,c=o.rotation,d=o.skewX,p=o.skewY,_=o.scaleX,m=o.scaleY,g=o.target,v=o.xOrigin,y=o.yOrigin,T=o.xOffset,b=o.yOffset,w=o.forceCSS,x=parseFloat(l),k=parseFloat(f);c=parseFloat(c),d=parseFloat(d),(p=parseFloat(p))&&(d+=p=parseFloat(p),c+=p),c||d?(c*=lr,d*=lr,r=Math.cos(c)*_,i=Math.sin(c)*_,n=Math.sin(c-d)*-m,a=Math.cos(c-d)*m,d&&(p*=lr,s=Math.tan(d-p),n*=s=Math.sqrt(1+s*s),a*=s,p&&(s=Math.tan(p),r*=s=Math.sqrt(1+s*s),i*=s)),r=ka(r),i=ka(i),n=ka(n),a=ka(a)):(r=_,a=m,i=n=0),(x&&!~(l+"").indexOf("px")||k&&!~(f+"").indexOf("px"))&&(x=ce(g,"x",l,"px"),k=ce(g,"y",f,"px")),(v||y||T||b)&&(x=ka(x+v-(v*r+y*n)+T),k=ka(k+y-(v*i+y*a)+b)),(u||h)&&(s=g.getBBox(),x=ka(x+u/100*s.width),k=ka(k+h/100*s.height)),s="matrix("+r+","+i+","+n+","+a+","+x+","+k+")",g.setAttribute("transform",s),w&&(g.style[mr]=s)};ja("padding,margin,Width,Radius",function(e,r){var t="Right",i="Bottom",n="Left",o=(r<3?["Top",t,i,n]:["Top"+n,"Top"+t,i+t,i+n]).map(function(t){return r<2?e+t:"border"+t+e});kr[1<r?"border"+e:e]=function(e,t,r,i,n){var a,s;if(arguments.length<4)return a=o.map(function(t){return wr(e,t,r)}),5===(s=a.join(" ")).split(a[0]).length?a[0]:s;a=(i+"").split(" "),s={},o.forEach(function(t,e){return s[t]=a[e]=a[e]||a[(e-1)/2|0]}),e.init(t,s,n)}});var Fr,Lr,Ir,Br={name:"css",register:Vd,targetTest:function targetTest(t){return t.style&&t.nodeType},init:function init(t,e,i,n,a){var s,o,u,h,l,f,c,d,p,_,m,g,v,y,T,b,w,x=this._props,k=t.style,O=i.vars.startAt;for(c in Ne||Vd(),this.styles=this.styles||Pd(t),b=this.styles.props,this.tween=i,e)if("autoRound"!==c&&(o=e[c],!mt[c]||!cc(c,e,i,n,t,a)))if(l=typeof o,f=kr[c],"function"===l&&(l=typeof(o=o.call(i,n,t,a))),"string"===l&&~o.indexOf("random(")&&(o=rb(o)),f)f(this,t,c,o,i)&&(T=1);else if("--"===c.substr(0,2))s=(getComputedStyle(t).getPropertyValue(c)+"").trim(),o+="",Et.lastIndex=0,Et.test(s)||(d=_a(s),(p=_a(o))?d!==p&&(s=ce(t,c,s,p)+p):d&&(o+=d)),this.add(k,"setProperty",s,o,n,a,0,0,c),x.push(c),b.push(c,0,k[c]);else if("undefined"!==l){if(O&&c in O?(s="function"==typeof O[c]?O[c].call(i,n,t,a):O[c],r(s)&&~s.indexOf("random(")&&(s=rb(s)),_a(s+"")||"auto"===s||(s+=Y.units[c]||_a(wr(t,c))||""),"="===(s+"").charAt(1)&&(s=wr(t,c))):s=wr(t,c),h=parseFloat(s),(_="string"===l&&"="===o.charAt(1)&&o.substr(0,2))&&(o=o.substr(2)),u=parseFloat(o),c in _r&&("autoAlpha"===c&&(1===h&&"hidden"===wr(t,"visibility")&&u&&(h=0),b.push("visibility",0,k.visibility),_d(this,k,"visibility",h?"inherit":"hidden",u?"inherit":"hidden",!u)),"scale"!==c&&"transform"!==c&&~(c=_r[c]).indexOf(",")&&(c=c.split(",")[0])),m=c in ur){if(this.styles.save(c),w=o,"string"===l&&"var(--"===o.substring(0,6)){if("calc("===(o=Sd(t,o.substring(4,o.indexOf(")")))).substring(0,5)){var M=t.style.perspective;t.style.perspective=o,o=Sd(t,"perspective"),M?t.style.perspective=M:$d(t,"perspective")}u=parseFloat(o)}if(g||((v=t._gsap).renderTransform&&!e.parseTransform||Cr(t,e.parseTransform),y=!1!==e.smoothOrigin&&v.smooth,(g=this._pt=new we(this._pt,k,mr,0,1,v.renderTransform,v,0,-1)).dep=1),"scale"===c)this._pt=new we(this._pt,v,"scaleY",v.scaleY,(_?ma(v.scaleY,_+u):u)-v.scaleY||0,xd),this._pt.u=0,x.push("scaleY",c),c+="X";else{if("transformOrigin"===c){b.push(gr,0,k[gr]),o=ge(o),v.svg?oe(t,o,0,y,0,this):((p=parseFloat(o.split(" ")[2])||0)!==v.zOrigin&&_d(this,v,"zOrigin",v.zOrigin,p),_d(this,k,c,Pr(s),Pr(o)));continue}if("svgOrigin"===c){oe(t,o,1,y,0,this);continue}if(c in Mr){ye(this,v,c,h,_?ma(h,_+o):o);continue}if("smoothOrigin"===c){_d(this,v,"smooth",v.smooth,o);continue}if("force3D"===c){v[c]=o;continue}if("transform"===c){Ae(this,o,t);continue}}}else c in k||(c=yr(c)||c);if(m||(u||0===u)&&(h||0===h)&&!pr.test(o)&&c in k)u=u||0,(d=(s+"").substr((h+"").length))!==(p=_a(o)||(c in Y.units?Y.units[c]:d))&&(h=ce(t,c,s,p)),this._pt=new we(this._pt,m?v:k,c,h,(_?ma(h,_+u):u)-h,m||"px"!==p&&"zIndex"!==c||!1===e.autoRound?xd:Bd),this._pt.u=p||0,m&&w!==o?(this._pt.b=s,this._pt.e=w,this._pt.r=Ad):d!==p&&"%"!==p&&(this._pt.b=s,this._pt.r=zd);else if(c in k)ee.call(this,t,c,s,_?_+o:o);else if(c in t)this.add(t,c,s||t[c],_?_+o:o,n,a);else if("parseTransform"!==c){S(c,o);continue}m||(c in k?b.push(c,0,k[c]):"function"==typeof t[c]?b.push(c,2,t[c]()):b.push(c,1,s||t[c])),x.push(c)}T&&be(this)},render:function render(t,e){if(e.tween._time||!je())for(var r=e._pt;r;)r.r(t,r.d),r=r._next;else e.styles.revert()},get:wr,aliases:_r,getSetter:function getSetter(t,e,r){var i=_r[e];return i&&i.indexOf(",")<0&&(e=i),e in ur&&e!==gr&&(t._gsap.x||wr(t,"x"))?r&&Ye===r?"scale"===e?Hd:Gd:(Ye=r||{})&&("scale"===e?Id:Jd):t.style&&!u(t.style[e])?Ed:~e.indexOf("-")?Fd:ue(t,e)},core:{_removeProperty:$d,_getMatrix:ne}};Fe.utils.checkPrefix=yr,Fe.core.getStyleSaver=Pd,Ir=ja((Fr="x,y,z,scale,scaleX,scaleY,xPercent,yPercent")+","+(Lr="rotation,rotationX,rotationY,skewX,skewY")+",transform,transformOrigin,svgOrigin,force3D,smoothOrigin,transformPerspective",function(t){ur[t]=1}),ja(Lr,function(t){Y.units[t]="deg",Mr[t]=1}),_r[Ir[13]]=Fr+","+Lr,ja("0:translateX,1:translateY,2:translateZ,8:rotate,8:rotationZ,8:rotateZ,9:rotateX,10:rotateY",function(t){var e=t.split(":");_r[e[1]]=Ir[e[0]]}),ja("x,y,z,top,right,bottom,left,width,height,fontSize,padding,margin,perspective",function(t){Y.units[t]="px"}),Fe.registerPlugin(Br);var Nr=Fe.registerPlugin(Br)||Fe,Ur=Nr.core.Tween;e.Back=rr,e.Bounce=nr,e.CSSPlugin=Br,e.Circ=or,e.Cubic=Qe,e.Elastic=er,e.Expo=sr,e.Linear=He,e.Power0=qe,e.Power1=Xe,e.Power2=Ge,e.Power3=Ze,e.Power4=We,e.Quad=$e,e.Quart=Je,e.Quint=Ke,e.Sine=ar,e.SteppedEase=ir,e.Strong=tr,e.TimelineLite=Gt,e.TimelineMax=Gt,e.TweenLite=te,e.TweenMax=Ur,e.default=Nr,e.gsap=Nr;if (typeof(window)==="undefined"||window!==e){Object.defineProperty(e,"__esModule",{value:!0})} else {delete e.default}});
;
/*!
 * ScrollTrigger 3.15.1
 * https://gsap.com
 * 
 * @license Copyright 2026, GreenSock. All rights reserved.
 * Subject to the terms at https://gsap.com/standard-license.
 * @author: Jack Doyle, jack@greensock.com
 */

!function(e,t){"object"==typeof exports&&"undefined"!=typeof module?t(exports):"function"==typeof define&&define.amd?define(["exports"],t):t((e=e||self).window=e.window||{})}(this,function(e){"use strict";function _defineProperties(e,t){for(var r=0;r<t.length;r++){var n=t[r];n.enumerable=n.enumerable||!1,n.configurable=!0,"value"in n&&(n.writable=!0),Object.defineProperty(e,n.key,n)}}function r(){return Se||"undefined"!=typeof window&&(Se=window.gsap)&&Se.registerPlugin&&Se}function z(e,t){return~Le.indexOf(e)&&Le[Le.indexOf(e)+1][t]}function A(e){return!!~t.indexOf(e)}function B(e,t,r,n,i){return e.addEventListener(t,r,{passive:!1!==n,capture:!!i})}function C(e,t,r,n){return e.removeEventListener(t,r,!!n)}function F(){return Re&&Re.isPressed||Ie.cache++}function G(r,n){function fd(e){if(e||0===e){i&&"manual"!==Ce.history.scrollRestoration&&(Ce.history.scrollRestoration="manual");var t=Re&&Re.isPressed;e=fd.v=Math.round(e)||(Re&&Re.iOS?1:0),r(e),fd.cacheID=Ie.cache,t&&o("ss",e)}else(n||Ie.cache!==fd.cacheID||o("ref"))&&(fd.cacheID=Ie.cache,fd.v=r());return fd.v+fd.offset}return fd.offset=0,r&&fd}function J(e,t){return(t&&t._ctx&&t._ctx.selector||Se.utils.toArray)(e)[0]||("string"==typeof e&&!1!==Se.config().nullTargetWarn?console.warn("Element not found:",e):null)}function L(t,e){var r=e.s,n=e.sc;A(t)&&(t=Me.scrollingElement||ke);var i=Ie.indexOf(t),o=n===Xe.sc?1:2;~i||(i=Ie.push(t)-1),Ie[i+o]||B(t,"scroll",F);var a=Ie[i+o],s=a||(Ie[i+o]=G(z(t,r),!0)||(A(t)?n:G(function(e){return arguments.length?t[r]=e:t[r]})));return s.target=t,a||(s.smooth="smooth"===Se.getProperty(t,"scrollBehavior")),s}function M(e,t,i){function Hd(e,t){var r=Ye();t||n<r-s?(a=o,o=e,l=s,s=r):i?o+=e:o=a+(e-a)/(r-l)*(s-l)}var o=e,a=e,s=Ye(),l=s,n=t||50,c=Math.max(500,3*n);return{update:Hd,reset:function reset(){a=o=i?0:o,l=s=0},getVelocity:function getVelocity(e){var t=l,r=a,n=Ye();return!e&&0!==e||e===o||Hd(e),s===l||c<n-l?0:(o+(i?r:-r))/((i?n:s)-t)*1e3}}}function N(e,t){return t&&!e._gsapAllow&&!1!==e.cancelable&&e.preventDefault(),e.changedTouches?e.changedTouches[0]:e}function O(e){var t=Math.max.apply(Math,e),r=Math.min.apply(Math,e);return Math.abs(t)>=Math.abs(r)?t:r}function P(){(Ae=Se.core.globals().ScrollTrigger)&&Ae.core&&function _integrate(){var e=Ae.core,r=e.bridge||{},t=e._scrollers,n=e._proxies;t.push.apply(t,Ie),n.push.apply(n,Le),Ie=t,Le=n,o=function _bridge(e,t){return r[e](t)}}()}function Q(e){return Se=e||r(),!Te&&Se&&"undefined"!=typeof document&&document.body&&(Ce=window,ke=(Me=document).documentElement,Ee=Me.body,t=[Ce,Me,ke,Ee],Se.utils.clamp,Be=Se.core.context||function(){},Oe="onpointerenter"in Ee?"pointer":"mouse",Pe=k.isTouch=Ce.matchMedia&&Ce.matchMedia("(hover: none), (pointer: coarse)").matches?1:"ontouchstart"in Ce||0<navigator.maxTouchPoints||0<navigator.msMaxTouchPoints?2:0,De=k.eventTypes=("ontouchstart"in ke?"touchstart,touchmove,touchcancel,touchend":"onpointerdown"in ke?"pointerdown,pointermove,pointercancel,pointerup":"mousedown,mousemove,mouseup,mouseup").split(","),setTimeout(function(){return i=0},500),Te=1),Ae||P(),Te}var Se,Te,Ce,Me,ke,Ee,Pe,Oe,Ae,t,Re,De,Be,i=1,ze=[],Ie=[],Le=[],Ye=Date.now,o=function _bridge(e,t){return t},n="scrollLeft",a="scrollTop",Ne={s:n,p:"left",p2:"Left",os:"right",os2:"Right",d:"width",d2:"Width",a:"x",sc:G(function(e){return arguments.length?Ce.scrollTo(e,Xe.sc()):Ce.pageXOffset||Me[n]||ke[n]||Ee[n]||0})},Xe={s:a,p:"top",p2:"Top",os:"bottom",os2:"Bottom",d:"height",d2:"Height",a:"y",op:Ne,sc:G(function(e){return arguments.length?Ce.scrollTo(Ne.sc(),e):Ce.pageYOffset||Me[a]||ke[a]||Ee[a]||0})};Ne.op=Xe,Ie.cache=0;var k=(Observer.prototype.init=function init(e){Te||Q(Se)||console.warn("Please gsap.registerPlugin(Observer)"),Ae||P();var i=e.tolerance,a=e.dragMinimum,t=e.type,o=e.target,r=e.lineHeight,n=e.debounce,s=e.preventDefault,l=e.onStop,c=e.onStopDelay,u=e.ignore,f=e.wheelSpeed,d=e.event,p=e.onDragStart,g=e.onDragEnd,h=e.onDrag,v=e.onPress,b=e.onRelease,m=e.onRight,y=e.onLeft,x=e.onUp,_=e.onDown,w=e.onChangeX,S=e.onChangeY,T=e.onChange,k=e.onToggleX,E=e.onToggleY,R=e.onHover,D=e.onHoverEnd,z=e.onMove,I=e.ignoreCheck,Y=e.isNormalizer,X=e.onGestureStart,U=e.onGestureEnd,q=e.onWheel,H=e.onEnable,W=e.onDisable,V=e.onClick,G=e.scrollSpeed,j=e.capture,K=e.allowClicks,$=e.lockAxis,Z=e.onLockAxis;function hf(){return xe=Ye()}function jf(e,t){return(se.event=e)&&u&&function _isWithin(e,t){for(var r=t.length;r--;)if(t[r]===e||t[r].contains(e))return!0;return!1}(e.target,u)||t&&he&&"touch"!==e.pointerType||I&&I(e,t)}function lf(){var e=se.deltaX=O(me),t=se.deltaY=O(ye),r=Math.abs(e)>=i,n=Math.abs(t)>=i;T&&(r||n)&&T(se,e,t,me,ye),r&&(m&&0<se.deltaX&&m(se),y&&se.deltaX<0&&y(se),w&&w(se),k&&se.deltaX<0!=le<0&&k(se),le=se.deltaX,me[0]=me[1]=me[2]=0),n&&(_&&0<se.deltaY&&_(se),x&&se.deltaY<0&&x(se),S&&S(se),E&&se.deltaY<0!=ce<0&&E(se),ce=se.deltaY,ye[0]=ye[1]=ye[2]=0),(ne||re)&&(z&&z(se),re&&(p&&1===re&&p(se),h&&h(se),re=0),ne=!1),oe&&!(oe=!1)&&Z&&Z(se),ie&&(q(se),ie=!1),ee=0}function mf(e,t,r){me[r]+=e,ye[r]+=t,se._vx.update(e),se._vy.update(t),n?ee=ee||requestAnimationFrame(lf):lf()}function nf(e,t){$&&!ae&&(se.axis=ae=Math.abs(e)>Math.abs(t)?"x":"y",oe=!0),"y"!==ae&&(me[2]+=e,se._vx.update(e,!0)),"x"!==ae&&(ye[2]+=t,se._vy.update(t,!0)),n?ee=ee||requestAnimationFrame(lf):lf()}function of(e){if(!jf(e,1)){var t=(e=N(e,s)).clientX,r=e.clientY,n=t-se.x,i=r-se.y,o=se.isDragging;se.x=t,se.y=r,(o||(n||i)&&(Math.abs(se.startX-t)>=a||Math.abs(se.startY-r)>=a))&&(re=re||(o?2:1),o||(se.isDragging=!0),nf(n,i))}}function rf(e){return e.touches&&1<e.touches.length&&(se.isGesturing=!0)&&X(e,se.isDragging)}function sf(){return(se.isGesturing=!1)||U(se)}function tf(e){if(!jf(e)){var t=fe(),r=de();mf((t-pe)*G,(r-ge)*G,1),pe=t,ge=r,l&&te.restart(!0)}}function uf(e){if(!jf(e)){e=N(e,s),q&&(ie=!0);var t=(1===e.deltaMode?r:2===e.deltaMode?Ce.innerHeight:1)*f;mf(e.deltaX*t,e.deltaY*t,0),l&&!Y&&te.restart(!0)}}function vf(e){if(!jf(e)){var t=e.clientX,r=e.clientY,n=t-se.x,i=r-se.y;se.x=t,se.y=r,ne=!0,l&&te.restart(!0),(n||i)&&nf(n,i)}}function wf(e){se.event=e,R(se)}function xf(e){se.event=e,D(se)}function yf(e){return jf(e)||N(e,s)&&V(se)}this.target=o=J(o)||ke,this.vars=e,u=u&&Se.utils.toArray(u),i=i||1e-9,a=a||0,f=f||1,G=G||1,t=t||"wheel,touch,pointer",n=!1!==n,r=r||parseFloat(Ce.getComputedStyle(Ee).lineHeight)||22;var ee,te,re,ne,ie,oe,ae,se=this,le=0,ce=0,ue=e.passive||!s&&!1!==e.passive,fe=L(o,Ne),de=L(o,Xe),pe=fe(),ge=de(),he=~t.indexOf("touch")&&!~t.indexOf("pointer")&&"pointerdown"===De[0],ve=A(o),be=o.ownerDocument||Me,me=[0,0,0],ye=[0,0,0],xe=0,_e=se.onPress=function(e){jf(e,1)||e&&e.button||(se.axis=ae=null,te.pause(),se.isPressed=!0,e=N(e),le=ce=0,se.startX=se.x=e.clientX,se.startY=se.y=e.clientY,se._vx.reset(),se._vy.reset(),B(Y?o:be,De[1],of,ue,!0),se.deltaX=se.deltaY=0,v&&v(se))},we=se.onRelease=function(t){if(!jf(t,1)){C(Y?o:be,De[1],of,!0);var e=!isNaN(se.y-se.startY),r=se.isDragging,n=r&&(3<Math.abs(se.x-se.startX)||3<Math.abs(se.y-se.startY)),i=N(t);!n&&e&&(se._vx.reset(),se._vy.reset(),s&&K&&Se.delayedCall(.08,function(){if(300<Ye()-xe&&!t.defaultPrevented)if(t.target.click)t.target.click();else if(be.createEvent){var e=be.createEvent("MouseEvents");e.initMouseEvent("click",!0,!0,Ce,1,i.screenX,i.screenY,i.clientX,i.clientY,!1,!1,!1,!1,0,null),t.target.dispatchEvent(e)}})),se.isDragging=se.isGesturing=se.isPressed=!1,l&&r&&!Y&&te.restart(!0),re&&lf(),g&&r&&g(se),b&&b(se,n)}};te=se._dc=Se.delayedCall(c||.25,function onStopFunc(){se._vx.reset(),se._vy.reset(),te.pause(),l&&l(se)}).pause(),se.deltaX=se.deltaY=0,se._vx=M(0,50,!0),se._vy=M(0,50,!0),se.scrollX=fe,se.scrollY=de,se.isDragging=se.isGesturing=se.isPressed=!1,Be(this),se.enable=function(e){return se.isEnabled||(B(ve?be:o,"scroll",F),0<=t.indexOf("scroll")&&B(ve?be:o,"scroll",tf,ue,j),0<=t.indexOf("wheel")&&B(o,"wheel",uf,ue,j),(0<=t.indexOf("touch")&&Pe||0<=t.indexOf("pointer"))&&(B(o,De[0],_e,ue,j),B(be,De[2],we),B(be,De[3],we),K&&B(o,"click",hf,!0,!0),V&&B(o,"click",yf),X&&B(be,"gesturestart",rf),U&&B(be,"gestureend",sf),R&&B(o,Oe+"enter",wf),D&&B(o,Oe+"leave",xf),z&&B(o,Oe+"move",vf)),se.isEnabled=!0,se.isDragging=se.isGesturing=se.isPressed=ne=re=!1,se._vx.reset(),se._vy.reset(),pe=fe(),ge=de(),e&&e.type&&_e(e),H&&H(se)),se},se.disable=function(){se.isEnabled&&(ze.filter(function(e){return e!==se&&A(e.target)}).length||C(ve?be:o,"scroll",F),se.isPressed&&(se._vx.reset(),se._vy.reset(),C(Y?o:be,De[1],of,!0)),C(ve?be:o,"scroll",tf,j),C(o,"wheel",uf,j),C(o,De[0],_e,j),C(be,De[2],we),C(be,De[3],we),C(o,"click",hf,!0),C(o,"click",yf),C(be,"gesturestart",rf),C(be,"gestureend",sf),C(o,Oe+"enter",wf),C(o,Oe+"leave",xf),C(o,Oe+"move",vf),se.isEnabled=se.isPressed=se.isDragging=!1,W&&W(se))},se.kill=se.revert=function(){se.disable();var e=ze.indexOf(se);0<=e&&ze.splice(e,1),Re===se&&(Re=0)},ze.push(se),Y&&A(o)&&(Re=se),se.enable(d)},function _createClass(e,t,r){return t&&_defineProperties(e.prototype,t),r&&_defineProperties(e,r),e}(Observer,[{key:"velocityX",get:function get(){return this._vx.getVelocity()}},{key:"velocityY",get:function get(){return this._vy.getVelocity()}}]),Observer);function Observer(e){this.init(e)}k.version="3.15.1",k.create=function(e){return new k(e)},k.register=Q,k.getAll=function(){return ze.slice()},k.getById=function(t){return ze.filter(function(e){return e.vars.id===t})[0]},r()&&Se.registerPlugin(k);function Da(e,t,r){var n=ut(e)&&("clamp("===e.substr(0,6)||-1<e.indexOf("max"));return(r["_"+t+"Clamp"]=n)?e.substr(6,e.length-7):e}function Ea(e,t){return!t||ut(e)&&"clamp("===e.substr(0,6)?e:"clamp("+e+")"}function Ga(){return Ke=1}function Ha(){return Ke=0}function Ia(e){return e}function Ja(e){return Math.round(1e5*e)/1e5||0}function Ka(){return"undefined"!=typeof window}function La(){return Fe||Ka()&&(Fe=window.gsap)&&Fe.registerPlugin&&Fe}function Ma(e){return!!~l.indexOf(e)}function Na(e){return("Height"===e?S:Je["inner"+e])||qe["client"+e]||He["client"+e]}function Oa(e){return z(e,"getBoundingClientRect")||(Ma(e)?function(){return At.width=Je.innerWidth,At.height=S,At}:function(){return wt(e)})}function Ra(e,t){var r=t.s,n=t.d2,i=t.d,o=t.a;return Math.max(0,(r="scroll"+n)&&(o=z(e,r))?o()-Oa(e)()[i]:Ma(e)?(qe[r]||He[r])-Na(n):e[r]-e["offset"+n])}function Sa(e,t){for(var r=0;r<g.length;r+=3)t&&!~t.indexOf(g[r+1])||e(g[r],g[r+1],g[r+2])}function Ua(e){return"function"==typeof e}function Va(e){return"number"==typeof e}function Wa(e){return"object"==typeof e}function Xa(e,t,r){return e&&e.progress(t?0:1)&&r&&e.pause()}function Ya(e,t,r){if(e.enabled){var n=e._ctx?e._ctx.add(function(){return t(e,r)}):t(e,r);n&&n.totalTime&&(e.callbackAnimation=n)}}function nb(e){return Je.getComputedStyle(e.nodeType===Node.DOCUMENT_NODE?e.scrollingElement:e)}function pb(e,t){for(var r in t)r in e||(e[r]=t[r]);return e}function rb(e,t){var r=t.d2;return e["offset"+r]||e["client"+r]||0}function sb(e){var t,r=[],n=e.labels,i=e.duration();for(t in n)r.push(n[t]/i);return r}function ub(i){var o=Fe.utils.snap(i),a=Array.isArray(i)&&i.slice(0).sort(function(e,t){return e-t});return a?function(e,t,r){var n;if(void 0===r&&(r=.001),!t)return o(e);if(0<t){for(e-=r,n=0;n<a.length;n++)if(a[n]>=e)return a[n];return a[n-1]}for(n=a.length,e+=r;n--;)if(a[n]<=e)return a[n];return a[0]}:function(e,t,r){void 0===r&&(r=.001);var n=o(e);return!t||Math.abs(n-e)<r||n-e<0==t<0?n:o(t<0?e-i:e+i)}}function wb(t,r,e,n){return e.split(",").forEach(function(e){return t(r,e,n)})}function xb(e,t,r,n,i){return e.addEventListener(t,r,{passive:!n,capture:!!i})}function yb(e,t,r,n){return e.removeEventListener(t,r,!!n)}function zb(e,t,r){(r=r&&r.wheelHandler)&&(e(t,"wheel",r),e(t,"touchmove",r))}function Db(e,t){if(ut(e)){var r=e.indexOf("="),n=~r?(e.charAt(r-1)+1)*parseFloat(e.substr(r+1)):0;~r&&(e.indexOf("%")>r&&(n*=t/100),e=e.substr(0,r-1)),e=n+(e in X?X[e]*t:~e.indexOf("%")?parseFloat(e)*t/100:parseFloat(e)||0)}return e}function Eb(e,t,r,n,i,o,a,s){var l=i.startColor,c=i.endColor,u=i.fontSize,f=i.indent,d=i.fontWeight,p=Ue.createElement("div"),g=Ma(r)||"fixed"===z(r,"pinType"),h=-1!==e.indexOf("scroller"),v=g?He:"IFRAME"===r.tagName?r.contentDocument.body:r,b=-1!==e.indexOf("start"),m=b?l:c,y="border-color:"+m+";font-size:"+u+";color:"+m+";font-weight:"+d+";pointer-events:none;white-space:nowrap;font-family:sans-serif,Arial;z-index:1000;padding:4px 8px;border-width:0;border-style:solid;";return y+="position:"+((h||s)&&g?"fixed;":"absolute;"),!h&&!s&&g||(y+=(n===Xe?D:I)+":"+(o+parseFloat(f))+"px;"),a&&(y+="box-sizing:border-box;text-align:left;width:"+a.offsetWidth+"px;"),p._isStart=b,p.setAttribute("class","gsap-marker-"+e+(t?" marker-"+t:"")),p.style.cssText=y,p.innerText=t||0===t?e+"-"+t:e,v.children[0]?v.insertBefore(p,v.children[0]):v.appendChild(p),p._offset=p["offset"+n.op.d2],U(p,0,n,b),p}function Jb(){return 34<st()-lt&&(T=T||requestAnimationFrame(K))}function Kb(){v&&v.isPressed&&!(v.startX>He.clientWidth)||(Ie.cache++,v?T=T||requestAnimationFrame(K):K(),lt||W("scrollStart"),lt=st())}function Lb(){y=Je.innerWidth,m=Je.innerHeight}function Mb(e){Ie.cache++,!0!==e&&(je||h||Ue.fullscreenElement||Ue.webkitFullscreenElement||b&&y===Je.innerWidth&&!(Math.abs(Je.innerHeight-m)>.25*Je.innerHeight))||c.restart(!0)}function Pb(){return yb(re,"scrollEnd",Pb)||Et(!0)}function Sb(e){for(var t=0;t<V.length;t+=5)(!e||V[t+4]&&V[t+4].query===e)&&(V[t].style.cssText=V[t+1],V[t].getBBox&&V[t].setAttribute("transform",V[t+2]||""),V[t+3].uncache=1)}function Tb(){Ie.cache++,Ie.forEach(function(e){return Ua(e)&&(e.rec=e())})}function Ub(e,t){var r;for($e=0;$e<Ct.length;$e++)!(r=Ct[$e])||t&&r._ctx!==t||(e?r.kill(1):r.revert(!0,!0));et=!0,t&&Sb(t),t||W("revert")}function Vb(e,t){Ie.cache++,!t&&nt||Ie.forEach(function(e){return Ua(e)&&e.cacheID++&&(e.rec=0)}),ut(e)&&(_=e,Je.history.scrollRestoration!==e&&(Je.history.scrollRestoration=e))}function $b(){He.appendChild(w),S=!v&&w.offsetHeight||Je.innerHeight,He.removeChild(w)}function _b(t){return We(".gsap-marker-start, .gsap-marker-end, .gsap-marker-scroller-start, .gsap-marker-scroller-end").forEach(function(e){return e.style.display=t?"none":"block"})}function ic(e,t,r,n){if(!e._gsap.swappedIn){for(var i,o=$.length,a=t.style,s=e.style;o--;)a[i=$[o]]=r[i];a.position="absolute"===r.position?"absolute":"relative","inline"===r.display&&(a.display="inline-block"),s[I]=s[D]="auto",a.flexBasis=r.flexBasis||"auto",a.overflow="visible",a.boxSizing="border-box",a[dt]=rb(e,Ne)+_t,a[pt]=rb(e,Xe)+_t,a[mt]=s[yt]=s.top=s.left="0",Ot(n),s[dt]=s.maxWidth=r[dt],s[pt]=s.maxHeight=r[pt],s[mt]=r[mt],e.parentNode!==t&&(e.parentNode.insertBefore(t,e),t.appendChild(e)),e._gsap.swappedIn=!0}}function lc(e){for(var t=Z.length,r=e.style,n=[],i=0;i<t;i++)n.push(Z[i],r[Z[i]]);return n.t=e,n}function oc(e,t,r,n,i,o,a,s,l,c,u,f,d,p){Ua(e)&&(e=e(s)),ut(e)&&"max"===e.substr(0,3)&&(e=f+("="===e.charAt(4)?Db("0"+e.substr(3),r):0));var g,h,v,b=d?d.time():0;if(d&&d.seek(0),isNaN(e)||(e=+e),Va(e))d&&(e=Fe.utils.mapRange(d.scrollTrigger.start,d.scrollTrigger.end,0,f,e)),a&&U(a,r,n,!0);else{Ua(t)&&(t=t(s));var m,y,x,_,w=(e||"0").split(" ");v=J(t,s)||He,(m=wt(v)||{})&&(m.left||m.top)||"none"!==nb(v).display||(_=v.style.display,v.style.display="block",m=wt(v),_?v.style.display=_:v.style.removeProperty("display")),y=Db(w[0],m[n.d]),x=Db(w[1]||"0",r),e=m[n.p]-l[n.p]-c+y+i-x,a&&U(a,x,n,r-x<20||a._isStart&&20<x),r-=r-x}if(p&&(s[p]=e||-.001,e<0&&(e=0)),o){var S=e+r,T=o._isStart;g="scroll"+n.d2,U(o,S,n,T&&20<S||!T&&(u?Math.max(He[g],qe[g]):o.parentNode[g])<=S+1),u&&(l=wt(a),u&&(o.style[n.op.p]=l[n.op.p]-n.op.m-o._offset+_t))}return d&&v&&(g=wt(v),d.seek(f),h=wt(v),d._caScrollDist=g[n.p]-h[n.p],e=e/d._caScrollDist*f),d&&d.seek(b),d?e:Math.round(e)}function qc(e,t,r,n){if(e.parentNode!==t){var i,o,a=e.style;if(t===He){for(i in e._stOrig=a.cssText,o=nb(e))+i||te.test(i)||!o[i]||"string"!=typeof a[i]||"0"===i||(a[i]=o[i]);a.top=r,a.left=n}else a.cssText=e._stOrig;Fe.core.getCache(e).uncache=1,t.appendChild(e)}}function rc(r,e,n){var i=e,o=i;return function(e){var t=Math.round(r());return t!==i&&t!==o&&3<Math.abs(t-i)&&3<Math.abs(t-o)&&(e=t,n&&n()),o=i,i=Math.round(e)}}function sc(e,t,r){var n={};n[t.p]="+="+r,Fe.set(e,n)}function tc(c,e){function Jk(e,t,r,n,i){var o=Jk.tween,a=t.onComplete,s={};r=r||u();var l=rc(u,r,function(){o.kill(),Jk.tween=0});return i=n&&i||0,n=n||e-r,o&&o.kill(),t[f]=e,t.inherit=!1,(t.modifiers=s)[f]=function(){return l(r+n*o.ratio+i*o.ratio*o.ratio)},t.onUpdate=function(){Ie.cache++,Jk.tween&&K()},t.onComplete=function(){Jk.tween=0,a&&a.call(o)},o=Jk.tween=Fe.to(c,t)}var u=L(c,e),f="_scroll"+e.p2;return(c[f]=u).wheelHandler=function(){return Jk.tween&&Jk.tween.kill()&&(Jk.tween=0)},xb(c,"wheel",u.wheelHandler),re.isTouch&&xb(c,"touchmove",u.wheelHandler),Jk}var Fe,s,Je,Ue,qe,He,l,c,We,Ve,Ge,u,je,Ke,f,$e,d,p,g,Qe,Ze,h,v,b,m,y,E,x,_,w,S,et,tt,rt,T,nt,it,ot,at=1,st=Date.now,R=st(),lt=0,ct=0,ut=function _isString(e){return"string"==typeof e},ft=Math.abs,D="right",I="bottom",dt="width",pt="height",gt="Right",ht="Left",vt="Top",bt="Bottom",mt="padding",yt="margin",xt="Width",Y="Height",_t="px",wt=function _getBounds(e,t){var r=t&&"matrix(1, 0, 0, 1, 0, 0)"!==nb(e)[f]&&Fe.to(e,{x:0,y:0,xPercent:0,yPercent:0,rotation:0,rotationX:0,rotationY:0,scale:1,skewX:0,skewY:0}).progress(1),n=e.getBoundingClientRect?e.getBoundingClientRect():e.scrollingElement.getBoundingClientRect();return r&&r.progress(0).kill(),n},St={startColor:"green",endColor:"red",indent:0,fontSize:"16px",fontWeight:"normal"},Tt={toggleActions:"play",anticipatePin:0},X={top:0,left:0,center:.5,bottom:1,right:1},U=function _positionMarker(e,t,r,n){var i={display:"block"},o=r[n?"os2":"p2"],a=r[n?"p2":"os2"];e._isFlipped=n,i[r.a+"Percent"]=n?-100:0,i[r.a]=n?"1px":0,i["border"+o+xt]=1,i["border"+a+xt]=0,i[r.p]=t+"px",Fe.set(e,i)},Ct=[],Mt={},q={},H=[],W=function _dispatch(e){return q[e]&&q[e].map(function(e){return e()})||H},V=[],kt=0,Et=function _refreshAll(e,t){if(qe=Ue.documentElement,He=Ue.body,l=[Je,Ue,qe,He],!lt||e||et){$b(),nt=re.isRefreshing=!0,et||Tb();var r=W("refreshInit");Qe&&re.sort(),t||Ub(),Ie.forEach(function(e){Ua(e)&&(e.smooth&&(e.target.style.scrollBehavior="auto"),e(0))}),Ct.slice(0).forEach(function(e){return e.refresh()}),et=!1,Ct.forEach(function(e){if(e._subPinOffset&&e.pin){var t=e.vars.horizontal?"offsetWidth":"offsetHeight",r=e.pin[t];e.revert(!0,1),e.adjustPinSpacing(e.pin[t]-r),e.refresh()}}),tt=1,_b(!0),Ct.forEach(function(e){var t=Ra(e.scroller,e._dir),r="max"===e.vars.end||e._endClamp&&e.end>t,n=e._startClamp&&e.start>=t;(r||n)&&e.setPositions(n?t-1:e.start,r?Math.max(n?t:e.start+1,t):e.end,!0)}),_b(!1),tt=0,r.forEach(function(e){return e&&e.render&&e.render(-1)}),Ie.forEach(function(e){Ua(e)&&(e.smooth&&requestAnimationFrame(function(){return e.target.style.scrollBehavior="smooth"}),e.rec&&e(e.rec))}),Vb(_,1),c.pause(),kt++,K(nt=2),Ct.forEach(function(e){return Ua(e.vars.onRefresh)&&e.vars.onRefresh(e)}),nt=re.isRefreshing=!1,W("refresh")}else xb(re,"scrollEnd",Pb)},j=0,Pt=1,K=function _updateAll(e){if(2===e||!nt&&!et){re.isUpdating=!0,ot&&ot.update(0);var t=Ct.length,r=st(),n=50<=r-R,i=t&&Ct[0].scroll();if(Pt=i<j?-1:1,nt||(j=i),n&&(lt&&!Ke&&200<r-lt&&(lt=0,W("scrollEnd")),Ge=R,R=r),Pt<0){for($e=t;0<$e--;)Ct[$e]&&Ct[$e].update(0,n);Pt=1}else for($e=0;$e<t;$e++)Ct[$e]&&Ct[$e].update(0,n);re.isUpdating=!1}T=0},$=["left","top",I,D,yt+bt,yt+gt,yt+vt,yt+ht,"display","flexShrink","float","zIndex","gridColumnStart","gridColumnEnd","gridRowStart","gridRowEnd","gridArea","justifySelf","alignSelf","placeSelf","order"],Z=$.concat([dt,pt,"boxSizing","max"+xt,"max"+Y,"position",yt,mt,mt+vt,mt+gt,mt+bt,mt+ht]),ee=/([A-Z])/g,Ot=function _setState(e){if(e){var t,r,n=e.t.style,i=e.length,o=0;for((e.t._gsap||Fe.core.getCache(e.t)).uncache=1;o<i;o+=2)r=e[o+1],t=e[o],r?n[t]=r:n[t]&&n.removeProperty(t.replace(ee,"-$1").toLowerCase())}},At={left:0,top:0},te=/(webkit|moz|length|cssText|inset)/i,re=(ScrollTrigger.prototype.init=function init(P,O){if(this.progress=this.start=0,this.vars&&this.kill(!0,!0),ct){var A,n,p,R,D,B,I,Y,N,X,F,e,U,q,H,W,V,G,t,j,b,K,$,m,Q,y,Z,x,r,_,w,ee,i,g,te,re,ne,S,o,T=(P=pb(ut(P)||Va(P)||P.nodeType?{trigger:P}:P,Tt)).onUpdate,C=P.toggleClass,a=P.id,M=P.onToggle,ie=P.onRefresh,k=P.scrub,oe=P.trigger,ae=P.pin,se=P.pinSpacing,le=P.invalidateOnRefresh,E=P.anticipatePin,s=P.onScrubComplete,h=P.onSnapComplete,ce=P.once,ue=P.snap,fe=P.pinReparent,l=P.pinSpacer,de=P.containerAnimation,pe=P.fastScrollEnd,ge=P.preventOverlaps,he=P.horizontal||P.containerAnimation&&!1!==P.horizontal?Ne:Xe,ve=!k&&0!==k,be=J(P.scroller||Je),c=Fe.core.getCache(be),me=Ma(be),ye="fixed"===("pinType"in P?P.pinType:z(be,"pinType")||me&&"fixed"),xe=[P.onEnter,P.onLeave,P.onEnterBack,P.onLeaveBack],_e=ve&&P.toggleActions.split(" "),we="markers"in P?P.markers:Tt.markers,Se=me?0:parseFloat(nb(be)["border"+he.p2+xt])||0,Te=this,Ce=P.onRefreshInit&&function(){return P.onRefreshInit(Te)},Me=function _getSizeFunc(e,t,r){var n=r.d,i=r.d2,o=r.a;return(o=z(e,"getBoundingClientRect"))?function(){return o()[n]}:function(){return(t?Na(i):e["client"+i])||0}}(be,me,he),ke=function _getOffsetsFunc(e,t){return!t||~Le.indexOf(e)?Oa(e):function(){return At}}(be,me),Ee=0,Pe=0,Oe=0,Ae=L(be,he);if(Te._startClamp=Te._endClamp=!1,Te._dir=he,E*=45,Te.scroller=be,Te.scroll=de?de.time.bind(de):Ae,R=Ae(),et&&null==Ae.rec&&(Ae.rec=R),Te.vars=P,O=O||P.animation,"refreshPriority"in P&&(Qe=1,-9999===P.refreshPriority&&(ot=Te)),c.tweenScroll=c.tweenScroll||{top:tc(be,Xe),left:tc(be,Ne)},Te.tweenTo=A=c.tweenScroll[he.p],Te.scrubDuration=function(e){(i=Va(e)&&e)?ee?ee.duration(e):ee=Fe.to(O,{ease:"expo",totalProgress:"+=0",inherit:!1,duration:i,paused:!0,onComplete:function onComplete(){return s&&s(Te)}}):(ee&&ee.progress(1).kill(),ee=0)},O&&(O.vars.lazy=!1,O._initted&&!Te.isReverted||!1!==O.vars.immediateRender&&!1!==P.immediateRender&&O.duration()&&O.render(0,!0,!0),Te.animation=O.pause(),(O.scrollTrigger=Te).scrubDuration(k),_=0,a=a||O.vars.id),ue&&(Wa(ue)&&!ue.push||(ue={snapTo:ue}),"scrollBehavior"in He.style&&Fe.set(me?[He,qe]:be,{scrollBehavior:"auto"}),Ie.forEach(function(e){return Ua(e)&&e.target===(me?Ue.scrollingElement||qe:be)&&(e.smooth=!1)}),p=Ua(ue.snapTo)?ue.snapTo:"labels"===ue.snapTo?function _getClosestLabel(t){return function(e){return Fe.utils.snap(sb(t),e)}}(O):"labelsDirectional"===ue.snapTo?function _getLabelAtDirection(r){return function(e,t){return ub(sb(r))(e,t.direction)}}(O):!1!==ue.directional?function(e,t){return ub(ue.snapTo)(e,st()-Pe<500?0:t.direction)}:Fe.utils.snap(ue.snapTo),g=ue.duration||{min:.1,max:2},g=Wa(g)?Ve(g.min,g.max):Ve(g,g),te=Fe.delayedCall(ue.delay||i/2||.1,function(){var e=Ae(),t=st()-Pe<500,r=A.tween;if(!(t||Math.abs(Te.getVelocity())<10)||r||Ke||Ee===e)Te.isActive&&Ee!==e&&te.restart(!0);else{var n,i,o=(e-B)/q,a=O&&!ve?O.totalProgress():o,s=t?0:(a-w)/(st()-Ge)*1e3||0,l=Fe.utils.clamp(-o,1-o,ft(s/2)*s/.185),c=o+(!1===ue.inertia?0:l),u=ue.onStart,f=ue.onInterrupt,d=ue.onComplete;if(n=p(c,Te),Va(n)||(n=c),i=Math.max(0,Math.round(B+n*q)),e<=I&&B<=e&&i!==e){if(r&&!r._initted&&r.data<=ft(i-e))return;!1===ue.inertia&&(l=n-o),A(i,{duration:g(ft(.185*Math.max(ft(c-a),ft(n-a))/s/.05||0)),ease:ue.ease||"power3",data:ft(i-e),onInterrupt:function onInterrupt(){return te.restart(!0)&&f&&Ya(Te,f)},onComplete:function onComplete(){Te.update(),Ee=Ae(),O&&!ve&&(ee?ee.resetTo("totalProgress",n,O._tTime/O._tDur):O.progress(n)),_=w=O&&!ve?O.totalProgress():Te.progress,h&&h(Te),d&&Ya(Te,d)}},e,l*q,i-e-l*q),u&&Ya(Te,u,A.tween)}}}).pause()),a&&(Mt[a]=Te),o=(o=(oe=Te.trigger=J(oe||!0!==ae&&ae))&&oe._gsap&&oe._gsap.stRevert)&&o(Te),ae=!0===ae?oe:J(ae),ut(C)&&(C={targets:oe,className:C}),ae&&(!1===se||se===yt||(se=!(!se&&ae.parentNode&&ae.parentNode.style&&"flex"===nb(ae.parentNode).display)&&mt),Te.pin=ae,(n=Fe.core.getCache(ae)).spacer?H=n.pinState:(l&&((l=J(l))&&!l.nodeType&&(l=l.current||l.nativeElement),n.spacerIsNative=!!l,l&&(n.spacerState=lc(l))),n.spacer=G=l||Ue.createElement("div"),G.classList.add("pin-spacer"),a&&G.classList.add("pin-spacer-"+a),n.pinState=H=lc(ae)),!1!==P.force3D&&Fe.set(ae,{force3D:!0}),Te.spacer=G=n.spacer,r=nb(ae),m=r[se+he.os2],j=Fe.getProperty(ae),b=Fe.quickSetter(ae,he.a,_t),ic(ae,G,r),V=lc(ae)),we){e=Wa(we)?pb(we,St):St,X=Eb("scroller-start",a,be,he,e,0),F=Eb("scroller-end",a,be,he,e,0,X),t=X["offset"+he.op.d2];var u=J(z(be,"content")||be);Y=this.markerStart=Eb("start",a,u,he,e,t,0,de),N=this.markerEnd=Eb("end",a,u,he,e,t,0,de),de&&(S=Fe.quickSetter([Y,N],he.a,_t)),ye||Le.length&&!0===z(be,"fixedMarkers")||(function _makePositionable(e){var t=nb(e).position;e.style.position="absolute"===t||"fixed"===t?t:"relative"}(me?He:be),Fe.set([X,F],{force3D:!0}),y=Fe.quickSetter(X,he.a,_t),x=Fe.quickSetter(F,he.a,_t))}if(de){var f=de.vars.onUpdate,d=de.vars.onUpdateParams;de.eventCallback("onUpdate",function(){Te.update(0,0,1),f&&f.apply(de,d||[])})}if(Te.previous=function(){return Ct[Ct.indexOf(Te)-1]},Te.next=function(){return Ct[Ct.indexOf(Te)+1]},Te.revert=function(e,t){if(!t)return Te.kill(!0);var r=!1!==e||!Te.enabled,n=je;r!==Te.isReverted&&(r&&(re=Math.max(Ae(),Te.scroll.rec||0),Oe=Te.progress,ne=O&&O.progress()),Y&&[Y,N,X,F].forEach(function(e){return e.style.display=r?"none":"block"}),r&&(je=Te).update(r),!ae||fe&&Te.isActive||(r?function _swapPinOut(e,t,r){Ot(r);var n=e._gsap;if(n.spacerIsNative)Ot(n.spacerState);else if(e._gsap.swappedIn){var i=t.parentNode;i&&(i.insertBefore(e,t),i.removeChild(t))}e._gsap.swappedIn=!1}(ae,G,H):ic(ae,G,nb(ae),Q)),r||Te.update(r),je=n,Te.isReverted=r)},Te.refresh=function(e,t,r,n){if(!je&&Te.enabled||t)if(ae&&e&&lt)xb(ScrollTrigger,"scrollEnd",Pb);else{!nt&&Ce&&Ce(Te),je=Te,A.tween&&!r&&(A.tween.kill(),A.tween=0),ee&&ee.pause(),le&&O&&(O.revert({kill:!1}).invalidate(),O.getChildren?O.getChildren(!0,!0,!1).forEach(function(e){return e.vars.immediateRender&&e.render(0,!0,!0)}):O.vars.immediateRender&&O.render(0,!0,!0)),Te.isReverted||Te.revert(!0,!0),Te._subPinOffset=!1;var i,o,a,s,l,c,u,f,d,p,g,h,v,b=Me(),m=ke(),y=de?de.duration():Ra(be,he),x=q<=.01||!q,_=0,w=n||0,S=Wa(r)?r.end:P.end,T=P.endTrigger||oe,C=Wa(r)?r.start:P.start||(0!==P.start&&oe?ae?"0 0":"0 100%":0),M=Te.pinnedContainer=P.pinnedContainer&&J(P.pinnedContainer,Te),k=oe&&Math.max(0,Ct.indexOf(Te))||0,E=k;for(we&&Wa(r)&&(h=Fe.getProperty(X,he.p),v=Fe.getProperty(F,he.p));0<E--;)(c=Ct[E]).end||c.refresh(0,1)||(je=Te),!(u=c.pin)||u!==oe&&u!==ae&&u!==M||c.isReverted||((p=p||[]).unshift(c),c.revert(!0,!0)),c!==Ct[E]&&(k--,E--);for(Ua(C)&&(C=C(Te)),C=Da(C,"start",Te),B=oc(C,oe,b,he,Ae(),Y,X,Te,m,Se,ye,y,de,Te._startClamp&&"_startClamp")||(ae?-.001:0),Ua(S)&&(S=S(Te)),ut(S)&&!S.indexOf("+=")&&(~S.indexOf(" ")?S=(ut(C)?C.split(" ")[0]:"")+S:(_=Db(S.substr(2),b),S=ut(C)?C:(de?Fe.utils.mapRange(0,de.duration(),de.scrollTrigger.start,de.scrollTrigger.end,B):B)+_,T=oe)),S=Da(S,"end",Te),I=Math.max(B,oc(S||(T?"100% 0":y),T,b,he,Ae()+_,N,F,Te,m,Se,ye,y,de,Te._endClamp&&"_endClamp"))||-.001,_=0,E=k;E--;)(u=(c=Ct[E]||{}).pin)&&c.start-c._pinPush<=B&&!de&&0<c.end&&(i=c.end-(Te._startClamp?Math.max(0,c.start):c.start),(u===oe&&c.start-c._pinPush<B||u===M)&&isNaN(C)&&(_+=i*(1-c.progress)),u===ae&&(w+=i));if(B+=_,I+=_,Te._startClamp&&(Te._startClamp+=_),Te._endClamp&&!nt&&(Te._endClamp=I||-.001,I=Math.min(I,Ra(be,he))),q=I-B||(B-=.01)&&.001,x&&(Oe=Fe.utils.clamp(0,1,Fe.utils.normalize(B,I,re))),Te._pinPush=w,Y&&_&&((i={})[he.a]="+="+_,M&&(i[he.p]="-="+Ae()),Fe.set([Y,N],i)),!ae||tt&&Te.end>=Ra(be,he)){if(oe&&Ae()&&!de)for(o=oe.parentNode;o&&o!==He;)o._pinOffset&&(B-=o._pinOffset,I-=o._pinOffset),o=o.parentNode}else i=nb(ae),s=he===Xe,a=Ae(),K=parseFloat(j(he.a))+w,!y&&1<I&&(g={style:g=(me?Ue.scrollingElement||qe:be).style,value:g["overflow"+he.a.toUpperCase()]},me&&"scroll"!==nb(He)["overflow"+he.a.toUpperCase()]&&(g.style["overflow"+he.a.toUpperCase()]="scroll")),ic(ae,G,i),V=lc(ae),o=wt(ae,!0),f=ye&&L(be,s?Ne:Xe)(),se?((Q=[se+he.os2,q+w+_t]).t=G,(E=se===mt?rb(ae,he)+q+w:0)&&(Q.push(he.d,E+_t),"auto"!==G.style.flexBasis&&(G.style.flexBasis=E+_t)),Ot(Q),M&&Ct.forEach(function(e){e.pin===M&&!1!==e.vars.pinSpacing&&(e._subPinOffset=!0)}),ye&&Ae(re)):(E=rb(ae,he))&&"auto"!==G.style.flexBasis&&(G.style.flexBasis=E+_t),ye&&((l={top:o.top+(s?a-B:f)+_t,left:o.left+(s?f:a-B)+_t,boxSizing:"border-box",position:"fixed"})[dt]=l.maxWidth=Math.ceil(o.width)+_t,l[pt]=l.maxHeight=Math.ceil(o.height)+_t,l[yt]=l[yt+vt]=l[yt+gt]=l[yt+bt]=l[yt+ht]="0",l[mt]=i[mt],l[mt+vt]=i[mt+vt],l[mt+gt]=i[mt+gt],l[mt+bt]=i[mt+bt],l[mt+ht]=i[mt+ht],W=function _copyState(e,t,r){for(var n,i=[],o=e.length,a=r?8:0;a<o;a+=2)n=e[a],i.push(n,n in t?t[n]:e[a+1]);return i.t=e.t,i}(H,l,fe),nt&&Ae(0)),O?(d=O._initted,Ze(1),O.render(O.duration(),!0,!0),$=j(he.a)-K+q+w,Z=1<Math.abs(q-$),ye&&Z&&W.splice(W.length-2,2),O.render(0,!0,!0),d||O.invalidate(!0),O.parent||O.totalTime(O.totalTime()),Ze(0)):$=q,g&&(g.value?g.style["overflow"+he.a.toUpperCase()]=g.value:g.style.removeProperty("overflow-"+he.a));p&&p.forEach(function(e){return e.revert(!1,!0)}),Te.start=B,Te.end=I,R=D=nt?re:Ae(),de||nt||et||(R<re&&Ae(re),Te.scroll.rec=0),Te.revert(!1,!0),Pe=st(),te&&(Ee=-1,te.restart(!0)),je=0,O&&ve&&(O._initted||ne)&&O.progress()!==ne&&O.progress(ne||0,!0).render(O.time(),!0,!0),(x||Oe!==Te.progress||de||le||O&&!O._initted)&&(O&&!ve&&(O._initted||Oe||!1!==O.vars.immediateRender)&&O.totalProgress(de&&B<-.001&&!Oe?Fe.utils.normalize(B,I,0):Oe,!0),Te.progress=x||(R-B)/q===Oe?0:Oe),ae&&se&&(G._pinOffset=Math.round(Te.progress*$)),ee&&ee.invalidate(),isNaN(h)||(h-=Fe.getProperty(X,he.p),v-=Fe.getProperty(F,he.p),sc(X,he,h),sc(Y,he,h-(n||0)),sc(F,he,v),sc(N,he,v-(n||0))),x&&!nt&&Te.update(),!ie||nt||U||(U=!0,ie(Te),U=!1)}},Te.getVelocity=function(){return(Ae()-D)/(st()-Ge)*1e3||0},Te.endAnimation=function(){Xa(Te.callbackAnimation),O&&(ee?ee.progress(1):O.paused()?ve||Xa(O,Te.direction<0,1):Xa(O,O.reversed()))},Te.labelToScroll=function(e){return O&&O.labels&&(B||Te.refresh()||B)+O.labels[e]/O.duration()*q||0},Te.getTrailing=function(t){var e=Ct.indexOf(Te),r=0<Te.direction?Ct.slice(0,e).reverse():Ct.slice(e+1);return(ut(t)?r.filter(function(e){return e.vars.preventOverlaps===t}):r).filter(function(e){return 0<Te.direction?e.end<=B:e.start>=I})},Te.update=function(e,t,r){if(!de||r||e){var n,i,o,a,s,l,c,u=!0===nt?re:Te.scroll(),f=e?0:(u-B)/q,d=f<0?0:1<f?1:f||0,p=Te.progress;if(t&&(D=R,R=de?Ae():u,ue&&(w=_,_=O&&!ve?O.totalProgress():d)),E&&ae&&!je&&!at&&lt&&(!d&&B<u+(u-D)/(st()-Ge)*E?d=1e-4:1===d&&I>u+(u-D)/(st()-Ge)*E&&(d=.9999)),d!==p&&Te.enabled){if(a=(s=(n=Te.isActive=!!d&&d<1)!=(!!p&&p<1))||!!d!=!!p,Te.direction=p<d?1:-1,Te.progress=d,a&&!je&&(i=d&&!p?0:1===d?1:1===p?2:3,ve&&(o=!s&&"none"!==_e[i+1]&&_e[i+1]||_e[i],c=O&&("complete"===o||"reset"===o||o in O))),ge&&(s||c)&&(c||k||!O)&&(Ua(ge)?ge(Te):Te.getTrailing(ge).forEach(function(e){return e.endAnimation()})),ve||(!ee||je||at?O&&O.totalProgress(d,!(!je||!Pe&&!e)):(ee._dp._time-ee._start!==ee._time&&ee.render(ee._dp._time-ee._start),ee.resetTo?ee.resetTo("totalProgress",d,O._tTime/O._tDur):(ee.vars.totalProgress=d,ee.invalidate().restart()))),ae)if(e&&se&&(G.style[se+he.os2]=m),ye){if(a){if(l=!e&&p<d&&u<I+1&&u+1>=Ra(be,he),fe)if(e||!n&&!l)qc(ae,G);else{var g=wt(ae,!0),h=u-B;qc(ae,He,g.top+(he===Xe?h:0)+_t,g.left+(he===Xe?0:h)+_t)}Ot(n||l?W:V),Z&&d<1&&n||b(K+(1!==d||l?0:$))}}else b(Ja(K+$*d));!ue||A.tween||je||at||te.restart(!0),C&&(s||ce&&d&&(d<1||!rt))&&We(C.targets).forEach(function(e){return e.classList[n||ce?"add":"remove"](C.className)}),!T||ve||e||T(Te),a&&!je?(ve&&(c&&("complete"===o?O.pause().totalProgress(1):"reset"===o?O.restart(!0).pause():"restart"===o?O.restart(!0):O[o]()),T&&T(Te)),!s&&rt||(M&&s&&Ya(Te,M),xe[i]&&Ya(Te,xe[i]),ce&&(1===d?Te.kill(!1,1):xe[i]=0),s||xe[i=1===d?1:3]&&Ya(Te,xe[i])),pe&&!n&&Math.abs(Te.getVelocity())>(Va(pe)?pe:2500)&&(Xa(Te.callbackAnimation),ee?ee.progress(1):Xa(O,"reverse"===o?1:!d,1))):ve&&T&&!je&&T(Te)}if(x){var v=de?u/de.duration()*(de._caScrollDist||0):u;y(v+(X._isFlipped?1:0)),x(v)}S&&S(-u/de.duration()*(de._caScrollDist||0))}},Te.enable=function(e,t){Te.enabled||(Te.enabled=!0,xb(be,"resize",Mb),me||xb(be,"scroll",Kb),Ce&&xb(ScrollTrigger,"refreshInit",Ce),!1!==e&&(Te.progress=Oe=0,R=D=Ee=Ae()),!1!==t&&Te.refresh())},Te.getTween=function(e){return e&&A?A.tween:ee},Te.setPositions=function(e,t,r,n){if(de){var i=de.scrollTrigger,o=de.duration(),a=i.end-i.start;e=i.start+a*e/o,t=i.start+a*t/o}Te.refresh(!1,!1,{start:Ea(e,r&&!!Te._startClamp),end:Ea(t,r&&!!Te._endClamp)},n),Te.update()},Te.adjustPinSpacing=function(e){if(Q&&e){var t=Q.indexOf(he.d)+1;Q[t]=parseFloat(Q[t])+e+_t,Q[1]=parseFloat(Q[1])+e+_t,Ot(Q)}},Te.disable=function(e,t){if(!1!==e&&Te.revert(!0,!0),Te.enabled&&(Te.enabled=Te.isActive=!1,t||ee&&ee.pause(),re=0,n&&(n.uncache=1),Ce&&yb(ScrollTrigger,"refreshInit",Ce),te&&(te.pause(),A.tween&&A.tween.kill()&&(A.tween=0)),!me)){for(var r=Ct.length;r--;)if(Ct[r].scroller===be&&Ct[r]!==Te)return;yb(be,"resize",Mb),me||yb(be,"scroll",Kb)}},Te.kill=function(e,t){Te.disable(e,t),ee&&!t&&ee.kill(),a&&delete Mt[a];var r=Ct.indexOf(Te);0<=r&&Ct.splice(r,1),r===$e&&0<Pt&&$e--,r=0,Ct.forEach(function(e){return e.scroller===Te.scroller&&(r=1)}),r||nt||et||(Te.scroll.rec=0),O&&(O.scrollTrigger=null,e&&O.revert({kill:!1}),t||O.kill()),Y&&[Y,N,X,F].forEach(function(e){return e.parentNode&&e.parentNode.removeChild(e)}),ot===Te&&(ot=0),ae&&(n&&(n.uncache=1),r=0,Ct.forEach(function(e){return e.pin===ae&&r++}),r||(n.spacer=0)),P.onKill&&P.onKill(Te)},Ct.push(Te),Te.enable(!1,!1),o&&o(Te),O&&O.add&&!q){var v=Te.update;Te.update=function(){Te.update=v,Ie.cache++,B||I||Te.refresh()},Fe.delayedCall(.01,Te.update),q=.01,B=I=0}else Te.refresh();ae&&function _queueRefreshAll(){if(it!==kt){var e=it=kt;requestAnimationFrame(function(){return e===kt&&Et(!0)})}}()}else this.update=this.refresh=this.kill=Ia},ScrollTrigger.register=function register(e){return s||(Fe=e||La(),Ka()&&window.document&&ScrollTrigger.enable(),s=ct),s},ScrollTrigger.defaults=function defaults(e){if(e)for(var t in e)Tt[t]=e[t];return Tt},ScrollTrigger.disable=function disable(t,r){ct=0,Ct.forEach(function(e){return e[r?"kill":"disable"](t)}),yb(Je,"wheel",Kb),yb(Ue,"scroll",Kb),clearInterval(u),yb(Ue,"touchcancel",Ia),yb(He,"touchstart",Ia),wb(yb,Ue,"pointerdown,touchstart,mousedown",Ga),wb(yb,Ue,"pointerup,touchend,mouseup",Ha),c.kill(),Sa(yb);for(var e=0;e<Ie.length;e+=3)zb(yb,Ie[e],Ie[e+1]),zb(yb,Ie[e],Ie[e+2])},ScrollTrigger.enable=function enable(){if(Je=window,Ue=document,qe=Ue.documentElement,He=Ue.body,Fe)if(We=Fe.utils.toArray,Ve=Fe.utils.clamp,x=Fe.core.context||Ia,Ze=Fe.core.suppressOverwrites||Ia,_=Je.history.scrollRestoration||"auto",j=Je.pageYOffset||0,Fe.core.globals("ScrollTrigger",ScrollTrigger),He){ct=1,(w=document.createElement("div")).style.height="100vh",w.style.position="absolute",$b(),function _rafBugFix(){return ct&&requestAnimationFrame(_rafBugFix)}(),k.register(Fe),ScrollTrigger.isTouch=k.isTouch,E=k.isTouch&&/(iPad|iPhone|iPod|Mac)/g.test(navigator.userAgent),b=1===k.isTouch,xb(Je,"wheel",Kb),l=[Je,Ue,qe,He],Fe.matchMedia?(ScrollTrigger.matchMedia=function(e){var t,r=Fe.matchMedia();for(t in e)r.add(t,e[t]);return r},Fe.addEventListener("matchMediaInit",function(){Tb(),Ub()}),Fe.addEventListener("matchMediaRevert",function(){return Sb()}),Fe.addEventListener("matchMedia",function(){Et(0,1),W("matchMedia")}),Fe.matchMedia().add("(orientation: portrait)",function(){return Lb(),Lb})):console.warn("Requires GSAP 3.11.0 or later"),Lb(),xb(Ue,"scroll",Kb);var e,t,r=He.hasAttribute("style"),n=He.style,i=n.borderTopStyle,o=Fe.core.Animation.prototype;for(o.revert||Object.defineProperty(o,"revert",{value:function value(){return this.time(-.01,!0)}}),n.borderTopStyle="solid",e=wt(He),Xe.m=Math.round(e.top+Xe.sc())||0,Ne.m=Math.round(e.left+Ne.sc())||0,i?n.borderTopStyle=i:n.removeProperty("border-top-style"),r||(He.setAttribute("style",""),He.removeAttribute("style")),u=setInterval(Jb,250),Fe.delayedCall(.5,function(){return at=0}),xb(Ue,"touchcancel",Ia),xb(He,"touchstart",Ia),wb(xb,Ue,"pointerdown,touchstart,mousedown",Ga),wb(xb,Ue,"pointerup,touchend,mouseup",Ha),f=Fe.utils.checkPrefix("transform"),Z.push(f),s=st(),c=Fe.delayedCall(.2,Et).pause(),g=[Ue,"visibilitychange",function(){var e=Je.innerWidth,t=Je.innerHeight;Ue.hidden?(d=e,p=t):d===e&&p===t||Mb()},Ue,"DOMContentLoaded",Et,Je,"load",Et,Je,"resize",Mb],Sa(xb),Ct.forEach(function(e){return e.enable(0,1)}),t=0;t<Ie.length;t+=3)zb(yb,Ie[t],Ie[t+1]),zb(yb,Ie[t],Ie[t+2])}else Ue&&Ue.addEventListener("DOMContentLoaded",function onLoad(){ScrollTrigger.enable(),Ue.removeEventListener("DOMContentLoaded",onLoad)})},ScrollTrigger.config=function config(e){"limitCallbacks"in e&&(rt=!!e.limitCallbacks);var t=e.syncInterval;t&&clearInterval(u)||(u=t)&&setInterval(Jb,t),"ignoreMobileResize"in e&&(b=1===ScrollTrigger.isTouch&&e.ignoreMobileResize),"autoRefreshEvents"in e&&(Sa(yb)||Sa(xb,e.autoRefreshEvents||"none"),h=-1===(e.autoRefreshEvents+"").indexOf("resize"))},ScrollTrigger.scrollerProxy=function scrollerProxy(e,t){var r=J(e),n=Ie.indexOf(r),i=Ma(r);~n&&Ie.splice(n,i?6:2),t&&(i?Le.unshift(Je,t,He,t,qe,t):Le.unshift(r,t))},ScrollTrigger.clearMatchMedia=function clearMatchMedia(t){Ct.forEach(function(e){return e._ctx&&e._ctx.query===t&&e._ctx.kill(!0,!0)})},ScrollTrigger.isInViewport=function isInViewport(e,t,r){var n=(ut(e)?J(e):e).getBoundingClientRect(),i=n[r?dt:pt]*t||0;return r?0<n.right-i&&n.left+i<Je.innerWidth:0<n.bottom-i&&n.top+i<Je.innerHeight},ScrollTrigger.positionInViewport=function positionInViewport(e,t,r){ut(e)&&(e=J(e));var n=e.getBoundingClientRect(),i=n[r?dt:pt],o=null==t?i/2:t in X?X[t]*i:~t.indexOf("%")?parseFloat(t)*i/100:parseFloat(t)||0;return r?(n.left+o)/Je.innerWidth:(n.top+o)/Je.innerHeight},ScrollTrigger.killAll=function killAll(e){if(Ct.slice(0).forEach(function(e){return"ScrollSmoother"!==e.vars.id&&e.kill()}),!0!==e){var t=q.killAll||[];q={},t.forEach(function(e){return e()})}},ScrollTrigger);function ScrollTrigger(e,t){s||ScrollTrigger.register(Fe)||console.warn("Please gsap.registerPlugin(ScrollTrigger)"),x(this),this.init(e,t)}re.version="3.15.1",re.saveStyles=function(e){return e?We(e).forEach(function(e){if(e&&e.style){var t=V.indexOf(e);0<=t&&V.splice(t,5),V.push(e,e.style.cssText,e.getBBox&&e.getAttribute("transform"),Fe.core.getCache(e),x())}}):V},re.revert=function(e,t){return Ub(!e,t)},re.create=function(e,t){return new re(e,t)},re.refresh=function(e){return e?Mb(!0):(s||re.register())&&Et(!0)},re.update=function(e){return++Ie.cache&&K(!0===e?2:0)},re.clearScrollMemory=Vb,re.maxScroll=function(e,t){return Ra(e,t?Ne:Xe)},re.getScrollFunc=function(e,t){return L(J(e),t?Ne:Xe)},re.getById=function(e){return Mt[e]},re.getAll=function(){return Ct.filter(function(e){return"ScrollSmoother"!==e.vars.id})},re.isScrolling=function(){return!!lt},re.snapDirectional=ub,re.addEventListener=function(e,t){var r=q[e]||(q[e]=[]);~r.indexOf(t)||r.push(t)},re.removeEventListener=function(e,t){var r=q[e],n=r&&r.indexOf(t);0<=n&&r.splice(n,1)},re.batch=function(e,t){function Mp(e,t){var r=[],n=[],i=Fe.delayedCall(o,function(){t(r,n),r=[],n=[]}).pause();return function(e){r.length||i.restart(!0),r.push(e.trigger),n.push(e),a<=r.length&&i.progress(1)}}var r,n=[],i={},o=t.interval||.016,a=t.batchMax||1e9;for(r in t)i[r]="on"===r.substr(0,2)&&Ua(t[r])&&"onRefreshInit"!==r?Mp(0,t[r]):t[r];return Ua(a)&&(a=a(),xb(re,"refresh",function(){return a=t.batchMax()})),We(e).forEach(function(e){var t={};for(r in i)t[r]=i[r];t.trigger=e,n.push(re.create(t))}),n};function vc(e,t,r,n){return n<t?e(n):t<0&&e(0),n<r?(n-t)/(r-t):r<0?t/(t-r):1}function wc(e,t){!0===t?e.style.removeProperty("touch-action"):e.style.touchAction=!0===t?"auto":t?"pan-"+t+(k.isTouch?" pinch-zoom":""):"none",e===qe&&wc(He,t)}function yc(e){var t,r=e.event,n=e.target,i=e.axis,o=(r.changedTouches?r.changedTouches[0]:r).target,a=o._gsap||Fe.core.getCache(o),s=st();if(!a._isScrollT||2e3<s-a._isScrollT){for(;o&&o!==He&&(o.scrollHeight<=o.clientHeight&&o.scrollWidth<=o.clientWidth||!ie[(t=nb(o)).overflowY]&&!ie[t.overflowX]);)o=o.parentNode;a._isScroll=o&&o!==n&&!Ma(o)&&(ie[(t=nb(o)).overflowY]||ie[t.overflowX]),a._isScrollT=s}!a._isScroll&&"x"!==i||(r.stopPropagation(),r._gsapAllow=!0)}function zc(e,t,r,n){return k.create({target:e,capture:!0,debounce:!1,lockAxis:!0,type:t,onWheel:n=n&&yc,onPress:n,onDrag:n,onScroll:n,onEnable:function onEnable(){return r&&xb(Ue,k.eventTypes[0],ae,!1,!0)},onDisable:function onDisable(){return yb(Ue,k.eventTypes[0],ae,!0)}})}function Dc(e){function Jq(){return i=!1}function Mq(){o=Ra(p,Xe),C=Ve(E?1:0,o),f&&(T=Ve(0,Ra(p,Ne))),l=kt}function Nq(){v._gsap.y=Ja(parseFloat(v._gsap.y)+b.offset)+"px",v.style.transform="matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, "+parseFloat(v._gsap.y)+", 0, 1)",b.offset=b.cacheID=0}function Tq(){Mq(),a.isActive()&&a.vars.scrollY>o&&(b()>o?a.progress(1)&&b(o):a.resetTo("scrollY",o))}Wa(e)||(e={}),e.preventDefault=e.isNormalizer=e.allowClicks=!0,e.type||(e.type="wheel,touch"),e.debounce=!!e.debounce,e.id=e.id||"normalizer";var n,o,l,i,a,c,u,s,f=e.normalizeScrollX,t=e.momentum,r=e.allowNestedScroll,d=e.onRelease,p=J(e.target)||qe,g=Fe.core.globals().ScrollSmoother,h=g&&g.get(),v=E&&(e.content&&J(e.content)||h&&!1!==e.content&&!h.smooth()&&h.content()),b=L(p,Xe),m=L(p,Ne),y=1,x=(k.isTouch&&Je.visualViewport?Je.visualViewport.scale*Je.visualViewport.width:Je.outerWidth)/Je.innerWidth,_=0,w=Ua(t)?function(){return t(n)}:function(){return t||2.8},S=zc(p,e.type,!0,r),T=Ia,C=Ia;return v&&Fe.set(v,{y:"+=0"}),e.ignoreCheck=function(e){return E&&"touchmove"===e.type&&function ignoreDrag(){if(i){requestAnimationFrame(Jq);var e=Ja(n.deltaY/2),t=C(b.v-e);if(v&&t!==b.v+b.offset){b.offset=t-b.v;var r=Ja((parseFloat(v&&v._gsap.y)||0)-b.offset);v.style.transform="matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, "+r+", 0, 1)",v._gsap.y=r+"px",b.cacheID=Ie.cache,K()}return!0}b.offset&&Nq(),i=!0}()||1.05<y&&"touchstart"!==e.type||n.isGesturing||e.touches&&1<e.touches.length},e.onPress=function(){i=!1;var e=y;y=Ja((Je.visualViewport&&Je.visualViewport.scale||1)/x),a.pause(),e!==y&&wc(p,1.01<y||!f&&"x"),c=m(),u=b(),Mq(),l=kt},e.onRelease=e.onGestureStart=function(e,t){if(b.offset&&Nq(),t){Ie.cache++;var r,n,i=w();f&&(n=(r=m())+.05*i*-e.velocityX/.227,i*=vc(m,r,n,Ra(p,Ne)),a.vars.scrollX=T(n)),n=(r=b())+.05*i*-e.velocityY/.227,i*=vc(b,r,n,Ra(p,Xe)),a.vars.scrollY=C(n),a.invalidate().duration(i).play(.01),(E&&a.vars.scrollY>=o||o-1<=r)&&Fe.to({},{onUpdate:Tq,duration:i})}else s.restart(!0);d&&d(e)},e.onWheel=function(){a._ts&&a.pause(),1e3<st()-_&&(l=0,_=st())},e.onChange=function(e,t,r,n,i){if(kt!==l&&Mq(),t&&f&&m(T(n[2]===t?c+(e.startX-e.x):m()+t-n[1])),r){b.offset&&Nq();var o=i[2]===r,a=o?u+e.startY-e.y:b()+r-i[1],s=C(a);o&&a!==s&&(u+=s-a),b(s)}(r||t)&&K()},e.onEnable=function(){wc(p,!f&&"x"),re.addEventListener("refresh",Tq),xb(Je,"resize",Tq),b.smooth&&(b.target.style.scrollBehavior="auto",b.smooth=m.smooth=!1),S.enable()},e.onDisable=function(){wc(p,!0),yb(Je,"resize",Tq),re.removeEventListener("refresh",Tq),S.kill()},e.lockAxis=!1!==e.lockAxis,((n=new k(e)).iOS=E)&&!b()&&b(1),E&&Fe.ticker.add(Ia),s=n._dc,a=Fe.to(n,{ease:"power4",paused:!0,inherit:!1,scrollX:f?"+=0.1":"+=0",scrollY:"+=0.1",modifiers:{scrollY:rc(b,b(),function(){return a.pause()})},onUpdate:K,onComplete:s.vars.onComplete}),n}var ne,ie={auto:1,scroll:1},oe=/(input|label|select|textarea)/i,ae=function _captureInputs(e){var t=oe.test(e.target.tagName);(t||ne)&&(e._gsapAllow=!0,ne=t)};re.sort=function(e){if(Ua(e))return Ct.sort(e);var t=Je.pageYOffset||0;return re.getAll().forEach(function(e){return e._sortY=e.trigger?t+e.trigger.getBoundingClientRect().top:e.start+Je.innerHeight}),Ct.sort(e||function(e,t){return-1e6*(e.vars.refreshPriority||0)+(e.vars.containerAnimation?1e6:e._sortY)-((t.vars.containerAnimation?1e6:t._sortY)+-1e6*(t.vars.refreshPriority||0))})},re.observe=function(e){return new k(e)},re.normalizeScroll=function(e){if(void 0===e)return v;if(!0===e&&v)return v.enable();if(!1===e)return v&&v.kill(),void(v=e);var t=e instanceof k?e:Dc(e);return v&&v.target===t.target&&v.kill(),Ma(t.target)&&(v=t),t},re.core={_getVelocityProp:M,_inputObserver:zc,_scrollers:Ie,_proxies:Le,bridge:{ss:function ss(){lt||W("scrollStart"),lt=st()},ref:function ref(){return je}}},La()&&Fe.registerPlugin(re),e.ScrollTrigger=re,e.default=re;if (typeof(window)==="undefined"||window!==e){Object.defineProperty(e,"__esModule",{value:!0})} else {delete e.default}});
;
(function(lt){var it={},F={};function et(d){var i=d.lastIndexOf("/");return i<0?"":d.slice(0,i)}function ht(d,i){if(i.charAt(0)!==".")return i;for(var h=(et(d)?et(d)+"/"+i:i).split("/"),E=[],e=0;e<h.length;e++)h[e]===""||h[e]==="."||(h[e]===".."?E.pop():E.push(h[e]));return E.join("/")}function G(d,i,h){it[d]={deps:i,fn:h}}function Q(d){if(F[d])return F[d].exports;var i=it[d],h={exports:{}};F[d]=h;var E=i.deps.map(function(e){return e==="require"?Q:e==="exports"?h.exports:e==="module"?h:Q(ht(d,e))});return i.fn.apply(null,E),h.exports}G.amd={},lt.__lenisDefine=G;var q=G;q("package.json",["require","exports"],function(d,i){i.version="1.3.27"}),q("src/maths",["require","exports"],function(d,i){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.clamp=h,i.truncate=E,i.lerp=e,i.damp=a,i.modulo=r;function h(o,n,b){return Math.max(o,Math.min(n,b))}function E(o,n=0){return Number.parseFloat(o.toFixed(n))}function e(o,n,b){return(1-b)*o+b*n}function a(o,n,b,p){return e(o,n,1-Math.exp(-b*p))}function r(o,n){return(o%n+n)%n}}),q("src/types",["require","exports"],function(d,i){"use strict";Object.defineProperty(i,"__esModule",{value:!0})}),q("src/animate",["require","exports","src/maths"],function(d,i,h){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.Animate=void 0;class E{constructor(){this.isRunning=!1,this.value=0,this.from=0,this.to=0,this.currentTime=0}advance(a){var r;if(!this.isRunning)return;let o=!1;if(this.duration&&this.easing){this.currentTime+=a;const n=(0,h.clamp)(0,this.currentTime/this.duration,1);o=n>=1;const b=o?1:this.easing(n);this.value=this.from+(this.to-this.from)*b}else this.lerp?(this.value=(0,h.damp)(this.value,this.to,this.lerp*60,a),Math.round(this.value)===Math.round(this.to)&&(this.value=this.to,o=!0)):(this.value=this.to,o=!0);o&&this.stop(),(r=this.onUpdate)===null||r===void 0||r.call(this,this.value,o)}stop(){this.isRunning=!1}fromTo(a,r,{lerp:o,duration:n,easing:b,onStart:p,onUpdate:t}){this.from=this.value=a,this.to=r,this.lerp=o,this.duration=n,this.easing=b,this.currentTime=0,this.isRunning=!0,p?.(),this.onUpdate=t}}i.Animate=E}),q("src/debounce",["require","exports"],function(d,i){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.debounce=h;function h(E,e){let a;return function(...r){clearTimeout(a),a=setTimeout(()=>{a=void 0,E.apply(this,r)},e)}}}),q("src/dimensions",["require","exports","src/debounce"],function(d,i,h){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.Dimensions=void 0;class E{constructor(a,r,{autoResize:o=!0,debounce:n=250}={}){this.wrapper=a,this.content=r,this.width=0,this.height=0,this.scrollHeight=0,this.scrollWidth=0,this.resize=()=>{this.onWrapperResize(),this.onContentResize()},this.onWrapperResize=()=>{this.wrapper instanceof Window?(this.width=window.innerWidth,this.height=window.innerHeight):(this.width=this.wrapper.clientWidth,this.height=this.wrapper.clientHeight)},this.onContentResize=()=>{this.wrapper instanceof Window?(this.scrollHeight=this.content.scrollHeight,this.scrollWidth=this.content.scrollWidth):(this.scrollHeight=this.wrapper.scrollHeight,this.scrollWidth=this.wrapper.scrollWidth)},o&&(this.debouncedResize=(0,h.debounce)(this.resize,n),this.wrapper instanceof Window?window.addEventListener("resize",this.debouncedResize):(this.wrapperResizeObserver=new ResizeObserver(this.debouncedResize),this.wrapperResizeObserver.observe(this.wrapper)),this.contentResizeObserver=new ResizeObserver(this.debouncedResize),this.contentResizeObserver.observe(this.content)),this.resize()}destroy(){var a,r;(a=this.wrapperResizeObserver)===null||a===void 0||a.disconnect(),(r=this.contentResizeObserver)===null||r===void 0||r.disconnect(),this.wrapper===window&&this.debouncedResize&&window.removeEventListener("resize",this.debouncedResize)}get limit(){return{x:this.scrollWidth-this.width,y:this.scrollHeight-this.height}}}i.Dimensions=E}),q("src/emitter",["require","exports"],function(d,i){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.Emitter=void 0;class h{constructor(){this.events={}}emit(e,...a){var r;const o=this.events[e]||[];for(let n=0,b=o.length;n<b;n++)(r=o[n])===null||r===void 0||r.call(o,...a)}on(e,a){return this.events[e]?this.events[e].push(a):this.events[e]=[a],()=>{var r;this.events[e]=(r=this.events[e])===null||r===void 0?void 0:r.filter(o=>a!==o)}}off(e,a){var r;this.events[e]=(r=this.events[e])===null||r===void 0?void 0:r.filter(o=>a!==o)}destroy(){this.events={}}}i.Emitter=h}),q("src/virtual-scroll",["require","exports","src/emitter"],function(d,i,h){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.VirtualScroll=void 0;const E=100/6,e={passive:!1};function a(o,n){return o===1?E:o===2?n:1}class r{constructor(n,b={wheelMultiplier:1,touchMultiplier:1}){this.element=n,this.options=b,this.touchStart={x:0,y:0},this.lastDelta={x:0,y:0},this.window={width:0,height:0},this.emitter=new h.Emitter,this.onTouchStart=p=>{const{clientX:t,clientY:c}=p.targetTouches?p.targetTouches[0]:p;this.touchStart.x=t,this.touchStart.y=c,this.lastDelta={x:0,y:0},this.emitter.emit("scroll",{deltaX:0,deltaY:0,event:p})},this.onTouchMove=p=>{const{clientX:t,clientY:c}=p.targetTouches?p.targetTouches[0]:p,u=-(t-this.touchStart.x)*this.options.touchMultiplier,_=-(c-this.touchStart.y)*this.options.touchMultiplier;this.touchStart.x=t,this.touchStart.y=c,this.lastDelta={x:u,y:_},this.emitter.emit("scroll",{deltaX:u,deltaY:_,event:p})},this.onTouchEnd=p=>{this.emitter.emit("scroll",{deltaX:this.lastDelta.x,deltaY:this.lastDelta.y,event:p})},this.onWheel=p=>{let{deltaX:t,deltaY:c,deltaMode:u}=p;const _=a(u,this.window.width),g=a(u,this.window.height);t*=_,c*=g,t*=this.options.wheelMultiplier,c*=this.options.wheelMultiplier,this.emitter.emit("scroll",{deltaX:t,deltaY:c,event:p})},this.onWindowResize=()=>{this.window={width:window.innerWidth,height:window.innerHeight}},window.addEventListener("resize",this.onWindowResize),this.onWindowResize(),this.element.addEventListener("wheel",this.onWheel,e),this.element.addEventListener("touchstart",this.onTouchStart,e),this.element.addEventListener("touchmove",this.onTouchMove,e),this.element.addEventListener("touchend",this.onTouchEnd,e)}on(n,b){return this.emitter.on(n,b)}destroy(){this.emitter.destroy(),window.removeEventListener("resize",this.onWindowResize),this.element.removeEventListener("wheel",this.onWheel,e),this.element.removeEventListener("touchstart",this.onTouchStart,e),this.element.removeEventListener("touchmove",this.onTouchMove,e),this.element.removeEventListener("touchend",this.onTouchEnd,e)}}i.VirtualScroll=r}),q("src/lenis",["require","exports","../../../package.json","src/animate","src/dimensions","src/emitter","src/maths","src/virtual-scroll"],function(d,i,h,E,e,a,r,o){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),i.Lenis=void 0;const n=p=>Math.min(1,1.001-2**(-10*p));class b{constructor({wrapper:t=window,content:c=document.documentElement,eventsTarget:u=t,smoothWheel:_=!0,syncTouch:g=!1,syncTouchLerp:l=.075,touchInertiaExponent:T=1.7,duration:v,easing:S,lerp:w=.1,infinite:x=!1,orientation:M="vertical",gestureOrientation:s=M==="horizontal"?"both":"vertical",touchMultiplier:O=1,wheelMultiplier:f=1,autoResize:z=!0,prevent:Y,virtualScroll:R,overscroll:D=!0,autoRaf:A=!1,anchors:X=!1,autoToggle:C=!1,allowNestedScroll:I=!1,__experimental__naiveDimensions:st=!1,naiveDimensions:V=st,stopInertiaOnNavigate:at=!1,respectReducedMotion:ct=!0}={}){this._isScrolling=!1,this._isStopped=!1,this._isLocked=!1,this._preventNextNativeScrollEvent=!1,this._resetVelocityTimeout=null,this._rafId=null,this._isDraggingSelection=!1,this.reducedMotionMediaQuery=window.matchMedia("(prefers-reduced-motion: reduce)"),this.time=0,this.userData={},this.lastVelocity=0,this.velocity=0,this.direction=0,this.animate=new E.Animate,this.emitter=new a.Emitter,this.onScrollEnd=y=>{y instanceof CustomEvent||(this.isScrolling==="smooth"||this.isScrolling===!1)&&y.stopPropagation()},this.dispatchScrollendEvent=()=>{this.options.wrapper.dispatchEvent(new CustomEvent("scrollend",{bubbles:this.options.wrapper===window,detail:{lenisScrollEnd:!0}}))},this.onTransitionEnd=y=>{var L;!((L=y.propertyName)===null||L===void 0)&&L.includes("overflow")&&y.target===this.rootElement&&this.checkOverflow()},this.onClick=y=>{const m=y.composedPath().filter(P=>P instanceof HTMLAnchorElement&&P.href).map(P=>new URL(P.href)),W=new URL(window.location.href);if(this.options.anchors){const P=m.find(k=>W.host===k.host&&W.pathname===k.pathname&&k.hash);if(P){const k=typeof this.options.anchors=="object"&&this.options.anchors?this.options.anchors:void 0,ot=decodeURIComponent(P.hash);this.scrollTo(ot,k);return}}if(this.options.stopInertiaOnNavigate&&m.some(k=>W.host===k.host&&W.pathname!==k.pathname)){this.reset();return}},this.onPointerDown=y=>{y.button===1&&this.reset()},this.onVirtualScroll=y=>{if(typeof this.options.virtualScroll=="function"&&this.options.virtualScroll(y)===!1)return;const{deltaX:L,deltaY:H,event:m}=y;if(this.emitter.emit("virtual-scroll",{deltaX:L,deltaY:H,event:m}),m.ctrlKey||m.lenisStopPropagation)return;const W=m.type.includes("touch"),P=m.type.includes("wheel");if(W&&this.isIos&&(m.type==="touchstart"&&(this._isDraggingSelection=this.isTouchOnSelectionHandle(m)),this._isDraggingSelection)){m.type==="touchend"&&(this._isDraggingSelection=!1);return}this.isTouching=m.type==="touchstart"||m.type==="touchmove";const k=L===0&&H===0;if(this.options.syncTouch&&W&&m.type==="touchstart"&&k&&!this.isStopped&&!this.isLocked){this.reset();return}const ut=this.options.gestureOrientation==="vertical"&&H===0||this.options.gestureOrientation==="horizontal"&&L===0;if(k||ut)return;let U=m.composedPath();U=U.slice(0,U.indexOf(this.rootElement));const B=this.options.prevent,rt=Math.abs(L)>=Math.abs(H)?"horizontal":"vertical";if(U.find(N=>{var K,J,Z,$,tt;return N instanceof HTMLElement&&(typeof B=="function"&&B?.(N)||((K=N.hasAttribute)===null||K===void 0?void 0:K.call(N,"data-lenis-prevent"))||rt==="vertical"&&((J=N.hasAttribute)===null||J===void 0?void 0:J.call(N,"data-lenis-prevent-vertical"))||rt==="horizontal"&&((Z=N.hasAttribute)===null||Z===void 0?void 0:Z.call(N,"data-lenis-prevent-horizontal"))||W&&(($=N.hasAttribute)===null||$===void 0?void 0:$.call(N,"data-lenis-prevent-touch"))||P&&((tt=N.hasAttribute)===null||tt===void 0?void 0:tt.call(N,"data-lenis-prevent-wheel"))||this.options.allowNestedScroll&&this.hasNestedScroll(N,{deltaX:L,deltaY:H}))}))return;if(this.isStopped||this.isLocked){m.cancelable&&m.preventDefault();return}if(!(this.options.syncTouch&&W||this.options.smoothWheel&&P)){this.isScrolling="native",this.animate.stop(),m.lenisStopPropagation=!0;return}let j=H;this.options.gestureOrientation==="both"?j=Math.abs(H)>Math.abs(L)?H:L:this.options.gestureOrientation==="horizontal"&&(j=L),(!this.options.overscroll||this.options.infinite||this.options.wrapper!==window&&this.limit>0&&(this.animatedScroll>0&&this.animatedScroll<this.limit||this.animatedScroll===0&&H>0||this.animatedScroll===this.limit&&H<0))&&(m.lenisStopPropagation=!0),m.cancelable&&m.preventDefault();const dt=W&&this.options.syncTouch,nt=W&&m.type==="touchend";nt&&(j=Math.sign(j)*Math.abs(this.velocity)**this.options.touchInertiaExponent),this.scrollTo(this.targetScroll+j,{programmatic:!1,...dt?{lerp:nt?this.options.syncTouchLerp:1}:{lerp:this.options.lerp,duration:this.options.duration,easing:this.options.easing}})},this.onNativeScroll=()=>{if(this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this._preventNextNativeScrollEvent){this._preventNextNativeScrollEvent=!1;return}if(this.isScrolling===!1||this.isScrolling==="native"){const y=this.animatedScroll;this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity,this.velocity=this.animatedScroll-y,this.direction=Math.sign(this.animatedScroll-y),this.isStopped||(this.isScrolling="native"),this.emit(),this.velocity!==0&&(this._resetVelocityTimeout=setTimeout(()=>{this.lastVelocity=this.velocity,this.velocity=0,this.isScrolling=!1,this.emit()},400))}},this.raf=y=>{const L=y-(this.time||y);this.time=y,this.animate.advance(L*.001),this.options.autoRaf&&(this._rafId=requestAnimationFrame(this.raf))},window.lenisVersion=h.version,window.lenis||(window.lenis={}),window.lenis.version=h.version,M==="horizontal"&&(window.lenis.horizontal=!0),g===!0&&(window.lenis.touch=!0),this.isIos=/(iPad|iPhone|iPod)/g.test(navigator.userAgent),(!t||t===document.documentElement)&&(t=window),typeof v=="number"&&typeof S!="function"?S=n:typeof S=="function"&&typeof v!="number"&&(v=1),this.options={wrapper:t,content:c,eventsTarget:u,smoothWheel:_,syncTouch:g,syncTouchLerp:l,touchInertiaExponent:T,duration:v,easing:S,lerp:w,infinite:x,gestureOrientation:s,orientation:M,touchMultiplier:O,wheelMultiplier:f,autoResize:z,prevent:Y,virtualScroll:R,overscroll:D,autoRaf:A,anchors:X,autoToggle:C,allowNestedScroll:I,naiveDimensions:V,stopInertiaOnNavigate:at,respectReducedMotion:ct},this.dimensions=new e.Dimensions(t,c,{autoResize:z}),this.updateClassName(),this.targetScroll=this.animatedScroll=this.actualScroll,this.options.wrapper.addEventListener("scroll",this.onNativeScroll),this.options.wrapper.addEventListener("scrollend",this.onScrollEnd,{capture:!0}),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.addEventListener("click",this.onClick),this.options.wrapper.addEventListener("pointerdown",this.onPointerDown),this.virtualScroll=new o.VirtualScroll(u,{touchMultiplier:O,wheelMultiplier:f}),this.virtualScroll.on("scroll",this.onVirtualScroll),this.options.autoToggle&&(this.checkOverflow(),this.rootElement.addEventListener("transitionend",this.onTransitionEnd)),this.options.autoRaf&&(this._rafId=requestAnimationFrame(this.raf))}destroy(){this.emitter.destroy(),this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this.options.wrapper.removeEventListener("scroll",this.onNativeScroll),this.options.wrapper.removeEventListener("scrollend",this.onScrollEnd,{capture:!0}),this.options.wrapper.removeEventListener("pointerdown",this.onPointerDown),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.removeEventListener("click",this.onClick),this.virtualScroll.destroy(),this.dimensions.destroy(),this.cleanUpClassName(),this._rafId&&cancelAnimationFrame(this._rafId)}on(t,c){return this.emitter.on(t,c)}off(t,c){return this.emitter.off(t,c)}get overflow(){const t=this.isHorizontal?"overflow-x":"overflow-y";return getComputedStyle(this.rootElement)[t]}checkOverflow(){["hidden","clip"].includes(this.overflow)?this.internalStop():this.internalStart()}setScroll(t){this.isHorizontal?this.options.wrapper.scrollTo({left:t,behavior:"instant"}):this.options.wrapper.scrollTo({top:t,behavior:"instant"})}isTouchOnSelectionHandle(t){var c;const u=window.getSelection();if(!u||u.isCollapsed||u.rangeCount===0)return!1;const _=(c=t.targetTouches[0])!==null&&c!==void 0?c:t.changedTouches[0];if(!_)return!1;const g=u.getRangeAt(0).getClientRects();if(g.length===0)return!1;const l=g[0],T=g[g.length-1],v=40,S=Math.hypot(_.clientX-l.left,_.clientY-l.top)<=v,w=Math.hypot(_.clientX-T.right,_.clientY-T.bottom)<=v;return S||w}resize(){this.dimensions.resize(),this.animatedScroll=this.targetScroll=this.actualScroll,this.emit()}emit(){this.emitter.emit("scroll",this)}reset(){this.isLocked=!1,this.isScrolling=!1,this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity=0,this.animate.stop()}start(){if(this.isStopped){if(this.options.autoToggle){this.rootElement.style.removeProperty("overflow");return}this.internalStart()}}internalStart(){this.isStopped&&(this.reset(),this.isStopped=!1,this.emit())}stop(){if(!this.isStopped){if(this.options.autoToggle){this.rootElement.style.setProperty("overflow","clip");return}this.internalStop()}}internalStop(){this.isStopped||(this.reset(),this.isStopped=!0,this.emit())}scrollTo(t,{offset:c=0,immediate:u=!1,lock:_=!1,programmatic:g=!0,lerp:l=g?this.options.lerp:void 0,duration:T=g?this.options.duration:void 0,easing:v=g?this.options.easing:void 0,onStart:S,onComplete:w,force:x=!1,userData:M}={}){if(this.prefersReducedMotion&&(g?u=!0:(l=1,T=void 0,v=void 0)),(this.isStopped||this.isLocked)&&!x)return;let s=t,O=c;if(typeof s=="string"&&["top","left","start","#"].includes(s))s=0;else if(typeof s=="string"&&["bottom","right","end"].includes(s))s=this.limit;else{let f=null;if(typeof s=="string"?(f=s.startsWith("#")?document.getElementById(s.slice(1)):document.querySelector(s),f||(s==="#top"?s=0:console.warn("Lenis: Target not found",s))):s instanceof Element&&(f=s),f){if(this.options.wrapper!==window){const X=this.rootElement.getBoundingClientRect();O-=this.isHorizontal?X.left:X.top}const z=f.getBoundingClientRect(),Y=getComputedStyle(f),R=this.isHorizontal?Number.parseFloat(Y.scrollMarginLeft):Number.parseFloat(Y.scrollMarginTop),D=getComputedStyle(this.rootElement),A=this.isHorizontal?Number.parseFloat(D.scrollPaddingLeft):Number.parseFloat(D.scrollPaddingTop);s=(this.isHorizontal?z.left:z.top)+this.animatedScroll-(Number.isNaN(R)?0:R)-(Number.isNaN(A)?0:A)}}if(typeof s=="number"){if(s+=O,this.options.infinite){if(g){this.targetScroll=this.animatedScroll=this.scroll;const f=s-this.animatedScroll;f>this.limit/2?s-=this.limit:f<-this.limit/2&&(s+=this.limit)}}else s=(0,r.clamp)(0,s,this.limit);if(s===this.targetScroll){S?.(this),w?.(this);return}if(this.userData=M??{},u){this.animatedScroll=this.targetScroll=s,this.setScroll(this.scroll),this.reset(),this.preventNextNativeScrollEvent(),this.emit(),w?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()});return}g||(this.targetScroll=s),typeof T=="number"&&typeof v!="function"?v=n:typeof v=="function"&&typeof T!="number"&&(T=1),this.animate.fromTo(this.animatedScroll,s,{duration:T,easing:v,lerp:l,onStart:()=>{_&&(this.isLocked=!0),this.isScrolling="smooth",S?.(this)},onUpdate:(f,z)=>{this.isScrolling="smooth",this.lastVelocity=this.velocity,this.velocity=f-this.animatedScroll,this.direction=Math.sign(this.velocity),this.animatedScroll=f,this.setScroll(this.scroll),g&&(this.targetScroll=f),z||this.emit(),z&&(this.reset(),this.emit(),w?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()}),this.preventNextNativeScrollEvent())}})}}preventNextNativeScrollEvent(){this._preventNextNativeScrollEvent=!0,requestAnimationFrame(()=>{this._preventNextNativeScrollEvent=!1})}hasNestedScroll(t,{deltaX:c,deltaY:u}){var _;const g=Date.now();t._lenis||(t._lenis={});const l=t._lenis;let T,v,S,w,x,M,s,O,f,z;if(g-((_=l.time)!==null&&_!==void 0?_:0)>2e3){l.time=Date.now();const V=window.getComputedStyle(t);if(l.computedStyle=V,T=["auto","overlay","scroll"].includes(V.overflowX),v=["auto","overlay","scroll"].includes(V.overflowY),x=["auto"].includes(V.overscrollBehaviorX),M=["auto"].includes(V.overscrollBehaviorY),l.hasOverflowX=T,l.hasOverflowY=v,!(T||v))return!1;s=t.scrollWidth,O=t.scrollHeight,f=t.clientWidth,z=t.clientHeight,S=s>f,w=O>z,l.isScrollableX=S,l.isScrollableY=w,l.scrollWidth=s,l.scrollHeight=O,l.clientWidth=f,l.clientHeight=z,l.hasOverscrollBehaviorX=x,l.hasOverscrollBehaviorY=M}else S=l.isScrollableX,w=l.isScrollableY,T=l.hasOverflowX,v=l.hasOverflowY,s=l.scrollWidth,O=l.scrollHeight,f=l.clientWidth,z=l.clientHeight,x=l.hasOverscrollBehaviorX,M=l.hasOverscrollBehaviorY;if(!(T&&S||v&&w))return!1;const Y=Math.abs(c)>=Math.abs(u)?"horizontal":"vertical";let R,D,A,X,C,I;if(Y==="horizontal")R=Math.round(t.scrollLeft),D=s-f,A=c,X=T,C=S,I=x;else if(Y==="vertical")R=Math.round(t.scrollTop),D=O-z,A=u,X=v,C=w,I=M;else return!1;return!I&&(R>=D||R<=0)?!0:(A>0?R<D:R>0)&&X&&C}get rootElement(){return this.options.wrapper===window?document.documentElement:this.options.wrapper}get limit(){return this.options.naiveDimensions?this.isHorizontal?this.rootElement.scrollWidth-this.rootElement.clientWidth:this.rootElement.scrollHeight-this.rootElement.clientHeight:this.dimensions.limit[this.isHorizontal?"x":"y"]}get isHorizontal(){return this.options.orientation==="horizontal"}get actualScroll(){var t,c;const u=this.options.wrapper;return this.isHorizontal?(t=u.scrollX)!==null&&t!==void 0?t:u.scrollLeft:(c=u.scrollY)!==null&&c!==void 0?c:u.scrollTop}get scroll(){return this.options.infinite?(0,r.modulo)(this.animatedScroll,this.limit):this.animatedScroll}get progress(){return this.limit===0?1:this.scroll/this.limit}get isScrolling(){return this._isScrolling}set isScrolling(t){this._isScrolling!==t&&(this._isScrolling=t,this.updateClassName())}get isStopped(){return this._isStopped}set isStopped(t){this._isStopped!==t&&(this._isStopped=t,this.updateClassName())}get isLocked(){return this._isLocked}set isLocked(t){this._isLocked!==t&&(this._isLocked=t,this.updateClassName())}get isSmooth(){return this.isScrolling==="smooth"}get prefersReducedMotion(){return this.options.respectReducedMotion&&this.reducedMotionMediaQuery.matches}get className(){let t="lenis";return this.options.autoToggle&&(t+=" lenis-autoToggle"),this.isStopped&&(t+=" lenis-stopped"),this.isLocked&&(t+=" lenis-locked"),this.isScrolling&&(t+=" lenis-scrolling"),this.isScrolling==="smooth"&&(t+=" lenis-smooth"),t}updateClassName(){this.cleanUpClassName(),this.className.split(" ").forEach(t=>{this.rootElement.classList.add(t)})}cleanUpClassName(){for(const t of Array.from(this.rootElement.classList))(t==="lenis"||t.startsWith("lenis-"))&&this.rootElement.classList.remove(t)}}i.Lenis=b}),q("browser",["require","exports","src/lenis"],function(d,i,h){"use strict";Object.defineProperty(i,"__esModule",{value:!0}),globalThis.Lenis=h.Lenis}),Q("browser")})(typeof window<"u"?window:this);
;
(function(){"use strict";var A=["precision highp float;","varying vec2 vUv;","uniform vec2 uRes;","uniform float uTime;","uniform float uYaw;","#define PI 3.14159265","float hash(float n){ return fract(sin(n) * 43758.5453); }","float smin(float a, float b, float k){","  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);","  return mix(b, a, h) - k * h * (1.0 - h);","}","float sdRoundCyl(vec3 p, float r, float h, float rr){","  vec2 d = vec2(length(p.xz) - r + rr, abs(p.y) - h + rr);","  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - rr;","}","float sdTorus(vec3 p, float R, float r){","  vec2 q = vec2(length(p.xz) - R, p.y);","  return length(q) - r;","}","float drips(vec3 p, float R, float yT, float seed){","  float sector = 2.0 * PI / 22.0;","  float ang = atan(p.z, p.x);","  float id = floor(ang / sector + 0.5);","  float la = ang - id * sector;","  float rad = length(p.xz);","  float h = hash(id * 13.1 + seed);","  if (h < 0.45) return 1.0;","  float len = 0.07 + 0.30 * fract(h * 7.3);","  float wid = 0.028 + 0.012 * fract(h * 3.1);","  float tang = rad * sin(la);","  float yy = clamp(p.y, yT - len, yT);","  float dd = length(vec2(tang, p.y - yy)) - wid;","  float dr = abs(rad - (R + 0.012)) - 0.02;","  return max(dd, dr);","}","vec2 scene(vec3 p){","  vec2 res = vec2(sdRoundCyl(p - vec3(0.0, -0.06, 0.0), 2.05, 0.05, 0.03), 0.0);","  float t1 = sdRoundCyl(p - vec3(0.0, 0.45, 0.0), 1.0, 0.45, 0.07);","  float t2 = sdRoundCyl(p - vec3(0.0, 1.10, 0.0), 0.72, 0.20, 0.06);","  float t3 = sdRoundCyl(p - vec3(0.0, 1.50, 0.0), 0.46, 0.20, 0.05);","  float cake = smin(t1, t2, 0.03);","  cake = smin(cake, t3, 0.03);","  float dr = min(drips(p, 1.0, 0.90, 1.0), drips(p, 0.72, 1.30, 2.0));","  dr = min(dr, drips(p, 0.46, 1.70, 3.0));","  cake = smin(cake, dr, 0.02);","  res = (cake < res.x) ? vec2(cake, 1.0) : res;","  float gold = min(sdTorus(p - vec3(0.0, 1.30, 0.0), 0.735, 0.022),","                   sdTorus(p - vec3(0.0, 1.70, 0.0), 0.475, 0.020));","  gold = min(gold, sdRoundCyl(p - vec3(0.0, 1.735, 0.0), 0.36, 0.008, 0.006));","  res = (gold < res.x) ? vec2(gold, 2.0) : res;","  for (int i = 0; i < 6; i++) {","    float a = float(i) * 1.0471976 + 0.5;","    vec3 c = vec3(cos(a) * 0.30, 1.79, sin(a) * 0.30);","    float tr = length(p - c) - 0.105;","    res = (tr < res.x) ? vec2(tr, 3.0) : res;","  }","  float ch = length(p - vec3(0.0, 1.97, 0.0)) - 0.12;","  res = (ch < res.x) ? vec2(ch, 4.0) : res;","  return res;","}","vec2 march(vec3 ro, vec3 rd){","  float t = 0.0;","  for (int i = 0; i < 72; i++) {","    vec2 h = scene(ro + rd * t);","    if (h.x < 0.0008 * t) return vec2(t, h.y);","    t += h.x * 0.9;","    if (t > 14.0) break;","  }","  return vec2(t, -1.0);","}","vec3 normalAt(vec3 p){","  vec2 e = vec2(0.0012, -0.0012);","  return normalize(","    e.xyy * scene(p + e.xyy).x +","    e.yyx * scene(p + e.yyx).x +","    e.yxy * scene(p + e.yxy).x +","    e.xxx * scene(p + e.xxx).x);","}","float softShadow(vec3 ro, vec3 rd){","  float res = 1.0;","  float t = 0.05;","  for (int i = 0; i < 18; i++) {","    float h = scene(ro + rd * t).x;","    res = min(res, 8.0 * h / t);","    t += clamp(h, 0.03, 0.25);","    if (res < 0.002 || t > 7.0) break;","  }","  return smoothstep(0.0, 1.0, clamp(res, 0.0, 1.0));","}","float ambientOcc(vec3 p, vec3 n){","  float occ = 0.0;","  float sca = 1.0;","  for (int i = 0; i < 4; i++) {","    float h = 0.03 + 0.11 * float(i);","    float d = scene(p + n * h).x;","    occ += (h - d) * sca;","    sca *= 0.92;","  }","  return clamp(1.0 - 2.0 * occ, 0.0, 1.0);","}","void main(){","  vec2 uv = (vUv * 2.0 - 1.0);","  uv.x *= uRes.x / uRes.y;","  float yaw = uTime * 0.16 + uYaw;","  float pitch = 0.20;","  vec3 target = vec3(0.0, 1.0, 0.0);","  vec3 ro = target + 4.5 * vec3(cos(pitch) * sin(yaw), sin(pitch), cos(pitch) * cos(yaw));","  vec3 ww = normalize(target - ro);","  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));","  vec3 vv = cross(uu, ww);","  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.75 * ww);","  vec3 oc = ro - vec3(0.0, 1.0, 0.0);","  float bq = dot(oc, rd);","  float bc = dot(oc, oc) - 2.6 * 2.6;","  if (bq * bq - bc < 0.0) { gl_FragColor = vec4(0.0); return; }","  vec2 r = march(ro, rd);","  if (r.y < -0.5) { gl_FragColor = vec4(0.0); return; }","  vec3 p = ro + rd * r.x;","  vec3 n = normalAt(p);","  float m = r.y;","  vec3 V = -rd;","  vec3 L = normalize(vec3(0.55, 0.95, 0.45));","  vec3 H = normalize(L + V);","  float dif = clamp(dot(n, L), 0.0, 1.0);","  vec3 key = vec3(1.00, 0.94, 0.84);","  vec3 fill = vec3(0.55, 0.60, 0.78) * 0.22;","  vec3 refl = reflect(rd, n);","  vec3 env = mix(vec3(0.10, 0.07, 0.05), vec3(1.0, 0.90, 0.74), smoothstep(-0.25, 0.85, refl.y));","  float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 4.0);","  vec3 col;","  if (m < 0.5) {","    float rad = length(p.xz);","    float shade = mix(0.38, 1.0, smoothstep(0.98, 1.75, rad));","    col = vec3(0.98, 0.94, 0.87) * (key * dif * 0.95 + fill * 0.8 + 0.08) * shade;","  } else {","    vec3 albedo; float spec; float shin;","    if (m < 1.5)      { albedo = vec3(0.26, 0.112, 0.058); spec = 1.0;  shin = 140.0; }","    else if (m < 2.5) { albedo = vec3(1.00, 0.80, 0.36);   spec = 1.0;  shin = 200.0; }","    else if (m < 3.5) { albedo = vec3(0.13, 0.060, 0.035); spec = 0.8;  shin = 70.0; }","    else              { albedo = vec3(0.66, 0.030, 0.055); spec = 0.9;  shin = 120.0; }","    float sh = softShadow(p + n * 0.01, L);","    float occ = ambientOcc(p, n);","    float sky = 0.5 + 0.5 * n.y;","    float sp = pow(clamp(dot(n, H), 0.0, 1.0), shin) * spec;","    col = albedo * (key * dif * sh * 1.35 + fill * sky + vec3(0.30, 0.20, 0.13) * occ * 0.55) * occ;","    col += key * sp * sh * 1.6;","    col += env * spec * (0.10 + 0.55 * fres) * occ;","  }","  col = col / (1.0 + col * 0.8);","  col = pow(col, vec3(0.92));","  gl_FragColor = vec4(col, 1.0);","}"].join(`
`),k="attribute vec2 aPos; varying vec2 vUv;void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";function m(t,a,l){var e=t.createShader(a);return t.shaderSource(e,l),t.compileShader(e),t.getShaderParameter(e,t.COMPILE_STATUS)?e:null}function L(t){var a=window.matchMedia("(prefers-reduced-motion: reduce)").matches,l=window.matchMedia("(pointer: coarse)").matches,e=t.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"default"});if(!e)return;var g=m(e,e.VERTEX_SHADER,k),w=m(e,e.FRAGMENT_SHADER,A);if(!g||!w)return;var o=e.createProgram();if(e.attachShader(o,g),e.attachShader(o,w),e.bindAttribLocation(o,0,"aPos"),e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return;e.useProgram(o);var T=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,T),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);var P=e.getUniformLocation(o,"uRes"),E=e.getUniformLocation(o,"uTime"),S=e.getUniformLocation(o,"uYaw"),C=l?.7:1,F=l?1.5:2;function x(){var r=t.clientWidth,n=t.clientHeight;if(!(!r||!n)){var R=Math.min(window.devicePixelRatio||1,F)*C;t.width=Math.max(1,Math.round(r*R)),t.height=Math.max(1,Math.round(n*R)),e.viewport(0,0,t.width,t.height),e.uniform2f(P,t.width,t.height)}}x(),window.addEventListener("resize",x,{passive:!0});var c=0,v=0,f=0,d=!1,u=0;t.addEventListener("pointerdown",function(r){d=!0,u=r.clientX,f=0,t.setPointerCapture&&t.setPointerCapture(r.pointerId)}),t.addEventListener("pointermove",function(r){if(d){var n=(r.clientX-u)*.009;u=r.clientX,c+=n,f=n}});function b(){d=!1}t.addEventListener("pointerup",b),t.addEventListener("pointercancel",b),t.addEventListener("keydown",function(r){r.key==="ArrowLeft"&&(c-=.25,r.preventDefault()),r.key==="ArrowRight"&&(c+=.25,r.preventDefault())});var _=performance.now(),i=!1,s=0;function h(r){d||(c+=f,f*=.92),v+=(c-v)*.12,e.uniform1f(E,a?.6:(r-_)/1e3),e.uniform1f(S,v),e.clear(e.COLOR_BUFFER_BIT),e.drawArrays(e.TRIANGLE_STRIP,0,4),i&&!a&&!document.hidden?s=requestAnimationFrame(h):s=0}function p(){s||(s=requestAnimationFrame(h))}e.clearColor(0,0,0,0),h(performance.now()),t.classList.add("is-live"),"IntersectionObserver"in window?new IntersectionObserver(function(r){i=r[0].isIntersecting,i&&p()},{threshold:.05}).observe(t):(i=!0,p()),document.addEventListener("visibilitychange",function(){!document.hidden&&i&&p()})}function y(){var t=document.querySelector('canvas.cake3d[data-cake="chocolate"]');if(t)try{L(t)}catch(a){}}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",y):y()})();
;
(function(){"use strict";var O=["attribute vec3 aPos; attribute vec3 aCol; attribute float aSize; attribute float aSeed;","uniform float uTime; uniform vec2 uRot; uniform float uAspect; uniform float uPixel;","varying vec3 vCol; varying float vAlpha;","mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }","mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }","void main(){","  vec3 p = aPos;","  p.y += sin(uTime * 0.7 + aSeed * 6.2831) * 0.06;","  p = rotX(uRot.y * 0.35) * rotY(uTime * 0.08 + uRot.x * 0.6) * p;","  float z = p.z + 3.4;","  float s = 1.9 / z;","  gl_Position = vec4(p.x * s / uAspect, p.y * s, 0.0, 1.0);","  gl_PointSize = aSize * s * uPixel * 26.0;","  vCol = aCol;","  vAlpha = clamp((2.2 - abs(z - 3.4)) * 0.55, 0.15, 0.95);","}"].join(`
`),z=["precision mediump float;","varying vec3 vCol; varying float vAlpha;","void main(){","  vec2 d = gl_PointCoord - 0.5;","  float r = length(d);","  float a = smoothstep(0.5, 0.2, r) * vAlpha;","  if (a < 0.01) discard;","  float core = smoothstep(0.18, 0.0, r);","  vec3 col = mix(vCol, vec3(1.0, 0.98, 0.93), core * 0.6);","  gl_FragColor = vec4(col * a, a);","}"].join(`
`),T=[[.969,.839,.875],[.831,.686,.216],[1,.992,.973],[.906,.686,.765],[.431,.282,.259]];function x(t,c,l){var e=t.createShader(c);return t.shaderSource(e,l),t.compileShader(e),t.getShaderParameter(e,t.COMPILE_STATUS)?e:null}function I(t){var c=window.matchMedia("(prefers-reduced-motion: reduce)").matches,l=window.matchMedia("(pointer: coarse)").matches,e=t.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"default"});if(!e)return;var E=x(e,e.VERTEX_SHADER,O),M=x(e,e.FRAGMENT_SHADER,z);if(!E||!M)return;var r=e.createProgram();if(e.attachShader(r,E),e.attachShader(r,M),e.bindAttribLocation(r,0,"aPos"),e.bindAttribLocation(r,1,"aCol"),e.bindAttribLocation(r,2,"aSize"),e.bindAttribLocation(r,3,"aSeed"),e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))return;e.useProgram(r);for(var s=l?110:220,i=new Float32Array(s*8),v=0;v<s;v++){var m=Math.random()*2-1,C=Math.random()*Math.PI*2,h=Math.cbrt(Math.random())*2.4,F=Math.sqrt(1-m*m),o=v*8;i[o]=h*F*Math.cos(C),i[o+1]=h*m*.8,i[o+2]=h*F*Math.sin(C);var A=T[Math.random()*T.length|0];i[o+3]=A[0],i[o+4]=A[1],i[o+5]=A[2],i[o+6]=.5+Math.random()*.9,i[o+7]=Math.random()}var U=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,U),e.bufferData(e.ARRAY_BUFFER,i,e.STATIC_DRAW);var f=32;e.enableVertexAttribArray(0),e.vertexAttribPointer(0,3,e.FLOAT,!1,f,0),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,3,e.FLOAT,!1,f,12),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,1,e.FLOAT,!1,f,24),e.enableVertexAttribArray(3),e.vertexAttribPointer(3,1,e.FLOAT,!1,f,28);var B=e.getUniformLocation(r,"uTime"),V=e.getUniformLocation(r,"uRot"),D=e.getUniformLocation(r,"uAspect"),Y=e.getUniformLocation(r,"uPixel"),p=Math.min(window.devicePixelRatio||1,l?1.25:1.75);function _(){var a=t.clientWidth,n=t.clientHeight;!a||!n||(t.width=Math.round(a*p),t.height=Math.round(n*p),e.viewport(0,0,t.width,t.height),e.uniform1f(D,a/n),e.uniform1f(Y,p))}_(),window.addEventListener("resize",_,{passive:!0});var b=t.parentElement,g=0,P=0,w=0,L=0;l||(b.addEventListener("pointermove",function(a){var n=b.getBoundingClientRect();g=((a.clientX-n.left)/n.width-.5)*2,P=((a.clientY-n.top)/n.height-.5)*2}),b.addEventListener("pointerleave",function(){g=0,P=0})),e.clearColor(0,0,0,0);var d=!1,u=0,N=performance.now();function S(a){w+=(g-w)*.05,L+=(P-L)*.05,e.clear(e.COLOR_BUFFER_BIT),e.uniform1f(B,c?0:(a-N)/1e3),e.uniform2f(V,w,L),e.drawArrays(e.POINTS,0,s),d&&!c&&!document.hidden?u=requestAnimationFrame(S):u=0}function R(){u||(u=requestAnimationFrame(S))}S(performance.now()),t.classList.add("is-live"),"IntersectionObserver"in window?new IntersectionObserver(function(a){d=a[0].isIntersecting,d&&R()},{threshold:0}).observe(t):(d=!0,R()),document.addEventListener("visibilitychange",function(){!document.hidden&&d&&R()})}function y(){document.querySelectorAll('canvas.scene3d[data-scene="confetti"]').forEach(function(t){try{I(t)}catch(c){}})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",y):y()})();
;
(function(){"use strict";var R=["precision highp float;","varying vec2 vUv;","uniform vec2 uRes;","uniform float uTime;","uniform float uYaw;","float sdRoundCyl(vec3 p, float r, float h, float rr){","  vec2 d = vec2(length(p.xz) - r + rr, abs(p.y) - h + rr);","  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - rr;","}","float sdCapsule(vec3 p, vec3 a, vec3 b, float r){","  vec3 pa = p - a, ba = b - a;","  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);","  return length(pa - ba * h) - r;","}","float balloonY(float i){ return 0.55 + 0.18 * sin(uTime * 0.9 + i * 1.7); }","vec2 scene(vec3 p){","  float disk = max(length(p.xz) - 2.0, abs(p.y + 0.92) - 0.05);","  vec2 res = vec2(disk, 0.0);","  for (int i = 0; i < 5; i++) {","    float fi = float(i);","    float a = -0.95 + fi * 0.47;","    vec3 c = vec3(sin(a) * 1.15, balloonY(fi) + 0.15, cos(a) * 0.55 - 0.15);","    float d = length((p - c) * vec3(1.0, 0.88, 1.0)) - 0.34;","    res = (d < res.x) ? vec2(d, fi + 1.0) : res;","    float s = sdCapsule(p, c - vec3(0.0, 0.32, 0.0), vec3(c.x * 0.55, -0.9, c.z * 0.6), 0.007);","    res = (s < res.x) ? vec2(s, 6.0) : res;","  }","  for (int j = 0; j < 3; j++) {","    float fj = float(j);","    vec3 base = vec3(-0.38 + fj * 0.38, -0.9, 0.22);","    float cd = sdRoundCyl(p - (base + vec3(0.0, 0.26, 0.0)), 0.085, 0.26, 0.014);","    res = (cd < res.x) ? vec2(cd, 7.0) : res;","    float fl = length((p - (base + vec3(0.0, 0.58, 0.0))) * vec3(1.0, 0.6, 1.0)) - 0.05;","    res = (fl < res.x) ? vec2(fl, 8.0) : res;","  }","  return res;","}","vec2 march(vec3 ro, vec3 rd){","  float t = 0.0;","  for (int i = 0; i < 72; i++) {","    vec2 h = scene(ro + rd * t);","    if (h.x < 0.0008 * t) return vec2(t, h.y);","    t += h.x * 0.9;","    if (t > 16.0) break;","  }","  return vec2(t, -1.0);","}","vec3 normalAt(vec3 p){","  vec2 e = vec2(0.0012, -0.0012);","  return normalize(","    e.xyy * scene(p + e.xyy).x +","    e.yyx * scene(p + e.yyx).x +","    e.yxy * scene(p + e.yxy).x +","    e.xxx * scene(p + e.xxx).x);","}","void main(){","  vec2 uv = vUv * 2.0 - 1.0;","  uv.x *= uRes.x / uRes.y;","  float yaw = uYaw + 0.25 * sin(uTime * 0.2);","  vec3 target = vec3(0.0, -0.1, 0.0);","  vec3 ro = target + 3.7 * vec3(sin(yaw), 0.36, cos(yaw));","  vec3 ww = normalize(target - ro);","  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));","  vec3 vv = cross(uu, ww);","  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.9 * ww);","  vec3 col = vec3(0.0);","  float alpha = 0.0;","  float glow = 0.0;","  for (int j = 0; j < 3; j++) {","    vec3 f = vec3(-0.38 + float(j) * 0.38, -0.34, 0.22);","    vec3 w = f - ro;","    float tc = dot(w, rd);","    if (tc > 0.0) {","      float dd = length(w - rd * tc);","      glow += exp(-dd * 30.0) * 0.9 + exp(-dd * 7.0) * 0.22;","    }","  }","  vec2 r = march(ro, rd);","  if (r.y > -0.5) {","    vec3 p = ro + rd * r.x;","    vec3 n = normalAt(p);","    vec3 V = -rd;","    vec3 L = normalize(vec3(0.5, 0.9, 0.4));","    vec3 H = normalize(L + V);","    float dif = clamp(dot(n, L), 0.0, 1.0);","    float sky = 0.5 + 0.5 * n.y;","    vec3 refl = reflect(rd, n);","    vec3 env = mix(vec3(0.62, 0.52, 0.46), vec3(1.0, 0.96, 0.88), smoothstep(-0.3, 0.8, refl.y));","    float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);","    int mi = int(r.y + 0.5);","    vec3 albedo = vec3(0.9);","    float metal = 0.0; float shin = 40.0;","    if (mi == 0) { albedo = vec3(0.98, 0.93, 0.86); }","    else if (mi == 1) { albedo = vec3(1.00, 0.84, 0.46); metal = 0.55; shin = 140.0; }","    else if (mi == 2) { albedo = vec3(0.98, 0.72, 0.64); metal = 0.55; shin = 140.0; }","    else if (mi == 3) { albedo = vec3(0.97, 0.95, 0.92); metal = 0.6; shin = 120.0; }","    else if (mi == 4) { albedo = vec3(0.95, 0.70, 0.78); metal = 0.5; shin = 120.0; }","    else if (mi == 5) { albedo = vec3(0.92, 0.74, 0.36); metal = 0.55; shin = 140.0; }","    else if (mi == 6) { albedo = vec3(0.30, 0.26, 0.24); }","    else if (mi == 7) { albedo = vec3(0.98, 0.94, 0.86); }","    else { col = vec3(1.0, 0.86, 0.55) * 1.3; alpha = 1.0; }","    if (mi < 8) {","      float sp = pow(clamp(dot(n, H), 0.0, 1.0), shin);","      vec3 diffuse = albedo * (vec3(1.0, 0.95, 0.88) * dif * 0.95 + vec3(0.55, 0.55, 0.62) * 0.30 * sky + vec3(0.42, 0.32, 0.26) * 0.42);","      vec3 metalCol = albedo * env * (0.55 + 0.6 * fres) + albedo * sp * 1.2;","      col = mix(diffuse, metalCol, metal) + vec3(1.0, 0.85, 0.6) * sp * (1.0 - metal) * 0.35;","      if (mi == 0) { col *= mix(0.9, 1.0, smoothstep(0.0, 1.6, length(p.xz))); }","      alpha = 1.0;","    }","  }","  col += vec3(1.0, 0.7, 0.35) * glow;","  alpha = max(alpha, clamp(glow, 0.0, 1.0));","  col *= 1.38;","  col = col / (1.0 + col * 0.35);","  col = pow(col, vec3(0.92));","  gl_FragColor = vec4(col * alpha, alpha);","}"].join(`
`),L="attribute vec2 aPos; varying vec2 vUv;void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";function h(t,i,l){var e=t.createShader(i);return t.shaderSource(e,l),t.compileShader(e),t.getShaderParameter(e,t.COMPILE_STATUS)?e:null}function E(t){var i=window.matchMedia("(prefers-reduced-motion: reduce)").matches,l=window.matchMedia("(pointer: coarse)").matches,e=t.getContext("webgl",{alpha:!0,premultipliedAlpha:!0,antialias:!1,powerPreference:"default"});if(!e)return;var x=h(e,e.VERTEX_SHADER,L),y=h(e,e.FRAGMENT_SHADER,R);if(!x||!y)return;var a=e.createProgram();if(e.attachShader(a,x),e.attachShader(a,y),e.bindAttribLocation(a,0,"aPos"),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))return;e.useProgram(a);var T=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,T),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);var P=e.getUniformLocation(a,"uRes"),S=e.getUniformLocation(a,"uTime"),C=e.getUniformLocation(a,"uYaw"),F=l?.7:1,z=l?1.5:2;function b(){var r=t.clientWidth,c=t.clientHeight;if(!(!r||!c)){var A=Math.min(window.devicePixelRatio||1,z)*F;t.width=Math.max(1,Math.round(r*A)),t.height=Math.max(1,Math.round(c*A)),e.viewport(0,0,t.width,t.height),e.uniform2f(P,t.width,t.height)}}b(),window.addEventListener("resize",b,{passive:!0});var o=0,s=0,f=0,v=!1,u=0;t.addEventListener("pointerdown",function(r){v=!0,u=r.clientX,f=0,t.setPointerCapture&&t.setPointerCapture(r.pointerId)}),t.addEventListener("pointermove",function(r){if(v){var c=(r.clientX-u)*.008;u=r.clientX,o+=c,f=c}});function g(){v=!1}t.addEventListener("pointerup",g),t.addEventListener("pointercancel",g),t.addEventListener("keydown",function(r){r.key==="ArrowLeft"&&(o-=.25,r.preventDefault()),r.key==="ArrowRight"&&(o+=.25,r.preventDefault())});var U=performance.now(),n=!1,d=0;function m(r){v||(o+=f,f*=.92),s+=(o-s)*.12,e.uniform1f(S,i?.6:(r-U)/1e3),e.uniform1f(C,s),e.clear(e.COLOR_BUFFER_BIT),e.drawArrays(e.TRIANGLE_STRIP,0,4),n&&!i&&!document.hidden?d=requestAnimationFrame(m):d=0}function p(){d||(d=requestAnimationFrame(m))}e.clearColor(0,0,0,0),m(performance.now()),t.classList.add("is-live"),"IntersectionObserver"in window?new IntersectionObserver(function(r){n=r[0].isIntersecting,n&&p()},{threshold:.05}).observe(t):(n=!0,p()),document.addEventListener("visibilitychange",function(){!document.hidden&&n&&p()})}function w(){var t=document.querySelector('canvas.party3d[data-scene="party"]');if(t)try{E(t)}catch(i){}}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",w):w()})();
;
(function(){"use strict";var T=document.documentElement,y=window.matchMedia("(prefers-reduced-motion: reduce)").matches,g=window.matchMedia("(hover: hover) and (pointer: fine)").matches,E=typeof window.gsap!="undefined",v=typeof window.ScrollTrigger!="undefined",c=null;if(window.Lenis&&!y){c=new window.Lenis({lerp:.09,smoothWheel:!0,syncTouch:!1,anchors:!0}),T.classList.add("has-lenis");var C=new MutationObserver(function(){var e=document.body.style.overflow==="hidden";e?c.stop():c.start()});C.observe(document.body,{attributes:!0,attributeFilter:["style"]}),v&&c.on("scroll",window.ScrollTrigger.update),E?(window.gsap.ticker.add(function(e){c.raf(e*1e3)}),window.gsap.ticker.lagSmoothing(0)):(function e(r){c.raf(r),requestAnimationFrame(e)})(performance.now())}function A(){var e=".signature, .gallery, .delivery-banner, .hero, .plan-band, .made-for-you, .preloader, footer, .site-header, .cart-drawer, .info-modal, .lightbox, .mobile-menu",r={"rgb(212, 175, 55)":"ww-fix-gold","rgb(231, 175, 195)":"ww-fix-rose"};document.querySelectorAll("body *").forEach(function(t){if(t.firstChild&&!(!t.textContent||!t.textContent.trim())){var i=r[getComputedStyle(t).color];i&&!t.closest(e)&&t.classList.add(i)}})}if(A(),window.addEventListener("load",function(){setTimeout(A,400)}),!E)return;var n=window.gsap;if(v&&n.registerPlugin(window.ScrollTrigger),y)return;var R=document.querySelector(".hero-media");R&&v&&n.to(R,{yPercent:16,ease:"none",scrollTrigger:{trigger:".hero",start:"top top",end:"bottom top",scrub:!0}}),v&&n.utils.toArray(".section-title").forEach(function(e){e.classList.contains("reveal")||n.fromTo(e,{yPercent:18,opacity:0},{yPercent:0,opacity:1,duration:1.1,ease:"power3.out",scrollTrigger:{trigger:e,start:"top 88%",once:!0}})});var x=document.querySelector(".signature");x&&v&&n.from(".sig-copy > :not(.section-title)",{y:32,opacity:0,duration:1,stagger:.12,ease:"power3.out",scrollTrigger:{trigger:x,start:"top 72%",once:!0}}),g&&n.utils.toArray(".party-card, .cat-card, .why-card").forEach(function(e){var r=n.quickTo(e,"rotationX",{duration:.6,ease:"power3.out"}),t=n.quickTo(e,"rotationY",{duration:.6,ease:"power3.out"});n.set(e,{transformPerspective:900}),e.addEventListener("pointermove",function(i){if(e.classList.contains("in-view")){var o=e.getBoundingClientRect(),a=(i.clientX-o.left)/o.width-.5,d=(i.clientY-o.top)/o.height-.5;t(a*9),r(-d*7)}}),e.addEventListener("pointerleave",function(){n.to(e,{rotationX:0,rotationY:0,duration:.7,ease:"power3.out",onComplete:function(){e.style.transform=""}})})}),g&&n.utils.toArray(".signature, .gallery, .delivery-banner").forEach(function(e){e.addEventListener("pointermove",function(r){var t=e.getBoundingClientRect();e.style.setProperty("--mx",r.clientX-t.left+"px"),e.style.setProperty("--my",r.clientY-t.top+"px")})}),g&&n.utils.toArray(".nav-cta, .hero-actions .btn-gold").forEach(function(e){var r=n.quickTo(e,"x",{duration:.5,ease:"power3.out"}),t=n.quickTo(e,"y",{duration:.5,ease:"power3.out"});e.addEventListener("pointermove",function(i){var o=e.getBoundingClientRect();r((i.clientX-(o.left+o.width/2))*.22),t((i.clientY-(o.top+o.height/2))*.32)}),e.addEventListener("pointerleave",function(){r(0),t(0)})});function L(e,r,t){var i=e.createShader(r);return e.shaderSource(i,t),e.compileShader(i),e.getShaderParameter(i,e.COMPILE_STATUS)?i:(e.deleteShader(i),null)}function P(e,r,t){var i=L(e,e.VERTEX_SHADER,r),o=L(e,e.FRAGMENT_SHADER,t);if(!i||!o)return null;var a=e.createProgram();return e.attachShader(a,i),e.attachShader(a,o),e.bindAttribLocation(a,0,"aPos"),e.linkProgram(a),e.getProgramParameter(a,e.LINK_STATUS)?a:null}function b(e){var r=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,r),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0)}var _="attribute vec2 aPos; varying vec2 vUv;void main(){ vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }";function M(e){var r=e.getContext("webgl",{antialias:!1,alpha:!1,powerPreference:"low-power"});if(!r)return;var t=P(r,_,"precision mediump float;varying vec2 vUv; uniform vec2 uRes; uniform float uT;uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;void main(){  vec2 p = vUv * 2.0 - 1.0; p.x *= uRes.x / uRes.y;  float t = uT * 0.15;  p += 0.32 * vec2(sin(p.y * 1.6 + t * 1.2), cos(p.x * 1.8 - t));  p += 0.20 * vec2(sin(p.y * 2.9 - t * 0.7), cos(p.x * 2.4 + t * 0.9));  float m1 = 0.5 + 0.5 * sin(p.x * 1.2 + t * 0.8);  float m2 = 0.5 + 0.5 * cos(p.y * 1.4 - t * 0.6 + p.x * 0.4);  vec3 col = mix(uA, uB, m1);  col = mix(col, uC, smoothstep(0.55, 0.98, m2) * 0.22);  col *= 0.9 + 0.1 * vUv.y;  gl_FragColor = vec4(col, 1.0);}");if(!t)return;r.useProgram(t),b(r);var i=r.getUniformLocation(t,"uRes"),o=r.getUniformLocation(t,"uT");r.uniform3f(r.getUniformLocation(t,"uA"),.165,.102,.094),r.uniform3f(r.getUniformLocation(t,"uB"),.294,.18,.169),r.uniform3f(r.getUniformLocation(t,"uC"),.831,.686,.216);var a=Math.min(window.devicePixelRatio||1,window.innerWidth<768?1:1.5);function d(){var s=e.clientWidth,l=e.clientHeight;e.width=Math.max(1,Math.round(s*a)),e.height=Math.max(1,Math.round(l*a)),r.viewport(0,0,e.width,e.height),r.uniform2f(i,e.width,e.height)}d(),window.addEventListener("resize",d,{passive:!0});var u=!1,f=!1,w=performance.now(),h=0;function m(s){if(!u||document.hidden){f=!1;return}r.uniform1f(o,(s-w)/1e3),r.drawArrays(r.TRIANGLE_STRIP,0,4),h=requestAnimationFrame(m)}function p(){f||(f=!0,h=requestAnimationFrame(m))}"IntersectionObserver"in window?new IntersectionObserver(function(s){u=s[0].isIntersecting,u&&p()},{threshold:0}).observe(e):(u=!0,p()),document.addEventListener("visibilitychange",function(){document.hidden||p()}),e.classList.add("is-live")}function F(e){var r=document.createElement("canvas");r.className="liquid-logo",r.setAttribute("aria-hidden","true");var t=r.getContext("webgl",{premultipliedAlpha:!0,alpha:!0,antialias:!1});if(!t)return;var i=P(t,_,"precision mediump float;varying vec2 vUv; uniform sampler2D uTex; uniform float uP; uniform float uT;void main(){  float amp = 1.0 - uP;  vec2 uv = vUv;  float w = sin(uv.y * 18.0 + uT * 6.0) * 0.5 + sin(uv.x * 11.0 - uT * 4.0) * 0.5;  uv += amp * 0.05 * vec2(w, cos(uv.x * 14.0 - uT * 5.0));  vec4 c = texture2D(uTex, uv);  float band = 1.0 - abs(uv.x + uv.y * 0.35 - (uP * 2.2 - 0.6));  float s = smoothstep(0.0, 0.18, band);  c.rgb += vec3(0.85, 0.68, 0.25) * s * 0.4 * c.a;  c.rgb = min(c.rgb, vec3(c.a));  gl_FragColor = c;}");if(!i)return;t.useProgram(i),b(t),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);var o=t.createTexture();t.bindTexture(t.TEXTURE_2D,o),t.pixelStorei(t.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,e),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);var a=t.getUniformLocation(i,"uP"),d=t.getUniformLocation(i,"uT"),u=e.getBoundingClientRect(),f=Math.min(window.devicePixelRatio||1,2);r.style.left=u.left+"px",r.style.top=u.top+"px",r.style.width=u.width+"px",r.style.height=u.height+"px",r.width=Math.round(u.width*f),r.height=Math.round(u.height*f),t.viewport(0,0,r.width,r.height);var w=e.parentNode;w.appendChild(r),e.classList.add("is-liquid");var h=1.4,m=performance.now();function p(l){return 1-Math.pow(1-l,3)}function s(l){var S=Math.min(1,(l-m)/1e3/h);t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.uniform1f(a,p(S)),t.uniform1f(d,(l-m)/1e3),t.drawArrays(t.TRIANGLE_STRIP,0,4),S<1?requestAnimationFrame(s):(r.remove(),e.classList.remove("is-liquid"))}requestAnimationFrame(s)}function U(){var e=document.querySelectorAll('canvas.shader-bg[data-shader="gradient"]');e.length&&requestAnimationFrame(function(){e.forEach(M)})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",U):U(),T.classList.add("motion-ready")})();
;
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

  function init() {
    if (!GA_ID) return;                 // analytics not configured: nothing to ask, nothing loaded
    var choice = saved();
    if (choice === 'granted') loadGA();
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
;
/* Party store: two-column list of items. Click an item to see its photo and details. Search box filters the list. */
(function () {
  'use strict';
  var btn = document.getElementById('partyToggle');
  var wrap = document.getElementById('partyItems');
  var search = document.getElementById('partySearch');
  var empty = document.getElementById('partyEmpty');
  var overlay = document.getElementById('partyDetail');
  var pdImg = document.getElementById('pdImg');
  var pdTitle = document.getElementById('pdTitle');
  var pdDesc = document.getElementById('pdDesc');
  var pdWa = document.getElementById('pdWa');
  var pdClose = document.getElementById('pdClose');
  var lastFocus = null;
  if (!btn || !wrap) return;

  btn.addEventListener('click', function () {
    var open = wrap.hasAttribute('hidden');
    if (open) wrap.removeAttribute('hidden'); else wrap.setAttribute('hidden', '');
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Hide party items' : 'Browse party items';
    if (open) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  if (search) {
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase();
      var shown = 0;
      [].forEach.call(wrap.querySelectorAll('.pl-row'), function (row) {
        var hit = !q || row.getAttribute('data-search').indexOf(q) !== -1;
        row.parentNode.hidden = !hit;
        if (hit) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
    });
  }

  function openDetail(row) {
    lastFocus = row;
    pdTitle.textContent = row.getAttribute('data-title');
    pdDesc.textContent = row.getAttribute('data-desc');
    pdWa.setAttribute('href', row.getAttribute('data-wa'));
    var src = row.getAttribute('data-img');
    if (src) { pdImg.setAttribute('src', src); pdImg.setAttribute('alt', row.getAttribute('data-title')); pdImg.hidden = false; }
    else { pdImg.removeAttribute('src'); pdImg.hidden = true; }
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';   // also stops the smooth scroll behind it
    pdClose.focus();
  }
  function closeDetail() {
    overlay.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  wrap.addEventListener('click', function (e) {
    var row = e.target.closest && e.target.closest('.pl-row');
    if (row) openDetail(row);
  });
  pdClose.addEventListener('click', closeDetail);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeDetail(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !overlay.hidden) closeDetail();
  });
})();
;
/* Plan my celebration: a popup form with drop-down choices. Sends the answers to WhatsApp. */
(function () {
  'use strict';
  var open = document.getElementById('openPlan');
  var modal = document.getElementById('planModal');
  var close = document.getElementById('planClose');
  var form = document.getElementById('planForm');
  var err = document.getElementById('pfErr');
  var clear = document.getElementById('pfClear');
  if (!open || !modal || !form) return;
  var WA = '919459755408';
  var lastFocus = null;

  function show() {
    lastFocus = open;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    document.getElementById('pfOccasion').focus();
  }
  function hide() {
    modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  function fail(msg, el) {
    err.textContent = msg; err.hidden = false;
    if (el) el.focus();
  }

  open.addEventListener('click', show);
  close.addEventListener('click', hide);
  modal.addEventListener('click', function (e) { if (e.target === modal) hide(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) hide(); });

  clear.addEventListener('click', function () {
    form.reset(); err.hidden = true;
    document.getElementById('pfOccasion').focus();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    if (!f.occasion.value) return fail('Please choose the occasion.', f.occasion);
    if (!f.when.value) return fail('Please choose when you need it.', f.when);
    var name = f.name.value.trim();
    if (name.length < 2) return fail('Please enter your name.', f.name);
    var phone = f.phone.value.replace(/[\s+-]/g, '');
    if (!/^(91)?[6-9]\d{9}$/.test(phone)) return fail('Please enter a valid 10-digit mobile number.', f.phone);
    err.hidden = true;

    var lines = [
      'Hi Whisk & Wonder, I want to plan my celebration.',
      '',
      'Occasion: ' + f.occasion.value,
      'When: ' + f.when.value,
      'Guests: ' + (f.guests.value || 'Not sure'),
      'Cake: ' + (f.cake.value || 'Help me choose'),
      'Decoration: ' + (f.decor.value || 'Not sure'),
      'Delivery: ' + (f.delivery.value || 'Not sure'),
      'Area: ' + (f.area.value || 'Not sure'),
      '',
      'Name: ' + name,
      'Phone: ' + phone.replace(/^91/, '')
    ];
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
  });
})();
;
/* How we work: four animated scenes (choose, order, bake, deliver). Built with GSAP timelines
   and inline SVG, no photos. Each scene plays when it is shown; the choice flows into the WhatsApp order. */
(function () {
  'use strict';
  var flow = document.getElementById('flow');
  if (!flow || !window.gsap) return;
  var gsap = window.gsap;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var panels = [].slice.call(flow.querySelectorAll('.fl-panel'));
  var steps = [].slice.call(flow.querySelectorAll('.flow-steps li'));
  var choices = [].slice.call(flow.querySelectorAll('.fl-choice'));
  var back = document.getElementById('flBack');
  var next = document.getElementById('flNext');
  var replay = document.getElementById('flReplay');
  var bubble = document.getElementById('flBubble');
  var tick = document.getElementById('flTick');
  var pickName = document.getElementById('flPickName');
  var waBtn = document.getElementById('flWa');
  var timer = document.getElementById('flTimer');
  var bakeText = document.getElementById('flBakeText');
  var bar = flow.querySelector('.fl-bar span');
  var scoot = document.getElementById('flScoot');
  var bagCake = document.getElementById('flBagCake');
  var check = document.getElementById('flCheck');
  var tickPath = document.getElementById('flTick2');
  var delivText = document.getElementById('flDelivText');
  var step = 1, picked = 'Birthday cake', tl = null, auto = false;
  var HOLD = 1.4;   // seconds each scene stays on screen after it finishes
  var WA = 'https://wa.me/919459755408?text=';

  function killTl() { if (tl) { tl.kill(); tl = null; } }
  function stopAuto() { auto = false; }

  function setPicked(name) {
    picked = name;
    pickName.textContent = name;
    var msg = "Hi Whisk & Wonder, I'd like to order the " + name;
    waBtn.setAttribute('href', WA + encodeURIComponent(msg));
  }

  /* ---------- scene 1: choose ---------- */
  function sceneChoose() {
    var items = choices;
    if (reduce) return;
    tl = gsap.timeline();
    tl.fromTo(items, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.12, ease: 'power3.out' });
    tl.to({}, { duration: HOLD + 1 });
    items.forEach(function (b) {
      var svg = b.querySelector('svg');
      gsap.to(svg, { y: -4, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: Math.random() * 0.6 });
    });
  }

  /* ---------- scene 2: order on the phone ---------- */
  function sceneOrder() {
    var msg = "I'd like the " + picked + ", please.";
    bubble.textContent = '';
    tick.style.opacity = 0;
    if (reduce) { bubble.textContent = msg; tick.style.opacity = 1; return; }
    var p = { n: 0 };
    tl = gsap.timeline();
    tl.fromTo('.fl-screen', { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' });
    tl.to(p, { n: msg.length, duration: 1.6, ease: 'none', onUpdate: function () { bubble.textContent = msg.slice(0, Math.round(p.n)); } }, '+=0.2');
    tl.to(tick, { opacity: 1, duration: 0.3 }, '+=0.2');
    tl.fromTo(waBtn, { scale: 1 }, { scale: 1.06, duration: 0.35, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '+=0.2');
    tl.to({}, { duration: HOLD });
  }

  /* ---------- scene 3: we bake it ---------- */
  function sceneBake() {
    var layers = [].slice.call(document.querySelectorAll('.fl-oven .ly'));
    var glow = document.querySelector('.fl-glow');
    var steam = [].slice.call(document.querySelectorAll('.fl-steam'));
    var msgs = ['Mixing the batter', 'Baking in the oven', 'Cooling and finishing', 'Decorating by hand', 'Ready for delivery'];
    timer.textContent = '00:00:00';
    bakeText.textContent = msgs[0];
    bar.style.transform = 'scaleX(0)';
    if (reduce) { timer.textContent = '03:00:00'; bakeText.textContent = msgs[4]; bar.style.transform = 'scaleX(1)'; return; }
    var t = { v: 0 };
    tl = gsap.timeline();
    tl.fromTo(layers, { y: -36, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.28, ease: 'back.out(1.3)' });
    tl.to(glow, { opacity: 0.35, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 4 }, 0);
    tl.fromTo(steam, { opacity: 0, y: 4 }, { opacity: 1, y: -6, duration: 1.2, stagger: 0.2, repeat: 4, yoyo: true, ease: 'sine.inOut' }, 0.4);
    tl.to(bar, { scaleX: 1, duration: 4.2, ease: 'none' }, 0.2);
    tl.to(t, { v: 180, duration: 4.2, ease: 'none', onUpdate: function () {
      var total = Math.floor(t.v * 60), h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
      timer.textContent = [h, m, sec].map(function (x) { return String(x).padStart(2, '0'); }).join(':');
      bakeText.textContent = msgs[Math.min(3, Math.floor(t.v / 45))];
    } }, 0.2);
    tl.call(function () { bakeText.textContent = msgs[4]; }, null, 4.4);
    tl.to(layers, { y: -2, duration: 0.4, yoyo: true, repeat: 1, ease: 'sine.inOut' }, '>');
    tl.to({}, { duration: HOLD });
  }

  /* ---------- scene 4: delivered ---------- */
  function sceneDeliver() {
    bagCake.textContent = '';
    check.style.opacity = 0;
    delivText.textContent = 'On the way to you.';
    if (reduce) { check.style.opacity = 1; delivText.textContent = 'Delivered fresh to your door.'; return; }
    var len = tickPath.getTotalLength ? tickPath.getTotalLength() : 30;
    gsap.set(tickPath, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set(scoot, { x: -40 });
    tl = gsap.timeline();
    tl.to(scoot, { x: 120, duration: 2.2, ease: 'power2.inOut' });
    tl.to(scoot, { y: -3, duration: 0.18, yoyo: true, repeat: 5, ease: 'sine.inOut' }, '<');
    tl.to(check, { opacity: 1, duration: 0.2 });
    tl.fromTo(check, { scale: 0.4, transformOrigin: '300px 46px' }, { scale: 1, duration: 0.5, ease: 'back.out(1.8)' }, '<');
    tl.to(tickPath, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' });
    tl.call(function () { delivText.textContent = 'Delivered fresh to your door.'; });
    tl.to({}, { duration: HOLD });
  }

  var scenes = { 1: sceneChoose, 2: sceneOrder, 3: sceneBake, 4: sceneDeliver };

  function show(n) {
    killTl();
    step = n;
    flow.setAttribute('data-step', n);
    panels.forEach(function (p) { p.hidden = Number(p.getAttribute('data-p')) !== n; });
    steps.forEach(function (li, i) {
      li.classList.toggle('is-on', i + 1 === n);
      li.classList.toggle('is-done', i + 1 < n);
    });
    back.disabled = n === 1;
    next.disabled = false;
    next.textContent = n === 4 ? 'Start again' : 'Next';
    if (n === 2) setPicked(picked);
    scenes[n]();
    if (tl) {
      tl.eventCallback('onComplete', function () { if (auto && step < 4) show(step + 1); else auto = false; });
    } else if (auto) {
      // reduced motion: no timeline, so wait a moment and move on
      setTimeout(function () { if (auto && step < 4) show(step + 1); else auto = false; }, 1800);
    }
  }

  choices.forEach(function (btn) {
    btn.addEventListener('click', function () {
      stopAuto();
      choices.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-picked'); });
      btn.setAttribute('aria-pressed', 'true'); btn.classList.add('is-picked');
      setPicked(btn.getAttribute('data-cake'));
      if (!reduce) gsap.fromTo(btn, { scale: 0.92 }, { scale: 1, duration: 0.5, ease: 'back.out(2)' });
    });
  });
  next.addEventListener('click', function () { stopAuto(); show(step < 4 ? step + 1 : 1); });
  back.addEventListener('click', function () { stopAuto(); if (step > 1) show(step - 1); });
  // Watch again: the whole journey from choosing the cake to delivery, played in order
  replay.addEventListener('click', function () { auto = true; show(1); });
  steps.forEach(function (li) {
    li.addEventListener('click', function () { stopAuto(); show(Number(li.getAttribute('data-s'))); });
  });

  setPicked(picked);
  show(1);
})();
;
/*
 * Party store: a party popper on the left keeps firing confetti while the section is on screen,
 * and gold and pastel balloons float up gently behind the cards. Runs only while the section is visible.
 * Reduced motion: no effects. Plain canvas 2D, no library.
 */
(function () {
  'use strict';
  var section = document.getElementById('party');
  var canvas = section && section.querySelector('canvas.party-fx');
  if (!canvas || !canvas.getContext) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var ctx = canvas.getContext('2d');
  var touch = window.matchMedia('(pointer: coarse)').matches;
  var dpr = Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5);
  var W = 0, H = 0, visible = false, running = false;
  var COLORS = ['#D4AF37', '#ECD48C', '#F7D6DF', '#E7AFC3', '#FFFDF8', '#B8860B'];
  var confetti = [], balloons = [];
  var viewBottom = 0;   // bottom edge of the visible part of the section, in canvas coordinates

  function size() {
    // the canvas is pinned to the screen, so it covers the viewport
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!balloons.length) makeBalloons();
  }

  function makeBalloons() {
    var n = touch ? 6 : 9;
    for (var i = 0; i < n; i++) {
      balloons.push({
        x: (i + 0.5) / n * W + (Math.random() - 0.5) * 40,
        y: H + Math.random() * H * 0.6,
        r: 16 + Math.random() * 12,
        speed: 18 + Math.random() * 16,
        sway: Math.random() * 6.28,
        color: COLORS[(Math.random() * 5) | 0]
      });
    }
  }

  // Party popper from the bottom-left, fired again and again while the section is on screen
  function burst() {
    var sx = W * 0.1, sy = Math.max(40, viewBottom - 6);   // bottom-left of what is visible on screen
    for (var i = 0; i < (touch ? 60 : 110); i++) {
      var ang = -Math.PI / 2 - 0.15 + Math.random() * 0.9;   // up and to the right
      var v = 380 + Math.random() * 420;
      confetti.push({
        x: sx, y: sy,
        vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
        w: 4 + Math.random() * 4, h: 8 + Math.random() * 6,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        life: 2.6 + Math.random() * 1.2
      });
    }
  }

  function drawBalloon(b, t) {
    var x = b.x + Math.sin(t * 0.9 + b.sway) * 14;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(x, b.y, b.r * 0.88, b.r, 0, 0, Math.PI * 2);
    ctx.fillStyle = b.color;
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.22, b.r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, b.y + b.r);
    ctx.quadraticCurveTo(x + 10, b.y + b.r + 30, x - 4, b.y + b.r + 60);
    ctx.strokeStyle = 'rgba(75,46,43,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  var last = 0, t = 0, nextBurst = 0;
  function frame(now) {
    if (!visible) { running = false; return; }
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now; t += dt;
    ctx.clearRect(0, 0, W, H);
    // the lowest point of this section that is on screen, in canvas coordinates
    var secBottom = Math.min(window.innerHeight, section.getBoundingClientRect().bottom);
    viewBottom = Math.max(0, Math.min(H, secBottom - canvas.getBoundingClientRect().top));

    if (t >= nextBurst && viewBottom > 40) { burst(); nextBurst = t + 1.6 + Math.random() * 1.2; }

    for (var i = 0; i < balloons.length; i++) {
      var b = balloons[i];
      b.y -= b.speed * dt;
      if (b.y < -b.r * 3) { b.y = viewBottom + b.r * 2; b.x = Math.random() * W; }
      drawBalloon(b, t);
    }

    for (var j = confetti.length - 1; j >= 0; j--) {
      var c = confetti[j];
      c.vy += 900 * dt;             // gravity
      c.vx *= 0.99;
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.life -= dt;
      if (c.life <= 0 || c.y > H + 20) { confetti.splice(j, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.min(1, c.life);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }

  size();
  window.addEventListener('resize', size, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', size, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) {
        start();
      }
    }, { threshold: 0.15 }).observe(section);
  } else {
    visible = true; start();
  }
})();
;
/* Loads heavy extras after the page is usable, so they do not slow the first view.
 * - Hero video: starts after the page has loaded (the poster image shows first). Skipped on Data Saver and reduced motion.
 * - Signature video: starts only when it scrolls into view.
 * - Wonder mascot (buddy.js + avatar): loaded after the page has loaded and the browser is idle.
 */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var conn = navigator.connection || {};
  var saveData = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  var idle = window.requestIdleCallback || function (fn) { return setTimeout(fn, 600); };

  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () { /* autoplay blocked: poster stays */ }); }

  function videos() {
    if (reduce || saveData) return;
    var hero = document.querySelector('.hero-video');
    if (hero && hero.play) play(hero);
    var sig = document.querySelector('.sig-bg-video');
    if (!sig) return;
    if (!('IntersectionObserver' in window)) { play(sig); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { play(sig); } else { sig.pause(); }
      });
    }, { rootMargin: '200px 0px' });
    io.observe(sig);
  }

  function mascot() {
    if (reduce || saveData) return;
    try { import('./buddy.js').catch(function () { /* mascot is optional */ }); } catch (e) { /* old browser: no mascot */ }
  }

  function start() { videos(); idle(mascot); }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
