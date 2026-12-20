// Full screen that stays on: hides the browser's address bar and the phone's bottom buttons.
//
// - The "Full screen" button on the main page switches it on. While it is on there is no
//   button to leave it; a child can only get out with the phone's own gestures or the power button.
// - Opening a new page would drop full screen, so while it is on, games open inside the
//   main page (in a frame that fills the screen) and their back arrow closes the frame.
// - If full screen is lost anyway (a back swipe), the next tap switches it back on.
// - For the parent: press and hold the "Play Corner" title for 3 seconds to switch it off.
// - Added to the home screen, the site opens full screen by itself (see manifest.webmanifest).
(function () {
  var KEY = 'pc-fullscreen';
  var inFrame = window.parent !== window;
  var top = inFrame ? window.parent : window;
  var root = document.documentElement;

  // ---------- inside a game frame: hand everything to the main page ----------
  if (inFrame) {
    // the back arrow closes the frame instead of loading the main page inside it
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href="../"]');
      if (!a || !top.PCFrame) return;
      ev.preventDefault();
      top.PCFrame.close();
    }, true);
    // a tap in the game counts as a tap on the main page (re-enters full screen if it was lost)
    document.addEventListener('pointerdown', function () { try { top.PCFS && top.PCFS.tap(); } catch (e) {} }, true);
    return;
  }

  var supported = !!(root.requestFullscreen || root.webkitRequestFullscreen);
  var installedFull = window.matchMedia && matchMedia('(display-mode: fullscreen)').matches;
  var get = function () { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  var set = function (on) { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {} };
  var isFull = function () { return installedFull || !!(document.fullscreenElement || document.webkitFullscreenElement); };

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
  function tap() { if (supported && get() && !isFull()) enter(); }

  window.PCFS = { tap: tap, isFull: isFull, on: get };
  if (supported) document.addEventListener('pointerdown', function (ev) {
    if (ev.target.closest && ev.target.closest('#fsBtn')) return;   // the button handles its own tap
    tap();
  }, true);

  // ---------- the game frame (main page only) ----------
  var lobby = document.querySelector('.brand');
  if (lobby) {
    var box = document.createElement('div');
    box.id = 'gameFrame'; box.hidden = true;
    box.style.cssText = 'position:fixed;inset:0;z-index:100;background:#F4F8FC';
    document.body.appendChild(box);
    var frame = null;
    window.PCFrame = {
      open: function (href) {
        // a fresh frame each time, so the game adds nothing to the back history
        box.innerHTML = '<iframe title="Game" allow="autoplay; microphone; fullscreen" style="border:0;width:100%;height:100%;display:block"></iframe>';
        frame = box.firstChild; frame.src = href;
        box.hidden = false; document.body.style.overflow = 'hidden';
        try { history.pushState({ pcGame: href }, ''); } catch (e) {}
      },
      close: function (fromHistory) {
        if (box.hidden) return;
        box.hidden = true; box.innerHTML = ''; frame = null; document.body.style.overflow = '';
        if (!fromHistory) { try { if (history.state && history.state.pcGame) history.back(); } catch (e) {} }
      },
      get href() { return frame ? frame.getAttribute('src') : null; }
    };
    window.addEventListener('popstate', function () { window.PCFrame.close(true); });
    // while full screen is on, games open in the frame so full screen is never dropped
    document.addEventListener('click', function (ev) {
      var a = ev.target.closest && ev.target.closest('a[href]');
      if (!a || !isFull()) return;
      var href = a.getAttribute('href');
      if (/^(https?:|mailto:|tel:|#)/.test(href)) return;
      ev.preventDefault();
      window.PCFrame.open(href);
    });

    // hidden switch for grown-ups: hold the title for 3 seconds
    var title = lobby.querySelector('.brand-name'), holdT = null;
    var stopHold = function () { clearTimeout(holdT); holdT = null; };
    if (title) {
      title.style.userSelect = 'none'; title.style.webkitUserSelect = 'none';
      title.addEventListener('pointerdown', function () {
        stopHold();
        holdT = setTimeout(function () {
          set(false); leave(); paint();
          var t = document.createElement('div');
          t.textContent = 'Full screen off';
          t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:200;background:#1D2B4F;color:#fff;font-weight:800;padding:10px 18px;border-radius:20px';
          document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1800);
        }, 3000);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (e) { title.addEventListener(e, stopHold); });
      title.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    }
  }

  // ---------- the button (main page only) ----------
  var btn = document.getElementById('fsBtn');
  function paint() {
    if (!btn) return;
    // no way out while full screen is on: the button only appears when it is off
    btn.hidden = !supported || installedFull || isFull();
  }
  if (btn) {
    btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1D2B4F" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>Full screen</span>';
    btn.addEventListener('click', function () { set(true); enter(); });
  }
  document.addEventListener('fullscreenchange', paint);
  document.addEventListener('webkitfullscreenchange', paint);
  paint();
})();
