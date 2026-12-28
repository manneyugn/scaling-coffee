import { useEffect, useRef } from "react";

export function useBeep() {
  const audio = useRef(null);
  useEffect(() => () => { audio.current?.close(); }, []);
  return {
    // Browsers only allow sound that begins with a tap, so call this from one.
    unlock() {
      try {
        audio.current ??= new AudioContext();
        audio.current.resume();
      } catch { /* silent timer */ }
    },
    beep(times, pitch = 880) {
      const ctx = audio.current;
      if (!ctx) return;
      for (let i = 0; i < times; i++) {
        const at = ctx.currentTime + i * 0.25;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = pitch;
        gain.gain.setValueAtTime(0.25, at);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.2);
        osc.connect(gain).connect(ctx.destination);
        osc.start(at);
        osc.stop(at + 0.2);
      }
    },
  };
}
