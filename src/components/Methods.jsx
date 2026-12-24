import { waterOf } from "../lib/brew.js";
import { LEVERS, methodOf, METHODS } from "../data/methods.js";
import { STARTERS } from "../data/recipes.js";

const SPAN = 420;

// Water on the scale over time, on one time axis so the methods compare.
function PourShape({ recipe: r }) {
  const total = waterOf(r);
  let poured = 0;
  let d = "M0 100";
  for (const s of r.steps) {
    const x = Math.min(100, (s.at / SPAN) * 100);
    d += ` L${x} ${100 - (poured / total) * 84}`;
    poured += s.water;
    d += ` L${x} ${100 - (poured / total) * 84}`;
  }
  const end = Math.min(100, (r.finish / SPAN) * 100);
  return (
    <svg className="shape" viewBox="0 0 100 100" preserveAspectRatio="none" role="img"
      aria-label={`${r.steps.filter((s) => s.water).length} pours in ${r.name}`}>
      <path d={`${d} L${end} 16 L${end} 100 Z`} />
    </svg>
  );
}

export default function Methods({ recipes, onSee }) {
  return (
    <div className="methods">
      <h1>Ways to pour</h1>
      <p className="lead">Each shape shows the water going in over time. Every step up is a pour.</p>
      {METHODS.map((m) => {
        const example = STARTERS.find((r) => r.id === m.recipes[0]);
        const tries = recipes.filter((r) => methodOf(r) === m);
        return (
          <article key={m.key} id={m.key} className={`method-card tone-${example.temp}`}>
            <PourShape recipe={example} />
            <div>
              <h2>{m.name}</h2>
              <p>{m.how}</p>
              <p>{m.why}</p>
              <div className="tries">
                {tries.slice(0, 4).map((r) => <a key={r.id} className={`tone-${r.temp}`} href={`#r-${r.id}`}>{r.name}</a>)}
                {tries.length > 4 && <button onClick={() => onSee(m.key)}>See all {tries.length}</button>}
              </div>
            </div>
          </article>
        );
      })}
      <h2>What to change</h2>
      <dl className="levers">
        {LEVERS.map((l) => (
          <div key={l.name}>
            <dt>{l.name}</dt>
            <dd>{l.text} <a href={l.source.url} target="_blank" rel="noreferrer">{l.source.label}</a></dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
