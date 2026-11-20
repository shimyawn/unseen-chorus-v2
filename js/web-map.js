// CLOSER — projection mapping in the browser (20 Nov 2026). Hayeon tried TouchDesigner + kantanMapper; the web page on its own was better
// (no 1280 px limit of TD Non-Commercial, one Chrome for both screens, BroadcastChannel works as before). This replaces Stoner / kantan:
// four corners of the picture, dragged on the projector itself, kept in this browser (localStorage) per screen size.
//
//   Shift+Option+M   mapping on / off (corners, grid, numbers appear; the mouse shows)
//   drag a corner    move it · 1–4 pick a corner · arrows nudge it 1 px (Shift: 10 px)
//   G                grid on / off while mapping · B   black mask around the picture on / off
//   Z                reset all four corners · Esc or Shift+Option+M   done
//   ?map=0           ignore the saved corners (plain picture)
// The canvas keeps its size and pixels: only a CSS matrix3d bends it, done by the GPU.

const KEY = 'closer-map';

// homography: unit square → quad (Heckbert). Corners in order TL, TR, BR, BL.
function squareToQuad(p) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-9 || Math.abs(dy3) > 1e-9) { const det = dx1 * dy2 - dx2 * dy1; g = (dx3 * dy2 - dx2 * dy3) / det; h = (dx1 * dy3 - dx3 * dy1) / det; }
  return { a: x1 - x0 + g * x1, b: x3 - x0 + h * x3, c: x0, d: y1 - y0 + g * y1, e: y3 - y0 + h * y3, f: y0, g, h };
}
export function matrixFor(w, h, quad) {
  const m = squareToQuad(quad);
  // (x, y) in the element's own box → u = x/w, v = y/h → quad. matrix3d is column-major.
  return `matrix3d(${m.a / w},${m.d / w},0,${m.g / w},${m.b / h},${m.e / h},0,${m.h / h},0,0,1,0,${m.c},${m.f},0,1)`;
}

export function initWebMap(el, { onToggle } = {}) {
  const off = new URLSearchParams(location.search).get('map') === '0';
  const sizeKey = () => `${innerWidth}x${innerHeight}`;
  let all = {}; try { all = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  let editing = false, showGrid = true, pick = 0, drag = -1, quad = null, mask = all.mask !== false;
  const base = () => { el.style.transform = ''; const r = el.getBoundingClientRect(); return { r, q: [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]] }; };

  // overlay: grid drawn in the picture's own box (bent with it), handles in screen space
  const grid = document.createElement('canvas'); grid.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:50;display:none;transform-origin:0 0;';
  const ui = document.createElement('div'); ui.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;cursor:crosshair;';
  const tip = document.createElement('div'); tip.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);font:500 13px/1.5 "IBM Plex Mono",ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.72);padding:8px 14px;border-radius:8px;white-space:pre;pointer-events:none;';
  const COL = ['#ff3b5c', '#ffd23b', '#3bff8a', '#3bb8ff'];
  const dots = COL.map((c, i) => { const d = document.createElement('div'); d.textContent = i + 1; d.style.cssText = `position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:3px solid ${c};color:${c};font:600 15px/28px Inter,sans-serif;text-align:center;background:rgba(0,0,0,.55);cursor:grab;`; ui.append(d); return d; });
  ui.append(tip); document.body.append(grid, ui);
  // black mask: everything outside the bent picture stays black (spill onto walls)
  const maskEl = document.createElement('div'); maskEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;background:#000;display:none;';
  document.body.append(maskEl);

  function load() { const s = all[sizeKey()]; quad = s && s.length === 4 ? s.map(p => [p[0], p[1]]) : null; }
  function save() { all[sizeKey()] = quad; all.mask = mask; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} }
  function apply() {
    const { r, q } = base();
    if (off || !quad) { el.style.position = el.style.left = el.style.top = el.style.transformOrigin = ''; maskEl.style.display = 'none'; quad = quad || null; place(q, r); return; }
    // pin the element at 0,0 with its own size, then bend it onto the quad
    el.style.position = 'fixed'; el.style.left = '0px'; el.style.top = '0px'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.transformOrigin = '0 0';
    el.style.transform = matrixFor(r.width, r.height, quad);
    const poly = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${quad.map(p => `${p[0]}px ${p[1]}px`).join(', ')}, ${quad[0][0]}px ${quad[0][1]}px)`;
    maskEl.style.clipPath = poly; maskEl.style.display = mask ? 'block' : 'none';
    place(quad, r);
  }
  let boxW = 0, boxH = 0;
  function place(q, r) {
    boxW = r.width; boxH = r.height;
    q.forEach((p, i) => { dots[i].style.left = p[0] + 'px'; dots[i].style.top = p[1] + 'px'; dots[i].style.transform = i === pick ? 'scale(1.25)' : ''; });
    if (editing && showGrid) drawGrid(q);
    tip.textContent = `MAPPING · ${sizeKey()} · corner ${pick + 1}  (${q[pick].map(Math.round).join(', ')})\n` +
      `drag a corner · 1–4 pick · arrows 1 px (Shift 10 px) · G grid ${showGrid ? 'on' : 'off'} · B mask ${mask ? 'on' : 'off'} · Z reset · Esc done`;
  }
  function drawGrid(q) {
    grid.width = Math.round(boxW); grid.height = Math.round(boxH); grid.style.width = boxW + 'px'; grid.style.height = boxH + 'px';
    grid.style.transform = matrixFor(boxW, boxH, q); grid.style.display = 'block';
    const g = grid.getContext('2d'), W = grid.width, H = grid.height; g.clearRect(0, 0, W, H);
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1;
    for (let i = 1; i < 16; i++) { const x = W * i / 16, y = H * i / 16; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
    g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
    g.beginPath(); g.arc(W / 2, H / 2, H * .3, 0, Math.PI * 2); g.stroke();   // a circle shows keystone at a glance
    COL.forEach((c, i) => { g.fillStyle = c; const x = i === 1 || i === 2 ? W - 60 : 0, y = i >= 2 ? H - 60 : 0; g.fillRect(x, y, 60, 60); });
  }
  function setEditing(on) {
    editing = on; ui.style.display = on ? 'block' : 'none'; grid.style.display = on && showGrid ? 'block' : 'none';
    document.body.style.cursor = on ? 'default' : '';
    if (on && !quad) quad = base().q;
    apply(); if (!on) save(); if (onToggle) onToggle(on);
  }
  const nudge = (dx, dy) => { quad[pick][0] += dx; quad[pick][1] += dy; apply(); save(); };

  addEventListener('keydown', e => {
    if (e.shiftKey && e.altKey && e.code === 'KeyM') { e.preventDefault(); e.stopImmediatePropagation(); setEditing(!editing); return; }
    if (!editing) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const step = e.shiftKey ? 10 : 1;
    if (e.key === 'Escape') setEditing(false);
    else if (/^[1-4]$/.test(e.key)) { pick = +e.key - 1; apply(); }
    else if (e.key === 'ArrowLeft') nudge(-step, 0); else if (e.key === 'ArrowRight') nudge(step, 0);
    else if (e.key === 'ArrowUp') nudge(0, -step); else if (e.key === 'ArrowDown') nudge(0, step);
    else if (e.key === 'g' || e.key === 'G') { showGrid = !showGrid; grid.style.display = showGrid ? 'block' : 'none'; apply(); }
    else if (e.key === 'b' || e.key === 'B') { mask = !mask; apply(); save(); }
    else if (e.key === 'z' || e.key === 'Z') { delete all[sizeKey()]; quad = null; quad = base().q; apply(); save(); }
  }, { capture: true });
  ui.addEventListener('pointerdown', e => {
    let best = -1, bd = 1e9; quad.forEach((p, i) => { const d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (d < bd) { bd = d; best = i; } });
    if (bd < 120) { drag = pick = best; ui.setPointerCapture(e.pointerId); apply(); }
  });
  ui.addEventListener('pointermove', e => { if (drag < 0) return; quad[drag] = [e.clientX, e.clientY]; apply(); });
  ui.addEventListener('pointerup', () => { if (drag >= 0) { drag = -1; save(); } });
  addEventListener('resize', () => { load(); apply(); });
  load(); apply();
  return { setEditing, get editing() { return editing; }, get quad() { return quad; } };
}
