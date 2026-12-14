/* ==========================================================================
   TASKY MOTION GRAPHICS STUDIO · Motor de animaciones GPU a 60fps
   Capa modular independiente (sin modificar app.js ni sincronización):
   - A. Accesibilidad y detección de puntero fino vs táctil
   - B. Lienzo 60fps de partículas, estrellas y ondas expansivas (y gran celebración 100%)
   - C. Contadores numéricos animados con curva elástica (sin bucles)
   - D. Spotlight glassmorphic interactivo + parallax espacial de aurora
   - E. Ondas táctiles de luz (Studio Ripple) sin recortar badges externos
   - F. Coreografía escalonada al cambiar de vista, desplegar casillas o crear tareas
   - G. Transición editorial de citas y destello suave al cambiar de tema
   ========================================================================== */
(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* ------------------------------------------------------------------------
     Paletas cromáticas dinámicas según el espacio activo
     ------------------------------------------------------------------------ */
  function getWorkspacePalette() {
    const ws = String(document.documentElement.dataset.taskyWorkspace || "jose").toLowerCase();
    if (ws === "leah") {
      return ["#c084fc", "#f472b6", "#fbbf24", "#fde047", "#a855f7", "#38bdf8"];
    }
    if (ws === "camila") {
      return ["#fb7185", "#f472b6", "#f59e0b", "#c084fc", "#34d399"];
    }
    return ["#4f46e5", "#3b82f6", "#06b6d4", "#10b981", "#f59e0b", "#a855f7"];
  }

  /* ------------------------------------------------------------------------
     B. Lienzo de Física 60fps (Partículas, Estrellas 4 puntas y Shockwaves)
        El bucle solo corre mientras hay partículas u ondas activas (0% CPU en reposo).
     ------------------------------------------------------------------------ */
  let fxCanvas = null;
  let fxCtx = null;
  let fxRafId = null;
  let fxLastTime = 0;
  const particles = [];
  const shockwaves = [];

  function ensureFxCanvas() {
    if (fxCanvas && document.body.contains(fxCanvas)) return fxCanvas;
    fxCanvas = document.createElement("canvas");
    fxCanvas.id = "tasky-motion-fx-canvas";
    fxCanvas.setAttribute("aria-hidden", "true");
    fxCanvas.style.cssText =
      "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:13000;";
    document.body.appendChild(fxCanvas);
    fxCtx = fxCanvas.getContext("2d");
    resizeFxCanvas();
    return fxCanvas;
  }

  function resizeFxCanvas() {
    if (!fxCanvas || !fxCtx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    fxCanvas.width = Math.round(w * dpr);
    fxCanvas.height = Math.round(h * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener("resize", resizeFxCanvas, { passive: true });

  function drawFourPointStar(ctx, size) {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.quadraticCurveTo(0, 0, size, 0);
    ctx.quadraticCurveTo(0, 0, 0, size);
    ctx.quadraticCurveTo(0, 0, -size, 0);
    ctx.quadraticCurveTo(0, 0, 0, -size);
    ctx.closePath();
    ctx.fill();
  }

  function stepFxLoop(now) {
    if (!fxCtx || !fxCanvas || isReducedMotion()) {
      particles.length = 0;
      shockwaves.length = 0;
      fxRafId = null;
      return;
    }

    const dt = Math.min(0.032, Math.max(0.008, (now - fxLastTime) / 1000 || 0.016));
    fxLastTime = now;

    fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // Dibujar ondas expansivas luminosas
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const wave = shockwaves[i];
      wave.age += dt;
      const p = Math.min(1, wave.age / wave.life);
      if (p >= 1) {
        shockwaves.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - p, 3);
      const radius = wave.r0 + (wave.rMax - wave.r0) * ease;
      const alpha = (1 - p) * wave.alpha;
      fxCtx.save();
      fxCtx.beginPath();
      fxCtx.arc(wave.x, wave.y, radius, 0, Math.PI * 2);
      fxCtx.strokeStyle = wave.color;
      fxCtx.globalAlpha = alpha;
      fxCtx.lineWidth = Math.max(1, wave.width * (1 - p * 0.7));
      fxCtx.stroke();
      fxCtx.restore();
    }

    // Dibujar partículas físicas (cintas 3D, chispas y estrellas ✨)
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      if (pt.age >= pt.life) {
        particles.splice(i, 1);
        continue;
      }
      const drag = Math.pow(pt.drag, dt * 60);
      pt.vx *= drag;
      pt.vy = pt.vy * drag + pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vRot * dt;
      pt.tilt += pt.vTilt * dt;

      const lifeRatio = pt.age / pt.life;
      const alpha = lifeRatio < 0.7 ? 1 : Math.max(0, 1 - (lifeRatio - 0.7) / 0.3);

      fxCtx.save();
      fxCtx.translate(pt.x, pt.y);
      fxCtx.rotate(pt.rot);
      fxCtx.globalAlpha = alpha * pt.alpha;
      fxCtx.fillStyle = pt.color;

      if (pt.shape === "star") {
        const pulse = 0.75 + 0.35 * Math.sin(pt.tilt * 2);
        drawFourPointStar(fxCtx, pt.size * pulse);
      } else if (pt.shape === "ribbon") {
        const scaleY = Math.max(0.22, Math.abs(Math.cos(pt.tilt)));
        fxCtx.scale(1, scaleY);
        fxCtx.fillRect(-pt.size * 0.85, -pt.size * 0.38, pt.size * 1.7, pt.size * 0.76);
      } else {
        fxCtx.beginPath();
        fxCtx.arc(0, 0, pt.size * 0.55, 0, Math.PI * 2);
        fxCtx.fill();
      }
      fxCtx.restore();
    }

    if (particles.length > 0 || shockwaves.length > 0) {
      fxRafId = window.requestAnimationFrame(stepFxLoop);
    } else {
      fxCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      fxRafId = null;
    }
  }

  function startFxLoopIfNeeded() {
    if (fxRafId !== null || isReducedMotion()) return;
    fxLastTime = performance.now();
    fxRafId = window.requestAnimationFrame(stepFxLoop);
  }

  function spawnTaskCompletionBurst(x, y, intensity = 1, customPalette = null) {
    if (isReducedMotion() || document.hidden) return;
    ensureFxCanvas();
    const palette = customPalette || getWorkspacePalette();
    const count = Math.round(26 * intensity);

    // Dos ondas concéntricas sutiles
    shockwaves.push({
      x,
      y,
      r0: 8,
      rMax: 58 * Math.max(1, intensity * 0.85),
      width: 3.2,
      alpha: 0.7,
      life: 0.48,
      age: 0,
      color: palette[0]
    });
    shockwaves.push({
      x,
      y,
      r0: 6,
      rMax: 38 * Math.max(1, intensity * 0.85),
      width: 2.2,
      alpha: 0.55,
      life: 0.36,
      age: 0,
      color: palette[1 % palette.length]
    });

    // Tope de seguridad por si se completan muchas tareas rápidas seguidas
    while (particles.length > 260) particles.shift();

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = (130 + Math.random() * 210) * Math.min(1.55, Math.max(0.9, intensity * 0.85));
      const roll = Math.random();
      const shape = roll < 0.34 ? "star" : roll < 0.72 ? "ribbon" : "spark";
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 55 * intensity,
        gravity: 390,
        drag: 0.94,
        size: shape === "star" ? 5.2 + Math.random() * 3.5 : 4.2 + Math.random() * 3.8,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 5 + Math.random() * 7,
        alpha: 0.96,
        life: 0.62 + Math.random() * 0.42,
        age: 0,
        shape,
        color: palette[i % palette.length]
      });
    }

    startFxLoopIfNeeded();
  }

  function triggerDailyHundredCelebration() {
    if (isReducedMotion() || document.hidden) return;
    const pctEl = document.getElementById("metric-daily-pct");
    const ringWrap = pctEl ? pctEl.closest(".metric-card")?.querySelector(".ring-container") : null;
    if (ringWrap) {
      ringWrap.classList.remove("is-hundred-celebrating");
      void ringWrap.offsetWidth;
      ringWrap.classList.add("is-hundred-celebrating");
      window.setTimeout(() => ringWrap.classList.remove("is-hundred-celebrating"), 1650);
    }

    const rect = ringWrap ? ringWrap.getBoundingClientRect() : null;
    const cx = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.3;
    const cy = rect ? rect.top + rect.height / 2 : 180;
    spawnTaskCompletionBurst(cx, cy, 1.45);
    window.setTimeout(() => {
      spawnTaskCompletionBurst(Math.max(60, cx - 90), Math.max(80, cy + 16), 1.15);
    }, 120);
    window.setTimeout(() => {
      spawnTaskCompletionBurst(Math.min(window.innerWidth - 60, cx + 90), Math.max(80, cy + 16), 1.15);
    }, 220);
  }

  // Interceptar clics al completar tarea antes de que app.js reconstruya el DOM
  document.addEventListener("click", (event) => {
    if (isReducedMotion()) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const checkBtn = target.closest(".task-check-circle, .tasky-shared-check");
    if (!checkBtn || checkBtn.disabled) return;
    const row = checkBtn.closest(".task-item, .tasky-shared-row");
    if (row && (row.classList.contains("done") || row.classList.contains("is-done"))) return;

    const rect = checkBtn.getBoundingClientRect();
    spawnTaskCompletionBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 1);
  }, true);

  /* ------------------------------------------------------------------------
     C. Contadores Numéricos Animados ("Spring Count-Up") sin bucles
     ------------------------------------------------------------------------ */
  const trackedMetricIds = [
    "metric-daily-pct",
    "metric-pending-count",
    "metric-completed-count",
    "focus-mode-count",
    "badge-rescheduled-count",
    "badge-overdue-count"
  ];
  const metricAnimState = new WeakMap();
  let lastKnownDailyPct = null;

  function parseNumericDisplay(raw) {
    const text = String(raw || "").trim();
    const match = text.match(/^(-?d+)(%?)$/);
    if (!match) return null;
    return { value: Number(match[1]), suffix: match[2], text };
  }

  function setupAnimatedCounters() {
    if (typeof MutationObserver === "undefined") return;

    trackedMetricIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el || el.dataset.taskyMotionCounter === "1") return;
      el.dataset.taskyMotionCounter = "1";

      const initial = parseNumericDisplay(el.textContent);
      metricAnimState.set(el, {
        current: initial ? initial.value : 0,
        rafId: null,
        initialized: false
      });

      const obs = new MutationObserver(() => {
        const rawText = String(el.textContent || "").trim();
        // Ignorar mutaciones escritas por nuestra propia interpolación
        if (el.dataset.motionLastWritten !== undefined && rawText === el.dataset.motionLastWritten) {
          return;
        }

        const parsed = parseNumericDisplay(rawText);
        if (!parsed) return;
        const state = metricAnimState.get(el) || { current: parsed.value, rafId: null, initialized: false };

        // Detectar transición real hacia 100% diario (con al menos 1 tarea de hoy)
        if (id === "metric-daily-pct") {
          const subEl = document.getElementById("metric-daily-sub");
          const subText = subEl ? String(subEl.textContent || "") : "";
          const hasTodayTasks = !/^0 de 0\b/.test(subText.trim());
          if (lastKnownDailyPct !== null && lastKnownDailyPct < 100 && parsed.value === 100 && hasTodayTasks) {
            triggerDailyHundredCelebration();
          }
          lastKnownDailyPct = parsed.value;
        }

        if (!state.initialized) {
          state.initialized = true;
          state.current = parsed.value;
          metricAnimState.set(el, state);
          return;
        }

        if (isReducedMotion() || state.current === parsed.value) {
          state.current = parsed.value;
          return;
        }

        if (state.rafId) {
          window.cancelAnimationFrame(state.rafId);
          state.rafId = null;
        }

        const fromVal = state.current;
        const toVal = parsed.value;
        const suffix = parsed.suffix;
        const startTime = performance.now();
        const duration = 480;

        el.classList.remove("tasky-number-pop");
        void el.offsetWidth;
        el.classList.add("tasky-number-pop");
        window.setTimeout(() => el.classList.remove("tasky-number-pop"), 420);

        const tick = (now) => {
          const t = Math.min(1, (now - startTime) / duration);
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          const nextNum = Math.round(fromVal + (toVal - fromVal) * eased);
          const nextText = t >= 1 ? rawText : `${nextNum}${suffix}`;

          state.current = nextNum;
          el.dataset.motionLastWritten = nextText;
          if (el.textContent !== nextText) {
            el.textContent = nextText;
          }

          if (t < 1) {
            state.rafId = window.requestAnimationFrame(tick);
          } else {
            state.current = toVal;
            state.rafId = null;
            window.setTimeout(() => {
              if (el.dataset.motionLastWritten === nextText) {
                delete el.dataset.motionLastWritten;
              }
            }, 0);
          }
        };

        state.rafId = window.requestAnimationFrame(tick);
      });

      obs.observe(el, { childList: true, characterData: true, subtree: true });
    });
  }

  /* ------------------------------------------------------------------------
     D. Spotlight Glassmorphic + Parallax Espacial de Aurora (solo Desktop)
     ------------------------------------------------------------------------ */
  let pointerMoveRaf = null;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastSpotlightEl = null;

  function updateSpotlightAndParallax() {
    pointerMoveRaf = null;
    if (isReducedMotion() || !finePointerQuery.matches || document.hidden) return;

    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    const nx = (lastPointerX / vw) - 0.5;
    const ny = (lastPointerY / vh) - 0.5;

    document.documentElement.style.setProperty("--aurora-px", `${(nx * -24).toFixed(1)}px`);
    document.documentElement.style.setProperty("--aurora-py", `${(ny * -24).toFixed(1)}px`);

    const hoveredEl = document.elementFromPoint(lastPointerX, lastPointerY);
    const card = hoveredEl instanceof Element
      ? hoveredEl.closest(".metric-card, .learning-summary-card, .box-card, .tasky-ws-card")
      : null;

    if (lastSpotlightEl && lastSpotlightEl !== card) {
      lastSpotlightEl.classList.remove("is-spotlight-active");
    }

    if (card) {
      const rect = card.getBoundingClientRect();
      const x = Math.round(lastPointerX - rect.left);
      const y = Math.round(lastPointerY - rect.top);
      card.style.setProperty("--spot-x", `${x}px`);
      card.style.setProperty("--spot-y", `${y}px`);
      card.classList.add("is-spotlight-active");
      lastSpotlightEl = card;
    } else {
      lastSpotlightEl = null;
    }
  }

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || isReducedMotion() || !finePointerQuery.matches) return;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    if (pointerMoveRaf === null) {
      pointerMoveRaf = window.requestAnimationFrame(updateSpotlightAndParallax);
    }
  }, { passive: true });

  document.addEventListener("pointerleave", () => {
    if (lastSpotlightEl) {
      lastSpotlightEl.classList.remove("is-spotlight-active");
      lastSpotlightEl = null;
    }
  }, { passive: true });

  /* ------------------------------------------------------------------------
     E. Ondas Táctiles de Luz (Studio Ripple) sin recortar insignias externas
     ------------------------------------------------------------------------ */
  const RIPPLE_SELECTOR = [
    ".btn-primary",
    ".btn-secondary",
    ".tab-btn",
    ".pill-btn",
    ".task-smart-filter-chip",
    ".add-task-BarBtn",
    ".mobile-app-nav-item",
    ".fab-main-btn",
    ".fab-item",
    ".tasky-ws-card"
  ].join(", ");

  document.addEventListener("pointerdown", (event) => {
    if (isReducedMotion()) return;
    if (event.button && event.button !== 0) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const btn = target.closest(RIPPLE_SELECTOR);
    if (!btn || btn.disabled) return;
    if (btn.closest(".tasky-notif-bell, .task-check-circle")) return;

    const rect = btn.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    if (window.getComputedStyle(btn).position === "static") {
      btn.classList.add("tasky-ripple-host");
    }

    const existingClip = btn.querySelector(":scope > .tasky-ripple-clip");
    if (existingClip) existingClip.remove();

    const clip = document.createElement("span");
    clip.className = "tasky-ripple-clip";
    clip.setAttribute("aria-hidden", "true");

    const size = Math.ceil(Math.max(rect.width, rect.height) * 2.1);
    const rx = (event.clientX ? event.clientX - rect.left : rect.width / 2) - size / 2;
    const ry = (event.clientY ? event.clientY - rect.top : rect.height / 2) - size / 2;

    const wave = document.createElement("span");
    wave.className = "tasky-ripple-wave";
    wave.style.width = `${size}px`;
    wave.style.height = `${size}px`;
    wave.style.left = `${Math.round(rx)}px`;
    wave.style.top = `${Math.round(ry)}px`;

    clip.appendChild(wave);
    btn.appendChild(clip);

    const cleanup = () => {
      if (clip.parentNode) clip.remove();
    };
    wave.addEventListener("animationend", cleanup, { once: true });
    window.setTimeout(cleanup, 560);
  }, { passive: true });

  /* ------------------------------------------------------------------------
     F. Coreografía Escalonada Inteligente (Vistas, Acordeón y Nuevas Tareas)
     ------------------------------------------------------------------------ */
  let lastViewSwitchAt = 0;
  let lastExpandClickAt = 0;
  let lastClickedBoxId = "";
  let knownTaskIds = new Set();
  let initialBoardObserved = false;
  let collapsedBoxIdsBefore = new Set();

  function snapshotKnownTasksAndCollapsedBoxes() {
    const container = document.getElementById("boxes-container");
    if (!container) return;
    const nextCollapsed = new Set();
    container.querySelectorAll(".box-card[data-box-id]").forEach((card) => {
      const id = String(card.dataset.boxId || "");
      if (id && card.classList.contains("collapsed")) nextCollapsed.add(id);
    });
    collapsedBoxIdsBefore = nextCollapsed;

    container.querySelectorAll(".task-item[data-task-id]").forEach((row) => {
      const tid = String(row.dataset.taskId || "");
      if (tid) knownTaskIds.add(tid);
    });
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    if (target.closest(".tab-btn, .task-smart-filter-chip, #btn-toggle-focus-mode, .mobile-app-nav-item")) {
      lastViewSwitchAt = performance.now();
    }

    const collapseBtn = target.closest('[data-box-action="collapse"]');
    if (collapseBtn) {
      lastExpandClickAt = performance.now();
      const card = collapseBtn.closest(".box-card[data-box-id]");
      lastClickedBoxId = card ? String(card.dataset.boxId || "") : "";
    }

    if (target.closest("#btn-toggle-all-boxes")) {
      lastExpandClickAt = performance.now();
      lastClickedBoxId = "*";
    }
  }, true);

  window.addEventListener("tasky:workspace-ready", () => {
    lastViewSwitchAt = performance.now();
    initialBoardObserved = false;
    knownTaskIds.clear();
    setupAnimatedCounters();
  });

  function installBoardChoreographyObserver() {
    const container = document.getElementById("boxes-container");
    if (!container || container.dataset.taskyMotionObs === "1" || typeof MutationObserver === "undefined") return;
    container.dataset.taskyMotionObs = "1";

    snapshotKnownTasksAndCollapsedBoxes();
    if (container.querySelector(".box-card, .task-item")) {
      initialBoardObserved = true;
    }

    const obs = new MutationObserver(() => {
      if (isReducedMotion()) {
        snapshotKnownTasksAndCollapsedBoxes();
        return;
      }

      const now = performance.now();
      const isViewCascade = !initialBoardObserved || (now - lastViewSwitchAt <= 450);
      const isExpandAction = now - lastExpandClickAt <= 450;

      // 1. Cascada al abrir espacio o cambiar filtro/pestaña
      if (isViewCascade) {
        const cards = Array.from(container.querySelectorAll(":scope > .box-card, :scope > .smart-filter-results-card")).slice(0, 10);
        cards.forEach((card, idx) => {
          card.style.setProperty("--cascade-i", String(idx));
          card.classList.remove("tasky-cascade-card");
          void card.offsetWidth;
          card.classList.add("tasky-cascade-card");
          window.setTimeout(() => card.classList.remove("tasky-cascade-card"), 580 + idx * 35);
        });
      }

      // 2. Despliegue suave de casilla al expandir
      if (isExpandAction) {
        container.querySelectorAll(".box-card[data-box-id]").forEach((card) => {
          const id = String(card.dataset.boxId || "");
          const wasCollapsed = collapsedBoxIdsBefore.has(id);
          const isNowOpen = !card.classList.contains("collapsed");
          if (wasCollapsed && isNowOpen && (lastClickedBoxId === "*" || lastClickedBoxId === id)) {
            card.classList.remove("tasky-box-unfolding");
            void card.offsetWidth;
            card.classList.add("tasky-box-unfolding");
            window.setTimeout(() => card.classList.remove("tasky-box-unfolding"), 420);
          }
        });
      }

      // 3. Animación "Bloom" al agregar tareas nuevas (después de la carga inicial)
      if (initialBoardObserved && !isViewCascade) {
        let addedIndex = 0;
        container.querySelectorAll(".task-item[data-task-id]").forEach((row) => {
          const tid = String(row.dataset.taskId || "");
          if (tid && !knownTaskIds.has(tid)) {
            row.style.setProperty("--bloom-i", String(Math.min(addedIndex, 5)));
            row.classList.add("tasky-task-bloom-in");
            window.setTimeout(() => row.classList.remove("tasky-task-bloom-in"), 560);
            addedIndex++;
          }
        });
      }

      initialBoardObserved = true;
      snapshotKnownTasksAndCollapsedBoxes();
    });

    obs.observe(container, { childList: true });
  }

  /* ------------------------------------------------------------------------
     G. Transición Editorial de Citas y Destello Suave al Cambiar de Tema
     ------------------------------------------------------------------------ */
  function installQuoteAndThemeEffects() {
    const quoteTextEl = document.getElementById("quote-text");
    const quoteContainer = document.getElementById("quote-container");
    if (quoteTextEl && quoteContainer && quoteTextEl.dataset.taskyMotionObs !== "1" && typeof MutationObserver !== "undefined") {
      quoteTextEl.dataset.taskyMotionObs = "1";
      let lastQuote = String(quoteTextEl.textContent || "");
      const qObs = new MutationObserver(() => {
        if (isReducedMotion()) return;
        const current = String(quoteTextEl.textContent || "");
        if (current === lastQuote) return;
        lastQuote = current;
        quoteContainer.classList.remove("tasky-quote-cinema-in");
        void quoteContainer.offsetWidth;
        quoteContainer.classList.add("tasky-quote-cinema-in");
        window.setTimeout(() => quoteContainer.classList.remove("tasky-quote-cinema-in"), 500);
      });
      qObs.observe(quoteTextEl, { childList: true, characterData: true, subtree: true });
    }

    document.addEventListener("click", (event) => {
      if (isReducedMotion()) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const themeBtn = target.closest("#btn-theme-toggle");
      if (!themeBtn) return;

      document.documentElement.classList.add("tasky-theme-morphing");
      window.setTimeout(() => document.documentElement.classList.remove("tasky-theme-morphing"), 420);

      const rect = themeBtn.getBoundingClientRect();
      ensureFxCanvas();
      shockwaves.push({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
        r0: 10,
        rMax: 78,
        width: 2.8,
        alpha: 0.45,
        life: 0.44,
        age: 0,
        color: "#fbbf24"
      });
      startFxLoopIfNeeded();
    }, true);
  }

  /* ------------------------------------------------------------------------
     Inicialización segura tras DOMContentLoaded
     ------------------------------------------------------------------------ */
  function initMotionStudio() {
    setupAnimatedCounters();
    installBoardChoreographyObserver();
    installQuoteAndThemeEffects();
    if (!isReducedMotion()) {
      ensureFxCanvas();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initMotionStudio);
  } else {
    initMotionStudio();
  }
})();
