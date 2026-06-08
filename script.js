let items = [
  { id: 1, name: "Coffee", base: 20 },
  { id: 2, name: "Water", base: 300 },
];
let nextId = 3;

const itemsList = document.getElementById("itemsList");
const addBtn = document.getElementById("addBtn");
const summary = document.getElementById("summary");
const themeToggle = document.getElementById("themeToggle");

function getPreferredTheme() {
  const stored = localStorage.getItem("scaler-theme");
  if (stored) return stored;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem("scaler-theme", theme);
}
applyTheme(getPreferredTheme());
themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

function formatNum(n) {
  if (Number.isInteger(n)) return n.toString();
  return parseFloat(n.toFixed(3)).toString();
}

function updateSummary() {
  let totalBase = 0;
  let totalScaled = 0;
  for (const item of items) {
    totalBase += item.base;
    if (item.scaled !== undefined) {
      totalScaled += item.scaled;
    }
  }
  summary.innerHTML =
    '<div class="summary-row"><span class="label">Items</span><span class="value">' +
    items.length +
    "</span></div>";
}

function updateAllScales(sourceIndex) {
  const source = items[sourceIndex];
  if (source.scaled === undefined || source.base === 0) {
    // No source to calculate from, clear all scaled
    for (let i = 0; i < items.length; i++) {
      const row = itemsList.children[i];
      if (!row) continue;
      const scaledInput = row.querySelector(".item-scaled");
      delete items[i].scaled;
      scaledInput.value = "";
      row.classList.remove("has-scaled");
    }
    updateSummary();
    return;
  }

  const factor = source.scaled / source.base;

  for (let i = 0; i < items.length; i++) {
    if (i === sourceIndex) continue;
    const row = itemsList.children[i];
    if (!row) continue;

    const scaledInput = row.querySelector(".item-scaled");
    if (items[i].base === 0) {
      delete items[i].scaled;
      scaledInput.value = "";
      row.classList.remove("has-scaled");
      continue;
    }

    const newVal = items[i].base * factor;
    items[i].scaled = newVal;
    scaledInput.value = formatNum(newVal);
    row.classList.add("has-scaled");
  }
  updateSummary();
}

function createRow(item, index) {
  const row = document.createElement("div");
  row.className = "item-row" + (item.scaled !== undefined ? " has-scaled" : "");
  row.setAttribute("data-id", item.id);

  const nameInput = document.createElement("input");
  nameInput.className = "item-name";
  nameInput.type = "text";
  nameInput.placeholder = "Item name";
  nameInput.value = item.name;
  nameInput.addEventListener("input", (e) => {
    item.name = e.target.value;
  });

  const div1 = document.createElement("div");
  div1.className = "divider";

  const baseInput = document.createElement("input");
  baseInput.className = "item-base";
  baseInput.type = "number";
  baseInput.value = formatNum(item.base);
  baseInput.min = 0;
  baseInput.step = "any";
  baseInput.addEventListener("input", (e) => {
    item.base = parseFloat(e.target.value) || 0;
    updateAllScales(index);
  });

  const div2 = document.createElement("div");
  div2.className = "divider";

  const scaledInput = document.createElement("input");
  scaledInput.className = "item-scaled";
  scaledInput.type = "number";
  scaledInput.placeholder = "Scaled";
  if (item.scaled !== undefined) {
    scaledInput.value = formatNum(item.scaled);
  }

  scaledInput.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    if (isNaN(val)) {
      delete items[index].scaled;
      row.classList.remove("has-scaled");
      updateAllScales(index);
      return;
    }
    items[index].scaled = val;
    row.classList.add("has-scaled");
    updateAllScales(index);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "×";
  deleteBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    items = items.filter((it) => it.id !== item.id);
    render();
  });

  row.appendChild(nameInput);
  row.appendChild(div1);
  row.appendChild(baseInput);
  row.appendChild(div2);
  row.appendChild(scaledInput);
  row.appendChild(deleteBtn);
  return row;
}

function render() {
  itemsList.innerHTML = "";
  for (let i = 0; i < items.length; i++) {
    itemsList.appendChild(createRow(items[i], i));
  }
  updateSummary();
}

addBtn.addEventListener("click", () => {
  items.push({ id: nextId++, name: "", base: 1 });
  render();
});

render();
