// Unseen Chorus v2 — operator settings shared by admin.html, aura.html and world.html.
// Saved in localStorage (same browser), pushed live over the admin channel as { type: 'config', settings }.
export const SETTINGS_DEFAULT = {
  worldVolume: 0.7,
  auraVolume: 0.7,
  maxWalking: 300,      // Version B: older residents are citizen-sized, so many more can stay; beyond this they become stars
  settledCount: 20,     // Version B: the newest N stay larger than citizens
  chorusEveryMin: 5,    // Version B: the grand chorus, often enough that most visitors see one
  chorusNight: true,    // Version B: the city falls to night for the chorus (the light needs the dark)
  glGain: 0.22,         // aura.html TouchDesigner particle layer
  overlay: 0.18,        // aura.html dark film over the camera (≤ 0.2)
};
const KEY = 'uc-settings-b';   // Version A keeps its own settings
export function loadSettings(){
  try { return { ...SETTINGS_DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (_){ return { ...SETTINGS_DEFAULT }; }
}
export function saveSettings(s){ try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (_){} }
