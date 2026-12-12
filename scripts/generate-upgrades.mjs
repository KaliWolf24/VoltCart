import fs from "node:fs";
import path from "node:path";

const through = Number(process.argv.find((arg) => arg.startsWith("--through="))?.split("=")[1] || 319);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const outDir = path.join(root, "src/generated");
const batchSize = 250;

const fees = [
  ["Card percent", "pctPrice", 2.9],
  ["Card fixed", "flat", 0.3],
  ["FX cushion", "pctPrice", 1.2],
  ["Platform percent", "pctPrice", 3.5],
  ["Affiliate share", "pctPrice", 8],
  ["Returns reserve", "pctPrice", 4],
  ["Ads levy", "pctPrice", 2],
  ["Cargo insurance", "pctCost", 1.5],
  ["Pick and pack", "flat", 1.4],
  ["Insert card", "flat", 0.2],
  ["Kilo outbound", "perKg", 6],
  ["Broker flat", "flat", 4],
  ["Photo amortised", "flat", 0.35],
  ["App seat", "flat", 0.15],
  ["Fraud buffer", "pctPrice", 0.6],
  ["Repack labor", "perKg", 1.1],
  ["Gift wrap", "flat", 1.8],
  ["Duty advance", "pctPrice", 1.1],
  ["Sample sink", "flat", 0.45],
  ["Support minute", "flat", 0.55],
];

function combos(list, k) {
  const out = [];
  const walk = (start, acc) => {
    if (acc.length === k) {
      out.push(acc.slice());
      return;
    }
    for (let i = start; i < list.length; i += 1) {
      acc.push(list[i]);
      walk(i + 1, acc);
      acc.pop();
    }
  };
  walk(0, []);
  return out;
}

const countries = [
  ["United States", 0.02, 0, 6, 5],
  ["Canada", 0.04, 0.05, 8, 7],
  ["Mexico", 0.06, 0.16, 7, 8],
  ["United Kingdom", 0.04, 0.2, 9, 6],
  ["Ireland", 0.03, 0.23, 9, 6],
  ["France", 0.04, 0.2, 9, 7],
  ["Germany", 0.04, 0.19, 9, 6],
  ["Netherlands", 0.03, 0.21, 8, 5],
  ["Belgium", 0.04, 0.21, 8, 6],
  ["Spain", 0.04, 0.21, 10, 7],
  ["Portugal", 0.04, 0.23, 10, 8],
  ["Italy", 0.05, 0.22, 10, 7],
  ["Sweden", 0.03, 0.25, 11, 6],
  ["Norway", 0.04, 0.25, 12, 7],
  ["Denmark", 0.03, 0.25, 10, 6],
  ["Finland", 0.04, 0.24, 11, 7],
  ["Poland", 0.04, 0.23, 8, 6],
  ["Czechia", 0.04, 0.21, 8, 6],
  ["Austria", 0.04, 0.2, 9, 6],
  ["Switzerland", 0.03, 0.081, 12, 5],
  ["Australia", 0.05, 0.1, 11, 9],
  ["New Zealand", 0.05, 0.15, 12, 10],
  ["Japan", 0.04, 0.1, 10, 6],
  ["South Korea", 0.06, 0.1, 9, 6],
  ["Singapore", 0.02, 0.09, 7, 4],
  ["India", 0.1, 0.18, 8, 12],
  ["United Arab Emirates", 0.05, 0.05, 8, 5],
  ["Saudi Arabia", 0.06, 0.15, 10, 8],
  ["South Africa", 0.08, 0.15, 12, 14],
  ["Brazil", 0.12, 0.17, 14, 18],
  ["Chile", 0.06, 0.19, 13, 12],
  ["Argentina", 0.1, 0.21, 16, 16],
  ["Colombia", 0.08, 0.19, 12, 14],
  ["Turkey", 0.07, 0.2, 9, 10],
  ["Israel", 0.06, 0.17, 11, 8],
  ["Thailand", 0.08, 0.07, 8, 9],
  ["Vietnam", 0.09, 0.1, 7, 10],
  ["Indonesia", 0.1, 0.11, 8, 12],
  ["Philippines", 0.08, 0.12, 9, 11],
  ["Malaysia", 0.06, 0.08, 7, 8],
];

const glossary = [
  ["AOV", "Average order value is revenue divided by orders. It ignores how many units sat inside each order."],
  ["MER", "Marketing efficiency ratio is total revenue divided by total marketing spend, not only the ad account."],
  ["ROAS", "Return on ad spend is attributed revenue divided by the ad cost of that same effort."],
  ["CAC", "Customer acquisition cost is sales and marketing cost divided by new customers gained."],
  ["Contribution", "Contribution is price minus variable cost. Ads and salaries sit above it."],
  ["Landed cost", "Landed cost is product plus freight, duty, brokerage, and the fees that arrive with the unit."],
  ["De minimis", "A de minimis threshold is the value under which a customs lane may skip duty. It is not a promise."],
  ["MOQ", "Minimum order quantity is the smallest lot a supplier will run. Dropship lanes often hide it in the unit price."],
  ["Lead time", "Lead time here is example days from paid order to carrier scan, not factory calendar time."],
  ["MAP", "Minimum advertised price is a floor a brand asks resellers not to undercut in public."],
  ["SKU", "A stock keeping unit is one sellable variant: size, color, and pack count included."],
  ["ASIN", "An ASIN is Amazon’s identifier. It is not a universal barcode."],
  ["GTIN", "A GTIN is the barcode family that includes UPC and EAN."],
  ["HS code", "A harmonized system code classifies goods for duty. The digits are a legal category, not a vibe."],
  ["Incoterms", "Incoterms split who pays freight and risk. The three-letter code is the contract, not the carrier."],
  ["3PL", "A third-party logistics firm stores or ships for you. In this demo nobody does either."],
  ["Pick face", "The pick face is the shelf a packer reaches first. Dropship lanes rarely show it to you."],
  ["DIM weight", "Dimensional weight bills the space a box occupies when that exceeds the scale weight."],
  ["Chargeback", "A chargeback is the buyer’s bank reversing a card payment. The fee is separate from the refund."],
  ["Auth rate", "Authorization rate is the share of card attempts the bank approves."],
  ["CVR", "Conversion rate is orders divided by sessions, or by clicks, and you have to say which."],
  ["CTR", "Click-through rate is clicks divided by impressions."],
  ["CPM", "Cost per mille is the price of one thousand impressions."],
  ["CPC", "Cost per click is ad spend divided by clicks."],
  ["CPA", "Cost per acquisition is spend divided by the purchases you counted."],
  ["LTV", "Lifetime value is the margin you expect from a customer over the relationship, not the first receipt."],
  ["Cohort", "A cohort is a set of customers who started together, usually in the same week."],
  ["Attach rate", "Attach rate is how often a second item rides along with the first."],
  ["Bundle", "A bundle sells more than one SKU at one offer price."],
  ["BOGO", "Buy one get one shifts the paid quantity, not the unit cost."],
  ["Charm price", "A charm price ends in 9s. It does not change landed cost."],
  ["Refund rate", "Refund rate is refunded orders divided by orders, in a window you name."],
  ["Return reserve", "A reserve holds back cash in case those refunds show up later."],
  ["Safety stock", "Safety stock is units kept for demand you did not forecast. This demo holds none."],
  ["Reorder point", "The reorder point is the on-hand level that triggers another buy. Dropship skips the pallet."],
  ["Weeks of cover", "Weeks of cover is inventory divided by weekly demand."],
  ["Sell-through", "Sell-through is units sold divided by units you made available."],
  ["GMV", "Gross merchandise value is the shopper total before your fees and refunds."],
  ["Net revenue", "Net revenue is GMV minus discounts, tax you do not keep, and refunds."],
  ["Take rate", "Take rate is the platform’s share of GMV."],
  ["Hold", "A payout hold is cash the processor has not released yet."],
  ["Rolling reserve", "A rolling reserve keeps a slice of each payout for a set number of days."],
  ["KYC", "Know your customer is the identity check a processor runs before you get paid."],
  ["SKU rationalization", "Rationalization is cutting variants that do not earn their keep."],
  ["Cannibalization", "Cannibalization is a new SKU stealing orders from one you already sell."],
  ["Halo effect", "A halo is demand a hero product creates for the rest of the line. Not the charge puck."],
  ["Creative fatigue", "Fatigue is the CTR drop after the same ad has been seen too often."],
  ["Frequency", "Frequency is the average number of times one person saw the ad."],
  ["Prospecting", "Prospecting spends to reach people who are not yet customers."],
  ["Retargeting", "Retargeting spends to reach people who already visited or bought."],
  ["Lookalike", "A lookalike audience is people who resemble a seed list, according to the ad platform."],
  ["Seed list", "The seed is the customer file you hand the platform. This demo has none."],
  ["UTM", "UTM tags are the query parameters that say which campaign sent the click."],
  ["Attribution window", "The window is how long after a click you still count the order."],
  ["Incrementality", "Incrementality asks what would have sold without the ad."],
  ["Holdout", "A holdout group does not see the campaign, so you can compare."],
  ["MER bridge", "A bridge walks from MER down through discounts, fees, and freight to cash."],
  ["Cash conversion", "Cash conversion is how fast a paid order becomes spendable cash."],
  ["Payback", "Payback is the time until contribution covers CAC."],
];

const items = [];
const seen = new Set();
function add(group, title, blurb, kind, params) {
  const sig = `${kind}:${JSON.stringify(params)}`;
  if (seen.has(sig) || seen.has(title)) return;
  seen.add(sig);
  seen.add(title);
  items.push({ n: 69 + items.length + 1, group, title, blurb, kind, params });
}

countries.forEach(([country, duty, vat, ship, days]) => {
  add("Country lanes", `${country} landed example`, `Example duty, VAT, and a flat ship figure for ${country}. Not a customs ruling.`, "landed", { country, duty, vat, ship, days });
});

for (const size of [1, 2, 3]) {
  combos(fees, size).forEach((stack) => {
    const name = stack.map((fee) => fee[0]).join(" + ");
    add("Fee stacks", `Stack: ${name}`, `Adds only these example fees, each with its own rule. No payment is sent.`, "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  });
}

const chapters = [
  [61, "knit shirts", 0.14],
  [62, "woven shirts", 0.12],
  [63, "home textiles", 0.09],
  [64, "footwear", 0.11],
  [65, "headwear", 0.08],
  [42, "leather goods", 0.07],
  [85, "small electronics", 0.03],
  [94, "lamps", 0.05],
  [39, "plastic housewares", 0.06],
  [95, "toys", 0.04],
];
chapters.forEach(([chapter, name, base]) => {
  for (let heading = 1; heading <= 12; heading += 1) {
    const duty = Number((base + heading * 0.004).toFixed(4));
    const code = `${chapter}${String(heading).padStart(2, "0")}.10`;
    add("HS examples", `HS ${code} ${name}`, `Example duty rate for heading ${code}. Not a classification opinion.`, "hs", { code, name, duty });
  }
});

glossary.forEach(([term, def]) => {
  add("Glossary", `Term: ${term}`, def, "glossary", { term, def });
});

const hues = [70, 90, 120, 160, 190, 210, 260, 300, 330, 20, 45, 55];
hues.forEach((hue, index) => {
  add("Palettes", `Palette ${hue}`, `Sets ink, paper, and accent for this visit. Reload restores the floor.`, "theme", {
    name: `Hue ${hue}`,
    ink: `hsl(${hue} 20% 7%)`,
    paper: `hsl(${hue} 30% 92%)`,
    lime: `hsl(${(hue + 40) % 360} 90% 60%)`,
    index,
  });
});

const locales = [
  ["en-US", "USD"], ["en-GB", "GBP"], ["en-AU", "AUD"], ["en-CA", "CAD"], ["fr-FR", "EUR"],
  ["de-DE", "EUR"], ["es-ES", "EUR"], ["it-IT", "EUR"], ["nl-NL", "EUR"], ["pt-PT", "EUR"],
  ["sv-SE", "SEK"], ["da-DK", "DKK"], ["nb-NO", "NOK"], ["pl-PL", "PLN"], ["ja-JP", "JPY"],
  ["ko-KR", "KRW"], ["zh-Hans-CN", "CNY"], ["pt-BR", "BRL"], ["es-MX", "MXN"], ["ar-AE", "AED"],
];
locales.forEach(([locale, currency]) => {
  add("Locales", `Format ${locale}`, `Formats 48.50 and a date with ${locale}. Does not translate the whole site.`, "locale", { locale, currency });
});

[
  ["underline", "thicker underlines"],
  ["focus", "thicker focus rings"],
  ["tracking", "looser letter spacing"],
  ["leading", "looser line height"],
  ["targets", "taller hit targets"],
  ["contrast", "stronger text"],
  ["grainoff", "no grain"],
  ["ticker", "hidden ticker"],
  ["motion", "stopped motion"],
  ["readable", "serif body"],
  ["mono", "mono body"],
  ["single", "one column"],
  ["calm", "quiet hero"],
  ["buttons", "outlined buttons"],
  ["spacing", "roomier sections"],
  ["invert", "inverted product art"],
].forEach(([key, label]) => {
  add("Accessibility", `Toggle: ${label}`, `Persists in this browser and changes the floor’s CSS.`, "a11y", { key, label });
});

const cities = [
  ["Honolulu", "Pacific/Honolulu", "14:00"],
  ["Los Angeles", "America/Los_Angeles", "15:00"],
  ["Denver", "America/Denver", "15:00"],
  ["Chicago", "America/Chicago", "16:00"],
  ["New York", "America/New_York", "17:00"],
  ["Toronto", "America/Toronto", "16:00"],
  ["Mexico City", "America/Mexico_City", "15:00"],
  ["São Paulo", "America/Sao_Paulo", "16:00"],
  ["London", "Europe/London", "16:00"],
  ["Paris", "Europe/Paris", "16:00"],
  ["Berlin", "Europe/Berlin", "16:00"],
  ["Johannesburg", "Africa/Johannesburg", "15:00"],
  ["Dubai", "Asia/Dubai", "14:00"],
  ["Mumbai", "Asia/Kolkata", "13:00"],
  ["Singapore", "Asia/Singapore", "12:00"],
  ["Tokyo", "Asia/Tokyo", "12:00"],
  ["Sydney", "Australia/Sydney", "13:00"],
  ["Auckland", "Pacific/Auckland", "14:00"],
];
cities.forEach(([city, tz, cutoff]) => {
  add("Cutoffs", `${city} cutoff`, `Shows the clock in ${city} against an example same-day cutoff.`, "cutoff", { city, tz, cutoff });
});

for (let week = 1; week <= 52; week += 1) {
  const focus = ["lights", "carry", "desk", "train", "wear", "power"][week % 6];
  add("Week notes", `Week ${week} ${focus} note`, `A one-line example scout note for week ${week}. Not a forecast.`, "week", {
    week,
    text: `Example week ${week}: watch ${focus} only if margin stays above ${40 + (week % 17)}%.`,
  });
}

const carriers = [
  ["Postal light", 166, 20, 15, 8],
  ["Postal cubic", 166, 30, 20, 10],
  ["Integrator A", 139, 25, 18, 12],
  ["Integrator B", 139, 40, 30, 20],
  ["Freight air", 166, 50, 40, 30],
  ["Freight road", 194, 60, 40, 40],
  ["Envelope", 166, 32, 24, 2],
  ["Mailer", 166, 35, 25, 6],
  ["Shoe box", 139, 35, 22, 14],
  ["Lamp carton", 139, 40, 40, 20],
];
carriers.forEach(([carrier, divisor, l, w, h]) => {
  add("Dim weight", `${carrier} dim weight`, `Bills the greater of scale weight and volume using divisor ${divisor}.`, "dim", { carrier, divisor, l, w, h, kg: 0.5 });
});

[
  [2, 2, 0], [3, 2, 0], [3, 3, 5], [4, 3, 0], [5, 4, 4], [6, 5, 6], [10, 8, 10],
].forEach(([qty, payQty, discount]) => {
  add("Bundles", `Bundle ${qty} pay ${payQty}`, `Example bundle math. Discount is a flat example dollar amount.`, "bundle", { qty, payQty, discount, price: 20 });
});

["roas", "cpc", "cpa", "mer", "contrib", "be"].forEach((id) => {
  const titles = {
    roas: "Break-even ROAS",
    cpc: "Max CPC at 2%",
    cpa: "Max CPA",
    mer: "Example MER",
    contrib: "Contribution dollars",
    be: "Orders to clear $100",
  };
  add("KPI math", titles[id], "Uses the example price and cost you type. Not your ad account.", "kpi", { id, price: 40, cost: 18 });
});

[
  ["North pier", 9, 4.6, 1, 1.2, "coast"],
  ["Inland loft", 14, 4.2, 10, 2.1, "inland"],
  ["Harbor desk", 11, 4.8, 2, 0.8, "port"],
  ["Night bench", 18, 3.9, 25, 3.4, "city"],
  ["Plain works", 21, 4.4, 50, 1.5, "plain"],
].forEach(([name, lead, rating, moq, defect, region]) => {
  const score = Math.round(rating * 20 - lead - defect * 3 - Math.log10(moq + 1) * 4);
  add("Suppliers", `Supplier ${name}`, "Example score from lead, rating, MOQ, and defect. Nobody was contacted.", "supplier", { name, lead, rating, moq, defect, region, score });
});

[
  ["US west", 0.5, 8], ["US east", 0.5, 9], ["EU core", 0.8, 11], ["UK island", 0.6, 12], ["Gulf", 1, 10],
].forEach(([lane, kg, rate]) => {
  add("Freight cells", `${lane} at ${kg} kg`, "Example per-kilo rate for one weight cell. Not a quote.", "freight", { lane, kg, rate });
});

[
  ["Name the niche in one sentence", "niche"],
  ["Write the margin you will not break", "margin-rule"],
  ["Pick a supplier lane under 14 days", "lane"],
  ["Draft the listing and leave it queued", "queue"],
  ["Set the kill rule for a cooling trend", "kill"],
  ["Read the example receipt once", "receipt"],
].forEach(([label, id]) => {
  add("Checklist", `Check: ${label}`, "Saved only in this browser.", "check", { id, label });
});

[
  ["Meta", "CTR", "1.1%"],
  ["Meta", "CPM", "$12"],
  ["Search", "CPC", "$0.80"],
  ["Search", "CVR", "3.2%"],
  ["Email", "open", "32%"],
  ["Email", "click", "2.4%"],
].forEach(([channel, metric, value]) => {
  add("Benchmarks", `${channel} ${metric}`, "A labeled example benchmark, not your account.", "bench", { channel, metric, value });
});

["title", "desc", "h1", "canonical", "lang", "viewport"].forEach((id) => {
  add("SEO checks", `Check ${id}`, "Reads this page’s tags. Changes nothing on a server.", "seo", { id });
});

["storage", "share", "clipboard", "sw", "online", "motion", "contrast", "hover", "lang", "tz", "cores", "touch"].forEach((id) => {
  add("Device checks", `Detect ${id}`, "Reports one browser capability.", "detect", { id });
});

[
  ["/#floor", "Open the floor"],
  ["/?nothing#floor", "Floor without a query"],
  ["/tools.html", "Stay on tools"],
].forEach(([href, label]) => {
  add("Deep links", label, "A working link into the demo.", "link", { href, label });
});

[
  ["#14160c", "#d6ff3f"],
  ["#f4f5ef", "#14160c"],
  ["#f4f5ef", "#d6ff3f"],
  ["#07080c", "#f4f5ef"],
  ["#3d5a00", "#f4f5ef"],
  ["#ffffff", "#767676"],
].forEach(([fg, bg]) => {
  add("Contrast", `Contrast ${fg} on ${bg}`, "Computes the contrast ratio for this pair.", "contrast", { fg, bg });
});

[
  ["EXW", "making the goods available", "everything after the door"],
  ["FCA", "delivery to the carrier", "main carriage"],
  ["CPT", "carriage to the named place", "insurance if they want it"],
  ["CIP", "carriage and insurance", "import formalities"],
  ["DAP", "delivery at place, not unloaded", "unloading and import"],
  ["DPU", "unloading at place", "import formalities"],
  ["DDP", "delivery duty paid", "almost nothing"],
  ["FOB", "loading the ship", "ocean freight and beyond"],
  ["CFR", "ocean freight", "insurance and import"],
  ["CIF", "ocean freight and insurance", "import"],
].forEach(([code, seller, buyer]) => {
  add("Incoterms", `Incoterm ${code}`, "Who pays what, in one example sentence.", "incoterm", { code, seller, buyer });
});

[
  ["Card lane A", 0.029, 0.3],
  ["Card lane B", 0.034, 0.2],
  ["Wallet lane", 0.025, 0.1],
  ["Bank redirect", 0.015, 0.25],
  ["Invoice lane", 0.01, 0],
].forEach(([name, pct, fixed]) => {
  add("Processors", `${name} example fee`, "Percent plus fixed on an example price. No charge is made.", "processor", { name, pct, fixed });
});

[
  ["USD", 1], ["EUR", 0.92], ["GBP", 0.78], ["CAD", 1.36], ["AUD", 1.52], ["JPY", 149], ["MXN", 17.1], ["BRL", 5.05],
].forEach(([code, rate]) => {
  add("FX examples", `USD to ${code}`, "Multiplies by a labeled example rate.", "fx", { code, rate, price: 40 });
});

[
  { trend: 2, margin: 1, name: "trend heavy" },
  { trend: 1, margin: 2, name: "margin heavy" },
  { trend: 1, margin: 1, name: "even" },
  { trend: 3, margin: 1, name: "signal only" },
].forEach((weights) => {
  add("Rank profiles", `Rank ${weights.name}`, "Re-ranks the eight example products with these weights.", "quiz", weights);
});

[
  ["outline", "List headings"],
  ["words", "Count words"],
  ["json", "Show bag JSON"],
  ["csv", "Show bag CSV"],
].forEach(([id, label]) => {
  add("Page utilities", label, "Reads this page or the local example bag.", "utility", { id, label });
});

[
  ["January", "Example: quiet month, keep the margin floor high."],
  ["February", "Example: small gifts, watch return rate."],
  ["July", "Example: travel bottles, long lanes."],
  ["November", "Example: do not learn a new supplier this week."],
].forEach(([month, note]) => {
  add("Season notes", `${month} note`, note, "season", { month, note });
});

const buffers = [
  ["Label print", "flat", 0.08],
  ["Carton tape", "flat", 0.05],
  ["Pallet wrap", "perKg", 0.4],
  ["Appointment", "flat", 2.5],
  ["Residential", "flat", 1.2],
  ["Saturday", "flat", 3],
  ["Remote area", "perKg", 1.8],
  ["Oversize", "flat", 6],
  ["Address fix", "flat", 0.9],
  ["Relabel", "flat", 0.7],
  ["Photo reshoot", "flat", 0.25],
  ["Translation line", "flat", 0.18],
];
for (const size of [2, 3]) {
  combos(buffers, size).forEach((stack) => {
    const name = stack.map((fee) => fee[0]).join(" + ");
    add("Lane buffers", `Buffer: ${name}`, "Example accessorials with their own flat or per-kilo rules.", "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  });
}

const needed = through - 69;
if (items.length < needed) {
  const extraFees = fees.slice(0, 12);
  for (const stack of combos(extraFees, 4)) {
    if (items.length >= needed) break;
    const name = stack.map((fee) => fee[0]).join(" + ");
    add("Four-fee stacks", `Four: ${name}`, "Four example fees with different rules, summed on a price you type.", "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  }
  for (const stack of combos(extraFees.slice(0, 10), 5)) {
    if (items.length >= needed) break;
    const name = stack.map((fee) => fee[0]).join(" + ");
    add("Five-fee stacks", `Five: ${name}`, "Five example fees with different rules, summed on a price you type.", "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  }
  for (const stack of combos(buffers, 4)) {
    if (items.length >= needed) break;
    const name = stack.map((fee) => fee[0]).join(" + ");
    add("Quad buffers", `Quad: ${name}`, "Four lane accessorials, each flat or per kilo, summed on an example price.", "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  }
  for (const stack of combos(buffers, 1)) {
    if (items.length >= needed) break;
    const name = stack[0][0];
    add("Single buffers", `Only ${name}`, "One accessorial on its own, so the example total is just that rule.", "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  }
  const six = combos(fees.slice(0, 8), 6);
  for (const stack of six) {
    if (items.length >= needed) break;
    const name = stack.map((fee) => fee[0]).join(" + ");
    add("Six-fee stacks", `Six: ${name}`, "Six different example fee rules summed together. Still not a charge.", "fee", {
      fees: stack.map(([feeName, mode, value]) => ({ name: feeName, mode, value })),
    });
  }
}

const selected = items.slice(0, Math.max(0, through - 69));
if (selected.length !== through - 69) {
  console.error(`Wanted ${through - 69} items, built ${items.length}, selected ${selected.length}`);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
for (const file of fs.readdirSync(outDir)) {
  if (file.startsWith("batch-") || file === "catalog.js" || file === "loaders.js") fs.unlinkSync(path.join(outDir, file));
}

const batches = new Map();
selected.forEach((item) => {
  const batch = String(Math.floor((item.n - 70) / batchSize) + 1).padStart(3, "0");
  item.batch = batch;
  if (!batches.has(batch)) batches.set(batch, []);
  batches.get(batch).push(item);
});

const catalog = selected.map(({ n, group, title, batch }) => ({ n, group, title, batch }));
fs.writeFileSync(path.join(outDir, "catalog.js"), `export const catalog = ${JSON.stringify(catalog)};\n`);

const loaderLines = ["export const loaders = {"];
for (const [batch, rows] of batches) {
  const body = rows.map(({ n, group, title, blurb, kind, params }) => ({ n, group, title, blurb, kind, params }));
  fs.writeFileSync(path.join(outDir, `batch-${batch}.js`), `export const addons = ${JSON.stringify(body)};\n`);
  loaderLines.push(`  "${batch}": () => import("./batch-${batch}.js"),`);
}
loaderLines.push("};\n");
fs.writeFileSync(path.join(outDir, "loaders.js"), loaderLines.join("\n"));

const upgradesPath = path.join(root, "UPGRADES.md");
const current = fs.readFileSync(upgradesPath, "utf8");
const marker = "\n<!-- generated add-ons -->\n";
const head = current.includes(marker) ? current.slice(0, current.indexOf(marker)) : current.replace(/\s*$/, "\n");
const lines = selected.map((item) => `${item.n}. ${item.title} — ${item.blurb}`);
fs.writeFileSync(upgradesPath, `${head}${marker}${lines.join("\n")}\n`);

const sigs = new Set(selected.map((item) => `${item.kind}:${JSON.stringify(item.params)}`));
const titles = new Set(selected.map((item) => item.title));
if (sigs.size !== selected.length || titles.size !== selected.length) {
  console.error("Duplicate add-on slipped through");
  process.exit(1);
}
console.log(`Wrote ${selected.length} add-ons in ${batches.size} batches, through #${selected.at(-1)?.n ?? 69}`);
