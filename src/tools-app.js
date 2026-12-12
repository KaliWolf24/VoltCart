import "./theme.js";
import { mountAddon } from "./addons/run.js";
import { loaders } from "./generated/loaders.js";

const PAGE = 24;

async function boot() {
const { catalog } = await import("./generated/catalog.js");

const groups = ["All", ...new Set(catalog.map((item) => item.group))];
const groupSelect = document.querySelector("#tool-group");
groups.forEach((group) => {
  const option = document.createElement("option");
  option.value = group;
  option.textContent = group;
  groupSelect.append(option);
});

const search = document.querySelector("#tool-search");
const list = document.querySelector("#tool-list");
const meta = document.querySelector("#tool-meta");
const pager = document.querySelector("#tool-pager");
const panel = document.querySelector("#tool-panel");
const panelTitle = document.querySelector("#tool-panel-title");
let page = 0;
let active = null;
const cache = new Map();

function filtered() {
  const q = search.value.trim().toLowerCase();
  const group = groupSelect.value;
  return catalog.filter((item) => {
    if (group !== "All" && item.group !== group) return false;
    if (!q) return true;
    return `${item.n} ${item.title} ${item.group}`.toLowerCase().includes(q);
  });
}

function render() {
  const rows = filtered();
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  if (page >= pages) page = pages - 1;
  const slice = rows.slice(page * PAGE, page * PAGE + PAGE);
  list.replaceChildren();
  slice.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "tool-card";
    if (active === item.n) button.setAttribute("aria-current", "true");
    const kicker = document.createElement("span");
    kicker.textContent = `${item.n} · ${item.group}`;
    const title = document.createElement("strong");
    title.textContent = item.title;
    button.append(kicker, title);
    button.addEventListener("click", () => openItem(item));
    list.append(button);
  });
  meta.textContent = `${rows.length} add-ons. Page ${page + 1} of ${pages}.`;
  pager.replaceChildren();
  const prev = document.createElement("button");
  prev.type = "button";
  prev.className = "icon-btn";
  prev.textContent = "Previous";
  prev.disabled = page === 0;
  prev.addEventListener("click", () => { page -= 1; render(); });
  const next = document.createElement("button");
  next.type = "button";
  next.className = "icon-btn";
  next.textContent = "Next";
  next.disabled = page >= pages - 1;
  next.addEventListener("click", () => { page += 1; render(); });
  pager.append(prev, next);
}

async function openItem(item) {
  active = item.n;
  render();
  panel.hidden = false;
  panelTitle.textContent = `${item.n}. ${item.title}`;
  const host = document.querySelector("#tool-host");
  host.textContent = "Loading…";
  if (!cache.has(item.batch)) {
    const mod = await loaders[item.batch]();
    cache.set(item.batch, mod.addons);
  }
  const addon = cache.get(item.batch).find((row) => row.n === item.n);
  if (!addon) {
    host.textContent = "That add-on is missing from its batch.";
    return;
  }
  mountAddon(addon, host);
  panel.scrollIntoView({ block: "nearest" });
}

search.addEventListener("input", () => { page = 0; render(); });
groupSelect.addEventListener("change", () => { page = 0; render(); });
render();
}

boot();
