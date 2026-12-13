const EMAIL = "ktbug2024@gmail.com";
const SMS = "+19714477008";

const form = document.querySelector("#service-form");
const status = document.querySelector("#service-status");
const preview = document.querySelector("#service-preview");
const copyButton = document.querySelector("#service-copy");
const textLink = document.querySelector("#service-text");

const serviceLabels = {
  website: "Website",
  app: "App",
  software: "Software",
  book: "Book",
  beats: "Beats / Music samples",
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

function validUrl(raw) {
  if (!raw) return true;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function message() {
  const service = serviceLabels[value("service")] || "Not given";
  const budget = budgetLabels[value("budget")] || "Not given";
  return [
    "Custom service request",
    "",
    line("Name", value("name")),
    "",
    line("Email", value("email")),
    "",
    line("Phone", value("phone")),
    "",
    line("Service", service),
    "",
    line("Project", value("description")),
    "",
    line("Budget", budget),
    "",
    line("Deadline", value("deadline")),
    "",
    line("Links or reference", value("reference")),
  ].join("\n");
}

function fail(field, text) {
  status.textContent = text;
  field?.focus();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = value("name");
  const email = value("email");
  const phone = value("phone");
  const service = value("service");
  const description = value("description");
  const reference = value("reference");
  if (!name) {
    fail(form.querySelector("#service-name"), "Enter your name.");
    return;
  }
  if (!email && !phone) {
    fail(form.querySelector("#service-email"), "Enter an email or a phone number.");
    return;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fail(form.querySelector("#service-email"), "Enter an email address, or leave it blank and use a phone number.");
    return;
  }
  if (phone && phone.replace(/\D/g, "").length < 7) {
    fail(form.querySelector("#service-phone"), "Enter a phone number, or leave it blank and use an email.");
    return;
  }
  if (!service) {
    fail(form.querySelector("#service-type"), "Choose a service.");
    return;
  }
  if (!description) {
    fail(form.querySelector("#service-description"), "Describe the project.");
    return;
  }
  if (reference && !validUrl(reference)) {
    fail(form.querySelector("#service-reference"), "The reference needs to be a full http or https link, or leave it blank.");
    return;
  }
  const body = message();
  preview.hidden = false;
  preview.textContent = body;
  textLink.href = `sms:${SMS}?body=${encodeURIComponent(body)}`;
  status.textContent = "Your email app should open with this request. If it does not, copy the answers or send a text.";
  location.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Custom service request")}&body=${encodeURIComponent(body)}`;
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
