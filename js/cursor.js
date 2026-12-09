/* 氣色 — the mouse shows when it moves, on every screen, full screen or not, and hides again after 2.5 s still
   (Hayeon, 9 Dec 09:46: "마우스 움직이면 마우스 좀 다시 보이게 — 조정이 너무 어렵다"). A classic script. */
(function () {
  let t = null; const css = document.createElement('style'); document.head.appendChild(css);
  const set = show => { css.textContent = show ? 'html,body,canvas,*{cursor:auto !important}' : 'html,body,canvas,*{cursor:none !important}'; };
  set(false);
  addEventListener('mousemove', () => { set(true); clearTimeout(t); t = setTimeout(() => set(false), 2500); }, { passive: true });
})();

// (Hayeon, 9 Dec 14:45: the World would not go full screen) the fallback on both screens: one click (or the F key) anywhere makes the page
// full screen by itself, if the window is not already; START's AppleScript does it without a click when macOS lets it
(() => { const full = () => { if (document.fullscreenElement || (innerHeight >= screen.height - 2 && innerWidth >= screen.width - 2)) return; try { document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (_) {} };
  addEventListener('pointerdown', full, true);
  if (/world\.html/.test(location.pathname)) addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.altKey && !e.metaKey && !e.ctrlKey) full(); }, true); })();
