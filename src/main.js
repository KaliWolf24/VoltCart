const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const storageKey = "voltcart-waitlist";

function readList() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function writeList(list) {
  localStorage.setItem(storageKey, JSON.stringify(list));
}

function noteFor(form) {
  const id = form.getAttribute("aria-describedby");
  if (id) {
    const node = document.getElementById(id);
    if (node) return node;
  }
  const sibling = form.nextElementSibling;
  if (sibling && sibling.classList.contains("form-note")) return sibling;
  return null;
}

function setNote(note, message, kind) {
  if (!note) return;
  note.textContent = message;
  note.classList.toggle("ok", kind === "ok");
  note.classList.toggle("bad", kind === "bad");
}

function bindForm(form) {
  const input = form.querySelector('input[type="email"]');
  const note = noteFor(form);
  const honeypot = form.querySelector(".hp");

  input.addEventListener("invalid", () => {
    setNote(note, "Use a full email address, like name@domain.com.", "bad");
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = input.value.trim().toLowerCase();

    if (!emailPattern.test(email)) {
      setNote(note, "Use a full email address, like name@domain.com.", "bad");
      input.focus();
      return;
    }

    if (honeypot && honeypot.value.trim()) {
      form.reset();
      setNote(note, "You're on the line. This preview keeps the address in the browser only.", "ok");
      return;
    }

    let list = [];
    try {
      list = readList();
    } catch {
      setNote(note, "This browser wouldn't open local storage. Nothing was sent to a server.", "bad");
      return;
    }

    if (list.includes(email)) {
      setNote(note, "That address is already on the line in this browser.", "ok");
      return;
    }

    list.push(email);
    try {
      writeList(list);
    } catch {
      setNote(note, "Couldn't save it here (storage is blocked). Nothing was sent to a server.", "bad");
      return;
    }

    form.reset();
    setNote(
      note,
      `You're on the line — spot ${list.length} in this browser. Nothing is sent to a server.`,
      "ok",
    );
  });
}

function closeMenu(toggle, panel) {
  toggle.setAttribute("aria-expanded", "false");
  panel.hidden = true;
}

function setupNav() {
  const toggle = document.querySelector(".nav-toggle");
  const panel = document.querySelector("#nav-panel");
  if (!toggle || !panel) return;

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    panel.hidden = open;
  });

  panel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu(toggle, panel));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu(toggle, panel);
  });

  const desktop = window.matchMedia("(min-width: 860px)");
  desktop.addEventListener("change", (event) => {
    if (event.matches) closeMenu(toggle, panel);
  });
}

function setupReveal() {
  const items = [...document.querySelectorAll(".reveal")];
  if (!items.length) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("in"));
    return;
  }

  document.documentElement.classList.add("js");
  const viewHeight = window.innerHeight || 800;
  items.forEach((item) => {
    if (item.getBoundingClientRect().top < viewHeight * 0.92) item.classList.add("in");
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16, rootMargin: "0px 0px -8% 0px" },
  );

  items.forEach((item) => {
    if (!item.classList.contains("in")) observer.observe(item);
  });

  window.setTimeout(() => {
    items.forEach((item) => item.classList.add("in"));
  }, 2400);
}

document.querySelectorAll("form.waitlist").forEach(bindForm);
setupNav();
setupReveal();
