// The edit form works on text, so half-typed values never break a recipe.
import { formatNumber, formatTime, parseNumber, parseTime } from "./brew.js";

let rowId = 0;
const row = (fields) => ({ key: ++rowId, ...fields });
export const blankStep = () => row({ at: "", water: "", label: "", note: "" });
export const blankExtra = () => row({ name: "", amount: "" });

export const BLANK_RECIPE = {
  brewer: "", name: "", temp: "hot", dose: 15, ice: 0, celsius: 93, grind: "", filter: "",
  steps: [
    { at: 0, water: 45, label: "Bloom", note: "" },
    { at: 45, water: 180, label: "Main pour", note: "" },
  ],
  finish: 180, extras: [], notes: "", source: null,
};

export const toDraft = (r) => ({
  ...r,
  ...(r.about && { aboutFinish: r.finish }),
  dose: formatNumber(r.dose, 1),
  ice: r.ice ? formatNumber(r.ice) : "",
  celsius: r.celsius ? formatNumber(r.celsius, 1) : "",
  finish: formatTime(r.finish),
  steps: r.steps.map((s) =>
    row({ ...s, at: formatTime(s.at), water: formatNumber(s.water, 1) })),
  extras: r.extras.map((e) => row({ ...e, amount: formatNumber(e.amount, 1) })),
});

// Returns { recipe } when everything reads, or { errors } keyed by field.
export function fromDraft(d) {
  const errors = {};
  const need = (field, ok, message) => { if (!ok) errors[field] = message; };

  const dose = parseNumber(d.dose);
  const ice = d.temp === "iced" && d.ice !== "" ? parseNumber(d.ice) : 0;
  const celsius = d.celsius === "" ? 0 : parseNumber(d.celsius);
  const finish = parseTime(d.finish);

  need("name", d.name.trim(), "Give the recipe a name.");
  need("brewer", d.brewer.trim(), "Say which brewer it is for.");
  need("dose", dose > 0, "Enter the coffee in grams, such as 15.");
  need("ice", ice >= 0, "Enter the ice in grams, or leave it empty for cold brew.");
  need("celsius", celsius >= 0 && celsius <= 100, "Enter a temperature from 0 to 100.");

  const steps = d.steps
    .map(({ key, ...s }) => ({
      ...s,
      at: parseTime(s.at),
      water: s.water === "" ? 0 : parseNumber(s.water),
      label: s.label.trim() || "Pour",
      note: s.note.trim(),
    }))
    .sort((a, b) => a.at - b.at);

  if (steps.some((s) => Number.isNaN(s.at)))
    errors.steps = "Give every step a time, such as 0:45.";
  else if (steps.some((s) => Number.isNaN(s.water)))
    errors.steps = "Water must be a number of grams. Leave it empty for a step with no water.";
  else if (!steps.some((s) => s.water > 0))
    errors.steps = "Add at least one step with water.";

  const last = steps.at(-1)?.at ?? 0;
  need("finish", finish > 0 && !(finish < last), "Enter a finish time after the last step, such as 3:00.");

  const extras = d.extras
    .filter((e) => e.name.trim() || e.amount !== "")
    .map(({ key, ...e }) => ({ name: e.name.trim(), amount: parseNumber(e.amount) }));
  need("extras", extras.every((e) => e.name && e.amount > 0), "Each extra needs a name and an amount.");

  if (Object.keys(errors).length) return { errors };
  const { about, ...rest } = d;
  if (about && finish === d.aboutFinish) rest.about = true;
  delete rest.aboutFinish;
  return {
    recipe: {
      ...rest, name: d.name.trim(), brewer: d.brewer.trim(), grind: d.grind.trim(),
      filter: d.filter.trim(), notes: d.notes.trim(), dose, ice, celsius, finish, steps, extras,
    },
  };
}
