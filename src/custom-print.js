const EMAIL = "ktbug2024@gmail.com";
const SMS = "+19714477008";

const form = document.querySelector("#print-form");
const status = document.querySelector("#print-status");
const preview = document.querySelector("#print-preview");
const copyButton = document.querySelector("#print-copy");
const textLink = document.querySelector("#print-text");

const sizeLabels = {
  small: "Small, under 5 cm",
  medium: "Medium, 5–15 cm",
  large: "Large, 15–25 cm",
  unsure: "Not sure",
};
const finishLabels = {
  none: "No preference",
  matte: "Matte",
  glossy: "Glossy",
  flexible: "Flexible",
  other: "Other",
};
const purposeLabels = {
  gift: "Gift",
  decor: "Decor",
  replacement: "Replacement part",
  cosplay: "Cosplay",
  figure: "Figure",
  other: "Other",
};
const budgetLabels = {
  "under-15": "Under $15",
  "15-30": "$15–30",
  "30-60": "$30–60",
  "60-plus": "$60+",
};

function value(name) {
  return String(new FormData(form).get(name) || "").trim();
}

function line(label, text) {
  return `${label}:\n${text || "Not given"}`;
}

function message() {
  const data = new FormData(form);
  const size = sizeLabels[String(data.get("size") || "")] || "Not given";
  const dimensions = value("dimensions");
  const sizeText = dimensions ? `${size}\nExact dimensions: ${dimensions}` : size;
  const finish = finishLabels[String(data.get("finish") || "")] || "Not given";
  const purpose = purposeLabels[String(data.get("purpose") || "")] || "Not given";
  const budget = budgetLabels[value("budget")] || "Not given";
  return [
    "Custom 3D print request",
    "",
    line("What to print", value("description")),
    "",
    line("Reference link or idea", value("reference")),
    "",
    line("Size", sizeText),
    "",
    line("Color(s)", value("colors")),
    "",
    line("Finish or material", finish),
    "",
    line("Quantity", value("quantity")),
    "",
    line("Purpose", purpose),
    "",
    line("Personalization", value("personalization")),
    "",
    line("Needed by", value("needed")),
    "",
    line("Budget", budget),
    "",
    line("Name", value("name")),
    "",
    line("Email", value("email")),
    "",
    line("Phone", value("phone")),
    "",
    line("Shipping ZIP", value("zip")),
    "",
    line("Anything else", value("notes")),
  ].join("\n");
}

function validUrl(raw) {
  if (!raw) return true;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function fail(field, text) {
  status.textContent = text;
  field?.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const description = value("description");
  const name = value("name");
  const email = value("email");
  const reference = value("reference");
  const quantity = Number(value("quantity"));
  const zip = value("zip");
  if (!description) {
    fail(form.querySelector("#print-description"), "Describe what you want printed.");
    return;
  }
  if (!form.querySelector('input[name="size"]:checked')) {
    fail(form.querySelector('input[name="size"]'), "Choose a size, or Not sure.");
    return;
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    fail(form.querySelector("#print-quantity"), "Enter a quantity from 1 to 99.");
    return;
  }
  if (!form.querySelector('input[name="purpose"]:checked')) {
    fail(form.querySelector('input[name="purpose"]'), "Choose what the print is for, or Other.");
    return;
  }
  if (reference && !validUrl(reference)) {
    fail(form.querySelector("#print-reference"), "The reference needs to be a full http or https link, or leave it blank.");
    return;
  }
  if (!name) {
    fail(form.querySelector("#print-name"), "Enter your name.");
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail(form.querySelector("#print-email"), "Enter an email address.");
    return;
  }
  if (zip && !/^\d{5}(-\d{4})?$/.test(zip)) {
    fail(form.querySelector("#print-zip"), "Enter a 5-digit ZIP code, or leave it blank.");
    return;
  }
  const body = message();
  preview.hidden = false;
  preview.textContent = body;
  textLink.href = `sms:${SMS}?body=${encodeURIComponent(body)}`;
  status.textContent = "Your email app should open with this request. If it does not, copy the answers or send a text.";
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Custom 3D print request")}&body=${encodeURIComponent(body)}`;
});

copyButton.addEventListener("click", async () => {
  const body = preview.hidden ? message() : preview.textContent;
  try {
    await navigator.clipboard.writeText(body);
    status.textContent = "Answers copied.";
  } catch {
    preview.hidden = false;
    preview.textContent = body;
    status.textContent = "Select the answers below and copy them.";
  }
});
