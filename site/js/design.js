// Design photo picker and guest serving hint. The photo stays on the customer's phone until they share it.
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var file = null;
  var ASK = 'Hi Whisk & Wonder, I want a custom design cake. I will attach the photo.';
  function show(f) {
    if ($('dzImg').src) URL.revokeObjectURL($('dzImg').src);
    file = f || null;
    $('dzBox').hidden = !file;
    if (file) $('dzImg').src = URL.createObjectURL(file); else $('dzImg').removeAttribute('src');
    $('dzNote').textContent = file ? 'Send it to us on WhatsApp: +91 94597 55408.' : '';
  }
  $('dzPick').addEventListener('click', function () { $('dzFile').click(); });
  $('dzFile').addEventListener('change', function () { show(this.files[0]); });
  $('dzDrop').addEventListener('click', function () { $('dzFile').value = ''; show(); });
  $('dzSend').addEventListener('click', function () {
    if (!file) return;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], text: ASK }).catch(function () {});
    } else {
      $('dzNote').textContent = 'Attach this photo in the WhatsApp chat.';
      window.open('https://wa.me/919459755408?text=' + encodeURIComponent(ASK), '_blank', 'noopener');
    }
  });
  var guests = document.querySelector('select[name="guests"]');
  var HINT = { 'Up to 10': 'about 2 lb', '11 to 25': '2 to 5 lb', '26 to 50': '5 to 9 lb' };
  if (guests) guests.addEventListener('change', function () {
    var h = HINT[this.value];
    $('pfServe').textContent = h ? 'Suggested cake size: ' + h + ' (estimate).' : this.value ? 'Message us and we will suggest the size.' : '';
  });
})();
