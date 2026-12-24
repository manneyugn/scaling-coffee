import { describe, expect, it } from "vitest";
import { METHODS, methodOf } from "../data/methods.js";
import { STARTERS } from "../data/recipes.js";
import {
  bakeScale, convertTemp, cupOf, parseNumber, parseTime, ratioOf, scaleRecipe, scaleTo,
  scaleToRatio, stepAt, UNSCALED, waterOf,
} from "./brew.js";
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
