/* Feedback link (?feedback=...&t=...): show only the feedback form, not the whole website. Runs early so nothing flashes. */
(function () {
  try {
    var q = new URLSearchParams(window.location.search);
    if (q.get('feedback') && q.get('t')) {
      document.documentElement.classList.add('fb-only');
      if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; }
    }
  } catch (e) { /* old browser: the full page still works */ }
})();
