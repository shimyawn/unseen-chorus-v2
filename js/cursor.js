/* 氣色 — the mouse shows when it moves, on every screen, full screen or not, and hides again after 2.5 s still
   (Hayeon, 9 Dec 09:46: "마우스 움직이면 마우스 좀 다시 보이게 — 조정이 너무 어렵다"). A classic script. */
(function () {
  let t = null; const css = document.createElement('style'); document.head.appendChild(css);
  const set = show => { css.textContent = show ? 'html,body,canvas,*{cursor:auto !important}' : 'html,body,canvas,*{cursor:none !important}'; };
  set(false);
  addEventListener('mousemove', () => { set(true); clearTimeout(t); t = setTimeout(() => set(false), 2500); }, { passive: true });
})();
