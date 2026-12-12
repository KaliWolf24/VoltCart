const money = (n) => `$${Number(n).toFixed(2)}`;

function field(label, value, name) {
  const wrap = document.createElement("label");
  wrap.className = "tool-field";
  wrap.append(document.createTextNode(label));
  const input = document.createElement("input");
  input.name = name;
  input.value = value;
  input.inputMode = "decimal";
  wrap.append(input);
  return { wrap, input };
}

function feeAmount(fee, price, cost, kg) {
  if (fee.mode === "pctPrice") return (price * fee.value) / 100;
  if (fee.mode === "pctCost") return (cost * fee.value) / 100;
  if (fee.mode === "perKg") return kg * fee.value;
  return fee.value;
}

export function mountAddon(addon, host) {
  host.replaceChildren();
  const intro = document.createElement("p");
  intro.textContent = addon.blurb;
  host.append(intro);
  const out = document.createElement("p");
  out.className = "tool-out";
  out.setAttribute("role", "status");
  const kind = addon.kind;
  const p = addon.params;

  if (kind === "landed" || kind === "hs" || kind === "fee" || kind === "dim" || kind === "freight" || kind === "bundle" || kind === "kpi" || kind === "processor" || kind === "fx") {
    const form = document.createElement("form");
    form.className = "tool-form";
    const price = field("Example price", p.price ?? 40, "price");
    const cost = field("Example cost", p.cost ?? 16, "cost");
    form.append(price.wrap, cost.wrap);
    if (kind === "dim" || kind === "freight" || (kind === "fee" && p.fees.some((fee) => fee.mode === "perKg"))) {
      const kg = field("Kilograms", p.kg ?? 0.4, "kg");
      form.append(kg.wrap);
    }
    const button = document.createElement("button");
    button.className = "btn";
    button.type = "submit";
    button.textContent = "Run example";
    form.append(button);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const priceN = Number(price.input.value);
      const costN = Number(cost.input.value);
      const kgN = Number(form.querySelector("[name=kg]")?.value || p.kg || 0);
      if (!priceN || priceN < 0 || costN < 0) {
        out.textContent = "Use a positive example price.";
        return;
      }
      out.textContent = describe(addon, priceN, costN, kgN);
    });
    host.append(form, out);
    return;
  }

  if (kind === "glossary" || kind === "playbook" || kind === "week" || kind === "incoterm" || kind === "email" || kind === "macro" || kind === "care" || kind === "policy" || kind === "size" || kind === "schema" || kind === "season") {
    const block = document.createElement("div");
    block.className = "tool-copy";
    block.textContent = copyText(addon);
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "btn btn-ghost";
    copy.textContent = "Copy";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(block.textContent);
        out.textContent = "Copied.";
      } catch {
        out.textContent = "Clipboard blocked. Select the text instead.";
      }
    });
    host.append(block, copy, out);
    return;
  }

  if (kind === "theme") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Preview this palette";
    const swatch = document.createElement("span");
    swatch.className = "swatch";
    swatch.style.background = p.lime;
    swatch.style.color = p.ink;
    swatch.textContent = "Aa";
    button.addEventListener("click", () => {
      document.documentElement.style.setProperty("--ink", p.ink);
      document.documentElement.style.setProperty("--paper", p.paper);
      document.documentElement.style.setProperty("--lime", p.lime);
      out.textContent = `${p.name} is on for this visit. Reload to restore the Voltage Floor palette.`;
    });
    host.append(swatch, button, out);
    return;
  }

  if (kind === "locale") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Format a sample";
    button.addEventListener("click", () => {
      const number = new Intl.NumberFormat(p.locale, { style: "currency", currency: p.currency }).format(48.5);
      const date = new Intl.DateTimeFormat(p.locale, { dateStyle: "medium" }).format(new Date("2026-12-12"));
      out.textContent = `${p.locale}: ${number} on ${date}. Example formatting only.`;
    });
    host.append(button, out);
    return;
  }

  if (kind === "a11y") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    const key = `a11y${p.key}`;
    const sync = () => {
      const on = document.documentElement.dataset[key] === "1";
      button.textContent = on ? `Turn off ${p.label}` : `Turn on ${p.label}`;
      button.setAttribute("aria-pressed", String(on));
    };
    button.addEventListener("click", () => {
      const on = document.documentElement.dataset[key] === "1";
      if (on) delete document.documentElement.dataset[key];
      else document.documentElement.dataset[key] = "1";
      const saved = JSON.parse(localStorage.getItem("voltcart-a11y") || "{}");
      saved[key] = !on;
      localStorage.setItem("voltcart-a11y", JSON.stringify(saved));
      sync();
      out.textContent = `${p.label} is ${on ? "off" : "on"} for this browser.`;
    });
    sync();
    host.append(button, out);
    return;
  }

  if (kind === "cutoff") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Show local cutoff";
    button.addEventListener("click", () => {
      const now = new Date();
      const there = new Intl.DateTimeFormat("en-GB", { timeZone: p.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
      out.textContent = `${p.city} is ${there}. Example same-day cutoff is ${p.cutoff} local. Not a carrier promise.`;
    });
    host.append(button, out);
    return;
  }

  if (kind === "check") {
    const label = document.createElement("label");
    label.className = "tool-check";
    const input = document.createElement("input");
    input.type = "checkbox";
    const storeKey = "voltcart-checks";
    const saved = JSON.parse(localStorage.getItem(storeKey) || "{}");
    input.checked = Boolean(saved[p.id]);
    input.addEventListener("change", () => {
      saved[p.id] = input.checked;
      localStorage.setItem(storeKey, JSON.stringify(saved));
      out.textContent = input.checked ? "Checked on this browser." : "Cleared.";
    });
    label.append(input, document.createTextNode(` ${p.label}`));
    host.append(label, out);
    return;
  }

  if (kind === "supplier" || kind === "bench") {
    out.textContent = kind === "supplier"
      ? `${p.name}: lead ${p.lead}d, rating ${p.rating}, MOQ ${p.moq}, defect ${p.defect}%, ${p.region}. Score ${p.score} is an example rank, not a vetting.`
      : `${p.channel} ${p.metric} example benchmark is ${p.value}. Not your account data.`;
    host.append(out);
    return;
  }

  if (kind === "seo" || kind === "detect") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Run check";
    button.addEventListener("click", () => {
      out.textContent = kind === "detect" ? detect(p.id) : seo(p.id);
    });
    host.append(button, out);
    return;
  }

  if (kind === "link") {
    const a = document.createElement("a");
    a.className = "btn";
    a.href = p.href;
    a.textContent = "Open on the floor";
    host.append(a);
    return;
  }

  if (kind === "contrast") {
    const sample = document.createElement("p");
    sample.className = "contrast-sample";
    sample.style.background = p.bg;
    sample.style.color = p.fg;
    sample.textContent = "Example text on this pair";
    const ratio = contrastRatio(p.fg, p.bg);
    out.textContent = `Contrast ratio ${ratio.toFixed(2)}:1. ${ratio >= 4.5 ? "Passes" : "Fails"} ordinary body text.`;
    host.append(sample, out);
    return;
  }

  if (kind === "quiz") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = "Rank the example floor";
    button.addEventListener("click", () => {
      const cards = [
        ["Drift Beam Mini", 180, 57],
        ["Halo Charge Puck", 96, 65],
        ["Nimbus Carry Bottle", 74, 68],
        ["Arc Sling 2L", 61, 62],
        ["Lumen Fold Keys", 55, 57],
        ["Pulse Loop Set", 49, 73],
        ["Volt Crew Sock", 33, 73],
        ["Aero Clip Lamp", 28, 74],
      ];
      const ranked = cards
        .map(([name, trend, margin]) => ({ name, score: trend * p.trend + margin * p.margin }))
        .sort((a, b) => b.score - a.score);
      out.textContent = `Top example: ${ranked[0].name}. Weights trend ${p.trend} and margin ${p.margin}.`;
    });
    host.append(button, out);
    return;
  }

  if (kind === "utility") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = p.label;
    button.addEventListener("click", () => {
      out.textContent = utility(p.id);
    });
    host.append(button, out);
  }
}

function describe(addon, price, cost, kg) {
  const p = addon.params;
  if (addon.kind === "landed") {
    const duty = price * p.duty;
    const vat = (price + duty) * p.vat;
    const total = cost + duty + vat + p.ship;
    return `${p.country}: duty ${money(duty)}, VAT ${money(vat)}, example ship ${money(p.ship)}. Landed ${money(total)} on a ${money(price)} example. Not a customs ruling.`;
  }
  if (addon.kind === "hs") {
    const duty = price * p.duty;
    return `${p.code} ${p.name}: example duty ${money(duty)} at ${(p.duty * 100).toFixed(1)}%. Not a classification.`;
  }
  if (addon.kind === "fee") {
    const parts = p.fees.map((fee) => `${fee.name} ${money(feeAmount(fee, price, cost, kg))}`);
    const extra = p.fees.reduce((sum, fee) => sum + feeAmount(fee, price, cost, kg), 0);
    return `${parts.join(", ")}. Fees ${money(extra)}. Example left ${money(price - cost - extra)}.`;
  }
  if (addon.kind === "dim") {
    const vol = ((p.l * p.w * p.h) / p.divisor) * 0.4536;
    const billable = Math.max(kg, vol);
    return `${p.carrier}: ${p.l}×${p.w}×${p.h} cm at divisor ${p.divisor} bills about ${billable.toFixed(2)} kg. Example only.`;
  }
  if (addon.kind === "freight") {
    return `${p.lane}, ${p.kg} kg example: ${money(p.kg * p.rate)} at ${money(p.rate)} per kg. Not a live quote.`;
  }
  if (addon.kind === "bundle") {
    const paid = Math.max(price * p.payQty - p.discount, 0);
    return `Buy ${p.qty}, pay for ${p.payQty}, example discount ${money(p.discount)}. Customer pays ${money(paid)}. Still a demo.`;
  }
  if (addon.kind === "kpi") {
    return kpi(p.id, price, cost);
  }
  if (addon.kind === "processor") {
    const fee = price * p.pct + p.fixed;
    return `${p.name}: ${money(fee)} on ${money(price)} (${(p.pct * 100).toFixed(2)}% + ${money(p.fixed)}). Example schedule.`;
  }
  if (addon.kind === "fx") {
    return `${money(price)} example is about ${p.code} ${(price * p.rate).toFixed(2)} at ${p.rate}. Labeled example rate, not a market quote.`;
  }
  return "Example only.";
}

function kpi(id, price, cost) {
  const margin = price ? (price - cost) / price : 0;
  const map = {
    roas: `Break-even ROAS is ${margin > 0 ? (1 / margin).toFixed(2) : "n/a"} when margin is ${(margin * 100).toFixed(0)}%.`,
    cpc: `Max example CPC is ${money(Math.max(price - cost, 0) * 0.02)} at a 2% example conversion.`,
    cpa: `Max example CPA is ${money(Math.max(price - cost, 0))}.`,
    mer: `If ads were ${money(cost)} and revenue ${money(price)}, example MER is ${cost ? (price / cost).toFixed(2) : "n/a"}.`,
    contrib: `Example contribution is ${money(price - cost)} before ads.`,
    be: `You need ${cost && price > cost ? Math.ceil(100 / (price - cost)) : "n/a"} example orders to clear a $100 fixed note.`,
  };
  return map[id] || "Example metric.";
}

function copyText(addon) {
  const p = addon.params;
  if (addon.kind === "glossary") return `${p.term}: ${p.def}`;
  if (addon.kind === "playbook") return p.steps.join(" ");
  if (addon.kind === "week") return `Week ${p.week}: ${p.text}`;
  if (addon.kind === "incoterm") return `${p.code}: seller covers ${p.seller}. Buyer covers ${p.buyer}.`;
  if (addon.kind === "email") return `Subject: ${p.subject}\n${p.body}`;
  if (addon.kind === "macro") return p.text;
  if (addon.kind === "care") return `${p.material}: ${p.instructions}`;
  if (addon.kind === "policy") return p.text;
  if (addon.kind === "size") return p.note;
  if (addon.kind === "schema") return JSON.stringify(p.sample, null, 2);
  if (addon.kind === "season") return `${p.month}: ${p.note}`;
  return addon.blurb;
}

function seo(id) {
  const title = document.title || "";
  const desc = document.querySelector('meta[name="description"]')?.content || "";
  const h1 = document.querySelector("h1")?.textContent || "";
  const checks = {
    title: `Title is ${title.length} characters. ${title.length >= 15 && title.length <= 70 ? "In a useful range." : "Outside 15–70."}`,
    desc: `Description is ${desc.length} characters. ${desc.length >= 50 && desc.length <= 170 ? "In a useful range." : "Outside 50–170."}`,
    h1: h1 ? `One visible H1 starts “${h1.slice(0, 48)}”.` : "No H1 on this page.",
    canonical: document.querySelector('link[rel="canonical"]') ? "Canonical link is present." : "No canonical link.",
    lang: `html lang is ${document.documentElement.lang || "missing"}.`,
    viewport: document.querySelector('meta[name="viewport"]') ? "Viewport meta is present." : "Viewport meta is missing.",
  };
  return checks[id] || "Check finished.";
}

function detect(id) {
  const map = {
    storage: (() => { try { localStorage.setItem("voltcart-probe", "1"); localStorage.removeItem("voltcart-probe"); return "localStorage works."; } catch { return "localStorage is blocked."; } })(),
    share: navigator.share ? "System share is available." : "System share is not on this browser.",
    clipboard: navigator.clipboard ? "Clipboard API is present." : "Clipboard API is missing.",
    sw: "serviceWorker" in navigator ? "Service workers are supported." : "No service worker support.",
    online: navigator.onLine ? "Browser reports online." : "Browser reports offline.",
    motion: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "Reduced motion is requested." : "No reduced-motion request.",
    contrast: window.matchMedia("(prefers-contrast: more)").matches ? "More contrast is requested." : "No extra contrast request.",
    hover: window.matchMedia("(hover: hover)").matches ? "Hover is available." : "This device may not hover.",
    lang: `Navigator language is ${navigator.language}.`,
    tz: `Time zone is ${Intl.DateTimeFormat().resolvedOptions().timeZone}.`,
    cores: `Hardware concurrency reports ${navigator.hardwareConcurrency || "unknown"} cores.`,
    touch: navigator.maxTouchPoints > 0 ? `${navigator.maxTouchPoints} touch points.` : "No touch points reported.",
  };
  return map[id] || "Checked.";
}

function utility(id) {
  if (id === "outline") {
    return [...document.querySelectorAll("h1,h2,h3")].slice(0, 12).map((node) => node.textContent.trim()).join(" · ");
  }
  if (id === "words") {
    const text = document.body.innerText || "";
    return `About ${text.split(/\s+/).filter(Boolean).length} words on this page.`;
  }
  if (id === "json") {
    const bag = localStorage.getItem("voltcart-cart") || "[]";
    return `Example bag JSON: ${bag}`;
  }
  if (id === "csv") {
    const rows = JSON.parse(localStorage.getItem("voltcart-cart") || "[]");
    return rows.length ? rows.map((row) => `${row.id},${row.qty}`).join(" | ") : "Example bag is empty.";
  }
  return "Done.";
}

function contrastRatio(fg, bg) {
  const lum = (hex) => {
    const n = hex.replace("#", "");
    const c = [0, 2, 4].map((i) => {
      const v = parseInt(n.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const L1 = lum(fg);
  const L2 = lum(bg);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}
