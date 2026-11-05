// Unseen Chorus — Version B: a birthday pressed on a keypad in the gallery. Any device that types digits works:
// a Stream Deck with keys set to send 0–9, or a plain USB number pad. Pure logic: nothing here touches the screen.
// A date is 8 digits, year first. A key that can't be right is refused at once, with the reason, so nobody reaches the end to find
// a mistake. People type dates in short: 95 becomes 1995 and 03 becomes 2003 (only 1 and 2 could begin a full year), and a month
// or day that can only be one digit gets its zero (3 → 03). Nothing is kept once the date is whole.
import { birthFromParts } from './birthday.js';

/** which pad action a key press means, or null. Works with Num Lock on or off, and with any layout that sends digits. */
export function padAction(e){
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return null;
  const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code || '');
  if (m) return { kind: 'digit', digit: +m[1] };
  if (e.code === 'Backspace') return { kind: 'back' };
  if (e.code === 'Escape' || e.code === 'Delete' || e.code === 'NumpadDecimal') return { kind: 'clear' };
  if (e.code === 'KeyL' || e.code === 'NumpadDivide' || e.code === 'NumpadMultiply') return { kind: 'lunar' };
  return null;
}

export class BirthPad {
  constructor({ now = () => new Date() } = {}){ this.now = now; this.digits = ''; this.lunar = false; }
  get active(){ return this.digits.length > 0; }
  clear(){ this.digits = ''; this.lunar = false; }
  back(){ if (this.digits) this.digits = this.digits.slice(0, -1); }
  toggleLunar(){ this.lunar = !this.lunar; }
  /** what the slots show: Y Y Y Y · M M · D D, with '' for an empty slot */
  slots(){ return Array.from({ length: 8 }, (_, i) => this.digits[i] ?? ''); }
  /** A digit. Returns { ok } when taken · { ok: false, why } when refused · { ok, date } when that finished a real date · { ok: false, wrongDate, why } when it can't exist. */
  press(d){
    const i = this.digits.length, s = this.digits, year = this.now().getFullYear();
    if (i >= 8) return { ok: false };
    if (i === 1 && !(s[0] === '1' ? d === 9 : d === 0)) return { ok: false, why: 'A year from 1900 on' };
    if (i === 3 && +(s + d) > year) return { ok: false, why: 'That year has not come yet' };
    if (i === 5 && !(s[4] === '0' ? d >= 1 : d <= 2)) return { ok: false, why: 'A month from 01 to 12' };
    if (i === 7 && !(s[6] === '0' ? d >= 1 : s[6] === '3' ? d <= 1 : true)) return { ok: false, why: 'A day from 01 to 31' };
    if (i === 0 && d > 2) this.digits += '19' + d;
    else if (i === 0 && d === 0) this.digits += '200';
    else if (i === 4 && d > 1) this.digits += '0' + d;
    else if (i === 6 && d > 3) this.digits += '0' + d;
    else this.digits += d;
    if (this.digits.length < 8) return { ok: true };
    const date = birthFromParts(+this.digits.slice(0, 4), +this.digits.slice(4, 6), +this.digits.slice(6), { lunar: this.lunar, now: this.now() });
    if (date){ this.clear(); return { ok: true, date }; }
    this.digits = this.digits.slice(0, 6);   // February 30, or a day still to come: only the day is wrong
    return { ok: false, wrongDate: true, why: 'That day does not exist. Enter the day again' };
  }
}
