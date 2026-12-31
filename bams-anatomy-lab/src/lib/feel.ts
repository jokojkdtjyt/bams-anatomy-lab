import { useEffect, useState } from "react";

/** Sound, vibration and typed text: the small responses the student feels. */

type Feel = { sound: boolean; vibration: boolean };
const KEY = "bams-anatomy-feel-v1";
let feel: Feel = { sound: true, vibration: true };
try {
  feel = { ...feel, ...JSON.parse(window.localStorage.getItem(KEY) || "{}") };
} catch { /* Storage may be unavailable. */ }

export function useFeel() {
  const [state, setState] = useState(feel);
  const update = (patch: Partial<Feel>) => {
    feel = { ...feel, ...patch };
    setState(feel);
    try { window.localStorage.setItem(KEY, JSON.stringify(feel)); } catch { /* Optional. */ }
  };
  return [state, update] as const;
}

export const soundOn = () => feel.sound;
export const shake = (pattern: number | number[]) => { if (feel.vibration && "vibrate" in navigator) try { navigator.vibrate(pattern); } catch { /* Optional. */ } };
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const PATTERNS = { tap: 8, right: [16, 50, 28], wrong: [36, 40, 36], done: [20, 60, 20, 60, 50] };

let audio: AudioContext | null = null;
function tone(notes: number[], gap: number, level: number) {
  if (!feel.sound || !window.AudioContext) return;
  try {
    audio ??= new window.AudioContext();
    void audio.resume();
    const ctx = audio;
    notes.forEach((hz, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + index * gap;
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 0.28);
    });
  } catch { /* Audio is optional. */ }
}

export function respond(kind: keyof typeof PATTERNS) {
  // Android browsers vibrate. iPhone browsers offer no vibration to websites.
  if (feel.vibration && "vibrate" in navigator) {
    try { navigator.vibrate(PATTERNS[kind]); } catch { /* Optional. */ }
  }
  if (kind === "right") tone([587.33, 739.99, 880], 0.08, 0.045);
  if (kind === "wrong") tone([220, 196], 0.08, 0.026);
  if (kind === "done") tone([523.25, 659.25, 783.99, 1046.5], 0.1, 0.045);
}

/** Types a sentence out once, quickly. */
export function useTyped(text: string) {
  const [shown, setShown] = useState({ text: "", count: 0 });
  useEffect(() => {
    if (reducedMotion()) { setShown({ text, count: text.length }); return; }
    const started = performance.now();
    const duration = Math.min(900, text.length * 20);
    let raf = 0;
    const step = () => {
      const t = Math.min(1, (performance.now() - started) / duration);
      setShown({ text, count: Math.round(text.length * t) });
      if (t < 1) raf = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(raf);
  }, [text]);
  return shown.text === text ? shown.count : 0;
}
