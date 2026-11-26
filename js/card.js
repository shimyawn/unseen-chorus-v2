// CLOSER — Version NEW: the aura card, one portrait image to keep (1080 × 1920), drawn on the phone.
// Moved out of name.html (9 Nov) so the permanent link page (keep.html) draws the very same card.
import { STEM } from './elements.js';
import { SAJU } from './saju.js';
import { readingFor, fateFor } from './reading.js';
import { personFrom, drawAvatar } from './avatar.js';

/** m: { name, stem, chart } (chart may be a kept chart, js/keep.js); seed: the avatar's seed. → a canvas */
export async function makeCard(m, seed) {
  if (document.fonts) await Promise.all(['italic 80px "Instrument Serif"', '500 28px "IBM Plex Mono"', '400 34px Inter'].map(f => document.fonts.load(f).catch(() => {})));
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = '#F6F4EF'; g.fillRect(0, 0, W, H);
  const ink = '#141824', mono = (t, x, y, px, a = .7, al = 'left') => { g.globalAlpha = a; g.fillStyle = ink; g.font = `500 ${px}px "IBM Plex Mono", monospace`; g.textAlign = al; g.fillText(t, x, y); g.globalAlpha = 1; };
  const serif = (t, x, y, px, a = 1, al = 'left') => { g.globalAlpha = a; g.fillStyle = ink; g.font = `italic ${px}px "Instrument Serif", Georgia, serif`; g.textAlign = al; g.fillText(t, x, y); g.globalAlpha = 1; };
  const wrap = (t, x, y, px, maxW, lh, font) => { g.font = font; g.fillStyle = ink; g.textAlign = 'left'; const words = t.split(' '); let line = ''; for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = test; } if (line) { g.fillText(line, x, y); y += lh; } return y; };
  mono('THE COLOUR OF QI', 80, 110, 30, .85); mono('everybody has their own aura', W - 80, 110, 26, .6, 'right');
  const me = personFrom({ stem: m.stem, chart: m.chart || null, seed });
  drawAvatar(g, me, W / 2, 900, 760, 1.6);
  serif(m.name || STEM[m.stem].en, 80, 1060, 112);
  const r = readingFor(m.chart || null, { stem: m.stem }), f = fateFor(m.chart || null, { stem: m.stem });
  mono(r.title, 84, 1120, 30, .75);
  let y = wrap(r.lines[1] || r.lines[0], 84, 1200, 34, W - 168, 48, '400 34px Inter, sans-serif');
  y += 40; mono('YOUR AURA OF FATE', 84, y, 24, .6); y += 52;
  y = wrap(f.lines[0], 84, y, 40, W - 168, 54, 'italic 42px "Instrument Serif", Georgia, serif');
  const them = personFrom({ stem: f.partner, chart: null, seed: 11 }); drawAvatar(g, them, W - 160, Math.min(y + 230, 1760), 260, 2.4);
  mono((m.chart && m.chart.term ? `born in ${SAJU.TERMS_PLAIN[m.chart.term.i]} · ` : '') + 'a picture, not a prediction', 84, H - 130, 22, .55);
  mono('2026.12.10. – 12.18. · SHIM YEON 심연', 84, H - 90, 22, .55);
  return cv;
}
/** share (phones) or download the card; shows it in `img` for press-and-hold */
export async function saveCard(cv, img) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], 'closer-aura-card.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My aura — 氣色 The Colour of Qi' }); } catch (e) {} }
  img.src = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = img.src; a.download = 'closer-aura-card.png'; if (!/iPhone|iPad/.test(navigator.userAgent)) a.click();
}
