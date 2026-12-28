import { describe, expect, it } from "vitest";
import { METHODS, methodOf } from "../data/methods.js";
import { STARTERS } from "../data/recipes.js";
import {
  bakeScale, convertTemp, cupOf, parseNumber, parseTime, ratioOf, scaleRecipe, scaleTo,
  scaleToRatio, stepAt, UNSCALED, waterOf,
} from "./brew.js";
import { BAND, pourWatch, steadier } from "./steady.js";
import { CAFFEPESO, explain, flowOf, guide, nearTarget, readWeight, upNext } from "./scale.js";
import { fromDraft, toDraft } from "./draft.js";
import { allRecipes, EMPTY, load, putRecipe, removeRecipe, restoreStarter, save } from "./library.js";

const v60 = STARTERS.find((r) => r.id === "v60-46-hot");
const iced = STARTERS.find((r) => r.id === "v60-flash-iced");

describe("starter recipes", () => {
  it.each(STARTERS.map((r) => [r.id, r]))("%s is well formed", (_, r) => {
    const times = r.steps.map((s) => s.at);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(r.finish).toBeGreaterThan(times.at(-1));
    if (r.temp === "hot") expect(r.ice).toBe(0);
    expect(r.steps.every((x) => x.water >= 0 && x.label)).toBe(true);
    expect(cupOf(r)).toBeGreaterThan(0);
    expect(ratioOf(r)).toBeGreaterThan(5);
    expect(ratioOf(r)).toBeLessThan(24);
  });
  it("has at least 100 recipes, each with a source or a note saying why not", () => {
    expect(STARTERS.length).toBeGreaterThanOrEqual(100);
    for (const r of STARTERS) expect(r.source || r.notes.includes("Not a published")).toBeTruthy();
  });
  it("has unique ids", () => {
    expect(new Set(STARTERS.map((r) => r.id)).size).toBe(STARTERS.length);
  });
  it("links every method to recipes that exist", () => {
    for (const m of METHODS) for (const id of m.recipes) expect(STARTERS.some((r) => r.id === id)).toBe(true);
  });
  it("puts every starter under a method", () => {
    for (const r of STARTERS) expect(methodOf(r), r.id).toBeTruthy();
  });
});

describe("scaling", () => {
  it("doubles everything", () => {
    const s = scaleRecipe(v60, { size: 2, strength: 1 });
    expect(s.dose).toBe(40);
    expect(s.steps.map((x) => x.total)).toEqual([100, 240, 360, 480, 600]);
  });
  it("scales from any amount", () => {
    for (const [key, value] of [["dose", 17], ["water", 220], ["ice", 90], ["cup", 333]]) {
      const s = scaleRecipe(iced, scaleTo(iced, UNSCALED, key, value));
      expect(s.exact[key]).toBeCloseTo(value);
      expect(s.exact.ratio).toBeCloseTo(ratioOf(iced));
    }
  });
  it("changes the ratio without changing the dose, then keeps it", () => {
    const strong = scaleToRatio(v60, UNSCALED, 12);
    expect(scaleRecipe(v60, strong).exact).toMatchObject({ dose: 20, water: 240 });
    const bigger = scaleRecipe(v60, scaleTo(v60, strong, "dose", 30)).exact;
    expect(bigger.ratio).toBeCloseTo(12);
    expect(bigger.water).toBeCloseTo(360);
  });
  it("ignores empty, zero and impossible values", () => {
    expect(scaleTo(v60, UNSCALED, "dose", NaN)).toBe(UNSCALED);
    expect(scaleTo(v60, UNSCALED, "dose", 0)).toBe(UNSCALED);
    expect(scaleTo(v60, UNSCALED, "ice", 50)).toBe(UNSCALED);
    expect(scaleToRatio(v60, UNSCALED, 1)).toBe(UNSCALED);
  });
  it("keeps rounded pours adding up to the total", () => {
    for (const r of STARTERS) for (const size of [0.37, 0.77, 1.13, 2.71]) {
      const s = scaleRecipe(r, { size, strength: 1 });
      expect(waterOf(s)).toBe(Math.round(waterOf(r) * size));
    }
  });
  it("scales extras with the coffee, not the ratio", () => {
    const latte = { ...v60, extras: [{ name: "Milk", amount: 50 }] };
    expect(scaleRecipe(latte, { size: 2, strength: 0.5 }).extras[0].amount).toBe(100);
    expect(scaleTo(latte, UNSCALED, { extra: 0 }, 150).size).toBeCloseTo(3);
  });
  it("saves the scaled amounts as a plain recipe", () => {
    const r = bakeScale(v60, { size: 1.5, strength: 1 });
    expect([r.dose, waterOf(r)]).toEqual([30, 450]);
    expect(r.steps[0]).not.toHaveProperty("total");
  });
});

describe("hot and iced", () => {
  it("splits 60:40 and keeps the total", () => {
    const r = convertTemp(v60);
    expect([r.temp, waterOf(r), r.ice]).toEqual(["iced", 180, 120]);
    expect(cupOf(r)).toBe(cupOf(v60));
  });
  it("comes back", () => {
    const r = convertTemp(convertTemp(v60));
    expect([r.temp, waterOf(r), r.ice]).toEqual(["hot", 300, 0]);
  });
});

describe("reading input", () => {
  it("reads commas and rejects junk", () => {
    expect(parseNumber("1,5")).toBe(1.5);
    expect(parseNumber("20.")).toBe(20);
    for (const bad of ["", "abc", "-3", "1.2.3"]) expect(parseNumber(bad)).toBeNaN();
  });
  it("reads times", () => {
    expect(parseTime("1:30")).toBe(90);
    expect(parseTime("12:00:00")).toBe(43200);
    expect(parseTime("45")).toBe(45);
    expect(parseTime("1:75")).toBeNaN();
  });
  it("finds the current step", () => {
    expect([0, 44.9, 45, 999].map((t) => stepAt(v60.steps, t))).toEqual([0, 0, 1, 4]);
  });
});

describe("editing", () => {
  it("round-trips every starter", () => {
    for (const r of STARTERS) expect(fromDraft(toDraft(r)).recipe).toEqual(r);
  });
  it("sorts steps and drops the ice when hot", () => {
    const d = toDraft(iced);
    const { recipe } = fromDraft({ ...d, temp: "hot", steps: [...d.steps].reverse() });
    expect(recipe.ice).toBe(0);
    expect(recipe.steps.map((s) => s.at)).toEqual([0, 30]);
  });
  it("explains what is wrong", () => {
    const { errors } = fromDraft({ ...toDraft(iced), name: " ", dose: "x", ice: "x", finish: "0:10" });
    expect(Object.keys(errors).sort()).toEqual(["dose", "finish", "ice", "name"]);
  });
});

describe("saved library", () => {
  const memory = () => {
    const m = {};
    return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } };
  };
  it("edits, restores and deletes a starter", () => {
    let s = putRecipe(EMPTY, { ...v60, dose: 18 });
    expect(allRecipes(s)[0].dose).toBe(18);
    s = restoreStarter(s, v60.id);
    expect(allRecipes(s)[0]).toBe(v60);
    s = removeRecipe(s, v60.id);
    expect(allRecipes(s)).toHaveLength(STARTERS.length - 1);
  });
  it("survives a reload and ignores damaged data", () => {
    const storage = memory();
    const s = putRecipe(EMPTY, { ...v60, id: "my-1" });
    expect(save(s, storage)).toBe(true);
    expect(load(storage)).toEqual(s);
    storage.setItem("scaling-coffee-v1", '{"recipes":{"x":{"id":"x"}},"hidden":3}');
    expect(load(storage)).toEqual(EMPTY);
    storage.setItem("scaling-coffee-v1", "nope");
    expect(load(storage)).toEqual(EMPTY);
  });
});

describe("Bluetooth scale", () => {
  const packet = (grams) => {
    const view = new DataView(new ArrayBuffer(4));
    view.setFloat32(0, grams, true);
    return view;
  };
  it("reads weights the way CaffePeso sends them", () => {
    // 120.5 as a little-endian float, byte by byte
    expect(readWeight(new DataView(Uint8Array.of(0x00, 0x00, 0xf1, 0x42).buffer))).toBe(120.5);
    expect(readWeight(packet(-3.25))).toBe(-3.25);
    expect(readWeight(packet(NaN))).toBeNaN();
    expect(readWeight(packet(1e9))).toBeNaN();
    expect(readWeight(new DataView(new ArrayBuffer(2)))).toBeNaN();
  });
  it("sends the tare command the firmware checks for", () => {
    expect([...CAFFEPESO.tare]).toEqual([3, 10, 1, 1]);
  });
  it("measures flow and never reports it as negative", () => {
    expect(flowOf([{ t: 0, grams: 10 }, { t: 1000, grams: 16 }])).toBe(6);
    expect(flowOf([{ t: 0, grams: 300 }, { t: 1000, grams: 0 }])).toBe(0);
    expect(flowOf([{ t: 0, grams: 1 }])).toBe(0);
  });
  it("warns early enough to stop in time", () => {
    expect(nearTarget(114, 120, 7)).toBe(true);
    expect(nearTarget(100, 120, 7)).toBe(false);
  });
  it("stays quiet when you close the picker", () => {
    expect(explain({ name: "NotFoundError" })).toBe("");
    expect(explain({ name: "NotFoundError", notScale: true })).toContain("WeighMyBru");
    expect(explain({ name: "SecurityError" })).toContain("Bluetooth");
  });
});

describe("telling you what to do", () => {
  const second = { label: "Second pour", water: 70, total: 120 };
  const third = { label: "Third pour", water: 60, total: 180 };
  const fourth = { label: "Fourth pour", water: 60, total: 240 };
  const say = (grams, flow, wait = 17, step = second, next = third) => guide({ step, next, grams, flow, wait });

  it("counts down the pour, then says stop, then wait", () => {
    expect(say(50, 0).act).toBe("Pour 70 g");
    expect(say(80, 5).act).toBe("Pour 40 g");
    expect(say(116, 5).act).toBe("Slow down");
    expect(say(120, 5).act).toBe("Stop pouring");
    expect(say(120, 0).act).toBe("Wait 17 s");
    expect(say(120, 0, 3).act).toBe("Get ready");
  });
  it("stays on the step and waits when far too much was poured", () => {
    expect(say(184, 5)).toMatchObject({ act: "Stop pouring", why: "64 g more than this step needs." });
    expect(say(184, 0)).toMatchObject({ act: "Wait 17 s", why: "64 g more than this step needs. Don't add any now." });
    // The next pour is already in, so there is nothing to get ready for.
    expect(say(184, 0, 3).act).toBe("Wait 3 s");
    expect(say(184, 0, 40, third, fourth).act).toBe("Wait 40 s");
    expect(say(184, 0, 200, second, null).act).toBe("Let it drain");
  });
  it("takes extra water off the next pour", () => {
    expect(upNext(third, second, 120)).toBe("Next: pour 60 g");
    expect(upNext(third, second, 60)).toBe("Next: pour 60 g");
    expect(upNext(third, second, 150)).toBe("Next: pour 30 g");
    expect(upNext(third, second, 184)).toBe("Next: no pour needed");
    expect(upNext(third, second, null)).toBe("Next: pour 60 g");
    expect(upNext({ label: "Swirl", water: 0 }, second, 120)).toBe("Next: Swirl");
    expect(upNext(null, third, 180)).toBe("Finish");
  });
});

describe("steady readings", () => {
  // Repeatable noise, so a failure is never luck.
  const noise = (size, seed = 7) => () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647 - 0.5) * 2 * size;
  };
  const feed = (s, from, ms, gramsAt) => {
    const out = [];
    for (let t = 0; t < ms; t += 50) out.push(s.push(from + t, gramsAt(t)));
    return out;
  };

  it("holds one number through 0.4 g of wander", () => {
    const s = steadier(), n = noise(0.4);
    feed(s, 0, 2000, () => 250 + n());
    const shown = feed(s, 2000, 20000, () => 250 + n());
    expect(new Set(shown).size).toBe(1);
    expect(Math.abs(shown[0] - 250)).toBeLessThan(0.45);
  });
  it("follows a pour closely and settles on the true weight", () => {
    const s = steadier(), n = noise(0.3);
    feed(s, 0, 1500, () => n());
    const pour = feed(s, 1500, 10000, (t) => t * 0.005 + n());
    pour.forEach((g, i) => expect(Math.abs(g - i * 0.25)).toBeLessThan(2));
    const after = feed(s, 11500, 4000, () => 50 + n());
    expect(Math.abs(after.at(-1) - 50)).toBeLessThan(0.45);
  });
  it("still notices a slow drip and ignores one wild reading", () => {
    const s = steadier();
    const drip = feed(s, 0, 20000, (t) => t * 0.0003);
    expect(Math.abs(drip.at(-1) - 6)).toBeLessThanOrEqual(BAND + 0.3);
    const calm = steadier();
    feed(calm, 0, 1500, () => 100);
    expect(calm.push(1500, 140)).toBe(100);
  });

  const watchFor = (ms, gramsAt) => {
    const w = pourWatch();
    for (let t = 0; t < ms; t += 50) { const seen = w.push(t, gramsAt(t)); if (seen) return { ...seen, t }; }
    return null;
  };
  it("starts on a pour, counted from the first water", () => {
    const seen = watchFor(5000, (t) => Math.max(0, (t - 1000) * 0.004));
    expect(seen.pour).toBeGreaterThanOrEqual(1000);
    expect(seen.pour).toBeLessThan(1400);
    expect(seen.t).toBeLessThan(2000);
    expect(watchFor(3000, (t) => Math.max(0, (t - 500) * 0.015)).pour).toBeLessThan(700);
  });
  it("does not start on wander, a bump or a cup", () => {
    const n = noise(0.5);
    expect(watchFor(60000, n)).toBe(null);
    expect(watchFor(4000, (t) => (t > 1000 && t < 1300 ? 6 : 0))).toBe(null);
    expect(watchFor(4000, (t) => (t > 1000 ? 180 : 0)).placed).toBe(true);
    expect(watchFor(4000, (t) => (t > 1000 ? -180 : 0))).toBe(null);
  });
});
