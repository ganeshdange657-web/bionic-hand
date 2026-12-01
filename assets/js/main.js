/* ==========================================================================
   Bionic Hand — site interactions (no dependencies)
   The 3D view lives in hand3d.js and listens to window.HandSim.
   ========================================================================== */
(function () {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Servo maths — Arduino Servo library defaults */
  const SERVO_MIN_US = 544;
  const SERVO_MAX_US = 2400;
  const FRAME_US = 20000;
  const SERVO_SPEED_DEG_PER_S = 300; // MG995 ≈ 0.20 s / 60° at 4.8 V

  const pulseFor = (angle) => SERVO_MIN_US + Math.floor((Math.round(angle) * (SERVO_MAX_US - SERVO_MIN_US)) / 180);
  const dutyFor = (angle) => (pulseFor(angle) / FRAME_US) * 100;

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        /* storage unavailable (private mode) — ignore */
      }
    },
  };

  /* ---------------------------------------------------------------- toast */
  let toastTimer = null;
  function toast(message) {
    const element = $("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove("is-visible"), 2400);
  }

  async function copyText(value) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch (error) {
      const area = document.createElement("textarea");
      area.value = value;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (copyError) {
        ok = false;
      }
      area.remove();
      return ok;
    }
  }

  function downloadText(filename, content, type = "text/plain") {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------------------------------------------------------------- theme */
  function initTheme() {
    const button = $("#theme-toggle");
    const root = document.documentElement;
    const metaTheme = $('meta[name="theme-color"]');

    function apply(theme) {
      root.setAttribute("data-theme", theme);
      if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#070b14" : "#f5f7fb");
      window.dispatchEvent(new CustomEvent("bh:themechange", { detail: { theme } }));
    }

    apply(root.getAttribute("data-theme") || "dark");

    button?.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(next);
      try {
        localStorage.setItem("bh-theme", next);
      } catch (error) {
        /* ignore */
      }
      toast(next === "dark" ? "Dark theme on" : "Light theme on");
    });
  }

  /* ---------------------------------------------------------------- header, nav, progress */
  function initHeader() {
    const header = $(".site-header");
    const progress = $(".scroll-progress span");
    const backToTop = $("#back-to-top");
    const menuButton = $("#menu-toggle");
    const nav = $("#primary-nav");
    const links = $$("#primary-nav a");

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const scrolled = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.transform = `scaleX(${max > 0 ? scrolled / max : 0})`;
        header.classList.toggle("is-scrolled", scrolled > 8);
        backToTop.classList.toggle("is-visible", scrolled > 900);
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" }));

    function setMenu(open) {
      nav.classList.toggle("is-open", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    }
    menuButton.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
    links.forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") setMenu(false);
    });
    document.addEventListener("click", (event) => {
      if (nav.classList.contains("is-open") && !nav.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
    });

    // Highlight the nav link of the section in view
    const sections = links
      .map((link) => document.getElementById(link.getAttribute("href").slice(1)))
      .filter(Boolean);
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((section) => observer.observe(section));
  }

  /* ---------------------------------------------------------------- reveal on scroll */
  function initReveal() {
    const items = $$(".reveal");
    if (reducedMotion || !("IntersectionObserver" in window)) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }
    document.documentElement.classList.add("reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    items.forEach((item) => {
      const rect = item.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) item.classList.add("is-visible");
      else observer.observe(item);
    });
  }

  /* ---------------------------------------------------------------- hero hotspots */
  function initHotspots() {
    const spots = $$(".hotspot");
    spots.forEach((spot) => {
      spot.addEventListener("click", (event) => {
        event.stopPropagation();
        const willOpen = !spot.classList.contains("is-open");
        spots.forEach((other) => other.classList.remove("is-open"));
        spot.classList.toggle("is-open", willOpen);
      });
    });
    document.addEventListener("click", () => spots.forEach((spot) => spot.classList.remove("is-open")));
  }

  /* ================================================================ HAND SIMULATOR */
  const PRESETS = [
    { name: "Open", thumb: 0, fingers: 0 },
    { name: "Relaxed", thumb: 40, fingers: 50 },
    { name: "Grip", thumb: 120, fingers: 135 },
    { name: "Pinch", thumb: 150, fingers: 70 },
    { name: "Thumbs up", thumb: 0, fingers: 180 },
    { name: "Fist", thumb: 180, fingers: 180 },
  ];
  const presetName = (pose) => PRESETS.find((p) => p.thumb === pose.thumb && p.fingers === pose.fingers)?.name || null;

  function createHandSim() {
    const frameListeners = new Set();
    const targetListeners = new Set();
    const state = {
      target: { thumb: 0, fingers: 0 },
      current: { thumb: 0, fingers: 0 },
      realistic: true,
    };
    let rafId = null;
    let lastTime = 0;

    function emitFrame() {
      frameListeners.forEach((listener) => listener(state));
    }

    function tick(now) {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      let moving = false;
      ["thumb", "fingers"].forEach((key) => {
        const diff = state.target[key] - state.current[key];
        if (Math.abs(diff) < 0.05) {
          state.current[key] = state.target[key];
          return;
        }
        moving = true;
        if (state.realistic) {
          const step = SERVO_SPEED_DEG_PER_S * dt;
          state.current[key] += clamp(diff, -step, step);
        } else {
          state.current[key] += diff * Math.min(1, dt * 16);
        }
      });
      emitFrame();
      rafId = moving ? requestAnimationFrame(tick) : null;
    }

    function kick() {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    return {
      state,
      pulseFor,
      dutyFor,
      setTarget(partial, source = "ui") {
        let changed = false;
        ["thumb", "fingers"].forEach((key) => {
          if (partial[key] === undefined) return;
          const value = clamp(Math.round(Number(partial[key]) || 0), 0, 180);
          if (value !== state.target[key]) {
            state.target[key] = value;
            changed = true;
          }
        });
        if (changed) {
          targetListeners.forEach((listener) => listener(state, source));
          kick();
        }
      },
      setRealistic(enabled) {
        state.realistic = Boolean(enabled);
      },
      subscribe(listener) {
        frameListeners.add(listener);
        listener(state);
        return () => frameListeners.delete(listener);
      },
      onTarget(listener) {
        targetListeners.add(listener);
        return () => targetListeners.delete(listener);
      },
    };
  }

  const HandSim = createHandSim();
  window.HandSim = HandSim;
  window.dispatchEvent(new Event("bh:handsim-ready"));

  function initSimulator() {
    const sliders = { thumb: $("#slider-thumb"), fingers: $("#slider-fingers") };
    const outputs = { thumb: $("#out-thumb"), fingers: $("#out-fingers") };
    const presets = $$(".preset");
    const realistic = $("#realistic-speed");

    function renderTarget(state) {
      ["thumb", "fingers"].forEach((key) => {
        const angle = state.target[key];
        sliders[key].value = String(angle);
        sliders[key].style.setProperty("--fill", `${(angle / 180) * 100}%`);
        sliders[key].setAttribute("aria-valuetext", `${angle} degrees, pulse ${pulseFor(angle)} microseconds`);
        outputs[key].textContent = `${angle}°`;
        $(`[data-pulse="${key}"]`).textContent = `${pulseFor(angle)} µs`;
        $(`[data-duty="${key}"]`).textContent = `${dutyFor(angle).toFixed(1)} %`;
      });
      presets.forEach((button) => {
        button.classList.toggle(
          "is-active",
          Number(button.dataset.thumb) === state.target.thumb && Number(button.dataset.fingers) === state.target.fingers
        );
      });
    }

    HandSim.onTarget(renderTarget);
    renderTarget(HandSim.state);

    Object.entries(sliders).forEach(([key, slider]) => {
      slider.addEventListener("input", () => {
        sequence.stop();
        HandSim.setTarget({ [key]: slider.value });
      });
    });

    $$("[data-nudge]").forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.nudge;
        sequence.stop();
        HandSim.setTarget({ [key]: HandSim.state.target[key] + Number(button.dataset.step) });
      });
    });

    presets.forEach((button) => {
      button.addEventListener("click", () => {
        sequence.stop();
        HandSim.setTarget({ thumb: Number(button.dataset.thumb), fingers: Number(button.dataset.fingers) }, "preset");
      });
    });

    realistic.addEventListener("change", () => {
      HandSim.setRealistic(realistic.checked);
      toast(realistic.checked ? "Servo speed: realistic (≈300°/s)" : "Servo speed: instant");
    });

    const sequence = initSequence();
    initCodeGenerator(sequence);
    initScope();

    // Open with a friendly gesture so the 3D hand is not static on first view
    setTimeout(() => HandSim.setTarget({ thumb: 40, fingers: 50 }, "intro"), 600);
  }

  /* ---------------------------------------------------------------- gesture sequence */
  function initSequence() {
    const MAX_POSES = 12;
    const DEFAULT_SEQUENCE = [
      { thumb: 0, fingers: 0, hold: 1000 },
      { thumb: 120, fingers: 135, hold: 1200 },
      { thumb: 0, fingers: 180, hold: 1200 },
      { thumb: 180, fingers: 180, hold: 1000 },
    ];
    const list = $("#sequence-list");
    const count = $("#sequence-count");
    const playButton = $("#seq-play");
    const loopButton = $("#seq-loop");
    const listeners = new Set();

    let poses = store.get("bh-sequence", DEFAULT_SEQUENCE);
    if (!Array.isArray(poses)) poses = DEFAULT_SEQUENCE.slice();
    let loop = Boolean(store.get("bh-sequence-loop", true));
    let playing = false;
    let timer = null;
    let index = 0;

    function save() {
      store.set("bh-sequence", poses);
      store.set("bh-sequence-loop", loop);
      listeners.forEach((listener) => listener());
    }

    function render() {
      list.innerHTML = "";
      if (!poses.length) {
        const empty = document.createElement("li");
        empty.className = "seq-empty";
        empty.textContent = "No poses yet — set the sliders and press “Add pose”.";
        list.appendChild(empty);
      }
      poses.forEach((pose, i) => {
        const item = document.createElement("li");
        item.dataset.index = String(i);
        const name = presetName(pose);
        item.title = "Click to preview this pose";
        item.innerHTML = `
          <span class="seq-index">${i + 1}</span>
          <span class="seq-angles"><span class="t">T ${pose.thumb}°</span> · <span class="f">F ${pose.fingers}°</span>${name ? ` <span class="muted">· ${name}</span>` : ""}</span>
          <label class="seq-hold">hold <input type="number" min="100" max="10000" step="100" value="${pose.hold}" aria-label="Hold time for pose ${i + 1} in milliseconds"> ms</label>
          <button class="seq-remove" type="button" aria-label="Remove pose ${i + 1}"><svg class="icon"><use href="#i-x"/></svg></button>`;
        list.appendChild(item);
      });
      count.textContent = `${poses.length} pose${poses.length === 1 ? "" : "s"}`;
      loopButton.setAttribute("aria-pressed", String(loop));
      playButton.disabled = poses.length === 0;
    }

    list.addEventListener("click", (event) => {
      const item = event.target.closest("li[data-index]");
      if (!item) return;
      const i = Number(item.dataset.index);
      if (event.target.closest(".seq-remove")) {
        stop();
        poses.splice(i, 1);
        save();
        render();
        return;
      }
      if (event.target.closest("input")) return;
      stop();
      HandSim.setTarget({ thumb: poses[i].thumb, fingers: poses[i].fingers }, "sequence");
    });

    list.addEventListener("change", (event) => {
      const input = event.target.closest("input");
      const item = event.target.closest("li[data-index]");
      if (!input || !item) return;
      const value = clamp(Math.round(Number(input.value) || 1000), 100, 10000);
      input.value = String(value);
      poses[Number(item.dataset.index)].hold = value;
      save();
    });

    $("#seq-add").addEventListener("click", () => {
      if (poses.length >= MAX_POSES) {
        toast(`A sequence can hold up to ${MAX_POSES} poses`);
        return;
      }
      const { thumb, fingers } = HandSim.state.target;
      poses.push({ thumb, fingers, hold: 1000 });
      save();
      render();
      list.scrollTop = list.scrollHeight;
      toast(`Pose ${poses.length} added — thumb ${thumb}°, fingers ${fingers}°`);
    });

    $("#seq-clear").addEventListener("click", () => {
      if (!poses.length) return;
      stop();
      poses = [];
      save();
      render();
      toast("Sequence cleared");
    });

    loopButton.addEventListener("click", () => {
      loop = !loop;
      save();
      render();
    });

    function highlight(i) {
      $$("li[data-index]", list).forEach((item) => item.classList.toggle("is-playing", Number(item.dataset.index) === i));
    }

    function step() {
      if (!playing) return;
      if (index >= poses.length) {
        if (loop && poses.length) {
          index = 0;
        } else {
          stop();
          return;
        }
      }
      const pose = poses[index];
      HandSim.setTarget({ thumb: pose.thumb, fingers: pose.fingers }, "sequence");
      highlight(index);
      index += 1;
      timer = setTimeout(step, pose.hold);
    }

    function setPlayingUI(isPlaying) {
      playButton.querySelector("span").textContent = isPlaying ? "Stop" : "Play";
      playButton.querySelector("use").setAttribute("href", isPlaying ? "#i-pause" : "#i-play");
    }

    function play() {
      if (!poses.length) return;
      playing = true;
      index = 0;
      setPlayingUI(true);
      step();
    }

    function stop() {
      if (!playing) return;
      playing = false;
      clearTimeout(timer);
      highlight(-1);
      setPlayingUI(false);
    }

    playButton.addEventListener("click", () => (playing ? stop() : play()));

    render();

    return {
      get poses() {
        return poses;
      },
      get loop() {
        return loop;
      },
      stop,
      onChange(listener) {
        listeners.add(listener);
      },
    };
  }

  /* ---------------------------------------------------------------- code generator */
  function highlightCpp(source) {
    const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const tokens = /\b(const|int|void|for|struct|return|sizeof|if|else)\b|\b(Servo|Pose)\b|\b(\d+)\b|\b(setup|loop|attach|write|delay)\b(?=\s*\()/g;
    return source
      .split("\n")
      .map((line) => {
        const commentAt = line.indexOf("//");
        const code = commentAt >= 0 ? line.slice(0, commentAt) : line;
        const comment = commentAt >= 0 ? line.slice(commentAt) : "";
        let html;
        if (/^\s*#/.test(code)) {
          html = `<span class="tok-pre">${escape(code)}</span>`;
        } else {
          html = escape(code).replace(tokens, (match, keyword, type, number, fn) => {
            if (keyword) return `<span class="tok-kw">${keyword}</span>`;
            if (type) return `<span class="tok-type">${type}</span>`;
            if (number) return `<span class="tok-num">${number}</span>`;
            if (fn) return `<span class="tok-fn">${fn}</span>`;
            return match;
          });
        }
        if (comment) html += `<span class="tok-com">${escape(comment)}</span>`;
        return html;
      })
      .join("\n");
  }

  const CODE_HEADER = [
    "#include <Servo.h>",
    "",
    "Servo thumbServo;    // MG995 servo 1 - thumb",
    "Servo fingersServo;  // MG995 servo 2 - four fingers",
    "",
    "const int THUMB_PIN = 9;     // signal wire -> D9",
    "const int FINGERS_PIN = 10;  // signal wire -> D10",
  ];

  function poseCode(target) {
    const pad = (n) => String(n).padStart(3, " ");
    return [
      "// Bionic Hand - single pose (generated on the project website)",
      "// Servos run on the external 5 V supply; GND shared with the Arduino.",
      ...CODE_HEADER,
      "",
      "void setup() {",
      "  thumbServo.attach(THUMB_PIN);",
      "  fingersServo.attach(FINGERS_PIN);",
      "",
      `  thumbServo.write(${pad(target.thumb)});    // pulse ~${pulseFor(target.thumb)} us`,
      `  fingersServo.write(${pad(target.fingers)});  // pulse ~${pulseFor(target.fingers)} us`,
      "}",
      "",
      "void loop() {",
      "  // Nothing to do: the servos hold this pose.",
      "}",
    ].join("\n");
  }

  function sequenceCode(poses, loop) {
    if (!poses.length) {
      return "// The sequence is empty.\n// Set the sliders, press \"Add pose\", then come back here.";
    }
    const pad = (n, width = 3) => String(n).padStart(width, " ");
    const rows = poses.map((pose, i) => {
      const name = presetName(pose);
      const comma = i < poses.length - 1 ? "," : " ";
      return `  { ${pad(pose.thumb)}, ${pad(pose.fingers)}, ${pad(pose.hold, 5)} }${comma}  // ${i + 1}${name ? ` ${name}` : ""}`;
    });
    const runner = [
      "  for (int i = 0; i < POSE_COUNT; i++) {",
      "    thumbServo.write(SEQUENCE[i].thumb);",
      "    fingersServo.write(SEQUENCE[i].fingers);",
      "    delay(SEQUENCE[i].holdMs);",
      "  }",
    ];
    return [
      "// Bionic Hand - gesture sequence (generated on the project website)",
      "// Servos run on the external 5 V supply; GND shared with the Arduino.",
      ...CODE_HEADER,
      "",
      "struct Pose {",
      "  int thumb;    // thumb servo angle, 0-180 degrees",
      "  int fingers;  // fingers servo angle, 0-180 degrees",
      "  int holdMs;   // ms until the next pose (includes travel time)",
      "};",
      "",
      "const Pose SEQUENCE[] = {",
      ...rows,
      "};",
      "const int POSE_COUNT = sizeof(SEQUENCE) / sizeof(SEQUENCE[0]);",
      "",
      "void setup() {",
      "  thumbServo.attach(THUMB_PIN);",
      "  fingersServo.attach(FINGERS_PIN);",
      ...(loop ? [] : ["", "  // Play the sequence once", ...runner]),
      "}",
      "",
      "void loop() {",
      ...(loop ? ["  // Repeat the sequence forever", ...runner] : ["  // Sequence already played once in setup()"]),
      "}",
    ].join("\n");
  }

  function initCodeGenerator(sequence) {
    const output = $("#generated-code");
    const tabs = $$("[data-code-mode]");
    let mode = tabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.dataset.codeMode || "pose";
    let currentSource = "";

    function render() {
      currentSource = mode === "pose" ? poseCode(HandSim.state.target) : sequenceCode(sequence.poses, sequence.loop);
      output.innerHTML = highlightCpp(currentSource);
    }

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        mode = tab.dataset.codeMode;
        tabs.forEach((other) => other.setAttribute("aria-selected", String(other === tab)));
        render();
      });
    });

    HandSim.onTarget(() => {
      if (mode === "pose") render();
    });
    sequence.onChange(() => {
      if (mode === "sequence") render();
    });

    $("#copy-code").addEventListener("click", async () => {
      toast((await copyText(currentSource)) ? "Arduino code copied to clipboard" : "Copy failed — select the code manually");
    });
    $("#download-code").addEventListener("click", () => {
      downloadText(mode === "pose" ? "bionic_hand_pose.ino" : "bionic_hand_sequence.ino", currentSource);
      toast("Sketch downloaded");
    });

    render();
  }

  /* ---------------------------------------------------------------- PWM oscilloscope */
  function initScope() {
    const canvas = $("#pwm-scope");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const WINDOW_MS = 25;
    const PULSE_START_MS = 1;
    let colors = {};
    let visible = false;
    let rafId = null;

    function readColors() {
      const css = getComputedStyle(document.documentElement);
      colors = {
        thumb: css.getPropertyValue("--thumb").trim() || "#facc15",
        fingers: css.getPropertyValue("--fingers").trim() || "#fb923c",
        grid: "rgba(148, 163, 184, 0.14)",
        gridStrong: "rgba(148, 163, 184, 0.28)",
        text: "rgba(203, 213, 225, 0.85)",
      };
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(rect.width * ratio));
      canvas.height = Math.max(1, Math.round(rect.height * ratio));
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(performance.now());
    }

    function draw(now) {
      const width = canvas.getBoundingClientRect().width;
      const height = canvas.getBoundingClientRect().height;
      if (!width || !height) return;
      const padLeft = 44;
      const padRight = 14;
      const plotWidth = width - padLeft - padRight;
      const xFor = (ms) => padLeft + (ms / WINDOW_MS) * plotWidth;

      context.clearRect(0, 0, width, height);

      // grid: one division per millisecond-ish (every 2.5 ms)
      context.lineWidth = 1;
      for (let ms = 0; ms <= WINDOW_MS; ms += 2.5) {
        context.strokeStyle = ms % 5 === 0 ? colors.gridStrong : colors.grid;
        context.beginPath();
        context.moveTo(Math.round(xFor(ms)) + 0.5, 10);
        context.lineTo(Math.round(xFor(ms)) + 0.5, height - 22);
        context.stroke();
      }
      context.fillStyle = colors.text;
      context.font = "10px JetBrains Mono, monospace";
      context.textAlign = "center";
      for (let ms = 0; ms <= WINDOW_MS; ms += 5) {
        context.fillText(`${ms} ms`, xFor(ms), height - 6);
      }

      const channels = [
        { key: "thumb", label: "D9", color: colors.thumb, top: 22 },
        { key: "fingers", label: "D10", color: colors.fingers, top: 22 + (height - 44) / 2 },
      ];
      const channelHeight = (height - 44) / 2 - 18;
      const sweep = reducedMotion ? 1 : ((now % 1600) / 1600) * 1.15;

      channels.forEach((channel) => {
        const pulseMs = pulseFor(HandSim.state.target[channel.key]) / 1000;
        const high = channel.top + 4;
        const low = channel.top + channelHeight;
        const points = [];
        points.push([0, low]);
        [PULSE_START_MS, PULSE_START_MS + FRAME_US / 1000].forEach((start) => {
          points.push([start, low], [start, high], [start + pulseMs, high], [start + pulseMs, low]);
        });
        points.push([WINDOW_MS, low]);

        const tracePath = () => {
          context.beginPath();
          points.forEach(([ms, y], i) => {
            const x = xFor(Math.min(ms, WINDOW_MS));
            if (i === 0) context.moveTo(x, y);
            else context.lineTo(x, y);
          });
        };

        // dim persistence trace
        context.save();
        context.globalAlpha = 0.28;
        context.strokeStyle = channel.color;
        context.lineWidth = 2;
        tracePath();
        context.stroke();
        context.restore();

        // bright sweep
        context.save();
        context.beginPath();
        context.rect(0, 0, xFor(Math.min(sweep, 1) * WINDOW_MS), height);
        context.clip();
        context.strokeStyle = channel.color;
        context.lineWidth = 2.4;
        context.shadowColor = channel.color;
        context.shadowBlur = 10;
        tracePath();
        context.stroke();
        context.restore();

        // labels
        context.fillStyle = channel.color;
        context.font = "600 11px JetBrains Mono, monospace";
        context.textAlign = "left";
        context.fillText(channel.label, 8, channel.top + channelHeight / 2 + 4);
        context.font = "11px JetBrains Mono, monospace";
        context.fillText(`${pulseMs.toFixed(2)} ms`, xFor(PULSE_START_MS + pulseMs) + 6, high + 10);

        // period marker between the two pulses
        const y = low - channelHeight / 2;
        context.strokeStyle = colors.gridStrong;
        context.setLineDash([3, 4]);
        context.beginPath();
        context.moveTo(xFor(PULSE_START_MS + pulseMs) + 4, y + 8);
        context.lineTo(xFor(PULSE_START_MS + FRAME_US / 1000) - 4, y + 8);
        context.stroke();
        context.setLineDash([]);
        if (plotWidth > 420) {
          context.fillStyle = colors.text;
          context.textAlign = "center";
          context.fillText("20 ms frame", xFor(PULSE_START_MS + 11), y + 4);
        }
      });
    }

    function loop(now) {
      draw(now);
      rafId = visible && !reducedMotion ? requestAnimationFrame(loop) : null;
    }

    readColors();
    resize();
    new ResizeObserver(resize).observe(canvas);
    window.addEventListener("bh:themechange", () => {
      readColors();
      draw(performance.now());
    });
    HandSim.onTarget(() => {
      if (!rafId) draw(performance.now());
    });
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible && !rafId && !reducedMotion) rafId = requestAnimationFrame(loop);
    }).observe(canvas);
  }

  /* ================================================================ SYSTEM DIAGRAM + STEPPER */
  const COMPONENTS = {
    adapter: {
      kicker: "Power source",
      title: "5 V DC regulated adapter",
      body: "External supply for both servos. The team's diagram suggests 5 V at 3 A or more, so both MG995s have headroom when they move or stall.",
      facts: [["Output", "5 V DC, regulated"], ["Feeds", "Barrel-jack adapter"], ["Check", "Label says DC; verify polarity"]],
    },
    jack: {
      kicker: "Connector",
      title: "Barrel jack → 2-screw terminal",
      body: "Converts the round DC barrel plug into two screw terminals (+ and −). It is only a connector — it does not regulate the voltage.",
      facts: [["From", "5 V adapter"], ["To", "Distribution block"], ["Tip", "Terminal orientation varies — measure"]],
    },
    dist: {
      kicker: "Power distribution",
      title: "Distribution block",
      body: "A 2 × 3 screw-terminal block that splits +5 V and GND to both servos and ties the Arduino GND to the same ground.",
      facts: [["+5 V to", "Thumb & fingers servos"], ["GND to", "Both servos + Arduino GND"], ["Purpose", "One shared ground reference"]],
    },
    thumb: {
      kicker: "Actuator · servo 1",
      title: "MG995 servo — thumb",
      body: "Moves the thumb. Its signal wire comes from Arduino pin D9; +5 V and GND come from the distribution block.",
      facts: [["Signal", "D9 (yellow / orange wire)"], ["Power", "+5 V & GND, distribution block"], ["Pulse", "≈ 0.54 – 2.40 ms every 20 ms"]],
    },
    fingers: {
      kicker: "Actuator · servo 2",
      title: "MG995 servo — fingers",
      body: "Moves all four fingers together. Its signal wire comes from Arduino pin D10; +5 V and GND come from the distribution block.",
      facts: [["Signal", "D10 (yellow / orange wire)"], ["Power", "+5 V & GND, distribution block"], ["Pulse", "≈ 0.54 – 2.40 ms every 20 ms"]],
    },
    uno: {
      kicker: "Controller",
      title: "Arduino Uno R3",
      body: "Runs the sketch. The Servo library sends a pulse every 20 ms on D9 and D10; the pulse width sets each servo's angle.",
      facts: [["Signals", "D9 → thumb · D10 → fingers"], ["Ground", "GND tied to distribution block"], ["USB", "Programming + logic power"]],
    },
    pc: {
      kicker: "Programming",
      title: "PC with the Arduino IDE",
      body: "Used to write and upload the control sketch over a USB Type-A to Type-B cable. The USB link does not power the servos.",
      facts: [["Cable", "USB A → B"], ["Software", "Arduino IDE + Servo library"]],
    },
  };

  const STEPS = [
    {
      title: "External power supply",
      body: "The 5 V regulated DC adapter plugs into the barrel-jack-to-screw-terminal adapter, which turns the round DC plug into two screw terminals and feeds clean 5 V to the distribution block.",
      comps: ["adapter", "jack", "dist"],
      links: ["adapter jack", "jack dist"],
      facts: [["Voltage", "5 V DC, regulated"], ["Rating", "e.g. 3 A or higher"], ["Remember", "The jack adapter does not regulate"]],
    },
    {
      title: "Power distribution",
      body: "The distribution block splits the 5 V rail and ground to both MG995 servos, and routes GND back to the Arduino Uno to give everything a common reference.",
      comps: ["dist", "thumb", "fingers", "uno"],
      links: ["dist thumb", "dist fingers", "dist uno"],
      facts: [["+5 V", "→ thumb & fingers servos"], ["GND", "→ both servos + Arduino GND"]],
    },
    {
      title: "Arduino control signals",
      body: "The Arduino Uno, powered over USB, generates servo pulses on D9 (thumb) and D10 (fingers). The width of each pulse encodes the angle the servo should move to.",
      comps: ["uno", "thumb", "fingers"],
      links: ["uno thumb", "uno fingers"],
      facts: [["D9", "Thumb servo signal"], ["D10", "Fingers servo signal"], ["Frame", "One pulse every 20 ms (50 Hz)"]],
    },
    {
      title: "Servo actuation",
      body: "Each MG995 gets its pulse on the signal wire and 5 V from the distribution block. Its internal circuit turns pulse width into a shaft angle, and linkages transfer that rotation so the thumb and fingers bend and straighten.",
      comps: ["thumb", "fingers"],
      links: ["dist thumb", "dist fingers", "uno thumb", "uno fingers"],
      facts: [["Input", "Pulse + 5 V + GND"], ["Output", "Shaft rotation → linkage"], ["Motion", "Open, close, grip"]],
    },
    {
      title: "Programming interface",
      body: "The USB cable links the Arduino to the computer so the sketch can be uploaded from the Arduino IDE. This connection does not carry servo power.",
      comps: ["pc", "uno"],
      links: ["pc uno"],
      facts: [["Cable", "USB Type-A to Type-B"], ["Tool", "Arduino IDE"]],
    },
  ];

  function initDiagram() {
    const svg = $("#system-diagram");
    if (!svg) return;
    const comps = $$(".dg-comp", svg);
    const wires = $$(".dg-wire", svg);
    const stepButtons = $$(".step-btn");
    const chips = $$(".net-chip");
    const playButton = $("#step-play");
    const panel = {
      kicker: $("#info-kicker"),
      title: $("#info-title"),
      body: $("#info-body"),
      list: $("#info-list"),
    };
    let currentStep = 0;
    let selected = null;
    let autoplay = null;

    const linkKey = (wire) => wire.dataset.ends.split(" ").sort().join(" ");
    const normalise = (link) => link.split(" ").sort().join(" ");

    function setHighlight(compIds, wirePredicate) {
      svg.classList.add("has-focus");
      comps.forEach((comp) => comp.classList.toggle("is-hl", compIds.includes(comp.dataset.comp)));
      wires.forEach((wire) => wire.classList.toggle("is-hl", wirePredicate(wire)));
    }

    function clearHighlight() {
      svg.classList.remove("has-focus");
      comps.forEach((comp) => comp.classList.remove("is-hl"));
      wires.forEach((wire) => wire.classList.remove("is-hl"));
    }

    function fillPanel(kicker, title, body, facts) {
      panel.kicker.textContent = kicker;
      panel.title.textContent = title;
      panel.body.textContent = body;
      panel.list.innerHTML = facts.map(([label, value]) => `<li><b>${label}</b><span>${value}</span></li>`).join("");
    }

    function showStep(index) {
      currentStep = (index + STEPS.length) % STEPS.length;
      selected = null;
      comps.forEach((comp) => comp.classList.remove("is-selected"));
      chips.forEach((chip) => chip.setAttribute("aria-pressed", String(chip.dataset.net === "all")));
      const step = STEPS[currentStep];
      const links = step.links.map(normalise);
      setHighlight(step.comps, (wire) => links.includes(linkKey(wire)));
      fillPanel(`Step ${currentStep + 1} of ${STEPS.length}`, step.title, step.body, step.facts);
      stepButtons.forEach((button, i) => {
        const active = i === currentStep;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-selected", String(active));
      });
    }

    function selectComponent(id) {
      stopAutoplay();
      if (selected === id) {
        showStep(currentStep);
        return;
      }
      selected = id;
      const info = COMPONENTS[id];
      const touching = wires.filter((wire) => wire.dataset.ends.split(" ").includes(id));
      const neighbours = new Set([id]);
      touching.forEach((wire) => wire.dataset.ends.split(" ").forEach((end) => neighbours.add(end)));
      setHighlight([...neighbours], (wire) => touching.includes(wire));
      comps.forEach((comp) => comp.classList.toggle("is-selected", comp.dataset.comp === id));
      const connectedNames = [...neighbours]
        .filter((other) => other !== id)
        .map((other) => COMPONENTS[other].title.replace(/ — .*$/, ""));
      fillPanel(info.kicker, info.title, info.body, [...info.facts, ["Connects to", connectedNames.join(", ")]]);
      stepButtons.forEach((button) => {
        button.classList.remove("is-active");
        button.setAttribute("aria-selected", "false");
      });
    }

    comps.forEach((comp) => {
      comp.addEventListener("click", () => selectComponent(comp.dataset.comp));
      comp.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectComponent(comp.dataset.comp);
        }
      });
    });

    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        stopAutoplay();
        chips.forEach((other) => other.setAttribute("aria-pressed", String(other === chip)));
        selected = null;
        comps.forEach((comp) => comp.classList.remove("is-selected"));
        const net = chip.dataset.net;
        if (net === "all") {
          clearHighlight();
          fillPanel("All connections", "The whole system", "Five connection types tie the hand together: +5 V and GND for power, two servo signals from the Arduino, and USB for programming.", [
            ["+5 V", "Adapter → jack → block → servos"],
            ["GND", "Shared by adapter, servos, Arduino"],
            ["Signals", "D9 → thumb, D10 → fingers"],
            ["USB", "PC ↔ Arduino"],
          ]);
          return;
        }
        const matching = wires.filter((wire) => wire.dataset.net === net);
        const touched = new Set();
        matching.forEach((wire) => wire.dataset.ends.split(" ").forEach((end) => touched.add(end)));
        setHighlight([...touched], (wire) => matching.includes(wire));
        const netInfo = {
          "5v": ["+5 V supply", "Red wires carry +5 V from the adapter, through the barrel-jack adapter and distribution block, to both servos."],
          gnd: ["Ground (GND)", "Black/brown wires return current and tie the Arduino GND to the servo supply ground — the common reference for the signals."],
          sig: ["Servo signals", "Yellow/orange wires carry the 50 Hz pulses: D9 to the thumb servo, D10 to the fingers servo."],
          usb: ["USB", "The USB A→B cable uploads the sketch and powers the Arduino's logic — not the servos."],
        }[net];
        fillPanel("Connection type", netInfo[0], netInfo[1], [["Links", `${matching.length} wire run${matching.length === 1 ? "" : "s"}`]]);
      });
    });

    $("#flow-toggle").addEventListener("change", (event) => svg.classList.toggle("is-flowing", event.target.checked));
    if (reducedMotion) {
      $("#flow-toggle").checked = false;
      svg.classList.remove("is-flowing");
    }

    stepButtons.forEach((button) => {
      button.addEventListener("click", () => {
        stopAutoplay();
        showStep(Number(button.dataset.step));
      });
    });
    $("#step-prev").addEventListener("click", () => {
      stopAutoplay();
      showStep(currentStep - 1);
    });
    $("#step-next").addEventListener("click", () => {
      stopAutoplay();
      showStep(currentStep + 1);
    });

    function stopAutoplay() {
      if (!autoplay) return;
      clearInterval(autoplay);
      autoplay = null;
      playButton.setAttribute("aria-pressed", "false");
      playButton.querySelector("span").textContent = "Auto-play";
      playButton.querySelector("use").setAttribute("href", "#i-play");
    }

    playButton.addEventListener("click", () => {
      if (autoplay) {
        stopAutoplay();
        return;
      }
      showStep(selected ? 0 : currentStep);
      autoplay = setInterval(() => showStep(currentStep + 1), 4200);
      playButton.setAttribute("aria-pressed", "true");
      playButton.querySelector("span").textContent = "Pause";
      playButton.querySelector("use").setAttribute("href", "#i-pause");
    });

    showStep(0);
  }

  /* ---------------------------------------------------------------- tabs (hardware views) */
  function initTabs() {
    $$(".tabs").forEach((tablist) => {
      const tabs = $$('[role="tab"]', tablist);
      function activate(tab, focus) {
        tabs.forEach((other) => {
          const selected = other === tab;
          other.setAttribute("aria-selected", String(selected));
          other.tabIndex = selected ? 0 : -1;
          document.getElementById(other.getAttribute("aria-controls")).hidden = !selected;
        });
        if (focus) tab.focus();
      }
      tabs.forEach((tab, i) => {
        tab.addEventListener("click", () => activate(tab, false));
        tab.addEventListener("keydown", (event) => {
          if (event.key === "ArrowRight") activate(tabs[(i + 1) % tabs.length], true);
          if (event.key === "ArrowLeft") activate(tabs[(i - 1 + tabs.length) % tabs.length], true);
        });
      });
    });
  }

  /* ---------------------------------------------------------------- bill of materials */
  function initBom() {
    const table = $("#bom-table");
    if (!table) return;
    const rows = $$("tbody tr", table);
    const empty = $("#bom-empty");

    $("#bom-filter").addEventListener("input", (event) => {
      const query = event.target.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach((row) => {
        const match = row.textContent.toLowerCase().includes(query);
        row.hidden = !match;
        if (match) shown += 1;
      });
      empty.hidden = shown !== 0;
    });

    $("#copy-bom").addEventListener("click", async () => {
      const quote = (value) => `"${value.replace(/"/g, '""')}"`;
      const lines = ["Item,Component,Quantity,Role"];
      rows.forEach((row) => {
        const cells = $$("td", row).map((cell) => cell.textContent.trim());
        lines.push([cells[0], quote(cells[1]), cells[2], quote(cells[3])].join(","));
      });
      toast((await copyText(lines.join("\n"))) ? "Bill of materials copied as CSV" : "Copy failed");
    });
  }

  /* ---------------------------------------------------------------- build checklist */
  function initBuild() {
    const boxes = $$("[data-build-step]");
    if (!boxes.length) return;
    const ring = $("#build-ring");
    const percent = $("#build-percent");
    const status = $("#build-status");
    const countText = $("#build-count");
    const done = $("#build-done");
    const saved = new Set(store.get("bh-build", []));

    boxes.forEach((box) => {
      box.checked = saved.has(box.dataset.buildStep);
    });

    function update(celebrate) {
      const checked = boxes.filter((box) => box.checked);
      const total = boxes.length;
      const value = Math.round((checked.length / total) * 100);
      ring.style.setProperty("--p", String(value));
      percent.textContent = `${value}%`;
      countText.textContent = `${checked.length} of ${total} steps done`;
      status.textContent =
        checked.length === 0 ? "Let's get started" : checked.length === total ? "All wired up!" : checked.length >= total - 2 ? "Almost there" : "Good progress";
      done.hidden = checked.length !== total;
      store.set("bh-build", checked.map((box) => box.dataset.buildStep));
      if (celebrate && checked.length === total) toast("🎉 Build checklist complete!");
    }

    boxes.forEach((box) => box.addEventListener("change", () => update(true)));
    $("#build-reset").addEventListener("click", () => {
      boxes.forEach((box) => {
        box.checked = false;
      });
      update(false);
      toast("Checklist reset");
    });
    update(false);
  }

  /* ---------------------------------------------------------------- gallery + lightbox */
  const LIGHTBOX_ITEMS = [
    { id: "prototype-top", src: "assets/img/prototype-top.jpg", caption: "Prototype — top view: hand assembly on the forearm with the red servo bed" },
    { id: "prototype-side", src: "assets/img/prototype-side.jpg", caption: "Prototype — both MG995 servos mounted on the forearm" },
    { id: "electronics", src: "assets/img/electronics-real.jpg", caption: "Electronics — barrel-jack adapter, distribution block and Arduino Uno" },
    { id: "wiring", src: "assets/img/wiring-diagram.jpg", caption: "Wiring diagram — Arduino Uno + 2 × MG995 with an external 5 V supply" },
    { id: "cad-closeup", src: "assets/img/cad-closeup.jpg", caption: "CAD — close-up of the SolidWorks hand assembly" },
    { id: "cad-assembly", src: "assets/img/cad-assembly.jpg", caption: "CAD — SolidWorks assembly with its feature tree" },
    { id: "poster", src: "poster/bionic-hand-poster.png", caption: "Project poster — A1 portrait (download the PDF for printing)" },
  ];

  function initGallery() {
    const chips = $$(".filter-bar .chip");
    const items = $$(".gallery-item");
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const filter = chip.dataset.filter;
        chips.forEach((other) => {
          const active = other === chip;
          other.classList.toggle("is-active", active);
          other.setAttribute("aria-pressed", String(active));
        });
        items.forEach((item) => item.classList.toggle("is-hidden", filter !== "all" && item.dataset.category !== filter));
      });
    });

    const box = $("#lightbox");
    const image = $("#lb-image");
    const caption = $("#lb-caption");
    let index = 0;
    let returnFocus = null;

    function show(i) {
      index = (i + LIGHTBOX_ITEMS.length) % LIGHTBOX_ITEMS.length;
      const item = LIGHTBOX_ITEMS[index];
      image.src = item.src;
      image.alt = item.caption;
      caption.textContent = `${item.caption}  ·  ${index + 1} / ${LIGHTBOX_ITEMS.length}`;
    }

    function open(id, trigger) {
      const i = LIGHTBOX_ITEMS.findIndex((item) => item.id === id);
      if (i < 0) return;
      returnFocus = trigger;
      show(i);
      box.hidden = false;
      document.body.style.overflow = "hidden";
      $(".lb-close", box).focus();
    }

    function close() {
      box.hidden = true;
      document.body.style.overflow = "";
      returnFocus?.focus();
    }

    $$("[data-lightbox]").forEach((trigger) => trigger.addEventListener("click", () => open(trigger.dataset.lightbox, trigger)));
    $(".lb-close", box).addEventListener("click", close);
    $(".lb-prev", box).addEventListener("click", () => show(index - 1));
    $(".lb-next", box).addEventListener("click", () => show(index + 1));
    box.addEventListener("click", (event) => {
      if (event.target === box) close();
    });
    document.addEventListener("keydown", (event) => {
      if (box.hidden) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") show(index - 1);
      if (event.key === "ArrowRight") show(index + 1);
    });

    let startX = null;
    box.addEventListener("pointerdown", (event) => {
      startX = event.clientX;
    });
    box.addEventListener("pointerup", (event) => {
      if (startX === null) return;
      const delta = event.clientX - startX;
      if (Math.abs(delta) > 60) show(index + (delta < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ---------------------------------------------------------------- quiz */
  const QUIZ = [
    {
      question: "Which Arduino pin sends the signal to the thumb servo?",
      options: ["D9", "D10", "A0", "The 5 V pin"],
      answer: 0,
      explain: "The thumb servo's signal wire goes to D9; the fingers servo uses D10.",
    },
    {
      question: "Why are the servos powered by an external 5 V adapter instead of the Arduino's 5 V pin?",
      options: [
        "The servos need 12 V",
        "Servos can draw high current that could brown-out or reset the Arduino",
        "The Arduino cannot create servo pulses",
        "It makes the servos spin faster",
      ],
      answer: 1,
      explain: "MG995s can draw over an amp when stalled. A separate supply keeps the Arduino's logic power stable.",
    },
    {
      question: "What does the distribution block do?",
      options: [
        "Regulates the voltage down to 5 V",
        "Converts AC to DC",
        "Splits +5 V and GND to both servos and shares GND with the Arduino",
        "Stores energy like a battery",
      ],
      answer: 2,
      explain: "It's a screw-terminal block that distributes +5 V and ground — nothing more.",
    },
    {
      question: "How often does the Arduino Servo library send a pulse to each servo?",
      options: ["Every 1 ms", "Every 20 ms (50 Hz)", "Every 100 ms", "Only when the angle changes"],
      answer: 1,
      explain: "A pulse is repeated every 20 ms. Its width (≈0.5–2.4 ms) sets the angle.",
    },
    {
      question: "Why must the Arduino GND be connected to the distribution-block GND?",
      options: [
        "So the servo signals share a common voltage reference",
        "To power the Arduino from the adapter",
        "To increase the servo torque",
        "It's optional and only for safety",
      ],
      answer: 0,
      explain: "Without a common ground, the servos can't reliably read the pulses from D9 and D10.",
    },
  ];

  function initQuiz() {
    const card = $("#quiz-card");
    if (!card) return;
    const counter = $("#quiz-counter");
    const questionEl = $("#quiz-question");
    const optionsEl = $("#quiz-options");
    const feedback = $("#quiz-feedback");
    const next = $("#quiz-next");
    const bar = $("#quiz-bar");
    let index = 0;
    let score = 0;

    function render() {
      const item = QUIZ[index];
      counter.textContent = `Question ${index + 1} of ${QUIZ.length}`;
      questionEl.textContent = item.question;
      feedback.innerHTML = "";
      next.disabled = true;
      next.innerHTML = `${index === QUIZ.length - 1 ? "See result" : "Next"} <svg class="icon"><use href="#i-arrow-right"/></svg>`;
      bar.style.width = `${(index / QUIZ.length) * 100}%`;
      optionsEl.innerHTML = "";
      item.options.forEach((text, i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quiz-option";
        button.innerHTML = `<span class="letter">${"ABCD"[i]}</span><span></span>`;
        button.lastElementChild.textContent = text;
        button.addEventListener("click", () => choose(i));
        optionsEl.appendChild(button);
      });
    }

    function choose(choice) {
      const item = QUIZ[index];
      const buttons = $$(".quiz-option", optionsEl);
      buttons.forEach((button, i) => {
        button.disabled = true;
        if (i === item.answer) button.classList.add("is-correct");
        else if (i === choice) button.classList.add("is-wrong");
      });
      const correct = choice === item.answer;
      if (correct) score += 1;
      feedback.innerHTML = `<strong class="${correct ? "ok" : "bad"}">${correct ? "Correct!" : "Not quite."}</strong> `;
      feedback.appendChild(document.createTextNode(item.explain));
      next.disabled = false;
      next.focus();
    }

    function finish() {
      bar.style.width = "100%";
      counter.textContent = "Quiz complete";
      questionEl.textContent = "";
      const message =
        score === QUIZ.length ? "Perfect score — you could wire this hand yourself!" : score >= 3 ? "Nice work! Review the How it works section for the rest." : "Have another look at How it works, then try again.";
      optionsEl.innerHTML = `<div class="quiz-result"><p class="quiz-score">${score} / ${QUIZ.length}</p><p class="muted">${message}</p></div>`;
      feedback.innerHTML = "";
      next.disabled = false;
      next.innerHTML = `Try again <svg class="icon"><use href="#i-rotate"/></svg>`;
      index = QUIZ.length;
    }

    next.addEventListener("click", () => {
      if (index >= QUIZ.length) {
        index = 0;
        score = 0;
        render();
        return;
      }
      if (index === QUIZ.length - 1) {
        finish();
        return;
      }
      index += 1;
      render();
    });

    render();
  }

  /* ---------------------------------------------------------------- boot */
  function boot() {
    const year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());
    initTheme();
    initHeader();
    initReveal();
    initHotspots();
    initSimulator();
    initDiagram();
    initTabs();
    initBom();
    initBuild();
    initGallery();
    initQuiz();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
