(() => {
  const root = document.documentElement;
  const work = document.getElementById("du-an");
  const filters = [...work.querySelectorAll("[data-filter]")];
  const cards = [...work.querySelectorAll("[data-skills]")];
  const more = document.getElementById("xem-them");
  const feedback = document.getElementById("activity");
  const dialog = document.getElementById("thong-tin");
  const content = dialog.querySelector(".modal-body");
  const initial = 6;
  let active = "all",
    expanded = false;
  function showProjects() {
    const matches = cards.filter((c) => active === "all" || c.dataset.skills.split(" ").includes(active));
    work.dataset.view = active;
    const featured = { off: "yola", seo: "asoft", social: "kgs", web: "clc" }[active];
    const ordered = featured
      ? [...cards].sort((a, b) => Number(b.id === "pr-" + featured) - Number(a.id === "pr-" + featured))
      : cards;
    const catalog = work.querySelector(".catalog");
    if (catalog.firstElementChild !== ordered[0]) {
      ordered.forEach((card, i) => {
        if (catalog.children[i] !== card) catalog.insertBefore(card, catalog.children[i]);
      });
    }
    const visible = active === "all" && !expanded ? matches.slice(0, initial) : matches;
    cards.forEach((c) => {
      c.hidden = !visible.includes(c);
    });
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === active)));
    more.hidden = active !== "all" || cards.length <= initial;
    more.setAttribute("aria-expanded", String(expanded));
    more.querySelector("span").textContent = expanded
      ? "Thu gọn danh sách"
      : "Xem tất cả " + cards.length + " dự án";
    feedback.textContent = "Hiển thị " + visible.length + " trong " + matches.length + " dự án.";
  }
  filters.forEach((b) =>
    b.addEventListener("click", () => {
      active = b.dataset.filter;
      expanded = false;
      showProjects();
    }),
  );
  more.addEventListener("click", () => {
    expanded = !expanded;
    showProjects();
    if (expanded) {
      const next = cards[initial];
      next.querySelector("button").focus({ preventScroll: true });
      next.scrollIntoView({ block: "start" });
    } else {
      filters[0].focus({ preventScroll: true });
      work.scrollIntoView({ block: "start" });
    }
  });
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open]");
    if (!trigger) return;
    const template = document.getElementById("tpl-" + trigger.dataset.open);
    content.replaceChildren(template.content.cloneNode(true));
    content.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
    if (dialog.open) dialog.querySelector(".modal-close").focus({ preventScroll: true });
    else dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.querySelector(".modal-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  // The second copy keeps the moving row seamless. Keyboard users navigate the original list.
  const brands = document.querySelector(".brands"),
    belt = brands.querySelector(".belt"),
    motion = brands.querySelector(".motion");
  const marquee = brands.querySelector(".marquee");
  const row = belt.firstElementChild;
  const copy = row.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  copy.querySelectorAll("button").forEach((b) => (b.tabIndex = -1));
  belt.append(copy);
  if ("IntersectionObserver" in window) {
    const watchBelt = new IntersectionObserver(
      ([entry]) => {
        brands.classList.toggle("offscreen", !entry.isIntersecting);
      },
      { rootMargin: "120px 0px" },
    );
    watchBelt.observe(brands);
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function setPaused(paused) {
    brands.classList.toggle("paused", paused);
    if (!paused) marquee.scrollLeft = 0;
    const label = paused ? "Chạy dải thương hiệu" : "Tạm dừng dải thương hiệu";
    motion.setAttribute("aria-label", label);
    motion.title = label;
  }
  setPaused(reduced.matches);
  motion.addEventListener("click", () => {
    const paused = !brands.classList.contains("paused");
    if (!paused && reduced.matches) brands.classList.add("opt-in");
    setPaused(paused);
  });
  reduced.addEventListener("change", () => {
    brands.classList.remove("opt-in");
    setPaused(reduced.matches);
  });
  row.addEventListener("focusin", (e) => {
    if (e.target.matches(":focus-visible")) {
      brands.classList.add("keyboard");
      e.target.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
    }
  });
  row.addEventListener("focusout", (e) => {
    if (!row.contains(e.relatedTarget) && brands.classList.contains("keyboard")) {
      brands.classList.remove("keyboard");
      if (!brands.classList.contains("paused")) marquee.scrollLeft = 0;
    }
  });
  // Seek within the native CSS loop. Vertical gestures still scroll the page.
  let drag = null,
    skipClick = false;
  marquee.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    skipClick = false;
    brands.classList.add("dragging");
    const loop = belt.getAnimations?.().find((a) => a.animationName === "roll");
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      loop,
      start: loop?.currentTime || 0,
      duration: loop?.effect.getTiming().duration,
      width: row.getBoundingClientRect().width,
      scroll: marquee.scrollLeft,
    };
  });
  function endDrag(e) {
    if (!drag || (e.pointerId != null && drag.id !== e.pointerId)) return;
    drag = null;
    brands.classList.remove("dragging");
  }
  window.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x;
      if (!skipClick) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) return endDrag(e);
        skipClick = true;
        marquee.setPointerCapture(e.pointerId);
      }
      if (drag.loop) {
        const t = drag.start - (dx * drag.duration) / drag.width;
        drag.loop.currentTime = ((t % drag.duration) + drag.duration) % drag.duration;
      } else {
        marquee.scrollLeft = drag.scroll - dx;
      }
    },
    { passive: true },
  );
  ["pointerup", "pointercancel", "blur"].forEach((name) => window.addEventListener(name, endDrag));
  marquee.addEventListener("lostpointercapture", (e) => {
    if (e.target === marquee) endDrag(e);
  });
  marquee.addEventListener(
    "click",
    (e) => {
      if (skipClick && e.detail) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    true,
  );
  const topics = [...document.querySelectorAll(".topics button")];
  const chats = topics.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  let selectedChat = 0;
  function showChat(i) {
    selectedChat = i;
    document.querySelector(".chat-count").textContent = [i + 1, chats.length]
      .map((n) => String(n).padStart(2, "0"))
      .join(" / ");
    topics.forEach((button, j) => {
      button.setAttribute("aria-pressed", String(i === j));
      chats[j].hidden = i !== j;
    });
  }
  showChat(0);
  topics.forEach((button, i) =>
    button.addEventListener("click", () => {
      showChat(i);
      if (!reduced.matches)
        chats[i].animate?.(
          [
            { opacity: 0.3, transform: "translateY(6px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 220 },
        );
    }),
  );
  document.querySelector(".enlarge").addEventListener("click", () => {
    const box = document.createElement("div");
    box.className = "chat-zoom";
    const heading = document.createElement("h2");
    heading.id = "modal-title";
    heading.textContent = topics[selectedChat].textContent;
    const img = chats[selectedChat].querySelector("img").cloneNode();
    img.loading = "eager";
    img.removeAttribute("width");
    img.removeAttribute("height");
    box.append(heading, img);
    content.replaceChildren(box);
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  document.querySelector(".chat-images").addEventListener("click", (event) => {
    if (event.target.matches("img")) document.querySelector(".enlarge").click();
  });

  // Keep the labels in place while the dial points to the current service.
  const dial = document.querySelector(".dial");
  const choices = [...dial.querySelectorAll("button")];
  const offers = [...document.querySelectorAll(".offer")];
  const [prevOffer, nextOffer] = document.querySelectorAll(".service-controls button");
  let service = 0,
    bearing = 0;
  function chooseService(index) {
    const next = (index + offers.length) % offers.length;
    const target = next === 0 ? 360 : ((next - 1) * 360) / (offers.length - 1);
    const delta = ((target - (bearing % 360) + 540) % 360) - 180;
    bearing += delta;
    dial.style.setProperty("--turn", bearing + "deg");
    dial.classList.toggle("overview", next === 0);
    offers.forEach((item, i) => {
      item.hidden = i !== next;
      choices[i].setAttribute("aria-pressed", String(i === next));
    });
    if (next !== service && !reduced.matches) {
      offers[next].animate?.(
        [
          { opacity: 0, transform: "translateY(10px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 260, easing: "ease-out" },
      );
    }
    service = next;
  }
  chooseService(0);
  choices.forEach((option, i) =>
    option.addEventListener("click", () => {
      chooseService(i);
      if (i === 0 && !reduced.matches) {
        dial.classList.remove("unfold");
        // Start a fresh reveal when returning to the full package.
        void dial.offsetWidth;
        dial.classList.add("unfold");
      }
      const panel = offers[i].getBoundingClientRect();
      if (innerWidth <= 850 && panel.top > innerHeight * 0.58) {
        window.scrollBy({
          top: panel.top - innerHeight * 0.42,
          behavior: reduced.matches ? "instant" : "smooth",
        });
      }
    }),
  );
  prevOffer.addEventListener("click", () => chooseService(service - 1));
  nextOffer.addEventListener("click", () => chooseService(service + 1));
  dial.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    chooseService(choices.indexOf(e.target) + step);
    choices[service].focus({ preventScroll: true });
  });
  if ("IntersectionObserver" in window && !reduced.matches) {
    dial.classList.add("waiting");
    const reveal = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.2) return;
        dial.classList.remove("waiting");
        dial.classList.add("unfold");
        reveal.disconnect();
      },
      { threshold: 0.2 },
    );
    reveal.observe(dial);
  }
  // Each sector stays readable as a disclosure without scripting.
  document.querySelectorAll(".sector summary").forEach((summary) => {
    summary.setAttribute("aria-haspopup", "dialog");
    summary.addEventListener("click", (event) => {
      event.preventDefault();
      const example = summary.nextElementSibling.cloneNode(true);
      example.querySelector("h3").id = "modal-title";
      content.replaceChildren(example);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });

  const menu = document.querySelector(".menu-toggle"),
    nav = menu.closest("nav");
  const close = () => menu.setAttribute("aria-expanded", "false");
  const menuOpen = () => menu.getAttribute("aria-expanded") === "true";
  menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(!menuOpen())));
  document.addEventListener("click", (e) => {
    if (!menu.contains(e.target)) close();
  });
  nav.addEventListener("focusout", (e) => {
    if (!nav.contains(e.relatedTarget)) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuOpen()) {
      close();
      menu.focus();
    }
  });
  matchMedia("(max-width:850px)").addEventListener("change", close);
  const sections = [...document.querySelectorAll(".links a")].map((el) => [
    el,
    document.querySelector(el.hash),
  ]);
  const contact = document.querySelector("#lien-he");
  let offsets,
    contactTop,
    currentLink = sections[0][0];
  function updateNav() {
    const limit = window.scrollY + innerHeight * 0.32;
    let next = sections[0][0];
    offsets.forEach((top, i) => {
      if (top <= limit) next = sections[i][0];
    });
    if (contactTop < window.scrollY + innerHeight * 0.6) next = null;
    if (next === currentLink) return;
    currentLink?.removeAttribute("aria-current");
    next?.setAttribute("aria-current", "location");
    currentLink = next;
  }
  function measureSections() {
    const y = window.scrollY;
    offsets = sections.map(([, section]) => section.getBoundingClientRect().top + y);
    contactTop = contact.getBoundingClientRect().top + y;
    updateNav();
  }
  showProjects();
  root.classList.add("ready");
  measureSections();
  if ("ResizeObserver" in window) {
    const sizes = new ResizeObserver(measureSections);
    sections.forEach(([, section]) => sizes.observe(section));
    sizes.observe(brands);
    window.addEventListener("scroll", updateNav, { passive: true });
  } else {
    window.addEventListener("scroll", measureSections, { passive: true });
  }
  window.addEventListener("resize", measureSections);
})();
