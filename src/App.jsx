import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  allRecipes, isStarter, load, newId, putRecipe, removeRecipe, restoreStarter, save,
} from "./lib/library.js";
import { scaleRecipe, UNSCALED } from "./lib/brew.js";
import { BLANK_RECIPE } from "./lib/draft.js";
import Library from "./components/Library.jsx";
import Recipe from "./components/Recipe.jsx";
import Methods from "./components/Methods.jsx";
import TabBar from "./components/TabBar.jsx";
import Editor from "./components/Editor.jsx";
import { useScale } from "./lib/useScale.js";
import Brew from "./components/Brew.jsx";
import { useStoredTheme } from "./components/ThemeToggle.jsx";

const readHash = () => location.hash.slice(1);
const NO_FILTER = { brewer: "", temp: "all", method: "", search: "" };
const go = (hash) => { location.hash = hash; };

export default function App() {
  const [state, setState] = useState(load);
  const [saved, setSaved] = useState(true);
  const [hash, setHash] = useState(readHash);
  // A copy or conversion waiting to be named and saved.
  const [pending, setPending] = useState(null);
  const [filter, setFilter] = useState(NO_FILTER);
  const homeScroll = useRef(0);
  useStoredTheme();
  const scale = useScale();

  useEffect(() => { setSaved(save(state)); }, [state]);
  useEffect(() => {
    const onHash = () => setHash(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // Going back to the list returns you to where you were in it.
  useLayoutEffect(() => {
    if (hash) {
      window.scrollTo(0, 0);
      if (hash.startsWith("method-")) document.getElementById(hash.slice(7))?.scrollIntoView();
      return;
    }
    window.scrollTo(0, homeScroll.current);
    const onScroll = () => { homeScroll.current = window.scrollY; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hash]);

  const recipes = allRecipes(state);
  const find = (prefix) =>
    hash.startsWith(prefix) && recipes.find((r) => r.id === hash.slice(prefix.length));
  const viewing = find("r-");
  const editing = find("edit-");
  const brewing = find("brew-");
  const brewers = [...new Set(recipes.map((r) => r.brewer))];

  const startNew = (recipe) => { setPending(recipe); go("new"); };
  const store = (recipe) => {
    setState((s) => putRecipe(s, recipe));
    setPending(null);
    go(`r-${recipe.id}`);
  };

  const onMethods = hash === "methods" || hash.startsWith("method-");
  let page;
  if (hash === "new") {
    page = (
      <Editor key="new" title="New recipe" recipe={pending ?? BLANK_RECIPE} brewers={brewers}
        onCancel={() => { setPending(null); go(""); }}
        onSave={(r) => store({ ...r, id: newId() })} />
    );
  } else if (editing) {
    page = (
      <Editor key={editing.id} title={`Edit ${editing.name}`} recipe={editing} brewers={brewers}
        onCancel={() => go(`r-${editing.id}`)} onSave={store} />
    );
  } else if (brewing) {
    page = <Brew key={brewing.id} recipe={scaleRecipe(brewing, state.scales[brewing.id])} scale={scale} />;
  } else if (viewing) {
    page = (
      <Recipe key={viewing.id} recipe={viewing}
        scale={state.scales[viewing.id] ?? UNSCALED}
        onScale={(scale) =>
          setState((s) => ({ ...s, scales: { ...s.scales, [viewing.id]: scale } }))}
        own={!isStarter(viewing.id)}
        changed={isStarter(viewing.id) && viewing.id in state.recipes}
        onRestore={() => setState((s) => restoreStarter(s, viewing.id))}
        onEdit={() => go(`edit-${viewing.id}`)}
        onCopy={startNew}
        onDelete={() => { setState((s) => removeRecipe(s, viewing.id)); go(""); }} />
    );
  } else if (onMethods) {
    page = <Methods recipes={recipes}
      onSee={(method) => { homeScroll.current = 0; setFilter({ ...NO_FILTER, method }); go(""); }} />;
  } else {
    page = (
      <Library recipes={recipes} scale={scale} filter={filter} onFilter={setFilter} hiddenCount={state.hidden.length}
        onCopy={startNew}
        onUnhide={() => setState((s) => ({ ...s, hidden: [] }))} />
    );
  }

  const tab = onMethods ? "methods" : !brewing && !viewing && !editing && hash !== "new" && "recipes";
  const addRecipe = () => {
    const temp = filter.temp === "iced" ? "iced" : "hot";
    startNew({ ...BLANK_RECIPE, brewer: filter.brewer, temp, ice: temp === "iced" ? 120 : 0 });
  };

  return (
    <>
      {!saved && (
        <p className="warning" role="alert">
          This browser is blocking storage, so changes will be lost when you close the page.
        </p>
      )}
      <main>{page}</main>
      {tab && <TabBar tab={tab} onAdd={addRecipe} />}
    </>
  );
}
