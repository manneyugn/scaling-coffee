import { useId, useState } from "react";
import { formatNumber, parseNumber } from "../lib/brew.js";
import Icon from "./Icon.jsx";
import Segments from "./Segments.jsx";
import { blankExtra, blankStep, fromDraft, toDraft } from "../lib/draft.js";

function Field({ label, error, children, wide }) {
  const id = useId();
  return (
    <div className={`field${wide ? " wide" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-invalid": !!error, "aria-describedby": error ? `${id}-e` : undefined })}
      {error && <p className="error" id={`${id}-e`}>{error}</p>}
    </div>
  );
}

export default function Editor({ title, recipe, brewers, onSave, onCancel }) {
  const [d, setD] = useState(() => toDraft(recipe));
  const [errors, setErrors] = useState({});
  const listId = useId();

  const put = (field) => (e) => setD({ ...d, [field]: e.target.value });
  const text = (field, extra) => (props) =>
    <input type="text" autoComplete="off" value={d[field]} onChange={put(field)} {...extra} {...props} />;
  const number = { inputMode: "decimal" };

  const change = (list, key, field) => (e) =>
    setD({ ...d, [list]: d[list].map((x) => (x.key === key ? { ...x, [field]: e.target.value } : x)) });
  const remove = (list, key) => setD({ ...d, [list]: d[list].filter((x) => x.key !== key) });

  const water = d.steps.reduce((sum, s) => sum + (parseNumber(s.water) || 0), 0);
  const ice = d.temp === "iced" ? parseNumber(d.ice) || 0 : 0;
  const dose = parseNumber(d.dose);

  const submit = (e) => {
    e.preventDefault();
    const result = fromDraft(d);
    if (result.recipe) return onSave(result.recipe);
    setErrors(result.errors);
    const form = e.currentTarget;
    requestAnimationFrame(() => {
      const bad = form.querySelector('[aria-invalid="true"], .error');
      bad?.scrollIntoView({ block: "center" });
      bad?.focus?.({ preventScroll: true });
    });
  };

  return (
    <form className={`editor tone-${d.temp}`} onSubmit={submit} noValidate>
      <div className="editor-head">
        <button type="button" className="round" aria-label="Cancel" onClick={onCancel}><Icon name="close" /></button>
        <h1>{title}</h1>
      </div>
      <Segments label="Served" value={d.temp} onChange={(t) => setD({ ...d, temp: t })}
        options={[["hot", "Hot"], ["iced", "Cold"]]} />

      <div className="grid">
        <Field label="Recipe name" error={errors.name} wide>{text("name")}</Field>
        <Field label="Brewer" error={errors.brewer} wide>
          {text("brewer", { list: listId, placeholder: "Pick one or type a new one" })}
        </Field>
        <datalist id={listId}>{brewers.map((b) => <option key={b} value={b} />)}</datalist>

        <Field label="Coffee, g" error={errors.dose}>{text("dose", number)}</Field>
        {d.temp === "iced" && <Field label="Ice, g" error={errors.ice}>{text("ice", number)}</Field>}
        <Field label="Water temperature, °C" error={errors.celsius}>{text("celsius", number)}</Field>
        <Field label="Grind">{text("grind")}</Field>
        <Field label="Filter">{text("filter")}</Field>
      </div>

      <h2>Pours</h2>
      <p className="running">
        {formatNumber(water, 1)} g water{ice > 0 && ` and ${formatNumber(ice)} g ice`}
        {dose > 0 && water > 0 && `, 1:${formatNumber((water + ice) / dose, 1)}`}
      </p>
      <div className="rows">
        {d.steps.map((s, i) => (
          <div className="step-row" key={s.key}>
            <label>Time<input type="text" value={s.at} placeholder="0:45" onChange={change("steps", s.key, "at")} /></label>
            <label>Water, g<input type="text" inputMode="decimal" value={s.water} onChange={change("steps", s.key, "water")} /></label>
            <label className="grow">Step<input type="text" value={s.label} onChange={change("steps", s.key, "label")} /></label>
            <label className="grow">Note<input type="text" value={s.note} onChange={change("steps", s.key, "note")} /></label>
            <button type="button" className="remove" aria-label={`Remove step ${i + 1}`}
              onClick={() => remove("steps", s.key)}><Icon name="close" /></button>
          </div>
        ))}
        {errors.steps && <p className="error">{errors.steps}</p>}
        <button type="button" className="pill" onClick={() => setD({ ...d, steps: [...d.steps, blankStep()] })}>Add step</button>
      </div>
      <div className="grid">
        <Field label="Finish time" error={errors.finish}>{text("finish", { placeholder: "3:00" })}</Field>
      </div>

      <h2>Extras</h2>
      <p className="running">Milk, syrup or anything else that should scale with the coffee.</p>
      <div className="rows">
        {d.extras.map((x, i) => (
          <div className="step-row extra-row" key={x.key}>
            <label className="grow">Name<input type="text" value={x.name} onChange={change("extras", x.key, "name")} /></label>
            <label>Amount, g<input type="text" inputMode="decimal" value={x.amount} onChange={change("extras", x.key, "amount")} /></label>
            <button type="button" className="remove" aria-label={`Remove extra ${i + 1}`}
              onClick={() => remove("extras", x.key)}><Icon name="close" /></button>
          </div>
        ))}
        {errors.extras && <p className="error">{errors.extras}</p>}
        <button type="button" className="pill" onClick={() => setD({ ...d, extras: [...d.extras, blankExtra()] })}>Add extra</button>
      </div>

      <div className="grid">
        <Field label="Notes" wide>
          {(props) => <textarea rows="3" value={d.notes} onChange={put("notes")} {...props} />}
        </Field>
      </div>

      <div className="dock">
        <button className="pill primary" type="submit">Save recipe</button>
      </div>
    </form>
  );
}
