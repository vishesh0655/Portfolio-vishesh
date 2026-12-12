/* ==========================================================================
   Motion engine — one rAF, passive scroll, everything optional.
   Reveals, staggered entrances, sticky stack scaling, scroll marquee,
   count-ups, a scroll progress rail and the hero signal canvas.
   ========================================================================== */
(() => {
  "use strict";

  const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduce = reduceQuery.matches;

  const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  /* ---------------------------------------------------------------- *
   * 1. Release entrance animations so hover transforms work again.
   * ---------------------------------------------------------------- */
  const appears = [...document.querySelectorAll(".appear")];
  for (const el of appears) {
    el.addEventListener("animationend", () => el.classList.add("is-in"), { once: true });
  }
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const el of appears) {
      const animations = el.getAnimations ? el.getAnimations() : [];
      if (!animations.some((animation) => animation.playState === "running")) {
        el.classList.add("is-in");
      }
    }
  }));

  /* ---------------------------------------------------------------- *
   * 2. Staggered groups + viewport reveals.
   * ---------------------------------------------------------------- */
  for (const group of document.querySelectorAll("[data-stagger]")) {
    const step = Number(group.dataset.stagger) || 0;
    const base = Number(group.dataset.staggerBase) || 0;
    [...group.querySelectorAll("[data-reveal]")].forEach((el, index) => {
      el.style.setProperty("--d", `${base + index * step}ms`);
    });
  }

  const reveals = [...document.querySelectorAll("[data-reveal]")];
  if (reveals.length && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    for (const el of reveals) revealObserver.observe(el);
  } else {
    for (const el of reveals) el.classList.add("is-in");
  }

  /* ---------------------------------------------------------------- *
   * 3. Count-ups for the stat strip.
   * ---------------------------------------------------------------- */
  const counters = [...document.querySelectorAll("[data-count]")];
  const formatCount = (el, value) => {
    const decimals = Number(el.dataset.decimals || 0);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    el.textContent = prefix + value.toFixed(decimals) + suffix;
  };
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduce) { formatCount(el, target); return; }
    const duration = Number(el.dataset.duration || 1500);
    const start = performance.now();
    const step = (now) => {
      const progress = clamp01((now - start) / duration);
      formatCount(el, target * easeOut(progress));
      if (progress < 1) requestAnimationFrame(step);
      else formatCount(el, target);
    };
    requestAnimationFrame(step);
  };
  if (counters.length && "IntersectionObserver" in window) {
    const countObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        runCounter(entry.target);
        countObserver.unobserve(entry.target);
      }
    }, { threshold: 0.6 });
    for (const el of counters) countObserver.observe(el);
  }

  /* ---------------------------------------------------------------- *
   * 4. Scroll-linked marquee: tripled rows, opposing directions.
   * ---------------------------------------------------------------- */
  const marquee = document.querySelector("[data-marquee]");
  let marqueeRows = [];
  if (marquee) {
    marqueeRows = [...marquee.querySelectorAll(".m-row")];
    for (const row of marqueeRows) {
      const originals = [...row.children];
      for (let copy = 0; copy < 2; copy++) {
        for (const node of originals) {
          const clone = node.cloneNode(true);
          clone.setAttribute("aria-hidden", "true");
          row.append(clone);
        }
      }
      row.style.transform = "translate3d(-33.3333%, 0, 0)";
    }
  }

  /* ---------------------------------------------------------------- *
   * 5. Sticky stack of project cards.
   * ---------------------------------------------------------------- */
  const stack = document.querySelector("[data-stack]");
  const stackCards = stack ? [...stack.querySelectorAll(".stack-card")] : [];
  const desktopStack = () => window.matchMedia("(min-width: 721px)").matches;

  /* ---------------------------------------------------------------- *
   * 6. Scroll choreography.
   * ---------------------------------------------------------------- */
  const progressFill = document.querySelector(".scroll-progress i");
  const hero = document.querySelector(".hero");
  const heroCopy = document.querySelector(".hero-copy");
  const signalShell = document.querySelector(".signal-shell");
  const steps = document.querySelector("[data-steps]");

  let ticking = false;
  let lastScroll = -1;

  function update() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    const vh = window.innerHeight;

    if (y !== lastScroll) {
      lastScroll = y;
      document.body.classList.toggle("is-scrolled", y > 24);
    }

    if (progressFill) {
      const max = document.documentElement.scrollHeight - vh;
      progressFill.style.setProperty("--p", max > 0 ? clamp01(y / max).toFixed(4) : "0");
    }

    if (hero) {
      const height = hero.offsetHeight || vh;
      const p = clamp01(y / Math.max(1, height * 0.85));
      if (!reduce) {
        if (heroCopy) {
          heroCopy.style.transform = `translate3d(0, ${(-p * 26).toFixed(2)}px, 0)`;
          heroCopy.style.opacity = String(clamp01(1 - p * 0.55));
        }
        if (signalShell) {
          signalShell.style.transform =
            `translate3d(0, ${(-p * 52).toFixed(2)}px, 0) scale(${(1 - p * 0.07).toFixed(4)})`;
        }
      }
    }

    if (stackCards.length && desktopStack()) {
      const rect = stack.getBoundingClientRect();
      const total = Math.max(1, rect.height - vh);
      const p = clamp01(-rect.top / total);
      const count = stackCards.length;
      stackCards.forEach((card, index) => {
        const target = 1 - (count - 1 - index) * 0.035;
        const span = 1 - index / count;
        const t = reduce ? 1 : clamp01((p - index / count) / Math.max(0.001, span));
        const scale = 1 + (target - 1) * t;
        card.style.transform = `scale(${scale.toFixed(4)})`;
      });
    } else if (stackCards.length) {
      for (const card of stackCards) card.style.transform = "";
    }

    if (marqueeRows.length && !reduce) {
      const rect = marquee.getBoundingClientRect();
      const offset = (vh - rect.top) * 0.32;
      for (const row of marqueeRows) {
        const dir = Number(row.dataset.dir) || 1;
        row.style.transform = `translate3d(calc(-33.3333% + ${(offset * dir).toFixed(1)}px), 0, 0)`;
      }
    }

    if (steps) {
      const rect = steps.getBoundingClientRect();
      const p = clamp01((vh * 0.72 - rect.top) / Math.max(1, rect.height * 0.92));
      steps.style.setProperty("--p", p.toFixed(4));
    }
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => {
    requestUpdate();
    sizeSignal();
  }, { passive: true });

  /* ---------------------------------------------------------------- *
   * 7. The hero signal canvas.
   * ---------------------------------------------------------------- */
  const canvas = document.getElementById("signal");
  const hzOut = document.querySelector("[data-hz]");
  let sizeSignal = () => {};
  let signalRunning = false;

  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    const pointer = { x: -1, y: -1, active: false, u: 0.5 };
    let width = 1;
    let height = 1;
    let raf = 0;
    let visible = true;
    let clock = 0;
    let lastFrame = 0;
    let hzTimer = 0;

    const traces = [
      { rgb: "180, 158, 255", alpha: 0.92, amp: 0.17, base: 0.31, freq: 3.1, speed: 0.00085, glow: 4 },
      { rgb: "180, 158, 255", alpha: 0.25, amp: 0.1, base: 0.58, freq: 5.4, speed: -0.00062, glow: 0 },
      { rgb: "144, 196, 255", alpha: 0.16, amp: 0.07, base: 0.79, freq: 8.6, speed: 0.00115, glow: 0 }
    ];

    sizeSignal = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const waveform = (u, trace, t) => {
      const wave =
        Math.sin(u * Math.PI * trace.freq * 2 + t * trace.speed) * 0.55 +
        Math.sin(u * Math.PI * trace.freq * 5.1 + t * trace.speed * 1.7 + 1.2) * 0.22 +
        Math.sin(u * Math.PI * trace.freq * 11.3 + t * trace.speed * 2.4 + 2.4) * 0.07;
      const near = pointer.active ? Math.exp(-Math.pow((u - pointer.u) / 0.17, 2)) : 0;
      const ripple = near * Math.sin((u - pointer.u) * 96 + t * 0.011) * 0.42;
      return { y: trace.base + (wave + ripple) * trace.amp * (1 + near * 1.6), near };
    };

    const paint = (t) => {
      ctx.clearRect(0, 0, width, height);

      // Soft mint glow behind the trace, then the traces themselves.
      for (const trace of traces) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 2) {
          const point = waveform(x / width, trace, t);
          const y = point.y * height;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${trace.rgb}, ${trace.alpha})`;
        ctx.lineWidth = trace.glow ? 1.6 : 1.1;
        ctx.lineJoin = "round";
        ctx.shadowColor = trace.glow ? `rgba(${trace.rgb}, .55)` : "transparent";
        ctx.shadowBlur = trace.glow;
        ctx.stroke();
        ctx.shadowBlur = 0;

        if (trace.glow) {
          ctx.lineTo(width, height);
          ctx.lineTo(0, height);
          ctx.closePath();
          const fill = ctx.createLinearGradient(0, height * 0.2, 0, height);
          fill.addColorStop(0, `rgba(${trace.rgb}, .13)`);
          fill.addColorStop(1, `rgba(${trace.rgb}, 0)`);
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }

      // Pointer cursor line: only while the pointer is inside the frame.
      if (pointer.active) {
        const x = pointer.u * width;
        const line = ctx.createLinearGradient(0, 0, 0, height);
        line.addColorStop(0, "rgba(180, 158, 255, 0)");
        line.addColorStop(0.5, "rgba(180, 158, 255, .22)");
        line.addColorStop(1, "rgba(180, 158, 255, 0)");
        ctx.strokeStyle = line;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x, pointer.y * height, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(180, 158, 255, .95)";
        ctx.fill();
      }

      // Live readout, refreshed a few times a second.
      if (hzOut && t - hzTimer > 900) {
        hzTimer = t;
        const value = 9.6 + Math.sin(t * 0.00042) * 0.9 + Math.sin(t * 0.0017) * 0.22;
        hzOut.textContent = value.toFixed(1);
      }
    };

    const frame = (now) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const delta = lastFrame ? Math.min(64, now - lastFrame) : 16;
      lastFrame = now;
      clock += delta;
      paint(clock);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (raf || reduce || !visible) return;
      lastFrame = 0;
      raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };

    canvas.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = clamp01((event.clientY - rect.top) / Math.max(1, rect.height));
      pointer.u = clamp01(pointer.x / Math.max(1, rect.width));
      pointer.active = true;
    }, { passive: true });

    canvas.addEventListener("pointerleave", () => {
      pointer.active = false;
    }, { passive: true });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible) start();
        else stop();
      }, { threshold: 0 }).observe(canvas);
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });

    reduceQuery.addEventListener("change", (event) => {
      reduce = event.matches;
      if (reduce) stop();
      else start();
      requestUpdate();
    });

    sizeSignal();
    // Measure once more after fonts settle so the canvas is never squashed.
    document.fonts?.ready.then(() => {
      sizeSignal();
      if (reduce) paint(0);
      else start();
    });
    if (reduce) paint(0);
  }

  /* ---------------------------------------------------------------- *
   * 7b. Compact traces for the project artwork: same waveform language
   *     as the hero, without pointer input. One shared loop.
   * ---------------------------------------------------------------- */
  const cardPalettes = {
    violet: [
      { rgb: "181, 168, 255", alpha: .95, amp: .2, base: .3, freq: 2.6, speed: .0008, glow: 16 },
      { rgb: "181, 168, 255", alpha: .42, amp: .12, base: .56, freq: 4.8, speed: -.0006, glow: 0 },
      { rgb: "214, 196, 255", alpha: .3, amp: .08, base: .78, freq: 7.6, speed: .00105, glow: 0 }
    ],
    mint: [
      { rgb: "180, 158, 255", alpha: .95, amp: .2, base: .3, freq: 2.8, speed: .0008, glow: 16 },
      { rgb: "180, 158, 255", alpha: .42, amp: .12, base: .56, freq: 5, speed: -.0006, glow: 0 },
      { rgb: "144, 196, 255", alpha: .3, amp: .08, base: .78, freq: 7.8, speed: .00105, glow: 0 }
    ]
  };

  const cardTraces = [];
  const cardCanvases = [...document.querySelectorAll("canvas[data-trace]")];

  for (const el of cardCanvases) {
    const ctx = el.getContext && el.getContext("2d");
    if (!ctx) continue;
    const trace = {
      ctx,
      rows: cardPalettes[el.dataset.trace] || cardPalettes.violet,
      w: 1,
      h: 1,
      active: false
    };

    trace.size = () => {
      const rect = el.getBoundingClientRect();
      trace.w = Math.max(1, Math.round(rect.width));
      trace.h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.round(trace.w * dpr);
      el.height = Math.round(trace.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    trace.paint = (time) => {
      const { w, h } = trace;
      ctx.clearRect(0, 0, w, h);
      for (const row of trace.rows) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const u = x / w;
          const wave =
            Math.sin(u * Math.PI * row.freq * 2 + time * row.speed) * 0.55 +
            Math.sin(u * Math.PI * row.freq * 5.1 + time * row.speed * 1.7 + 1.2) * 0.22 +
            Math.sin(u * Math.PI * row.freq * 11.3 + time * row.speed * 2.4 + 2.4) * 0.08;
          const y = (row.base + wave * row.amp) * h;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${row.rgb}, ${row.alpha})`;
        ctx.lineWidth = row.glow ? 1.5 : 1;
        ctx.lineJoin = "round";
        if (row.glow) {
          ctx.shadowColor = `rgba(${row.rgb}, .5)`;
          ctx.shadowBlur = row.glow;
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        if (row.glow) {
          ctx.lineTo(w, h);
          ctx.lineTo(0, h);
          ctx.closePath();
          const fill = ctx.createLinearGradient(0, h * 0.2, 0, h);
          fill.addColorStop(0, `rgba(${row.rgb}, .16)`);
          fill.addColorStop(1, `rgba(${row.rgb}, 0)`);
          ctx.fillStyle = fill;
          ctx.fill();
        }
      }
    };

    trace.start = () => {
      trace.size();
      if (reduce) {
        trace.paint(0);
        return;
      }
      trace.active = true;
      ensureCardLoop();
    };

    trace.stop = () => {
      trace.active = false;
    };

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) trace.start();
        else trace.stop();
      }, { threshold: 0.05 }).observe(el);
    } else {
      trace.start();
    }

    cardTraces.push(trace);
  }

  let cardRaf = 0;
  let cardClock = 0;
  let cardLast = 0;

  function paintCards(now) {
    cardRaf = 0;
    const delta = cardLast ? Math.min(64, now - cardLast) : 16;
    cardLast = now;
    cardClock += delta;
    let busy = false;
    for (const trace of cardTraces) {
      if (!trace.active) continue;
      trace.paint(cardClock);
      busy = true;
    }
    if (busy) cardRaf = requestAnimationFrame(paintCards);
    else cardLast = 0;
  }

  function ensureCardLoop() {
    if (!cardRaf) {
      cardLast = 0;
      cardRaf = requestAnimationFrame(paintCards);
    }
  }

  window.addEventListener("resize", () => {
    for (const trace of cardTraces) {
      trace.size();
      if (!trace.active) trace.paint(cardClock);
    }
  }, { passive: true });

  reduceQuery.addEventListener("change", () => {
    for (const trace of cardTraces) {
      if (reduce) {
        trace.stop();
        trace.size();
        trace.paint(0);
      } else {
        trace.start();
      }
    }
  });

  document.fonts?.ready.then(() => {
    for (const trace of cardTraces) {
      trace.size();
      if (!trace.active) trace.paint(cardClock);
    }
  });

  /* ---------------------------------------------------------------- *
   * 7c. Scroll-linked word fill: the statement lights up as you read it.
   * ---------------------------------------------------------------- */
  const wordBlocks = [...document.querySelectorAll("[data-words]")].map((el) => {
    const words = el.textContent.replace(/\s+/g, " ").trim().split(" ");
    el.textContent = "";
    el.classList.add("words");
    const spans = words.map((word, index) => {
      const span = document.createElement("span");
      span.className = "w";
      span.textContent = word;
      el.append(span);
      if (index < words.length - 1) el.append(document.createTextNode(" "));
      return span;
    });
    return { el, spans, shown: -1 };
  });

  let wordsTicking = false;

  function paintWords() {
    wordsTicking = false;
    if (!wordBlocks.length || reduce) return;
    const viewport = window.innerHeight;
    for (const block of wordBlocks) {
      const rect = block.el.getBoundingClientRect();
      const progress = clamp01((viewport * 0.86 - rect.top) / (viewport * 0.6));
      const count = Math.round(progress * block.spans.length);
      if (count === block.shown) continue;
      block.shown = count;
      block.spans.forEach((span, index) => span.classList.toggle("on", index < count));
    }
  }

  function requestWords() {
    if (wordsTicking) return;
    wordsTicking = true;
    requestAnimationFrame(paintWords);
  }

  window.addEventListener("scroll", requestWords, { passive: true });
  window.addEventListener("resize", requestWords);
  paintWords();

  /* ---------------------------------------------------------------- *
   * 8. First run + resize.
   * ---------------------------------------------------------------- */
  reduceQuery.addEventListener("change", requestUpdate);
  requestUpdate();
  window.addEventListener("load", requestUpdate, { once: true });
})();
