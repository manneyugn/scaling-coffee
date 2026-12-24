// What you have changed, kept apart from the starter recipes, so a starter can
// always be restored and new starters can ship later.
import { STARTERS } from "../data/recipes.js";

const KEY = "scaling-coffee-v1";
export const EMPTY = { recipes: {}, hidden: [], scales: {} };

const num = (n) => typeof n === "number" && Number.isFinite(n) && n >= 0;
const isRecipe = (r) =>
  r && typeof r.id === "string" && typeof r.name === "string" && typeof r.brewer === "string" &&
  (r.temp === "hot" || r.temp === "iced") && num(r.dose) && r.dose > 0 && num(r.ice) && num(r.finish) &&
  Array.isArray(r.extras) && r.extras.every((e) => e && num(e.amount)) &&
  Array.isArray(r.steps) && r.steps.every((s) => s && num(s.at) && num(s.water)) &&
  r.steps.some((s) => s.water > 0);
const isScale = (s) => s && num(s.size) && s.size > 0 && num(s.strength) && s.strength > 0;
const keep = (object, test) =>
  Object.fromEntries(Object.entries(object ?? {}).filter(([, v]) => test(v)));

export function load(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage.getItem(KEY)) ?? {};
    return {
      recipes: keep(raw.recipes, isRecipe),
      hidden: Array.isArray(raw.hidden) ? raw.hidden : [],
      scales: keep(raw.scales, isScale),
    };
  } catch {
    return EMPTY;
  }
}

// False when the browser refuses, so the app can say so.
export function save(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const isStarter = (id) => STARTERS.some((s) => s.id === id);

export function allRecipes(state) {
  const starters = STARTERS.filter((s) => !state.hidden.includes(s.id))
    .map((s) => state.recipes[s.id] ?? s);
  const own = Object.values(state.recipes).filter((r) => !isStarter(r.id));
  return [...starters, ...own];
}

const without = (object, id) => {
  const { [id]: _, ...rest } = object;
  return rest;
};

export const putRecipe = (state, recipe) => ({
  ...state,
  recipes: { ...state.recipes, [recipe.id]: recipe },
  scales: without(state.scales, recipe.id),
});

export const removeRecipe = (state, id) => ({
  recipes: without(state.recipes, id),
  scales: without(state.scales, id),
  hidden: isStarter(id) ? [...state.hidden, id] : state.hidden,
});

export const restoreStarter = (state, id) => ({
  ...state,
  recipes: without(state.recipes, id),
  scales: without(state.scales, id),
});

export const newId = () =>
  `my-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
