// Shared navigation and scroll reveals
const $ = (selector, scope = document) => scope.querySelector(selector);
const all = (selector, scope = document) => [
  ...scope.querySelectorAll(selector),
];
const menuButton = $(".toggle");
function setMenu(open) {
  document.querySelector("header").classList.toggle("expanded", open);
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  if (open) document.querySelector("#menu a").focus({ preventScroll: true });
}
menuButton.addEventListener("click", () =>
  setMenu(menuButton.getAttribute("aria-expanded") !== "true"),
);
document.addEventListener("click", (e) => {
  if (!e.target.closest("header") || e.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (
    e.key === "Escape" &&
    menuButton.getAttribute("aria-expanded") === "true"
  ) {
    setMenu(false);
    menuButton.focus();
  }
});
$("header").addEventListener("focusout", (event) => {
  if (event.relatedTarget && !$("header").contains(event.relatedTarget))
    setMenu(false);
});
matchMedia("(max-width: 900px)").addEventListener("change", () =>
  setMenu(false),
);
if (
  "IntersectionObserver" in window &&
  !matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.remove("waiting");
          observer.unobserve(entry.target);
        }
    },
    { rootMargin: "0px 0px 40px 0px" },
  );
  all(".reveal").forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight)
      el.classList.add("waiting");
    observer.observe(el);
  });
}

// Slide controls are manual so the picture stays put while someone reads.
function arrows(root, move) {
  $("[data-prev]", root).addEventListener("click", () => move(-1));
  $("[data-next]", root).addEventListener("click", () => move(1));
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  });
  let start;
  root.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches[0];
    },
    { passive: true },
  );
  root.addEventListener(
    "touchend",
    (e) => {
      if (!start) return;
      const dx = start.clientX - e.changedTouches[0].clientX,
        dy = start.clientY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 65 && Math.abs(dx) > 2 * Math.abs(dy))
        move(Math.sign(dx));
      start = null;
    },
    { passive: true },
  );
}
const hero = $(".hero");
if (hero) {
  let current = 0;
  const slides = all(".slide"),
    caption = $(".featured");
  arrows(hero, (direction) => {
    current = (current + slides.length + direction) % slides.length;
    slides.forEach((el, i) => {
      el.classList.toggle("active", i === current);
      el.setAttribute("aria-hidden", String(i !== current));
    });
    const { href, name, city } = slides[current].dataset;
    caption.href = href;
    $("strong", caption).textContent = name;
    $("small", caption).textContent = city + ", Karnataka";
    $(".meter span").textContent = "0" + (current + 1);
    $(".meter i").style.setProperty("--index", current);
  });
}

// The project cards contain the gallery data, so the portfolio also reads without JS.
const dialog = $("dialog");
if (dialog) {
  const cards = all(".project");
  let visible = cards,
    current,
    opener;
  all("[data-filter]").forEach((button) =>
    button.addEventListener("click", () => {
      all("[data-filter]").forEach((el) =>
        el.setAttribute("aria-pressed", String(button === el)),
      );
      visible = cards.filter(
        (card) =>
          button.dataset.filter === "All" ||
          button.dataset.filter === card.dataset.type,
      );
      cards.forEach((card) => {
        card.hidden = !visible.includes(card);
        card.classList.remove("waiting");
      });
      $(".filters [role=status]").textContent =
        String(visible.length).padStart(2, "0") +
        (visible.length === 1 ? " project" : " projects");
    }),
  );
  function show(card) {
    current = visible.indexOf(card);
    if (current < 0) return;
    const img = $("img", card).cloneNode();
    img.loading = "eager";
    img.sizes = "94vw";
    $(".photo", dialog).replaceChildren(img);
    $("#project-name").textContent = $("h3", card).textContent;
    $(".caption small").textContent = $(".open-project p", card).textContent;
    $(".description", dialog).replaceChildren(
      $(".story", card).cloneNode(true),
    );
    $(".pager", dialog).hidden = visible.length === 1;
    history.replaceState(null, "", "#" + card.id);
    if (!dialog.open) {
      opener = $("a", card);
      dialog.showModal();
    }
    dialog.scrollTop = 0;
  }
  cards.forEach((card) =>
    $("a", card).addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      show(card);
    }),
  );
  $(".close", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    history.replaceState(null, "", location.pathname + location.search);
    opener?.focus({ preventScroll: true });
  });
  arrows(dialog, (dir) =>
    show(visible[(current + dir + visible.length) % visible.length]),
  );
  const selected = cards.find((card) => location.hash === "#" + card.id);
  if (selected) show(selected);
}

// Send the enquiry to our own Cloudflare Pages Function. Keep the draft on failure.
const form = $("form");
if (form) {
  const service = new URLSearchParams(location.search).get("service");
  const select = $("select", form);
  if ([...select.options].some((o) => o.value === service))
    select.value = service;
  const status = $("#status");
  let id = crypto.randomUUID();
  form.addEventListener("input", () => {
    id = crypto.randomUUID();
    status.textContent = "";
  });
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const button = $("[type=submit]", form);
    if (button.disabled) return;
    const values = new URLSearchParams(new FormData(form));
    values.set("id", id);
    const oldId = id;
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "Sending…";
    status.classList.remove("error");
    try {
      const result = await fetch(form.action, {
        method: "POST",
        body: values,
        signal: AbortSignal.timeout(15000),
      });
      const data = await result.json();
      if (!result.ok || result.status !== 201 || !data.message)
        throw new Error(data.message || "");
      if (oldId === id) form.reset();
      id = crypto.randomUUID();
      status.textContent = data.message;
    } catch (error) {
      status.classList.add("error");
      status.textContent =
        error.constructor === Error && error.message
          ? error.message
          : "Unable to confirm delivery. Check your connection and retry, or email the studio.";
    } finally {
      form.removeAttribute("aria-busy");
      button.disabled = false;
      status.focus();
    }
  });
}
