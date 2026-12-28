import { useCallback, useEffect, useRef, useState } from "react";
import { bluetoothScale, explain, flowOf, practiceScale } from "./scale.js";
import { pourWatch, steadier } from "./steady.js";

// status: off, connecting, on, lost
export function useScale() {
  const [status, setStatus] = useState("off");
  const [error, setError] = useState("");
  const [reading, setReading] = useState({ grams: 0, flow: 0 });
  const [zeroing, setZeroing] = useState(false);
  const driver = useRef(null);
  const steady = useRef(null);
  steady.current ??= steadier();
  const held = useRef(0);
  const watch = useRef(null);
  const offset = useRef(0);
  const samples = useRef([]);

  const onWeight = useCallback((value) => {
    const t = Date.now();
    held.current = steady.current.push(t, value);
    samples.current = [...samples.current.filter((s) => t - s.t < 1200), { t, grams: held.current }];
    const seen = watch.current?.watch.push(t, value - offset.current);
    if (seen) { const { tell } = watch.current; watch.current = null; tell(seen); }
  }, []);

  // The scale sends 20 readings a second; ten a second is plenty to draw.
  useEffect(() => {
    if (status !== "on") return;
    const id = setInterval(() =>
      setReading({ grams: held.current - offset.current, flow: flowOf(samples.current) }), 100);
    return () => clearInterval(id);
  }, [status]);
  useEffect(() => () => driver.current?.close(), []);

  const connect = async (practice) => {
    driver.current?.close();
    const next = practice ? practiceScale() : bluetoothScale();
    driver.current = next;
    offset.current = 0;
    held.current = 0;
    watch.current = null;
    steady.current.clear();
    samples.current = [];
    setError("");
    setStatus("connecting");
    try {
      await next.connect(onWeight, () => { if (driver.current === next) setStatus("lost"); });
      if (driver.current === next) setStatus("on");
      return true;
    } catch (e) {
      if (driver.current === next) { driver.current = null; setStatus("off"); setError(explain(e)); }
      return false;
    }
  };

  const disconnect = () => { driver.current?.close(); driver.current = null; setStatus("off"); };

  // Ask the scale to zero, let it settle, then remove whatever is left. The
  // average of several readings is used, or one jumpy reading would stay as error.
  const zero = async () => {
    const mine = driver.current;
    if (!mine) return false;
    setZeroing(true);
    watch.current = null;
    try { await mine.tare(); } catch { /* the offset below still zeroes it */ }
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    await wait(1200);
    const deadline = Date.now() + 2500;
    while (Date.now() < deadline && !steady.current.still) await wait(100);
    const ok = driver.current === mine;
    if (ok) {
      offset.current = steady.current.average(Date.now());
      steady.current.clear();
      held.current = offset.current;
      samples.current = [];
      setReading({ grams: 0, flow: 0 });
    }
    setZeroing(false);
    return ok;
  };

  // Calls `tell` once, with what pourWatch saw: a pour, or something set down.
  const listen = (tell) => { watch.current = tell ? { watch: pourWatch(), tell } : null; };

  return {
    status, error, zeroing, ...reading, on: status === "on", practice: !!driver.current?.practice,
    connect, disconnect, zero, listen, aim: (grams) => driver.current?.aim?.(grams),
  };
}
