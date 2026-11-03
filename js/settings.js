// Unseen Chorus v2 — operator settings shared by admin.html, aura.html and world.html.
// Saved in localStorage (same browser), pushed live over the admin channel as { type: 'config', settings }.
export const SETTINGS_DEFAULT = {
  worldVolume: 0.7,
  auraVolume: 0.7,
  maxWalking: 100,      // PLAN §8-1: ≤ 100 walking residents, older ones rise as stars
  chorusEveryMin: 8,    // PLAN §5: the chorus comes at least this often
  glGain: 0.22,         // aura.html TouchDesigner particle layer
  overlay: 0.18,        // aura.html dark film over the camera (≤ 0.2)
};
const KEY = 'uc-settings';
export function loadSettings(){
  try { return { ...SETTINGS_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_){ return { ...SETTINGS_DEFAULT }; }
}
export function saveSettings(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_){} }
