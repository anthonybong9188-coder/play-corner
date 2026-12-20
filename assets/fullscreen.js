// Full screen: hides the browser's address bar and the phone's bottom buttons.
// The button lives on the main page. Phones leave full screen whenever a new page
// opens, so once it is switched on we remember that, and the first tap on any page
// switches it back on (browsers only allow full screen from a tap).
(function () {
  var KEY = 'pc-fullscreen';
  var root = document.documentElement;
  var supported = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  var get = function () { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  var set = function (on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} };
  var isFull = function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); };

  function enter() {
    try {
      var p = root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }
  function leave() {
    try {
      var p = document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen();
      if (p && p.catch) p.catch(function () {});
    } catch (e) {}
  }

  // Back on with the first tap of a page, if it was switched on.
  if (supported) {
    document.addEventListener('pointerdown', function (ev) {
      if (!get() || isFull()) return;
      if (ev.target.closest && ev.target.closest('#fsBtn')) return;  // the button decides for itself
      enter();
    }, true);
  }

  // The button on the main page.
  var btn = document.getElementById('fsBtn');
  if (!btn) return;
  if (!supported) { btn.hidden = true; return; }
  var ICON_IN = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1D2B4F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  var ICON_OUT = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1D2B4F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  function paint() {
    var on = isFull();
    btn.innerHTML = (on ? ICON_OUT : ICON_IN) + '<span>' + (on ? 'Exit' : 'Full screen') + '</span>';
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
  }
  btn.addEventListener('click', function () {
    if (isFull()) { set(false); leave(); } else { set(true); enter(); }
  });
  document.addEventListener('fullscreenchange', paint);
  document.addEventListener('webkitfullscreenchange', paint);
  paint();
})();
