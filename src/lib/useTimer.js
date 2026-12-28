import { useEffect, useRef, useState } from "react";

// Counts from the clock, not from ticks, so a sleeping tab still reads right.
export function useTimer() {
  const [startedAt, setStartedAt] = useState(null);
  const [banked, setBanked] = useState(0);
  const [now, setNow] = useState(0);
  const running = startedAt !== null;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  // Keep the screen on while brewing, where the browser allows it.
  const lock = useRef(null);
  useEffect(() => {
    if (!running) return;
    let over = false;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const got = await navigator.wakeLock?.request("screen");
        if (over) got?.release(); else lock.current = got;
      } catch { /* not allowed here */ }
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", ask);
      lock.current?.release().catch(() => {});
      lock.current = null;
    };
  }, [running]);

  const elapsed = banked + (running ? Math.max(0, now - startedAt) / 1000 : 0);
  return {
    elapsed, running,
    // `from` lets the clock count water that landed a moment ago.
    start: (from) => { const t = Date.now(); setNow(t); setStartedAt(from ?? t); },
    pause: () => { setBanked(banked + (Date.now() - startedAt) / 1000); setStartedAt(null); },
    reset: () => { setBanked(0); setStartedAt(null); },
  };
}
