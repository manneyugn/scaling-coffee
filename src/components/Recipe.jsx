import { useState } from "react";
import {
  bakeScale, convertTemp, cupOf, formatNumber, formatTime, MAX_RATIO, MIN_RATIO, ratioOf,
  scaleRecipe, scaleTo, servedAs, scaleToRatio, UNSCALED, waterOf,
} from "../lib/brew.js";
import { methodOf } from "../data/methods.js";
import { Setup } from "./Dripper.jsx";
import Icon from "./Icon.jsx";
import NumberField from "./NumberField.jsx";
import Sheet from "./Sheet.jsx";

const SIZES = [[0.5, "½×"], [1, "1×"], [1.5, "1½×"], [2, "2×"], [3, "3×"]];

function Amount({ name, base, value, places = 0, showBase, onChange }) {
  return (
    <div className="amount">
      <span>{name}</span>
      <label><NumberField label={`${name}, grams`} value={value} places={places} onChange={onChange} /> g</label>
      {showBase && <small>recipe {formatNumber(base, places)}</small>}
    </div>
  );
}

export default function Recipe({
  recipe: r, scale, onScale, own, changed, onRestore, onEdit, onCopy, onDelete,
}) {
  const [menu, setMenu] = useState(null);
  const scaled = scaleRecipe(r, scale);
  const { exact } = scaled;
  const set = (key) => (value) => onScale(scaleTo(r, scale, key, value));
  const setRatio = (ratio) =>
    onScale(scaleToRatio(r, scale, Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio))));
  const isScaled = Math.abs(scale.size - 1) > 1e-6 || Math.abs(scale.strength - 1) > 1e-6;
  const iced = r.temp === "iced";
  const method = methodOf(r);
  const nudgeDose = (by) => set("dose")(Math.max(1, Math.round(exact.dose + by)));
  const nudgeRatio = (by) => setRatio(Math.round((exact.ratio + by) * 2) / 2);

  return (
    <div className={`recipe tone-${r.temp}`}>
      <section className="field">
        <div className="bar">
          <a className="round" href="#" aria-label="All recipes"><Icon name="back" /></a>
          <div className="title">
            <h1>{r.name}</h1>
            <p>{r.brewer}, {servedAs(r)}</p>
          </div>
          <button className="round" aria-label="Recipe options" onClick={() => setMenu("options")}><Icon name="more" /></button>
        </div>
        <div className="hero">
          <button className="round solid" aria-label="1 gram less coffee" onClick={() => nudgeDose(-1)}><Icon name="minus" /></button>
          <Setup brewer={r.brewer} cup={exact.cup} iced={iced} id="hero" />
          <button className="round solid" aria-label="1 gram more coffee" onClick={() => nudgeDose(1)}><Icon name="plus" /></button>
        </div>
        <div className="dose">
          <label><NumberField label="Coffee, grams" value={exact.dose} places={1} onChange={set("dose")} /> g</label>
          <span>coffee{isScaled && `, recipe ${formatNumber(r.dose, 1)}`}</span>
        </div>

        <div className="sizes" role="group" aria-label="Batch size">
          {SIZES.map(([s, text]) => (
            <button key={s} aria-pressed={Math.abs(scale.size - s) < 0.005}
              onClick={() => onScale({ ...scale, size: s })}>{text}</button>
          ))}
        </div>

        <div className="amounts">
          <Amount name={servedAs(r) === "cold" ? "Water" : "Hot water"} base={waterOf(r)} value={exact.water} showBase={isScaled} onChange={set("water")} />
          {r.ice > 0 && <Amount name="Ice" base={r.ice} value={exact.ice} showBase={isScaled} onChange={set("ice")} />}
          <Amount name="In the cup" base={cupOf(r)} value={exact.cup} showBase={isScaled} onChange={set("cup")} />
          {r.extras.map((e, i) => (
            <Amount key={i} name={e.name} base={e.amount} value={scaled.extras[i].amount} places={1}
              showBase={isScaled} onChange={set({ extra: i })} />
          ))}
        </div>

        <div className="ratio">
          <span>Ratio{iced && <small>counting the ice</small>}</span>
          <button className="round" onClick={() => nudgeRatio(-0.5)} aria-label="Stronger"><Icon name="minus" /></button>
          <label>1:<NumberField label="Water per gram of coffee" value={exact.ratio} places={1} onChange={setRatio} /></label>
          <button className="round" onClick={() => nudgeRatio(0.5)} aria-label="Lighter"><Icon name="plus" /></button>
        </div>
        {isScaled && (
          <div className="scaled-actions">
            <button onClick={() => onScale(UNSCALED)}>Reset</button>
            <button onClick={() => onCopy({
              ...bakeScale(r, scale), name: `${r.name}, ${formatNumber(exact.dose, 1)} g`,
            })}>Save this size</button>
          </div>
        )}
      </section>

      <section className="method">
        <h2>Pours</h2>
        <ol className="pours">
          {scaled.steps.map((s, i) => (
            <li key={i}>
              <time>{formatTime(s.at)}</time>
              <span>{s.label}{s.note && <small>{s.note}</small>}</span>
              {s.water > 0 && <b>{s.total} g<small>+{s.water}</small></b>}
            </li>
          ))}
          <li><time>{formatTime(r.finish)}</time><span>Finish{r.about && <small>The guide gives no finish time, so this is an estimate</small>}</span></li>
        </ol>
        {(scale.size > 1.4 || scale.size < 0.7) && (
          <p className="hint">
            Pour times stay as written. {scale.size > 1
              ? "A bigger bed drains more slowly, so try a coarser grind."
              : "A smaller bed drains faster, so try a finer grind."}
          </p>
        )}
        <h2>Setup</h2>
        <dl>
          {r.celsius > 0 && <div><dt>Water</dt><dd>{r.celsius} °C</dd></div>}
          {r.grind && <div><dt>Grind</dt><dd>{r.grind}</dd></div>}
          {r.filter && <div><dt>Filter</dt><dd>{r.filter}</dd></div>}
          {method && <div><dt>Method</dt><dd><a href={`#method-${method.key}`}>{method.name}</a></dd></div>}
        </dl>
        {r.notes && <p className="notes">{r.notes}</p>}
        {r.source && (
          <p className="notes">
            {changed || own ? "Based on a recipe from " : "Recipe from "}
            <a href={r.source.url} target="_blank" rel="noreferrer">{r.source.label}</a>
          </p>
        )}
        <div className="dock"><a className="pill primary" href={`#brew-${r.id}`}>Brew this</a></div>
      </section>

      {menu && (
        <Sheet label="Recipe options" onClose={() => setMenu(null)}>
          {menu === "delete" ? (
            <button className="danger" onClick={onDelete}>Delete {r.name}</button>
          ) : (
            <>
              <button onClick={onEdit}>Edit recipe</button>
              <button onClick={() => onCopy({ ...convertTemp(r), name: `${r.name}, ${iced ? "hot" : "iced"}`, source: null })}>
                Make {iced ? "a hot" : "an iced"} version
              </button>
              {changed && <button onClick={() => { onRestore(); setMenu(null); }}>Restore original</button>}
              <button className="danger" onClick={() => setMenu("delete")}>Delete</button>
            </>
          )}
        </Sheet>
      )}
    </div>
  );
}
