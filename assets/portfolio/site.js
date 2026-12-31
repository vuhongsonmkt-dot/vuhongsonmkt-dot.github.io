(() => {
  const root = document.documentElement;
  const work = document.getElementById("du-an");
  const filters = [...work.querySelectorAll("[data-filter]")];
  const cards = [...work.querySelectorAll("[data-skills]")];
  const more = document.getElementById("xem-them");
  const feedback = document.getElementById("activity");
  const dialog = document.getElementById("specialty");
  const initial = 7;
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
    // Keep the remaining cards in complete pairs when a filter returns an odd count.
    const lead = visible.length % 2 ? ordered.find((card) => visible.includes(card)) : null;
    cards.forEach((c) => {
      c.classList.toggle("wide-case", c === lead);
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
  // The second copy keeps the moving row seamless. Keyboard users navigate the original list.
  const brands = document.querySelector(".brands"),
    belt = brands.querySelector(".belt");
  const marquee = brands.querySelector(".marquee");
  const row = belt.firstElementChild;
  const copy = row.cloneNode(true);
  copy.setAttribute("aria-hidden", "true");
  copy.querySelectorAll(".mark").forEach((b) => (b.tabIndex = -1));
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
  reduced.addEventListener("change", () => {
    marquee.scrollLeft = 0;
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
      if (!reduced.matches) marquee.scrollLeft = 0;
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
  // Keep one copy of each photo. Positions wrap outside the visible part of the rail.
  const rail = document.querySelector(".voice-rail");
  const photos = [...rail.querySelectorAll(".voice-photo")];
  const viewer = document.querySelector(".viewer");
  const stage = viewer.querySelector(".photo-stage");
  const full = stage.querySelector("img");

  const counter = document.querySelector(".voice-count b");
  const zoom = viewer.querySelector(".photo-zoom");
  const total = photos.length;
  const wrap = (n) => ((n % total) + total) % total;
  const number = (n) => String(n + 1).padStart(2, "0");
  let position = 0,
    target = 0,
    step = 1,
    half = 0;
  let playing = !reduced.matches,
    visible = false,
    held = false;
  let frame, previousTime, transition;
  const rate = 32; // CSS pixels per second, independent of the refresh rate.
  function draw(next) {
    position = next;
    const centered = wrap(Math.round(position));
    if (counter.textContent !== number(centered)) counter.textContent = number(centered);
    photos.forEach((card, i) => {
      const distance = wrap(i - position + total / 2) - total / 2;
      card.style.transform = "translate3d(" + distance * step + "px,0,0)";
      const tab = Math.abs(distance) <= half + 0.5 ? 0 : -1;
      if (card.tabIndex !== tab) card.tabIndex = tab;
    });
  }
  function sizeRail() {
    const w = photos[0].getBoundingClientRect().width;
    step = w + parseFloat(getComputedStyle(rail).columnGap);
    half = Math.floor((rail.clientWidth - w + 2) / (2 * step));
    draw(position);
  }
  // Autoplay is linear. Only explicit arrow navigation eases to a particular photo.
  function advance(now) {
    const elapsed = Math.min(64, now - (previousTime ?? now));
    previousTime = now;
    if (transition) {
      const { from, start } = transition;
      const fraction = Math.min(1, Math.max(0, (now - start) / 340));
      draw(from + (target - from) * (1 - Math.pow(1 - fraction, 3)));
      if (fraction === 1) {
        transition = null;
        target = wrap(target);
        draw(target);
      }
    } else {
      draw(wrap(position + (elapsed * rate) / (1000 * step)));
      target = Math.round(position);
    }
    if (playing || transition) frame = requestAnimationFrame(advance);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    previousTime = null;
    if ((playing || transition) && visible && !held && !document.hidden && !viewer.open && !dialog.open)
      frame = requestAnimationFrame(advance);
  }
  function go(next) {
    target = next;
    if (reduced.matches || !visible) {
      transition = null;
      target = wrap(next);
      draw(target);
    } else transition = { from: position, start: performance.now() };
    schedule();
  }
  function setPlaying(on) {
    playing = on;
    if (!on && transition) {
      transition = null;
      target = Math.round(position);
    }
    schedule();
  }
  setPlaying(playing);

  reduced.addEventListener("change", () => setPlaying(!reduced.matches));
  document.addEventListener("visibilitychange", schedule);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(rail);
  } else visible = true;
  if ("ResizeObserver" in window) new ResizeObserver(sizeRail).observe(rail);
  window.addEventListener("resize", sizeRail);
  rail.addEventListener("focusin", (e) => {
    if (e.target.matches(":focus-visible")) setPlaying(false);
  });
  rail.addEventListener("focusout", (e) => {
    if (!rail.contains(e.relatedTarget)) setPlaying(!reduced.matches);
  });
  new MutationObserver(schedule).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  document.querySelector(".voice-prev").addEventListener("click", () => go(target - 1));
  document.querySelector(".voice-next").addEventListener("click", () => go(target + 1));
  rail.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = photos.indexOf(e.target) + (e.key === "ArrowRight" ? 1 : -1);
    go(target + wrap(next - target + total / 2) - total / 2);
    photos[wrap(next)].focus({ preventScroll: true });
  });
  // Capture only horizontal drags, leaving vertical scrolling and pinch gestures to the browser.
  function swipe(surface, isViewer) {
    let gesture,
      moved = false;
    surface.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0 || gesture) return;
      moved = false;
      if (isViewer && stage.classList.contains("zoomed")) return;
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY };
      if (!isViewer) {
        held = true;
        transition = null;
        target = Math.round(position);
        schedule();
      }
    });
    surface.addEventListener("pointermove", (e) => {
      if (!gesture || gesture.id !== e.pointerId) return;
      const dx = e.clientX - gesture.x;
      if (!moved) {
        if (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(e.clientY - gesture.y)) return;
        moved = true;
        gesture.start = position;
        surface.setPointerCapture(e.pointerId);
        surface.classList.add("dragging");
        if (!isViewer) cancelAnimationFrame(frame);
      }
      if (!isViewer) draw(gesture.start - dx / step);
    });
    function finish(e) {
      if (!gesture || (e.pointerId != null && gesture.id !== e.pointerId)) return;
      const g = gesture;
      gesture = null;
      surface.classList.remove("dragging");
      if (!isViewer) held = false;
      if (!moved) {
        schedule();
        return;
      }
      const dx = e.type === "pointerup" ? e.clientX - g.x : 0;
      if (isViewer) {
        if (Math.abs(dx) > 36) showPhoto(selected - Math.sign(dx));
      } else {
        // Keep the precise drag offset when resuming an uninterrupted loop.
        if (playing) {
          target = Math.round(position);
          schedule();
        } else {
          const delta =
            Math.abs(dx) > Math.min(50, step / 4)
              ? Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / step))
              : 0;
          go(Math.round(g.start) - delta);
        }
      }
    }
    ["pointerup", "pointercancel"].forEach((name) => window.addEventListener(name, finish));
    surface.addEventListener("lostpointercapture", (e) => {
      if (e.target === surface) finish(e);
    });
    window.addEventListener("blur", finish);
    surface.addEventListener(
      "click",
      (e) => {
        if (moved && e.detail) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
  }
  swipe(rail, false);
  swipe(stage, true);
  let selected = 0;
  function setZoom(on, event) {
    const r = full.getBoundingClientRect();
    const x = event ? (event.clientX - r.left) / r.width : 0.5;
    const y = event ? (event.clientY - r.top) / r.height : 0.5;
    stage.classList.toggle("zoomed", on);
    zoom.setAttribute("aria-pressed", String(on));
    zoom.setAttribute("aria-label", on ? "Thu nhỏ ảnh" : "Phóng to ảnh");
    stage.scrollLeft = on ? x * full.offsetWidth - stage.clientWidth / 2 : 0;
    stage.scrollTop = on ? y * full.offsetHeight - stage.clientHeight / 2 : 0;
  }
  function showPhoto(index) {
    selected = wrap(index);
    const link = photos[selected];
    const preview = link.querySelector("img");
    viewer.querySelector("h2").textContent = link.dataset.title;
    viewer.querySelector(".photo-number").textContent = number(selected) + " / " + number(total);
    full.alt = preview.alt;
    full.src = preview.src;
    const large = new Image();
    large.onload = () => {
      if (viewer.open && photos[selected] === link) full.src = large.src;
    };
    large.src = link.href;
    setZoom(false);
  }
  photos.forEach((card, i) =>
    card.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      viewer.showModal();
      showPhoto(i);
      schedule();
    }),
  );
  viewer.addEventListener("close", () => {
    const delta = wrap(selected - target + total / 2) - total / 2;
    if (delta || !playing) go(target + delta);
    if (rail.contains(document.activeElement)) photos[selected].focus({ preventScroll: true });
    schedule();
  });
  viewer.querySelector(".photo-close").addEventListener("click", () => viewer.close());
  viewer.querySelector(".photo-prev").addEventListener("click", () => showPhoto(selected - 1));
  viewer.querySelector(".photo-next").addEventListener("click", () => showPhoto(selected + 1));
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      showPhoto(selected + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
  zoom.addEventListener("click", () => setZoom(!stage.classList.contains("zoomed")));
  full.addEventListener("click", (e) => setZoom(!stage.classList.contains("zoomed"), e));
  viewer.addEventListener("click", (e) => {
    if (e.target === stage || e.target === viewer) viewer.close();
  });

  // Keep the labels in place while the dial points to the current service.
  const dial = document.querySelector(".dial");
  const choices = [...dial.querySelectorAll("button")];
  const offers = [...document.querySelectorAll(".offer")];
  const [prevOffer, nextOffer] = document.querySelectorAll(".service-controls button:not(.sheet-close)");
  let service = 0,
    bearing = 0;
  function chooseService(index, direction = 0) {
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
    if (next !== service && !reduced.matches && (!compact.matches || sheet.open)) {
      offers[next].animate?.(
        [
          { opacity: 0, transform: direction ? "translateX(" + direction * 32 + "px)" : "translateY(10px)" },
          { opacity: 1, transform: "translateY(0)" },
        ],
        { duration: 260, easing: "ease-out" },
      );
    }
    service = next;
    controlsLabel.textContent = compact.matches
      ? "Dịch vụ " + number(next) + " / " + number(offers.length - 1)
      : initialLabel;
    promptButton.querySelector("span").textContent = offers[next].querySelector("h3").textContent;
    if (sheet.open) offerList.scrollTop = 0;
  }
  // Keep one set of service content. On narrow screens only the sheet scrolls.
  const sheet = document.querySelector("#service-sheet");
  const compact = matchMedia("(max-width: 850px)");
  const info = document.querySelector(".service-info");
  const offerList = info.querySelector(".offer-list");
  const controlsLabel = info.querySelector(".service-controls span");
  const promptButton = document.querySelector(".service-prompt button");
  const closeSheet = info.querySelector(".sheet-close");
  const grip = sheet.querySelector(".sheet-grip");
  const packageLink = document.querySelector('.service-map a[href="#tong-the"]');
  const initialLabel = controlsLabel.textContent;
  function syncSheet() {
    if (sheet.open) sheet.close();
    if (compact.matches) {
      sheet.append(info);
      offerList.tabIndex = 0;
      packageLink.setAttribute("aria-haspopup", "dialog");
      choices.forEach((button) => button.setAttribute("aria-haspopup", "dialog"));
    } else {
      dial.after(info);
      offerList.removeAttribute("tabindex");
      packageLink.removeAttribute("aria-haspopup");
      choices.forEach((button) => button.removeAttribute("aria-haspopup"));
    }
    chooseService(service);
  }
  function openService(index) {
    chooseService(index);
    if (compact.matches) {
      closeSheet.setAttribute("autofocus", "");
      sheet.showModal();
      closeSheet.removeAttribute("autofocus");
      offerList.scrollTop = 0;
    } else if (index === 0 && !reduced.matches) {
      dial.classList.remove("unfold");
      void dial.offsetWidth;
      dial.classList.add("unfold");
    }
  }
  compact.addEventListener("change", syncSheet);
  syncSheet();
  packageLink.addEventListener("click", (event) => {
    if (compact.matches) event.preventDefault();
    openService(0);
  });
  choices.forEach((option, i) => option.addEventListener("click", () => openService(i)));
  promptButton.addEventListener("click", () => openService(service));
  closeSheet.addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", (event) => {
    if (event.target !== sheet) return;
    const bounds = sheet.getBoundingClientRect();
    if (event.clientY < bounds.top || event.clientX < bounds.left || event.clientX > bounds.right)
      sheet.close();
  });
  let startY;
  grip.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    grip.setPointerCapture(e.pointerId);
    startY = e.clientY;
  });
  grip.addEventListener("pointermove", (e) => {
    if (!grip.hasPointerCapture(e.pointerId) || reduced.matches) return;
    sheet.style.transform = "translateY(" + Math.max(0, e.clientY - startY) + "px)";
  });
  grip.addEventListener("pointerup", (e) => {
    if (grip.hasPointerCapture(e.pointerId) && e.clientY - startY > 56) sheet.close();
  });
  function resetGrip() {
    sheet.style.removeProperty("transform");
  }
  grip.addEventListener("lostpointercapture", resetGrip);
  sheet.addEventListener("close", resetGrip);
  // Let native scrolling take vertical gestures. Only a deliberate horizontal swipe switches offers.
  function enablePanelSwipe(surface, panel, onStep) {
    let offerSwipe;
    // A horizontal drag beginning on a link must not also activate that link.
    let ignoreTap = false;
    surface.addEventListener(
      "click",
      (e) => {
        if (ignoreTap && e.detail) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      true,
    );
    surface.addEventListener("pointerdown", (e) => {
      ignoreTap = false;
      offerSwipe =
        panel.open && e.isPrimary && e.pointerType === "touch" && e.clientX > 20 && e.clientX < innerWidth - 20
          ? { id: e.pointerId, x: e.clientX, y: e.clientY }
          : null;
    });
    surface.addEventListener("pointermove", (e) => {
      if (offerSwipe?.id !== e.pointerId) return;
      const dy = Math.abs(e.clientY - offerSwipe.y);
      if (dy > 12 && dy >= Math.abs(e.clientX - offerSwipe.x)) offerSwipe = null;
    });
    surface.addEventListener("pointercancel", () => {
      offerSwipe = null;
    });
    surface.addEventListener("pointerup", (e) => {
      if (offerSwipe?.id !== e.pointerId) return;
      const dx = e.clientX - offerSwipe.x,
        dy = e.clientY - offerSwipe.y;
      offerSwipe = null;
      if (!panel.open || Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      const step = dx < 0 ? 1 : -1;
      ignoreTap = true;
      onStep(step);
    });
  }
  enablePanelSwipe(offerList, sheet, (step) => chooseService(service + step, step));
  prevOffer.addEventListener("click", () => chooseService(service - 1, -1));
  nextOffer.addEventListener("click", () => chooseService(service + 1, 1));
  dial.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    chooseService(choices.indexOf(e.target) + step);
    choices[service].focus({ preventScroll: true });
  });
  if ("IntersectionObserver" in window && !reduced.matches) {
    const reveal = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio < 0.2) return;
        dial.classList.add("unfold");
        reveal.disconnect();
      },
      { threshold: 0.2, rootMargin: "100px 0px" },
    );
    reveal.observe(dial);
  }
  // Selections stay local to this page until the visitor chooses a contact method.
  const booking = document.querySelector("#dat-dich-vu");
  const channelRail = booking.querySelector(".channel-row");
  const platformButtons = [...channelRail.querySelectorAll("button")];
  const goalList = booking.querySelector(".goal-list");
  const choicesByMode = [platformButtons, [...goalList.querySelectorAll("button")]];
  const channels = choicesByMode.flat();
  const panels = channels.map((btn) => document.getElementById(btn.getAttribute("aria-controls")));
  const bar = booking.querySelector(".channel-bar");
  const [earlier, later] = bar.querySelectorAll(":scope > button");
  const modes = booking.querySelectorAll(".modes button");
  const search = booking.querySelector(".job-search input");
  const results = booking.querySelector(".results");
  const emptyResults = booking.querySelector(".no-matches");
  const request = booking.querySelector(".request");
  const selection = request.querySelector(".selections");
  const copyButton = request.querySelector(".copy-request");
  const copyNote = request.querySelector(".copy-note");
  const manualCopy = request.querySelector(".manual-copy");
  const email = request.querySelector('a[href^="mailto:"]');
  const emailBase = email.href;
  let message = "";
  let mode = 0;
  const current = choicesByMode.map((group) => group[0]);
  function fold(value) {
    return value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replaceAll("đ", "d")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  const catalog = panels.map((panel) =>
    [...panel.querySelectorAll(".job-grid label")].map((card) => ({
      card,
      keywords: fold(
        panel.querySelector("h3").textContent +
          " " +
          [...card.querySelectorAll("b,small")].map((el) => el.textContent).join(" ") +
          " " +
          card.textContent,
      ),
    })),
  );
  function displayJobs() {
    const query = fold(search.value);
    const terms = query ? query.split(" ") : [];
    bar.hidden = !!query || mode !== 0;
    goalList.hidden = !!query || mode !== 1;
    results.hidden = !query;
    let hits = 0;
    channels.forEach((button, i) => {
      const open = !query && button === current[mode];
      button.setAttribute("aria-expanded", String(open));
      let matches = 0;
      for (const { card, keywords } of catalog[i]) {
        card.hidden = !terms.every((word) => keywords.includes(word));
        if (!card.hidden) matches++;
      }
      hits += matches;
      panels[i].hidden = query ? !matches : !open;
    });
    modes.forEach((btn, i) => btn.setAttribute("aria-pressed", String(!query && mode === i)));
    results.querySelector("span").textContent = query ? hits + " hạng mục phù hợp" : "";
    emptyResults.hidden = !!hits;
    booking.classList.toggle("searching", !!query);
    booking.classList.toggle("has-panel", !!query || !!current[mode]);
    updateRail();
  }
  function switchMode(index) {
    mode = index;
    search.value = "";
    current[mode] ??= choicesByMode[mode][0];
    displayJobs();
    revealSelected();
  }
  function revealSelected() {
    const selected = current[mode];
    if (mode !== 0 || !selected) return;
    const x = selected.getBoundingClientRect().left - channelRail.getBoundingClientRect().left;
    if (x < 0 || x + selected.offsetWidth > channelRail.clientWidth + 1) {
      channelRail.scrollBy({
        left: x + (selected.offsetWidth - channelRail.clientWidth) / 2,
        behavior: reduced.matches ? "instant" : "smooth",
      });
    }
  }
  modes.forEach((btn, i) => btn.addEventListener("click", () => switchMode(i)));
  search.addEventListener("input", () => {
    displayJobs();
    if (!fold(search.value)) revealSelected();
  });
  results.querySelector("button").addEventListener("click", () => {
    switchMode(mode);
    search.focus({ preventScroll: true });
  });
  channels.forEach((btn) =>
    btn.addEventListener("click", () => {
      current[mode] = current[mode] === btn ? null : btn;
      displayJobs();
      revealSelected();
    }),
  );
  function updateRail() {
    if (bar.hidden) return;
    earlier.disabled = channelRail.scrollLeft <= 1;
    later.disabled = channelRail.scrollLeft + channelRail.clientWidth >= channelRail.scrollWidth - 1;
  }
  [earlier, later].forEach((btn, i) =>
    btn.addEventListener("click", () => {
      channelRail.scrollBy({
        left: (i ? 1 : -1) * (channelRail.clientWidth - channels[0].offsetWidth / 2),
        behavior: reduced.matches ? "instant" : "smooth",
      });
    }),
  );
  channelRail.addEventListener("scroll", updateRail, { passive: true });
  if ("ResizeObserver" in window) new ResizeObserver(updateRail).observe(channelRail);
  window.addEventListener("resize", updateRail);
  const jump = booking.querySelector(".to-request");
  jump.addEventListener("click", () => {
    request.scrollIntoView({ block: "center", behavior: reduced.matches ? "instant" : "smooth" });
    copyButton.focus({ preventScroll: true });
  });
  function updateRequest() {
    const lines = [];
    let count = 0;
    selection.replaceChildren();
    panels.forEach((panel, i) => {
      const tasks = [...panel.querySelectorAll("input:checked")];
      const name = panel.querySelector("h3").textContent;
      channels[i].classList.toggle("picked", !!tasks.length);
      if (!tasks.length) return;
      lines.push(name + " — " + tasks.map((input) => input.value).join(", "));
      count += tasks.length;
      for (const task of tasks) {
        const li = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = name + " · " + task.value;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Bỏ " + label.textContent);
        remove.addEventListener("click", () => {
          const pos = [...selection.children].indexOf(li);
          task.checked = false;
          updateRequest();
          const buttons = selection.querySelectorAll("button");
          (buttons[Math.min(pos, buttons.length - 1)] || request.querySelector(".btn")).focus({
            preventScroll: true,
          });
        });
        li.append(label, remove);
        selection.append(li);
      }
    });
    message = count
      ? [
          "Chào Sơn, mình muốn được tư vấn các hạng mục sau.",
          ...lines,
          "Sơn gửi giúp mình phương án, thời gian thực hiện và báo giá nhé.",
        ].join("\n")
      : "";
    email.href =
      emailBase +
      "?subject=" +
      encodeURIComponent("Tư vấn dịch vụ marketing và sản phẩm số") +
      "&body=" +
      encodeURIComponent(message || "Chào Sơn, mình muốn được tư vấn dịch vụ phù hợp.");
    booking.classList.toggle("has-selection", count > 0);
    request.querySelector(".request-count").textContent = count + " mục";
    request.querySelector(".request-note").hidden = !!count;
    jump.hidden = !count;
    jump.querySelector("span").textContent = "Xem yêu cầu · " + count + " mục";
    copyButton.hidden = !count;
    manualCopy.hidden = true;
    copyNote.textContent = count ? "Sao chép yêu cầu rồi dán vào Zalo, hoặc mở email đã điền sẵn." : "";
  }
  copyButton.addEventListener("click", async () => {
    const text = message;
    try {
      await navigator.clipboard.writeText(text);
      if (text === message) copyNote.textContent = "Đã sao chép. Mở Zalo và dán lời nhắn để gửi cho Sơn.";
    } catch {
      if (text !== message) return;
      manualCopy.hidden = false;
      manualCopy.value = text;
      manualCopy.focus();
      manualCopy.select();
      copyNote.textContent = "Chọn Sao chép trong khung bên dưới rồi dán vào Zalo.";
    }
  });
  booking.addEventListener("change", (e) => {
    if (e.target.type === "checkbox") updateRequest();
  });
  window.addEventListener("pageshow", updateRequest);
  switchMode(0);
  updateRequest();
  updateRail();

  // One reader for the project gallery, specialist services and social platforms.
  // Leave the native details available when the browser lacks modal support.
  if (typeof dialog.showModal === "function") {
    const inner = dialog.querySelector(".special-scroll");
    const spread = inner.querySelector(".special-content");
    const badge = spread.querySelector(".net-badge");
    const related = spread.querySelector(".special-actions .textlink");
    const [back, forward] = dialog.querySelectorAll(".special-bottom button");
    const dismiss = dialog.querySelector(".special-close");
    const groups = {
      model: { title: "Cheap Toy’s", unit: "Mẫu", render: renderModel },
      toys: { title: "Cheap Toy’s", unit: "Danh mục", render: renderToy },
      product: { title: "AI & phần mềm", unit: "Sản phẩm", render: renderProduct },
      project: { title: "Hồ sơ dự án", unit: "Dự án", render: renderCase },
      specialty: { title: "Hạng mục chuyên sâu", unit: "Hạng mục", render: renderService },
      network: { title: "Tăng tương tác", unit: "Nền tảng", render: renderNetwork },
    };
    let group,
      items,
      index,
      opener,
      zoom,
      slide,
      closing = false;

    function renderCase(card) {
      const key = card.querySelector("[data-open]").dataset.open;
      const fragment = document.getElementById("tpl-" + key).content.cloneNode(true);
      const page = document.createElement("article");
      page.className = "special-wrap case-layout";
      page.dataset.project = key;
      const identity = document.createElement("div");
      identity.className = "case-identity";
      const cover = card.querySelector(".cover").cloneNode(true);
      const photo = cover.querySelector("img");
      photo.sizes = "(max-width:850px) 90vw, min(36vw, 520px)";
      photo.removeAttribute("fetchpriority");
      identity.append(fragment.querySelector(".detail-top"), cover, fragment.querySelector(".linkrow"));
      const copy = document.createElement("div");
      copy.className = "case-copy";
      copy.append(fragment);
      page.append(identity, copy);
      page.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
      return page;
    }

    function renderModel(item) {
      const page = document.createElement("article");
      page.className = "special-wrap model-page";
      const photo = item.querySelector("img").cloneNode(true);
      photo.loading = "eager";
      photo.alt = item.querySelector("strong").textContent + " · " + item.querySelector(".model-spec").textContent;
      const figure = document.createElement("figure");
      const caption = document.createElement("figcaption");
      caption.textContent = "Ảnh minh họa bằng AI. Chi tiết thực tế có thể khác.";
      figure.append(photo, caption);
      const info = item.querySelector(".model-info").cloneNode(true);
      const title = document.createElement("h2");
      title.id = "model-title";
      title.textContent = item.querySelector("strong").textContent;
      info.querySelector("h3").before(title);
      page.append(figure, info);
      return page;
    }

    function renderToy(item) {
      const page = document.createElement("article");
      page.className = "special-wrap toy-page";
      const title = document.createElement("h2");
      title.id = "toy-page-title";
      title.textContent = item.querySelector("strong").textContent;
      const photos = document.createElement("figure");
      photos.append(item.querySelector("summary img").cloneNode(true));
      const pair = item.querySelector(".toy-pair");
      if (pair) photos.append(pair.cloneNode(true));
      photos.append(item.querySelector("small").cloneNode(true));
      photos.querySelectorAll("img").forEach((img) => (img.loading = "eager"));
      page.append(title, photos, item.querySelector(".toy-info").cloneNode(true));
      return page;
    }

    function renderProduct(item) {
      const page = document.getElementById("tool-reader").content.firstElementChild.cloneNode(true);
      const icon = item.querySelector(".product-icon").cloneNode(true);
      const img = icon.querySelector("img");
      if (img) img.loading = "eager";
      page.querySelector(".tool-heading").prepend(icon);
      page.querySelector("h2").textContent = item.querySelector("strong").textContent;
      page.querySelector("h3").textContent = item.querySelector("h3").textContent;
      page.querySelector("p").textContent = item.querySelector("p").textContent;
      page
        .querySelector(".deliver")
        .append(item.querySelector("ul").cloneNode(true), item.querySelector(".check").cloneNode(true));
      const quote = document.getElementById(item.dataset.quote);
      if (quote.checked) page.querySelector(".add-product span").textContent = "Xem yêu cầu";
      page.querySelector(".add-product").addEventListener("click", (e) => {
        e.preventDefault();
        quote.checked = true;
        updateRequest();
        collapse(true);
      });
      return page;
    }

    function renderService(item) {
      badge.hidden = true;
      related.hidden = false;
      spread.querySelector(".eyebrow").hidden = false;
      spread.querySelector(".eyebrow").textContent = item.dataset.term;
      spread.querySelector("h2").textContent = item.querySelector("summary").textContent.trim();
      spread.querySelector("h3").textContent = item.querySelector("h3").textContent;
      spread.querySelector("p").textContent = item.querySelector("p").textContent;
      spread.querySelector(".deliver h3").textContent = "Phần bàn giao dự kiến";
      spread.querySelector("ul").replaceWith(item.querySelector("ul").cloneNode(true));
      return spread;
    }

    function renderNetwork(item) {
      badge.hidden = false;
      badge.className = "net-badge n" + index;
      badge.replaceChildren(item.querySelector("i").cloneNode(true));
      related.hidden = true;
      spread.querySelector(".eyebrow").hidden = true;
      const label = item.querySelector("summary span");
      spread.querySelector("h2").textContent = label.firstChild.textContent.trim();
      spread.querySelector("h3").textContent = label.querySelector("small").textContent;
      spread.querySelector("p").textContent = document
        .querySelector("#tuong-tac .consult p span")
        .textContent.trim();
      spread.querySelector(".deliver h3").textContent = "Các gói tương tác";
      spread.querySelector("ul").replaceWith(item.querySelector("ul").cloneNode(true));
      return spread;
    }

    function showItem(idx, step = 0) {
      if (closing) return;
      index = (idx + items.length) % items.length;
      slide?.cancel();
      const page = group.render(items[index]);
      if (inner.firstElementChild !== page) inner.replaceChildren(page);
      const title = page.querySelector("h2");
      dialog.setAttribute("aria-labelledby", title.id);
      const position = number(index) + " / " + number(items.length - 1);
      dialog.querySelector(".special-num").textContent = position;
      dialog.querySelector(".reader-status").textContent =
        group.unit + " " + position + ", " + title.textContent;
      dialog.style.setProperty("--progress", (index + 1) / items.length);
      inner.scrollTop = 0;
      if (step && !reduced.matches)
        slide = page.animate?.(
          [
            { opacity: 0.35, transform: "translateX(" + step * 35 + "px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 280, easing: "ease-out" },
        );
    }

    function openReader(trigger, kind, list, start) {
      if (dialog.open || start < 0) return;
      opener = trigger;
      group = groups[kind];
      items = list;
      dialog.querySelector(".reader-label").textContent = group.title;
      dismiss.setAttribute("aria-label", "Đóng " + group.unit.toLowerCase());
      back.setAttribute("aria-label", group.unit + " trước");
      forward.setAttribute("aria-label", group.unit + " tiếp theo");
      dialog.querySelector(".special-bottom").hidden = items.length === 1;
      showItem(start);
      const r = (trigger.closest(".project") || trigger).getBoundingClientRect();
      dialog.style.transformOrigin = r.left + r.width / 2 + "px " + (r.top + r.height / 2) + "px";
      dialog.showModal();
      if (!reduced.matches) {
        zoom = dialog.animate?.(
          [
            { transform: "scale(.7)", opacity: 0.25, borderRadius: "32px" },
            { transform: "scale(1.012)", opacity: 1, borderRadius: 0, offset: 0.76 },
            { transform: "none", opacity: 1, borderRadius: 0 },
          ],
          { duration: 375, easing: "cubic-bezier(.19,.82,.3,1)" },
        );
      }
    }
    function collapse(jumpToJobs = false) {
      if (closing || !dialog.open) return;
      closing = true;
      function done() {
        dialog.close();
        closing = false;
        if (jumpToJobs) {
          const target = document.getElementById("pick-" + items[index].dataset.area);
          const modeIndex = platformButtons.includes(target) ? 0 : 1;
          current[modeIndex] = target;
          switchMode(modeIndex);
          if (group === groups.product) {
            jump.click();
            return;
          }
          booking.scrollIntoView({ block: "start", behavior: reduced.matches ? "instant" : "smooth" });
          target.focus({ preventScroll: true });
        } else opener.focus({ preventScroll: true });
      }
      zoom?.cancel();
      if (!reduced.matches && !jumpToJobs && dialog.animate) {
        const exit = dialog.animate(
          [
            { opacity: 1, transform: "none" },
            { opacity: 0, transform: "scale(.95)" },
          ],
          { duration: 155, easing: "ease-in" },
        );
        exit.onfinish = exit.oncancel = done;
      } else done();
    }
    function bindDetails(selector, kind, getList) {
      const entries = [...document.querySelectorAll(selector)];
      entries.forEach((item) => {
        const trigger = item.querySelector("summary");
        trigger.setAttribute("aria-haspopup", "dialog");
        trigger.setAttribute("aria-controls", dialog.id);
        trigger.addEventListener("click", (event) => {
          event.preventDefault();
          const visibleEntries = getList ? getList() : entries.filter((entry) => !entry.hidden);
          openReader(trigger, kind, visibleEntries, visibleEntries.indexOf(item));
        });
      });
    }
    const _mg = document.getElementById("model-grid");
    if (_mg) {
    // Keep the full filtered list available to the reader even when the grid is collapsed.
    const modelGrid = document.getElementById("model-grid");
    const models = [...modelGrid.querySelectorAll(".model")];
    const modelTabs = document.querySelector(".model-tabs");
    const modelMore = document.querySelector(".model-more");
    const modelStatus = document.querySelector(".model-status");
    const previewSize = 8;
    let matching = models;
    function showModels(expanded) {
      models.forEach((model) => {
        const position = matching.indexOf(model);
        model.hidden = position < 0 || (!expanded && position >= previewSize);
      });
      modelMore.hidden = matching.length <= previewSize;
      modelMore.setAttribute("aria-expanded", String(expanded));
      modelMore.querySelector("span").textContent = expanded
        ? "Thu gọn"
        : "Xem tất cả " + matching.length + " mẫu";
      const visible = expanded ? matching.length : Math.min(previewSize, matching.length);
      modelStatus.textContent = "Đang hiện " + visible + " trong " + matching.length + " mẫu.";
    }
    modelTabs.hidden = false;
    modelTabs.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => {
        modelTabs.querySelectorAll("button").forEach((tab) => tab.setAttribute("aria-pressed", String(tab === button)));
        const kind = button.dataset.kind;
        matching = models.filter((model) => kind === "all" || model.dataset.kind === kind);
        showModels(false);
      });
    });
    modelMore.addEventListener("click", () => {
      const expand = modelMore.getAttribute("aria-expanded") === "false";
      showModels(expand);
      if (expand) {
        const next = matching[previewSize].querySelector("summary");
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: "start" });
      } else {
        modelTabs.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
        document.getElementById("mau-cheap-toys").scrollIntoView({ block: "start" });
      }
    });
    showModels(false);
    bindDetails(".model-grid .model", "model", () => matching);
    }
    bindDetails(".toy-shelf details", "toys");
    bindDetails(".skills-grid details", "specialty");
    bindDetails(".networks .network", "network");
    const products = [...document.querySelectorAll("#tools-grid .product")];
    const productFilters = document.querySelectorAll(".product-filters button");
    const count = document.querySelector(".tool-count");
    productFilters.forEach((button) =>
      button.addEventListener("click", () => {
        const category = button.dataset.category;
        productFilters.forEach((option) => option.setAttribute("aria-pressed", String(option === button)));
        let shown = 0;
        products.forEach((product) => {
          product.hidden = category !== "all" && product.dataset.category !== category;
          if (!product.hidden) shown++;
        });
        count.textContent = shown + " sản phẩm trong nhóm " + button.textContent;
      }),
    );
    bindDetails(".products .product", "product");

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-open]");
      if (!trigger) return;
      // The full catalog is browsable even before the visitor expands the first rows.
      // Brand logos are independent of the catalog's current filter.
      const list =
        work.contains(trigger) && active !== "all"
          ? [...work.querySelectorAll(".catalog [data-skills]:not([hidden])")]
          : cards;
      const start = list.indexOf(document.getElementById("pr-" + trigger.dataset.open));
      openReader(trigger, "project", list, start);
    });
    function move(step) {
      if (items.length > 1) showItem(index + step, step);
    }
    enablePanelSwipe(inner, dialog, move);
    back.addEventListener("click", () => move(-1));
    forward.addEventListener("click", () => move(1));
    dismiss.addEventListener("click", () => collapse());
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      collapse();
    });
    document.addEventListener("keydown", (event) => {
      if (!dialog.open) return;
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault();
      move(step);
    });
    related.addEventListener("click", (event) => {
      event.preventDefault();
      collapse(true);
    });
  }
  // Animate each block on entry only. All content remains visible before observation.
  if ("IntersectionObserver" in window && Element.prototype.animate && !reduced.matches) {
    const revealBlocks = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          revealBlocks.unobserve(el);
          if (reduced.matches || el.contains(document.activeElement) || entry.boundingClientRect.top < 0)
            continue;
          const lift = el.matches(".about-photo,.project,.products .product") ? 24 : 14;
          el.animate(
            [
              { opacity: 0.38, translate: "0 " + lift + "px" },
              { opacity: 1, translate: "0 0" },
            ],
            {
              duration: 470,
              delay: Math.min(order++, 4) * 42,
              easing: "cubic-bezier(.16,.76,.26,1)",
              fill: "backwards",
            },
          );
        }
      },
      { threshold: 0, rootMargin: "0px 0px -4% 0px" },
    );
    document
      .querySelectorAll(
        ".rail-head,.heading,.section-copy,.filters,.project,.service-map,.sector-heading,.finder,.channel-bar,.skills-grid details,.network,.products .product,.voice-intro,.toy-title,.toy-scene,.toy-story,.toy-choice,.toy-levels > div,.toy-future,.about h2,.about-photo,.story p,.roadmap h2,.roadmap article,.contact h2,.contact p,.contact .actions,.footline",
      )
      .forEach((el) => revealBlocks.observe(el));
    reduced.addEventListener("change", () => {
      if (reduced.matches) revealBlocks.disconnect();
    });
  }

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
  sizeRail();
  schedule();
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

  // Resolve shared links after the project grid, feedback rail and fonts settle.
  const toyAnchor = ["#cheap-toys", "#mau-cheap-toys"].includes(location.hash) ? location.hash : null;
  if (toyAnchor && performance.getEntriesByType("navigation")[0]?.type === "navigate") {
    const guard = new AbortController();
    for (const type of ["pointerdown", "wheel", "keydown"]) {
      window.addEventListener(type, () => guard.abort(), { once: true, passive: true, signal: guard.signal });
    }
    const align = () => {
      if (!guard.signal.aborted && location.hash === toyAnchor) {
        document.querySelector(toyAnchor).scrollIntoView({ behavior: "instant" });
        measureSections();
      }
    };
    window.addEventListener("load", async () => {
      align();
      await document.fonts.ready;
      align();
      guard.abort();
    }, { once: true });
  }
})();

// Dedicated lightbox for Ads / GA4 / PageSpeed proof screenshots inside project dossiers.
(() => {
  const dlg = document.querySelector(".proof-viewer");
  if (!dlg || typeof dlg.showModal !== "function") return;
  const titleEl = dlg.querySelector("#proof-viewer-title");
  const capEl = dlg.querySelector(".proof-viewer-caption");
  const stage = dlg.querySelector(".proof-stage");
  const img = stage.querySelector("img");
  const zoomBtn = dlg.querySelector(".proof-zoom-btn");
  const closeBtn = dlg.querySelector(".proof-close-btn");
  const controls = dlg.querySelector(".proof-controls");
  const prevBtn = dlg.querySelector(".proof-prev-btn");
  const nextBtn = dlg.querySelector(".proof-next-btn");
  const numEl = dlg.querySelector(".proof-number");
  let list = [];
  let idx = 0;

  function setZoom(on) {
    stage.classList.toggle("zoomed", on);
    zoomBtn.setAttribute("aria-pressed", String(on));
    zoomBtn.setAttribute("aria-label", on ? "Thu nhỏ ảnh" : "Phóng to ảnh");
    if (!on) {
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
    }
  }

  function render(i) {
    if (!list.length) return;
    idx = (i + list.length) % list.length;
    const item = list[idx];
    titleEl.textContent = item.dataset.proofTitle || "";
    capEl.textContent = item.dataset.proofCaption || "";
    img.src = item.dataset.proof;
    img.alt = item.querySelector("img")?.alt || item.dataset.proofTitle || "";
    controls.hidden = list.length < 2;
    numEl.textContent = String(idx + 1).padStart(2, "0") + " / " + String(list.length).padStart(2, "0");
    setZoom(false);
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-proof]");
    if (!btn) return;
    e.preventDefault();
    const scope = btn.closest(".case-proof") || btn.parentElement;
    list = [...scope.querySelectorAll("[data-proof]")];
    const start = Math.max(0, list.indexOf(btn));
    dlg.showModal();
    render(start);
  });

  closeBtn.addEventListener("click", () => dlg.close());
  prevBtn.addEventListener("click", () => render(idx - 1));
  nextBtn.addEventListener("click", () => render(idx + 1));
  zoomBtn.addEventListener("click", () => setZoom(!stage.classList.contains("zoomed")));
  img.addEventListener("click", () => setZoom(!stage.classList.contains("zoomed")));
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg || e.target === stage) dlg.close();
  });
  dlg.addEventListener("keydown", (e) => {
    if (list.length < 2) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      render(idx - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      render(idx + 1);
    }
  });
})();
// Collapsible single-card toggle for Cheap Toy's brand showcase.
(() => {
  const btn = document.querySelector(".toy-toggle-card");
  const panel = document.getElementById("toy-panel");
  if (!btn || !panel) return;
  btn.addEventListener("click", () => {
    const open = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  });
})();
// Upgraded brand splash preloader with flying welcome text & real 0% -> 100% progress.
(() => {
  const loader = document.getElementById("brand-loader");
  if (!loader) return;
  const percentEl = document.getElementById("loader-percent");
  const fillEl = document.getElementById("loader-bar-fill");
  const statusEl = document.getElementById("loader-status");
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let rafId = 0;
  let hideTimer = 0;

  function setProgress(pct) {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    if (percentEl) percentEl.textContent = p + "%";
    if (fillEl) fillEl.style.transform = "scaleX(" + (p / 100) + ")";
    if (statusEl) {
      if (p < 35) statusEl.textContent = "Đang khởi tạo…";
      else if (p < 80) statusEl.textContent = "Đang tải hồ sơ & chỉ số…";
      else if (p < 100) statusEl.textContent = "Hoàn thiện hiển thị…";
      else statusEl.textContent = "Sẵn sàng!";
    }
  }

  function playLoader(durationMs) {
    if (reduced) {
      loader.classList.add("is-hidden");
      return;
    }
    cancelAnimationFrame(rafId);
    clearTimeout(hideTimer);
    loader.classList.remove("is-hidden", "is-leaving", "is-active");
    setProgress(0);
    void loader.offsetWidth;
    loader.classList.add("is-active");

    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2.35);
      setProgress(eased * 100);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setProgress(100);
        hideTimer = setTimeout(() => {
          loader.classList.add("is-hidden");
        }, 420);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  // Initial load splash
  playLoader(3400);

  // Replay splash when clicking brand logo or "Trang chủ"
  document.querySelectorAll('.brand, #nav-links a[href="#dau-trang"], #nav-links a[href="#top"]').forEach((link) => {
    link.addEventListener("click", () => {
      playLoader(2600);
    });
  });
})();
// Animated Vietnamese dot-separated count-up numbers when scrolled into view.
(() => {
  const nums = [...document.querySelectorAll(".count-num[data-count]")];
  if (!nums.length) return;
  const fmt = new Intl.NumberFormat("vi-VN");
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function formatVal(el, val) {
    return (el.dataset.prefix || "") + fmt.format(Math.round(val)) + (el.dataset.suffix || "");
  }

  function animate(el) {
    const target = Number(el.dataset.count) || 0;
    if (reduced || target <= 0) {
      el.textContent = formatVal(el, target);
      return;
    }
    const duration = target >= 100000 ? 1500 : target >= 1000 ? 1250 : 900;
    const start = performance.now();
    function step(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3.2);
      el.textContent = formatVal(el, target * eased);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = formatVal(el, target);
    }
    requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animate(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.35 });
    nums.forEach((el) => {
      el.textContent = formatVal(el, 0);
      io.observe(el);
    });
  } else {
    nums.forEach((el) => (el.textContent = formatVal(el, Number(el.dataset.count) || 0)));
  }
})();
// Animate KPI & funnel numbers inside project dossier modals whenever opened or switched.
(() => {
  const modal = document.querySelector("dialog.special");
  if (!modal) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const numTokenRe = /([~]?)(\d+(?:[.,]\d+)?)([kKmMnN%+]*)/g;

  function animateTextNode(el) {
    if (el.dataset.counted === "1") return;
    const raw = (el.dataset.rawVal || el.textContent || "").trim();
    if (!raw) return;
    el.dataset.rawVal = raw;

    // Collect numeric tokens inside this label (supports "~20k → ~14k", "~8,4K", "~1,8%", "300+", "2/2")
    if (raw.includes("/") || !/\d/.test(raw)) return;
    const matches = [...raw.matchAll(numTokenRe)];
    if (!matches.length) return;
    el.dataset.counted = "1";
    if (reduced) return;

    const parts = matches.map((m) => {
      const sep = m[2].includes(",") ? "," : m[2].includes(".") ? "." : "";
      const decimals = sep ? m[2].split(sep)[1].length : 0;
      const num = parseFloat(m[2].replace(",", "."));
      return { start: m.index, len: m[0].length, prefix: m[1], target: num, sep, decimals, suffix: m[3] };
    });

    const duration = 1150;
    const t0 = performance.now();
    function renderAt(progress) {
      let out = "";
      let cursor = 0;
      for (const p of parts) {
        out += raw.slice(cursor, p.start);
        const cur = p.target * progress;
        let numStr = p.decimals > 0 ? cur.toFixed(p.decimals) : String(Math.round(cur));
        if (p.sep === ",") numStr = numStr.replace(".", ",");
        out += p.prefix + numStr + p.suffix;
        cursor = p.start + p.len;
      }
      out += raw.slice(cursor);
      el.textContent = out;
    }

    renderAt(0);
    function step(now) {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - t, 3.2);
      if (t < 1) {
        renderAt(eased);
        requestAnimationFrame(step);
      } else {
        el.textContent = raw;
      }
    }
    requestAnimationFrame(step);
  }

  function runModalCounters() {
    if (!modal.open) return;
    const targets = modal.querySelectorAll(".case-kpis .kpi strong, .funnel-cell strong");
    targets.forEach((el, i) => {
      setTimeout(() => animateTextNode(el), i * 35);
    });
  }

  const mo = new MutationObserver(() => {
    if (modal.open) requestAnimationFrame(runModalCounters);
  });
  mo.observe(modal, { attributes: true, attributeFilter: ["open"], childList: true, subtree: true });
})();
// Extra hook: trigger modal counters immediately on open/next/prev clicks.
(() => {
  const modal = document.querySelector("dialog.special");
  if (!modal) return;
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-open], .special-bottom button")) {
      setTimeout(() => {
        if (!modal.open) return;
        modal.querySelectorAll(".case-kpis .kpi strong, .funnel-cell strong").forEach((el) => {
          delete el.dataset.counted;
        });
        modal.dispatchEvent(new Event("transitionend"));
      }, 90);
    }
  });
})();
// Toggle quick-contact popover when clicking the floating 3D mascot buddy.
(() => {
  const widget = document.getElementById("mascot-widget");
  const btn = widget?.querySelector(".mascot-buddy");
  const pop = document.getElementById("mascot-popover");
  const closeBtn = pop?.querySelector(".mp-close");
  if (!widget || !btn || !pop) return;

  function setOpen(open) {
    pop.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(pop.hidden);
  });
  closeBtn?.addEventListener("click", () => setOpen(false));
  document.addEventListener("click", (e) => {
    if (!pop.hidden && !widget.contains(e.target)) setOpen(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !pop.hidden) setOpen(false);
  });
})();
// Sync mini 3D lion mascot along the header scroll-progress bar.
(() => {
  const el = document.getElementById("scroll-mascot");
  if (!el) return;
  let lastY = window.scrollY;
  let stopTimer = 0;
  let ticking = false;

  function update() {
    ticking = false;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const y = window.scrollY;
    const ratio = Math.max(0, Math.min(1, y / maxScroll));
    const maxX = Math.max(0, window.innerWidth - el.offsetWidth - 10);
    const x = 6 + ratio * maxX;
    el.style.transform = "translate3d(" + x.toFixed(1) + "px, 0, 0)";
    el.classList.toggle("is-shown", y > 24);
    el.classList.toggle("dir-up", y < lastY - 1);
    if (Math.abs(y - lastY) > 1) {
      el.classList.add("is-moving");
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => el.classList.remove("is-moving"), 180);
    }
    lastY = y;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener("resize", () => requestAnimationFrame(update), { passive: true });
  update();
})();
// Keep #dat-dich-vu detail panels collapsed until the user picks a platform/goal or searches.
(() => {
  const sec = document.getElementById("dat-dich-vu");
  if (!sec) return;
  let lastKey = null;

  sec.addEventListener("click", (e) => {
    const pick = e.target.closest(".channel-row button, .goal-list button, .choice");
    if (!pick) return;
    const key = pick.id || pick.getAttribute("aria-controls") || pick.textContent.trim();
    if (sec.classList.contains("is-collapsed")) {
      sec.classList.remove("is-collapsed");
      lastKey = key;
      if (pick.getAttribute("aria-expanded") === "true") {
        e.stopImmediatePropagation();
        e.stopPropagation();
      }
      return;
    }
    if (lastKey === key) {
      sec.classList.add("is-collapsed");
      lastKey = null;
    } else {
      lastKey = key;
    }
  }, true);

  const search = sec.querySelector('input[type="search"], .finder input');
  if (search) {
    search.addEventListener("input", () => {
      if (search.value.trim().length > 0) {
        sec.classList.remove("is-collapsed");
      }
    });
  }
})();
// Collaborative Figma-style CONTINUOUS ULTRA-SMOOTH AUTO-BUILD tour:
// glides at one constant uniform speed from top to bottom while cursors drag & drop every section,
// displays a friendly speech bubble above the floating bottom-right lion mascot,
// then smoothly glides back to top, removes the bubble, unlocks interaction, and never repeats.
(() => {
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  const isMobile = window.innerWidth < 720;
  const HELPER_COUNT = isMobile ? 16 : 30;
  const COLORS = ["#0d5be1", "#2f89ff", "#00a6d6", "#5856d6", "#0b2c63", "#16a34a", "#f59e0b", "#ec4899"];
  const TAGS = ["Layout", "Ads", "Grid", "UI", "SEO", "Copy", "Data", "Align", "Snap", "Flow", "CTA", "Card"];

  const TARGET_SELECTOR =
    ".hero .eyeline, .hero h1, .hero .intro > p, .hero .actions, .hero .hero-art, " +
    ".proof-stat, #du-an .filters, #du-an .project, " +
    ".service-map, .service-stage, .booking .finder, .booking .channel-bar, " +
    ".about .about-photo, .about .story, .voice-rail, " +
    ".business-head, #tuong-tac .sector-heading, .network, .consult, " +
    "#san-pham-ai .sector-heading, #san-pham-ai .product-filters, #san-pham-ai .product, " +
    ".roadmap-steps article, .contact .wrap";

  const blocks = [...document.querySelectorAll(TARGET_SELECTOR)];
  if (!blocks.length) return;

  let started = false;
  let finished = false;
  const built = new WeakSet();
  let ghostLayer = null;
  let layer = null;
  let lockEl = null;
  let hudEl = null;
  let hudPct = null;
  let hudLabel = null;
  let mascotBubble = null;
  const helpers = [];

  // Single clean scroll call per frame avoids triple-write micro-stutter on Chrome/Edge
  function jumpY(y) {
    try {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
    } catch (e) {
      window.scrollTo(0, y);
    }
  }

  document.documentElement.classList.add("swarm-prep", "swarm-locking");
  jumpY(0);

  blocks.forEach((el, idx) => {
    const isHero = !!el.closest(".hero");
    const isRight = el.classList.contains("hero-art") || (idx % 2 === 1);
    const sx = isHero
      ? (el.classList.contains("hero-art") ? (isMobile ? 100 : 190) : (isMobile ? -80 : -160))
      : ((isRight ? 1 : -1) * (isMobile ? 55 : 115 + (idx % 3) * 20));
    const sy = isHero
      ? (el.matches(".intro > p, .actions") ? 65 : (el.matches(".eyeline") ? -45 : 30))
      : (30 + (idx % 3) * 16);
    const sr = ((idx % 2 === 0 ? -1 : 1) * (isHero ? 2.4 : 1.5));
    el.style.setProperty("--sx", sx + "px");
    el.style.setProperty("--sy", sy + "px");
    el.style.setProperty("--sr", sr + "deg");
    el.classList.add("swarm-block-ready");
  });

  function blockScroll(e) {
    if (finished) return;
    e.preventDefault();
  }
  function blockKeys(e) {
    if (finished) return;
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Space", " ", "Home", "End"].includes(e.key)) {
      e.preventDefault();
    }
  }
  window.addEventListener("wheel", blockScroll, { passive: false });
  window.addEventListener("touchmove", blockScroll, { passive: false });
  window.addEventListener("keydown", blockKeys, { passive: false });

  function setupOverlays() {
    lockEl = document.createElement("div");
    lockEl.className = "swarm-input-lock";
    lockEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(lockEl);

    ghostLayer = document.createElement("div");
    ghostLayer.className = "swarm-ghost-layer";
    ghostLayer.setAttribute("aria-hidden", "true");
    ghostLayer.style.height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) + "px";
    document.body.appendChild(ghostLayer);

    layer = document.createElement("div");
    layer.className = "cursor-swarm-layer";
    layer.setAttribute("aria-hidden", "true");
    for (let i = 0; i < HELPER_COUNT; i++) {
      const el = document.createElement("span");
      const color = COLORS[i % COLORS.length];
      el.className = i % 2 === 0 ? "swarm-cursor has-tag" : "swarm-cursor";
      el.style.setProperty("--c", color);
      if (i % 2 === 0) el.dataset.tag = TAGS[i % TAGS.length];
      el.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none">' +
        '<path d="M4 3l16 7-7 2-3 8L4 3z" fill="' + color + '" stroke="#ffffff" stroke-width="1.7" stroke-linejoin="round"/>' +
        "</svg>";
      layer.appendChild(el);
      helpers.push({ el, timer: 0 });
    }
    document.body.appendChild(layer);

    hudEl = document.createElement("div");
    hudEl.className = "swarm-hud";
    hudEl.setAttribute("aria-hidden", "true");
    hudEl.innerHTML = '<i></i><span class="lbl">Đang dựng giao diện Portfolio...</span><b>0%</b>';
    hudLabel = hudEl.querySelector(".lbl");
    hudPct = hudEl.querySelector("b");
    document.body.appendChild(hudEl);

    // Guarantee the floating bottom-right mascot widget sits directly under <body> so no block transform can hide it
    const mw = document.getElementById("mascot-widget");
    if (mw && mw.parentElement !== document.body) {
      document.body.appendChild(mw);
    }
    // Friendly speech bubble right above the bottom-right floating lion mascot
    mascotBubble = document.createElement("div");
    mascotBubble.className = "mascot-tour-bubble";
    mascotBubble.setAttribute("aria-hidden", "true");
    mascotBubble.textContent = "Em Hồng Sơn xin mời mọi người xem qua sơ bộ Portfolio trước ạ";
    document.body.appendChild(mascotBubble);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (mascotBubble && !finished) mascotBubble.classList.add("is-visible");
      });
    });
  }

  function getMascotOrigin() {
    const btn = document.querySelector("#mascot-widget .mascot-buddy");
    if (btn) {
      const r = btn.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.42 };
      }
    }
    return { x: window.innerWidth - 48, y: window.innerHeight - 62 };
  }

  function sendHelperCursors(vpRect, count) {
    if (finished || !layer) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const origin = getMascotOrigin();

    for (let k = 0; k < count; k++) {
      const h = helpers[Math.floor(Math.random() * helpers.length)];
      clearTimeout(h.timer);
      const tx = Math.max(10, Math.min(vw - 26, vpRect.left + Math.random() * Math.max(40, vpRect.width)));
      const ty = Math.max(16, Math.min(vh - 26, vpRect.top + Math.random() * Math.max(30, vpRect.height)));
      const snapX = tx + (Math.random() - 0.5) * 20;
      const snapY = ty + (Math.random() - 0.5) * 14;

      // Launch straight out of the bottom-right lion mascot!
      h.el.style.transition = "none";
      h.el.style.transform = "translate3d(" + origin.x.toFixed(0) + "px," + origin.y.toFixed(0) + "px,0) scale(0.35)";
      h.el.style.opacity = "0";

      const delay = 18 + k * 28;
      h.timer = setTimeout(() => {
        if (finished) return;
        requestAnimationFrame(() => {
          if (finished) return;
          h.el.style.transition = "transform 0.58s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.16s ease";
          h.el.style.opacity = "0.96";
          h.el.style.transform = "translate3d(" + tx.toFixed(0) + "px," + ty.toFixed(0) + "px,0) scale(1)";
          h.timer = setTimeout(() => {
            if (finished) return;
            // Small snap/adjust click at the block
            h.el.style.transition = "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)";
            h.el.style.transform = "translate3d(" + snapX.toFixed(0) + "px," + snapY.toFixed(0) + "px,0) scale(1)";
            h.timer = setTimeout(() => {
              if (finished) return;
              // Recall straight back INTO the mascot!
              const back = getMascotOrigin();
              h.el.style.transition = "transform 0.52s cubic-bezier(0.55, 0, 0.85, 0.35), opacity 0.42s ease";
              h.el.style.transform = "translate3d(" + back.x.toFixed(0) + "px," + back.y.toFixed(0) + "px,0) scale(0.28)";
              h.el.style.opacity = "0";
            }, 300);
          }, 560);
        });
      }, delay);
    }
  }
  function buildElementWithRect(el, idxHint, r) {
    if (finished || built.has(el)) return;
    built.add(el);

    const sx = parseFloat(el.style.getPropertyValue("--sx")) || 0;
    const sy = parseFloat(el.style.getPropertyValue("--sy")) || 0;
    const sr = el.style.getPropertyValue("--sr") || "0deg";
    const w = Math.max(40, Math.round(r.width));
    const h = Math.max(24, Math.round(r.height));
    const vpLeft = r.left - sx;
    const vpTop = r.top - sy;
    const docLeft = vpLeft + window.scrollX;
    const docTop = vpTop + window.scrollY;
    const color = COLORS[(idxHint || 0) % COLORS.length];
    const tag = TAGS[(idxHint || 0) % TAGS.length];

    const onScreen = vpTop < window.innerHeight + 180 && (vpTop + h) > -220;
    if (onScreen && ghostLayer) {
      const ghost = document.createElement("div");
      ghost.className = "swarm-ghost-box";
      ghost.style.left = docLeft.toFixed(1) + "px";
      ghost.style.top = docTop.toFixed(1) + "px";
      ghost.style.width = w + "px";
      ghost.style.height = h + "px";
      ghost.style.transform = "translate3d(" + sx + "px," + sy + "px,0) rotate(" + sr + ") scale(0.9)";
      ghost.innerHTML =
        '<i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i>' +
        '<span class="dim">' + w + " × " + h + "</span>" +
        '<span class="grab-cursor" style="--c:' + color + '" data-tag="' + tag + '">' +
        '<svg viewBox="0 0 24 24" fill="none">' +
        '<path d="M4 3l16 7-7 2-3 8L4 3z" fill="' + color + '" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>' +
        "</svg></span>";
      ghostLayer.appendChild(ghost);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          ghost.style.transition = "transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease";
          ghost.style.opacity = "1";
          ghost.style.transform = "translate3d(0,0,0) rotate(0deg) scale(1)";
        });
      });

      sendHelperCursors({ left: vpLeft, top: vpTop, width: w, height: h }, isMobile ? 1 : 2);
      setTimeout(() => {
        ghost.style.transition = "opacity 0.26s ease";
        ghost.style.opacity = "0";
        setTimeout(() => ghost.remove(), 280);
      }, 940);
    }

    el.classList.remove("swarm-block-ready");
    el.classList.add("swarm-block-dragging");
    setTimeout(() => {
      el.classList.remove("swarm-block-dragging");
      el.classList.add("swarm-block-placed");
    }, 960);
  }

  function sweepVisibleBlocks() {
    const vh = window.innerHeight;
    const toBuild = [];
    for (let i = 0; i < blocks.length; i++) {
      const el = blocks[i];
      if (built.has(el)) continue;
      const r = el.getBoundingClientRect();
      const sy = parseFloat(el.style.getPropertyValue("--sy")) || 0;
      const vpTop = r.top - sy;
      if (vpTop < vh * 0.96 && (vpTop + r.height) > -260) {
        toBuild.push([el, i, r]);
      }
    }
    for (let j = 0; j < toBuild.length; j++) {
      buildElementWithRect(toBuild[j][0], toBuild[j][1], toBuild[j][2]);
    }
  }

  function finishTour() {
    if (finished) return;
    finished = true;
    window.removeEventListener("wheel", blockScroll);
    window.removeEventListener("touchmove", blockScroll);
    window.removeEventListener("keydown", blockKeys);
    document.documentElement.classList.remove("swarm-prep", "swarm-locking");

    blocks.forEach((el) => {
      el.classList.remove("swarm-block-ready", "swarm-block-dragging");
      el.classList.add("swarm-block-placed");
    });

    jumpY(0);

    if (hudPct) hudPct.textContent = "100%";
    if (hudLabel) hudLabel.textContent = "Hoàn tất!";
    const home = getMascotOrigin();
    helpers.forEach((h) => {
      clearTimeout(h.timer);
      h.el.style.transition = "transform 0.45s cubic-bezier(0.55, 0, 0.85, 0.35), opacity 0.42s ease";
      h.el.style.transform = "translate3d(" + home.x.toFixed(0) + "px," + home.y.toFixed(0) + "px,0) scale(0.2)";
      h.el.style.opacity = "0";
    });
    if (layer) layer.classList.add("is-done");
    if (ghostLayer) ghostLayer.classList.add("is-done");
    if (hudEl) hudEl.classList.add("is-done");
    if (mascotBubble) {
      mascotBubble.classList.remove("is-visible");
      mascotBubble.classList.add("is-done");
    }
    if (lockEl) lockEl.remove();
    setTimeout(() => {
      if (layer) layer.remove();
      if (ghostLayer) ghostLayer.remove();
      if (hudEl) hudEl.remove();
      if (mascotBubble) mascotBubble.remove();
    }, 450);
  }

  let paused = false;
  let pausedAt = 0;
  let totalPausedMs = 0;
  let tourT0 = 0;
  const TOUR_BUBBLE_DEFAULT = "Em Hồng Sơn xin mời mọi người xem qua sơ bộ Portfolio trước ạ";
  const TOUR_BUBBLE_PAUSED  = "Đang tạm dừng — bấm lại để tiếp tục ạ";

  function togglePause() {
    if (!started || finished) return;
    if (!paused) {
      paused = true;
      pausedAt = performance.now();
      // Unlock the whole website so the visitor can scroll, click cards, and read normally!
      if (lockEl) lockEl.style.pointerEvents = "none";
      document.documentElement.classList.remove("swarm-locking");
      window.removeEventListener("wheel", blockScroll);
      window.removeEventListener("touchmove", blockScroll);
      window.removeEventListener("keydown", blockKeys);
      blocks.forEach((el) => {
        if (el.classList.contains("swarm-block-ready")) {
          el.classList.remove("swarm-block-ready");
          el.classList.add("swarm-block-placed");
        }
      });
      if (hudEl) hudEl.classList.add("is-paused");
      if (hudLabel) hudLabel.textContent = "Đã tạm dừng · Bấm vào đây để chạy tiếp";
      if (mascotBubble) mascotBubble.textContent = "Anh/chị xem tự nhiên ạ · Bấm thanh xanh để chạy tiếp";
    } else {
      paused = false;
      totalPausedMs += (performance.now() - pausedAt);
      // Re-engage smooth auto-build tour lock from current progress
      if (lockEl) lockEl.style.pointerEvents = "all";
      document.documentElement.classList.add("swarm-locking");
      window.addEventListener("wheel", blockScroll, { passive: false });
      window.addEventListener("touchmove", blockScroll, { passive: false });
      window.addEventListener("keydown", blockKeys, { passive: false });
      if (hudEl) hudEl.classList.remove("is-paused");
      if (mascotBubble) mascotBubble.textContent = TOUR_BUBBLE_DEFAULT;
    }
  }

  function startTour() {
    if (started || finished) return;
    started = true;
    setupOverlays();
    jumpY(0);

    // Click anywhere on the transparent shield or HUD pill (or press Space) to Pause / Resume
    if (lockEl) {
      lockEl.title = "Bấm để tạm dừng / tiếp tục";
      lockEl.addEventListener("click", (e) => {
        e.preventDefault();
        togglePause();
      });
    }
    if (hudEl) {
      hudEl.style.pointerEvents = "auto";
      hudEl.style.cursor = "pointer";
      hudEl.title = "Bấm để tạm dừng / tiếp tục";
      hudEl.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        togglePause();
      });
    }
    window.addEventListener("keydown", function onPauseKey(e) {
      if (finished) {
        window.removeEventListener("keydown", onPauseKey);
        return;
      }
      if ((e.key === " " || e.code === "Space") && !e.target.closest("input, textarea, select, [contenteditable]")) {
        e.preventDefault();
        togglePause();
      }
    });

    const HERO_MS = 2000;
    const DOWN_MS = 22000;
    const RETURN_MS = 2200;
    const TOTAL_MS = HERO_MS + DOWN_MS + RETURN_MS; // ~26.2s total butter-smooth tour

    const heroBlocks = blocks.filter((el) => !!el.closest(".hero"));
    heroBlocks.forEach((el, idx) => {
      setTimeout(() => {
        if (!finished && !built.has(el)) {
          buildElementWithRect(el, idx, el.getBoundingClientRect());
        }
      }, 80 + idx * 220);
    });

    tourT0 = performance.now();
    let lastSweep = 0;
    let lastPct = -1;
    function easeInOutQuad(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function frame(now) {
      if (finished) return;
      if (paused) {
        requestAnimationFrame(frame);
        return;
      }
      const elapsed = now - tourT0 - totalPausedMs;
      const pct = Math.min(100, Math.round((elapsed / TOTAL_MS) * 100));
      if (pct !== lastPct && hudPct) {
        lastPct = pct;
        hudPct.textContent = pct + "%";
      }

      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

      if (elapsed < HERO_MS) {
        if (hudLabel) hudLabel.textContent = "Đang dựng mở đầu · Bấm để dừng";
      } else if (elapsed < HERO_MS + DOWN_MS) {
        const p = (elapsed - HERO_MS) / DOWN_MS;
        jumpY(maxScroll * p);
        if (now - lastSweep > 90) {
          lastSweep = now;
          sweepVisibleBlocks();
        }
        if (hudLabel) hudLabel.textContent = "Đang dựng website · Bấm để dừng";
      } else if (elapsed < TOTAL_MS) {
        blocks.forEach((el, idx) => {
          if (!built.has(el)) buildElementWithRect(el, idx, el.getBoundingClientRect());
        });
        const p = (elapsed - HERO_MS - DOWN_MS) / RETURN_MS;
        jumpY(maxScroll * (1 - easeInOutQuad(p)));
        if (hudLabel) hudLabel.textContent = "Hoàn thiện & về đầu trang...";
      } else {
        finishTour();
        return;
      }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }
  const loader = document.getElementById("brand-loader");
  if (!loader) {
    setTimeout(startTour, 180);
  } else {
    const check = setInterval(() => {
      if (loader.classList.contains("is-hidden")) {
        clearInterval(check);
        setTimeout(startTour, 360);
      }
    }, 100);
    setTimeout(() => { clearInterval(check); startTour(); }, 6500);
  }
})();


// Allow clicking anywhere on a project card (including its photo/title/pills) to open its dossier modal
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-open], a, button")) return;
  const card = e.target.closest("#du-an .project");
  if (!card) return;
  const btn = card.querySelector("[data-open]");
  if (btn) btn.click();
});
