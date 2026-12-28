/**
 * The chime for a new staff alert, made with the Web Audio API so there is no
 * audio file to host or cache.
 *
 * Browsers refuse to play sound until the person has clicked or typed on the
 * page, so `unlockAlertSound` is called on the first such gesture. An alert that
 * arrives before any interaction (a panel just opened in the background) is
 * silent; the toast and bell still show it.
 */
const STORAGE_KEY = "alertSound";

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

/** Call from a click or key press: lets later alerts make a sound. */
export function unlockAlertSound() {
  const ctx = audio();
  if (ctx && ctx.state === "suspended") void ctx.resume();
}

export function alertSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(STORAGE_KEY) !== "off";
}

export function setAlertSoundEnabled(on: boolean) {
  window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
}

/** Two rising notes, about a third of a second in all. */
export function playAlertSound() {
  if (!alertSoundEnabled()) return;
  const ctx = audio();
  if (!ctx || ctx.state !== "running") return;

  const note = (frequency: number, start: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = frequency;
    const t = ctx.currentTime + start;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.25);
  };
  note(880, 0);
  note(1175, 0.16);
}
