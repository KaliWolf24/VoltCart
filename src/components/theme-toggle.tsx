"use client";

import { useEffect } from "react";

export function ThemeToggle() {
  useEffect(() => {
    const saved = localStorage.getItem("voltcart-theme");
    if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
    const button = document.querySelector<HTMLButtonElement>("#theme-toggle");
    const sync = () => {
      if (!button) return;
      const light = document.documentElement.dataset.theme === "light";
      button.textContent = light ? "Dark" : "Light";
    };
    sync();
    button?.addEventListener("click", () => {
      const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      localStorage.setItem("voltcart-theme", next);
      sync();
    });
  }, []);
  return null;
}
