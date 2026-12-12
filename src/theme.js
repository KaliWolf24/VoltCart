import { keys } from "./storage.js";

function storedTheme() {
  try {
    const saved = localStorage.getItem(keys.theme);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* use the system theme */
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function apply() {
  let theme = storedTheme();
  let type = "";
  try {
    type = localStorage.getItem(keys.type) === "large" ? "large" : "";
  } catch {
    theme = storedTheme();
  }
  document.documentElement.dataset.theme = theme;
  try {
    const saved = JSON.parse(localStorage.getItem("voltcart-a11y") || "{}");
    Object.entries(saved).forEach(([key, on]) => {
      if (on) document.documentElement.dataset[key] = "1";
      else delete document.documentElement.dataset[key];
    });
  } catch {
    /* ignore broken a11y prefs */
  }
  if (type) document.documentElement.dataset.type = type;
  else delete document.documentElement.dataset.type;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "light" ? "#f4f5ef" : "#07080c");
  const themeBtn = document.querySelector("#theme-toggle");
  if (themeBtn) {
    const next = theme === "light" ? "dark" : "light";
    themeBtn.textContent = next === "light" ? "Light" : "Dark";
    themeBtn.setAttribute("aria-pressed", String(theme === "light"));
    themeBtn.setAttribute("aria-label", `Switch to ${next} theme`);
  }
  const typeBtn = document.querySelector("#type-toggle");
  if (typeBtn) {
    typeBtn.setAttribute("aria-pressed", String(type === "large"));
    typeBtn.setAttribute("aria-label", type === "large" ? "Use default type size" : "Use larger type");
  }
}

export function initTheme() {
  apply();
  document.querySelector("#theme-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem(keys.theme, next);
    } catch {
      /* the toggle still applies for this view */
    }
    apply();
  });
  document.querySelector("#type-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.type === "large" ? "" : "large";
    try {
      localStorage.setItem(keys.type, next);
    } catch {
      /* ignore */
    }
    apply();
  });
}

initTheme();
