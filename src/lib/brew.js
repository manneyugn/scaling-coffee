// All the brewing maths, with no React in it.

// Grounds hold on to roughly twice their weight in water.
export const RETAINED_PER_GRAM = 2;
export const MIN_RATIO = 3;
export const MAX_RATIO = 30;

export const waterOf = (r) => r.steps.reduce((sum, s) => sum + s.water, 0);

// Ice melts into the drink, so an iced ratio counts hot water and ice.
export const ratioOf = (r) => (waterOf(r) + r.ice) / r.dose;

export const cupOf = (r) =>
  Math.max(0, waterOf(r) + r.ice - r.dose * RETAINED_PER_GRAM);

export const UNSCALED = { size: 1, strength: 1 };

// size multiplies everything; strength multiplies only water and ice.
export function scaleRecipe(r, { size, strength } = UNSCALED) {
  const liquid = size * strength;
  let poured = 0;
  let shown = 0;
  const steps = r.steps.map((s) => {
    poured += s.water;
    // Round the running total, which is what the scale reads, and take each
    // pour from that. Rounding pours separately would drift from the total.
    const total = Math.round(poured * liquid);
    const water = total - shown;
    shown = total;
    return { ...s, water, total };
  });
  const scaled = {
    ...r,
    dose: r.dose * size,
    ice: r.ice * liquid,
    steps,
    extras: r.extras.map((e) => ({ ...e, amount: e.amount * size })),
  };
  const exact = {
    dose: scaled.dose,
    water: poured * liquid,
    ice: scaled.ice,
    cup: Math.max(0, poured * liquid + scaled.ice - scaled.dose * RETAINED_PER_GRAM),
    ratio: ratioOf(r) * strength,
  };
  return { ...scaled, exact };
}

// "cold" is brewed without heat, so there is no ice to weigh.
export const servedAs = (r) => (r.temp === "iced" && !r.ice ? "cold" : r.temp);

// The scale that makes one amount equal `value`, leaving the ratio alone.
// `key` is dose, water, ice or cup, or { extra: index }.
export function scaleTo(r, scale, key, value) {
  const now = scaleRecipe(r, scale);
  const current =
    typeof key === "object" ? now.extras[key.extra].amount : now.exact[key];
  if (!(value > 0) || !(current > 0)) return scale;
  return { ...scale, size: (scale.size * value) / current };
}

export function scaleToRatio(r, scale, ratio) {
  if (!(ratio >= MIN_RATIO && ratio <= MAX_RATIO)) return scale;
  return { ...scale, strength: ratio / ratioOf(r) };
}

const tidy = (n, places) => Number(n.toFixed(places));

// Freeze the current scale into plain recipe amounts.
export function bakeScale(r, scale) {
  const s = scaleRecipe(r, scale);
  return {
    ...r,
    dose: tidy(s.dose, 1),
    ice: Math.round(s.ice),
    steps: s.steps.map(({ total, ...rest }) => rest),
    extras: s.extras.map((e) => ({ ...e, amount: tidy(e.amount, 1) })),
  };
}

// Swap hot for iced, keeping dose and total liquid the same.
export const ICE_SHARE = 0.4;
export function convertTemp(r) {
  const total = waterOf(r) + r.ice;
  const toIced = r.temp === "hot";
  const water = toIced ? total * (1 - ICE_SHARE) : total;
  const steps = scaleRecipe(r, { size: 1, strength: water / waterOf(r) }).steps;
  return {
    ...r,
    temp: toIced ? "iced" : "hot",
    ice: toIced ? Math.round(total * ICE_SHARE) : 0,
    steps: steps.map(({ total: _, ...rest }) => rest),
  };
}

// Index of the step in progress at `seconds`, or -1 before the first.
export function stepAt(steps, seconds) {
  let index = -1;
  steps.forEach((s, i) => { if (s.at <= seconds) index = i; });
  return index;
}

// "1,5" and "1.5" both work: many phone keyboards only offer a comma.
export function parseNumber(text) {
  const clean = String(text).trim().replace(",", ".");
  return /^\d*\.?\d+$|^\d+\.$/.test(clean) ? Number(clean) : NaN;
}

export const formatNumber = (n, places = 0) => String(tidy(n, places));

export const formatTime = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  if (s >= 3600) {
    return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

// Accepts "1:30", "12:00:00" or plain seconds, "90".
export function parseTime(text) {
  const long = String(text).trim().match(/^(\d+):([0-5]\d):([0-5]\d)$/);
  if (long) return Number(long[1]) * 3600 + Number(long[2]) * 60 + Number(long[3]);
  const m = String(text).trim().match(/^(?:(\d+):([0-5]\d)|(\d+))$/);
  if (!m) return NaN;
  return m[3] !== undefined ? Number(m[3]) : Number(m[1]) * 60 + Number(m[2]);
}

// A countdown: "14 s", or minutes when it is long.
export const formatWait = (seconds) =>
  seconds > 90 ? formatTime(seconds) : `${Math.max(0, Math.ceil(seconds))} s`;
