import Icon from "./Icon.jsx";

export default function TabBar({ tab, onAdd }) {
  return (
    <div className="tabs">
      <nav aria-label="Main">
        <a href="#" aria-current={tab === "recipes" ? "page" : undefined}>Recipes</a>
        <a href="#methods" aria-current={tab === "methods" ? "page" : undefined}>Methods</a>
      </nav>
      <button className="round" aria-label="New recipe" onClick={onAdd}><Icon name="plus" /></button>
    </div>
  );
}
