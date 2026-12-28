// Turns a jittery scale into a number you can read, and spots the first pour.
// Load cells wander by a few tenths of a gram even when nothing moves.

export const BAND = 0.5;       // grams of wander to ignore
const STILL_RANGE = 0.9;       // a second of readings inside this is "not moving"
const WINDOW = 1000;

const mean = (list) => list.reduce((sum, s) => sum + s.grams, 0) / list.length;
const range = (list) => {
  const all = list.map((s) => s.grams);
  return Math.max(...all) - Math.min(...all);
};
function median(list) {
  const sorted = list.map((s) => s.grams).sort((a, b) => a - b);
  return sorted[sorted.length >> 1];
}

// Holds one number while the scale is still, and follows closely when it moves.
export function steadier() {
  let samples = [];
  let held = null;
  let moving = false;
  return {
    push(t, grams) {
      samples = [...samples.filter((s) => t - s.t < WINDOW), { t, grams }];
      // The middle of the last quarter second drops single wild readings.
      const now = median(samples.filter((s) => t - s.t < 250));
      if (held === null) held = now;
      if (Math.abs(now - held) > BAND) moving = true;
      if (moving) {
        held = now;
        if (samples.length > 4 && t - samples[0].t > WINDOW * 0.8 && range(samples) <= STILL_RANGE) {
          held = mean(samples);
          moving = false;
        }
      }
      return held;
    },
    get still() { return samples.length > 4 && range(samples) <= STILL_RANGE; },
    // The best single number for right now: what zeroing should subtract.
    average: (t) => {
      const recent = samples.filter((s) => t - s.t < 600);
      return recent.length ? mean(recent) : samples.at(-1)?.grams ?? 0;
    },
    clear() { samples = []; held = null; moving = false; },
  };
}

const RISE = 1;            // grams that might be water
const POUR = 2;            // grams that surely are
const SUSTAIN = 400;       // ms it has to keep up, so a bump doesn't count
const PLACED = 15;         // grams arriving within PLACED_IN: a cup, not a kettle
const PLACED_IN = 300;

// Watches a zeroed scale. push() answers null, { pour: time it began } or
// { placed: true } when something was set down instead.
export function pourWatch() {
  let samples = [];
  let since = null;
  return {
    push(t, grams) {
      samples = [...samples.filter((s) => t - s.t <= PLACED_IN), { t, grams }];
      if (grams - samples[0].grams > PLACED) return { placed: true };
      if (grams < RISE) { since = null; return null; }
      since ??= t;
      return grams >= POUR && t - since >= SUSTAIN ? { pour: since } : null;
    },
  };
}
