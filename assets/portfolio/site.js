(() => {
  const block = document.querySelector("#du-an"),
    filters = Array.from(block.querySelectorAll("[data-filter]")),
    cards = Array.from(block.querySelectorAll("[data-skills]")),
    more = document.querySelector("#xem-them"),
    feedback = document.querySelector("#activity"),
    dialog = document.querySelector("#thong-tin"),
    content = dialog.querySelector(".modal-body");
  const max = 7;
  let active = "all",
    expanded = false;
  function render() {
    const items = cards.filter((c) => active === "all" || c.dataset.skills.split(" ").includes(active));
    block.classList.toggle("filtered", active !== "all");
    const focusKey = { off: "yola", web: "clc", seo: "asoft" }[active];
    if (focusKey) items.sort((a, b) => Number(b.id === "pr-" + focusKey) - Number(a.id === "pr-" + focusKey));
    const grid = block.querySelector(".catalog");
    (focusKey ? items : cards).forEach((c) => grid.appendChild(c));
    const take = active === "all" && !expanded ? max : items.length;
    cards.forEach((c) => (c.hidden = true));
    items.slice(0, take).forEach((c) => (c.hidden = false));
    filters.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.filter === active)));
    more.hidden = active !== "all" || items.length <= max;
    more.setAttribute("aria-expanded", String(expanded));
    feedback.textContent =
      "Đang hiển thị " + Math.min(take, items.length) + " trong " + items.length + " dự án.";
  }
  filters.forEach((x) =>
    x.addEventListener("click", () => {
      active = x.dataset.filter;
      expanded = false;
      render();
    }),
  );
  more.addEventListener("click", () => {
    expanded = !expanded;
    render();
    if (!expanded) {
      filters[0].focus({ preventScroll: true });
      block.scrollIntoView({ block: "start" });
    } else {
      const c = cards[max];
      c.querySelector("button").focus({ preventScroll: true });
      c.scrollIntoView({ block: "start" });
    }
  });
  function openCard(key) {
    const tpl = document.getElementById("tpl-" + key);
    content.replaceChildren(tpl.content.cloneNode(true));
    const img = document.getElementById("pr-" + key).querySelector(".stamp");
    const stamp = img.cloneNode(true);
    const logo = stamp.querySelector("img");
    if (logo) logo.loading = "eager";
    content.prepend(stamp);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  block
    .querySelectorAll("[data-open]")
    .forEach((b) => b.addEventListener("click", () => openCard(b.dataset.open)));
  dialog.querySelector(".modal-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      let r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    }
  });
  const menu = document.querySelector(".menu-toggle");
  const nav = menu.closest("nav");
  const isOpen = () => menu.getAttribute("aria-expanded") === "true";
  const closeMenu = () => menu.setAttribute("aria-expanded", "false");
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(!isOpen())));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) closeMenu();
  });
  nav.addEventListener("focusout", (e) => {
    if (!nav.contains(e.relatedTarget)) closeMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) {
      closeMenu();
      menu.focus();
    }
  });
  window.matchMedia("(max-width:810px)").addEventListener("change", closeMenu);
  document.documentElement.classList.add("ready");
  render();
})();
