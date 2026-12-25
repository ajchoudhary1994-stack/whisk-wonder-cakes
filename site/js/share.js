/* CSP-safe social sharing bar for promotional landing pages.
   Supports WhatsApp share, Copy Link with accessible status feedback,
   and native Web Share API (Android Chrome / supported browsers). */
(function () {
  "use strict";

  function getCanonicalUrl() {
    var link = document.querySelector('link[rel="canonical"]');
    return (link && link.href) ? link.href : window.location.href;
  }

  function getShareTitle() {
    var og = document.querySelector('meta[property="og:title"]');
    return (og && og.content) ? og.content : document.title;
  }

  function getShareDescription() {
    var og = document.querySelector('meta[property="og:description"]');
    return (og && og.content) ? og.content : "";
  }

  function copyTextFallback(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.className = "sr-only";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }

  function initShareBar(bar) {
    var url = bar.getAttribute("data-share-url") || getCanonicalUrl();
    var title = bar.getAttribute("data-share-title") || getShareTitle();
    var text = bar.getAttribute("data-share-text") || getShareDescription() || title;
    var statusEl = bar.querySelector("[data-share-status]");
    var statusTimer = null;

    function announce(message) {
      if (!statusEl) return;
      statusEl.textContent = message;
      if (statusTimer) window.clearTimeout(statusTimer);
      statusTimer = window.setTimeout(function () {
        statusEl.textContent = "";
      }, 4000);
    }

    var waLink = bar.querySelector("[data-share-wa]");
    if (waLink) {
      var waMessage = title + " — " + url;
      waLink.setAttribute("href", "https://wa.me/?text=" + encodeURIComponent(waMessage));
    }

    var copyBtn = bar.querySelector("[data-share-copy]");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          navigator.clipboard.writeText(url).then(
            function () {
              announce("Link copied to clipboard.");
            },
            function () {
              var ok = copyTextFallback(url);
              announce(ok ? "Link copied to clipboard." : "Could not copy link. Please copy from the address bar.");
            }
          );
        } else {
          var ok = copyTextFallback(url);
          announce(ok ? "Link copied to clipboard." : "Could not copy link. Please copy from the address bar.");
        }
      });
    }

    var nativeBtn = bar.querySelector("[data-share-native]");
    if (nativeBtn && typeof navigator.share === "function") {
      nativeBtn.hidden = false;
      nativeBtn.addEventListener("click", function () {
        navigator.share({
          title: title,
          text: text,
          url: url
        }).then(
          function () {
            announce("Thanks for sharing!");
          },
          function (err) {
            if (err && err.name !== "AbortError") {
              announce("Unable to open share menu right now.");
            }
          }
        );
      });
    }
  }

  var bars = document.querySelectorAll("[data-share-bar]");
  for (var i = 0; i < bars.length; i++) {
    initShareBar(bars[i]);
  }
})();
