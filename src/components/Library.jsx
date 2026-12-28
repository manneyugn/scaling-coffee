import { methodOf, METHODS } from "../data/methods.js";
import Icon from "./Icon.jsx";
import { convertTemp, cupOf, formatNumber, formatTime, ratioOf, servedAs, waterOf } from "../lib/brew.js";
import { DripperIcon, Setup } from "./Dripper.jsx";
import ScaleButton from "./ScaleButton.jsx";
import Segments from "./Segments.jsx";
import ThemeToggle from "./ThemeToggle.jsx";

// Search ignores case and accents, so "ca phe" finds cà phê.
const plain = (text) =>
  text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/ø/g, "o");

function Card({ recipe: r }) {
  return (
    <a className={`card tone-${r.temp}`} href={`#r-${r.id}`}>
      <Setup brewer={r.brewer} cup={cupOf(r)} iced={r.temp === "iced"} id={`c-${r.id}`} />
      <h2>{r.name}</h2>
      <p>{r.brewer}, {servedAs(r)}</p>
      <p className="card-amounts">
        {formatNumber(r.dose, 1)} g coffee<br />{formatNumber(waterOf(r))} g water
        {r.ice > 0 && <><br />{formatNumber(r.ice)} g ice</>}
      </p>
      <p className="card-facts"><span>1:{formatNumber(ratioOf(r), 1)}</span><span>{formatTime(r.finish)}</span></p>
    </a>
  );
}

export default function Library({ recipes, scale, filter, onFilter, hiddenCount, onCopy, onUnhide }) {
  const brewers = [...new Set(recipes.map((r) => r.brewer))];
  const brewer = brewers.includes(filter.brewer) ? filter.brewer : "";
  const { temp } = filter;
  const words = plain(filter.search).split(/\s+/).filter(Boolean);
  const method = METHODS.find((m) => m.key === filter.method);
  const mine = recipes.filter((r) => {
    if (brewer && r.brewer !== brewer) return false;
    if (method && methodOf(r) !== method) return false;
    const text = plain(`${r.name} ${r.brewer} ${servedAs(r)} ${r.grind} ${r.notes}`);
    return words.every((w) => text.includes(w));
  });
  // Keep each brewer's recipes together, including ones you add later.
  const shown = mine.filter((r) => temp === "all" || r.temp === temp)
    .sort((a, b) => brewers.indexOf(a.brewer) - brewers.indexOf(b.brewer));
  const other = !shown.length && mine[0];

  return (
    <div className="home">
      <header className="home-head">
        <h1>Scaling Coffee</h1>
        <ThemeToggle />
      </header>
      <div className="search-row">
        <input className="search" type="search" aria-label="Search recipes" enterKeyHint="search"
          placeholder="Search" value={filter.search}
          onChange={(e) => onFilter({ ...filter, search: e.target.value })} />
        <ScaleButton scale={scale} />
      </div>
      <nav className="brewers" aria-label="Brewers">
        <button aria-pressed={!brewer} onClick={() => onFilter({ ...filter, brewer: "" })}>
          <span className="all-count">{recipes.length}</span>All
        </button>
        {brewers.map((b) => (
          <button key={b} aria-pressed={brewer === b}
            onClick={() => onFilter({ ...filter, brewer: brewer === b ? "" : b })}>
            <DripperIcon brewer={b} />{b}
          </button>
        ))}
      </nav>
      <Segments label="Hot or iced" value={temp} onChange={(t) => onFilter({ ...filter, temp: t })}
        options={[["all", "All"], ["hot", "Hot"], ["iced", "Cold"]]} />

      {method && (
        <button className="chip" onClick={() => onFilter({ ...filter, method: "" })}>
          {method.name}<Icon name="close" />
        </button>
      )}
      <div className="cards">
        {shown.map((r) => <Card key={r.id} recipe={r} />)}
        {other && (
          <div className="empty">
            <p>No {temp === "hot" ? "hot" : "cold"} recipe for {brewer || "any brewer"} yet.</p>
            <button className="pill" onClick={() =>
              onCopy({ ...convertTemp(other), name: `${other.name}, ${temp}`, source: null })}>
              Make {temp === "hot" ? "a hot" : "an iced"} {other.name}
            </button>
          </div>
        )}
        {!shown.length && !other && recipes.length > 0 && (
          <div className="empty">
            <p>Nothing matches. Try a brewer, a roaster or a name such as Hoffmann.</p>
            <button className="pill" onClick={() => onFilter({ brewer: "", temp: "all", method: "", search: "" })}>Show everything</button>
          </div>
        )}
        {!recipes.length && <div className="empty"><p>No recipes yet. Add one to get started.</p></div>}
      </div>
      {hiddenCount > 0 && (
        <button className="link" onClick={onUnhide}>
          Bring back {hiddenCount} deleted starter {hiddenCount === 1 ? "recipe" : "recipes"}
        </button>
      )}
    </div>
  );
}
