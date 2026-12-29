(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const overlay = document.getElementById("overlay");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayDesc = document.getElementById("overlay-desc");
  const startBtn = document.getElementById("start-btn");
  const nextBtn = document.getElementById("next-btn");
  const retryBtn = document.getElementById("retry-btn");
  const muteBtn = document.getElementById("mute-btn");

  const hudSector = document.getElementById("hud-sector");
  const hudPhase = document.getElementById("hud-phase");
  const hudBridges = document.getElementById("hud-bridges");
  const hudTime = document.getElementById("hud-time");
  const hudPressure = document.getElementById("hud-pressure");

  const ANGLES = [0, 45, 90, 135];
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SECTORS = [
    {
      name: "Intro: Two-Node Polariscope",
      pressureRate: 0, // Later crushing depth gradients remain inactive in intro
      cyclePeriod: 18,
      rigs: [
        { x: 310, y: 270, angle: 0 },
        { x: 650, y: 270, angle: 2 }
      ],
      bridges: [
        { a: 0, b: 1, baseAngle: 1 }
      ]
    },
    {
      name: "Hadopelagic Gate",
      pressureRate: 0.022,
      cyclePeriod: 14,
      level2Constraint: { contractionOrthogonal: true },
      surgeConfig: { recovery: 6.0, warning: 2.5, active: 3.0, multiplier: 2.2 },
      rigs: [
        { x: 210, y: 210, angle: 0 },
        { x: 480, y: 175, angle: 1 },
        { x: 750, y: 215, angle: 2 },
        { x: 280, y: 420, angle: 3 },
        { x: 680, y: 420, angle: 0 }
      ],
      bridges: [
        { a: 0, b: 1, baseAngle: 0 },
        { a: 1, b: 2, baseAngle: 1 },
        { a: 0, b: 3, baseAngle: 2 },
        { a: 1, b: 3, baseAngle: 1 },
        { a: 1, b: 4, baseAngle: 3 },
        { a: 2, b: 4, baseAngle: 0 },
        { a: 3, b: 4, baseAngle: 2 }
      ]
    },
    {
      name: "Sulfur Vent Rift",
      pressureRate: 0.028,
      cyclePeriod: 12,
      rigs: [
        { x: 180, y: 190, angle: 1 },
        { x: 420, y: 150, angle: 2 },
        { x: 660, y: 175, angle: 0 },
        { x: 800, y: 315, angle: 3 },
        { x: 520, y: 445, angle: 1 },
        { x: 240, y: 430, angle: 2 }
      ],
      bridges: [
        { a: 0, b: 1, baseAngle: 1 },
        { a: 1, b: 2, baseAngle: 2 },
        { a: 2, b: 3, baseAngle: 0 },
        { a: 3, b: 4, baseAngle: 3 },
        { a: 4, b: 5, baseAngle: 1 },
        { a: 5, b: 0, baseAngle: 2 },
        { a: 1, b: 4, baseAngle: 0 },
        { a: 2, b: 5, baseAngle: 3 }
      ]
    },
    {
      name: "Abyssal Crush Core",
      pressureRate: 0.034,
      cyclePeriod: 10,
      rigs: [
        { x: 170, y: 300, angle: 0 },
        { x: 340, y: 165, angle: 2 },
        { x: 620, y: 165, angle: 1 },
        { x: 790, y: 300, angle: 3 },
        { x: 620, y: 445, angle: 0 },
        { x: 340, y: 445, angle: 2 },
        { x: 480, y: 305, angle: 1 }
      ],
      bridges: [
        { a: 0, b: 1, baseAngle: 0 },
        { a: 1, b: 2, baseAngle: 2 },
        { a: 2, b: 3, baseAngle: 1 },
        { a: 3, b: 4, baseAngle: 3 },
        { a: 4, b: 5, baseAngle: 0 },
        { a: 5, b: 0, baseAngle: 2 },
        { a: 6, b: 1, baseAngle: 1 },
        { a: 6, b: 2, baseAngle: 3 },
        { a: 6, b: 4, baseAngle: 0 },
        { a: 6, b: 5, baseAngle: 2 }
      ]
    }
  ];

  const state = {
    mode: "menu", // menu | playing | won | lost
    sectorIndex: 0,
    time: 0,
    lastTs: 0,
    pressure: 0,
    phase: "expansion", // expansion | contraction
    phaseProgress: 0,
    rigs: [],
    bridges: [],
    particles: [],
    vents: [
      { x: 140, y: 525, phase: 0.2 },
      { x: 360, y: 530, phase: 1.7 },
      { x: 590, y: 528, phase: 3.1 },
      { x: 820, y: 524, phase: 4.5 }
    ],
    hoveredRig: -1,
    selectedRig: -1,
    introHintDismissed: false,
    heldKeys: new Set(),
    muted: false,
    surge: { phase: "recovery", timer: 0 } // recovery (6s) -> warning (2.5s) -> active (3s)
  };

  let audioCtx = null;

  function ensureAudio() {
    if (state.muted) return null;
    if (!audioCtx && typeof window !== "undefined") {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playCue(type) {
    if (state.muted) return;
    const ctxAudio = ensureAudio();
    if (!ctxAudio) return;

    const now = ctxAudio.currentTime;
    const osc = ctxAudio.createOscillator();
    const gain = ctxAudio.createGain();
    osc.connect(gain);
    gain.connect(ctxAudio.destination);

    if (type === "action") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.07);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "warning") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(175, now + 0.18);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (type === "complete") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(783.99, now + 0.1);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  }

  function loadSector(index) {
    const def = SECTORS[index];
    state.sectorIndex = index;
    state.pressure = 0;
    state.time = 0;
    state.phase = "expansion";
    state.selectedRig = -1;
    state.hoveredRig = -1;
    state.particles = [];
    state.heldKeys.clear();
    state.surge = { phase: "recovery", timer: 0 };
    state.rigs = def.rigs.map((r, i) => ({
      id: i,
      x: r.x,
      y: r.y,
      shape: "circle",
      radius: 26,
      angleIdx: r.angle,
      displayAngle: ANGLES[r.angle],
      resetAngleIdx: r.angle,
      state: "idle", // idle | selected | completed
      resetState: "idle",
      pulse: 0,
      invalidCue: 0
    }));
    state.bridges = def.bridges.map((b) => ({
      a: b.a,
      b: b.b,
      shape: "capsule",
      thickness: 14,
      markRadius: 12,
      baseAngle: b.baseAngle,
      aligned: false,
      resetAligned: false,
      marked: false,
      resetMarked: false,
      state: "idle", // idle | completed
      resetState: "idle",
      glow: 0
    }));
    updateBridgeStates();
    updateHud();
  }

  function resetSector() {
    state.pressure = 0;
    state.time = 0;
    state.phase = "expansion";
    state.selectedRig = -1;
    state.hoveredRig = -1;
    state.particles = [];
    state.heldKeys.clear();
    state.surge = { phase: "recovery", timer: 0 };
    for (const rig of state.rigs) {
      rig.angleIdx = rig.resetAngleIdx;
      rig.displayAngle = ANGLES[rig.resetAngleIdx];
      rig.state = rig.resetState;
      rig.pulse = 0;
      rig.invalidCue = 0;
    }
    for (const bridge of state.bridges) {
      bridge.aligned = bridge.resetAligned;
      bridge.marked = bridge.resetMarked;
      bridge.state = bridge.resetState;
      bridge.glow = 0;
    }
    updateBridgeStates();
    updateHud();
  }

  function startGame() {
    loadSector(0);
    state.mode = "playing";
    overlay.classList.remove("visible");
  }

  function getRequiredAngleIdx(bridge) {
    const shift = state.phase === "expansion" ? 0 : 2; // 90 deg shift between phases
    return (bridge.baseAngle + shift) % ANGLES.length;
  }

  function isBridgeAligned(bridge, rigA, rigB, req) {
    const sector = SECTORS[state.sectorIndex];
    const useOrthogonal =
      sector.level2Constraint &&
      sector.level2Constraint.contractionOrthogonal &&
      state.phase === "contraction";

    if (useOrthogonal) {
      const ortho = (req + 2) % ANGLES.length;
      return (
        (rigA.angleIdx === req && rigB.angleIdx === ortho) ||
        (rigA.angleIdx === ortho && rigB.angleIdx === req)
      );
    }
    return rigA.angleIdx === req && rigB.angleIdx === req;
  }

  function updateBridgeStates() {
    let alignedCount = 0;
    for (const bridge of state.bridges) {
      const req = getRequiredAngleIdx(bridge);
      const rigA = state.rigs[bridge.a];
      const rigB = state.rigs[bridge.b];
      bridge.aligned = isBridgeAligned(bridge, rigA, rigB, req);
      bridge.state = bridge.aligned ? "completed" : "idle";
      if (bridge.aligned) alignedCount += 1;
    }
    for (const rig of state.rigs) {
      const connected = state.bridges.filter((b) => b.a === rig.id || b.b === rig.id);
      const allDone = connected.length > 0 && connected.every((b) => b.aligned);
      if (allDone) {
        rig.state = "completed";
      } else if (state.selectedRig === rig.id) {
        rig.state = "selected";
      } else {
        rig.state = "idle";
      }
    }
    return alignedCount;
  }

  function updateHud() {
    const marked = state.bridges.filter((b) => b.marked).length;
    const sector = SECTORS[state.sectorIndex];
    hudSector.textContent = `${state.sectorIndex + 1} / ${SECTORS.length}`;
    hudBridges.textContent = `${marked} / ${state.bridges.length}`;
    hudTime.textContent = `${state.time.toFixed(1)}s`;
    hudPressure.textContent =
      sector.pressureRate === 0 ? "INACTIVE" : `${Math.min(100, Math.round(state.pressure * 100))}%`;

    if (state.phase === "expansion") {
      hudPhase.textContent = "EXPANSION";
      hudPhase.className = "value phase-expansion";
    } else {
      hudPhase.textContent = "CONTRACTION";
      hudPhase.className = "value phase-contraction";
    }
  }

  function showEndOverlay(won, reason) {
    if (state.mode !== "playing") return;
    state.mode = won ? "won" : "lost";
    overlayTitle.textContent = won ? "TRENCH ROUTE SECURED" : "CRUSHING DEPTH REACHED";
    overlayDesc.innerHTML =
      reason ||
      (won
        ? "All abyssal polariscope sectors stabilized. Photoelastic stress lines held across every thermal cycle."
        : "Depth gradients overwhelmed the unaligned bridges before the route could be locked.");
    startBtn.textContent = "PLAY AGAIN";
    if (won && state.sectorIndex === 0 && SECTORS.length > 1) {
      nextBtn.classList.remove("hidden");
    } else {
      nextBtn.classList.add("hidden");
    }
    if (won) playCue("complete");
    overlay.classList.add("visible");
  }

  function spawnBubble(x, y) {
    state.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -24 - Math.random() * 26,
      r: 1.5 + Math.random() * 2.5,
      alpha: 0.65
    });
  }

  function update(dt) {
    for (const v of state.vents) {
      if (Math.random() < dt * 2.5) {
        spawnBubble(v.x + (Math.random() - 0.5) * 20, v.y);
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= dt * 0.14;
      if (p.alpha <= 0 || p.y < 0) {
        state.particles.splice(i, 1);
      }
    }

    for (const rig of state.rigs) {
      if (rig.pulse > 0) rig.pulse = Math.max(0, rig.pulse - dt * 3);
      if (rig.invalidCue > 0) rig.invalidCue = Math.max(0, rig.invalidCue - dt * 3.5);
      const targetAngle = ANGLES[rig.angleIdx];
      if (prefersReducedMotion) {
        rig.displayAngle = targetAngle;
      } else {
        let diff = targetAngle - rig.displayAngle;
        if (diff < -90) diff += 180;
        if (diff > 90) diff -= 180;
        rig.displayAngle += diff * Math.min(1, dt * 16);
      }
    }

    if (state.mode !== "playing") return;

    const sector = SECTORS[state.sectorIndex];
    state.time += dt;

    const cyclePos = (state.time % sector.cyclePeriod) / sector.cyclePeriod;
    const nextPhase = cyclePos < 0.5 ? "expansion" : "contraction";
    state.phaseProgress = cyclePos < 0.5 ? cyclePos * 2 : (cyclePos - 0.5) * 2;
    state.phase = nextPhase;

    const alignedCount = updateBridgeStates();
    let markedCount = 0;
    for (const b of state.bridges) {
      if (!b.aligned) b.marked = false;
      if (b.marked) markedCount += 1;
      const target = b.marked ? 1 : b.aligned ? 0.65 : 0;
      b.glow += (target - b.glow) * Math.min(1, dt * 8);
    }
    if (state.sectorIndex === 0 && markedCount === state.bridges.length) {
      state.introHintDismissed = true;
    }

    if (markedCount === state.bridges.length && state.pressure < 1) {
      updateHud();
      if (state.sectorIndex === 0) {
        showEndOverlay(
          true,
          `Two-node polariscope aligned and bridge stress lines marked in ${state.time.toFixed(1)}s.`
        );
      } else if (state.sectorIndex + 1 < SECTORS.length) {
        loadSector(state.sectorIndex + 1);
      } else {
        showEndOverlay(true);
      }
      return;
    }

    if (sector.pressureRate > 0 && sector.surgeConfig) {
      const cfg = sector.surgeConfig;
      state.surge.timer += dt;
      if (state.surge.phase === "recovery" && state.surge.timer >= cfg.recovery) {
        state.surge.phase = "warning";
        state.surge.timer = 0;
        playCue("warning");
      } else if (state.surge.phase === "warning" && state.surge.timer >= cfg.warning) {
        state.surge.phase = "active";
        state.surge.timer = 0;
      } else if (state.surge.phase === "active" && state.surge.timer >= cfg.active) {
        state.surge.phase = "recovery";
        state.surge.timer = 0;
      }
    }

    const unalignedRatio = 1 - alignedCount / state.bridges.length;
    const surgeMultiplier =
      state.surge.phase === "active" && sector.surgeConfig ? sector.surgeConfig.multiplier : 1.0;
    state.pressure += sector.pressureRate * surgeMultiplier * (0.35 + unalignedRatio * 0.65) * dt;
    if (state.pressure >= 1) {
      state.pressure = 1;
      updateHud();
      const reason =
        state.surge.phase === "active"
          ? `Crushing depth surge reached 100% with ${markedCount} of ${state.bridges.length} bridges marked.`
          : `Crushing depth gradient reached 100% with ${markedCount} of ${state.bridges.length} bridges marked.`;
      showEndOverlay(false, reason);
      return;
    }

    updateHud();
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (state.phase === "expansion") {
      grad.addColorStop(0, "#061523");
      grad.addColorStop(0.65, "#081f2c");
      grad.addColorStop(1, "#161922");
    } else {
      grad.addColorStop(0, "#03101d");
      grad.addColorStop(0.65, "#05192a");
      grad.addColorStop(1, "#040d18");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Abyssal trench vents
    for (const v of state.vents) {
      const glow = ctx.createRadialGradient(v.x, v.y, 4, v.x, v.y, 90);
      const color = state.phase === "expansion" ? "rgba(255, 145, 60, 0.24)" : "rgba(70, 200, 255, 0.16)";
      glow.addColorStop(0, color);
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(v.x, v.y, 90, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bubbles
    for (const p of state.particles) {
      ctx.fillStyle = `rgba(155, 230, 255, ${p.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function getAlignmentContrast(rig, reqIdx) {
    const diff = Math.abs(rig.angleIdx - reqIdx);
    const steps = Math.min(diff, ANGLES.length - diff);
    if (steps === 0) return 1;
    if (steps === 1) return 0.55;
    return 0.2;
  }

  function drawBridges() {
    for (const b of state.bridges) {
      const rigA = state.rigs[b.a];
      const rigB = state.rigs[b.b];
      const reqIdx = getRequiredAngleIdx(b);
      const reqAngle = ANGLES[reqIdx];
      const contrast =
        (getAlignmentContrast(rigA, reqIdx) + getAlignmentContrast(rigB, reqIdx)) * 0.5;

      // Transparent bridge casing
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = `rgba(120, 210, 255, ${(0.12 + contrast * 0.16).toFixed(2)})`;
      ctx.lineWidth = b.thickness || 14;
      ctx.beginPath();
      ctx.moveTo(rigA.x, rigA.y);
      ctx.lineTo(rigB.x, rigB.y);
      ctx.stroke();

      // Photoelastic stress lines (contrast varies with angular alignment)
      const stressColor = b.aligned
        ? "rgba(114, 255, 227, 0.96)"
        : state.phase === "expansion"
          ? `rgba(255, 165, 80, ${(0.2 + contrast * 0.65).toFixed(2)})`
          : `rgba(90, 195, 255, ${(0.2 + contrast * 0.65).toFixed(2)})`;

      ctx.strokeStyle = stressColor;
      ctx.lineWidth = b.aligned ? 4 : 2;
      if (!b.aligned) ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(rigA.x, rigA.y);
      ctx.lineTo(rigB.x, rigB.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Midpoint target polarization / mark indicator
      const mx = (rigA.x + rigB.x) * 0.5;
      const my = (rigA.y + rigB.y) * 0.5;
      ctx.translate(mx, my);
      if (b.marked) {
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fillStyle = "#72ffe3";
        ctx.fill();
        ctx.strokeStyle = "#03131f";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-4, 0);
        ctx.lineTo(-1, 3);
        ctx.lineTo(5, -4);
        ctx.stroke();
      } else {
        ctx.rotate((reqAngle * Math.PI) / 180);
        ctx.fillStyle = b.aligned ? "#ffd76e" : "rgba(180, 230, 255, 0.55)";
        ctx.fillRect(-10, -2, 20, 4);
      }
      ctx.restore();
    }
  }

  function drawRigs() {
    for (const rig of state.rigs) {
      const isHover = state.hoveredRig === rig.id;
      const radius = rig.radius + (prefersReducedMotion ? 0 : rig.pulse * 5);
      const shakeX =
        !prefersReducedMotion && rig.invalidCue > 0
          ? Math.sin(rig.invalidCue * Math.PI * 6) * 4 * rig.invalidCue
          : 0;

      ctx.save();
      ctx.translate(rig.x + shakeX, rig.y);

      // Distinct invalid-action cue or success/selected outline
      if (rig.invalidCue > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 107, 107, ${rig.invalidCue.toFixed(2)})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (rig.state === "selected") {
        ctx.beginPath();
        ctx.arc(0, 0, radius + 6, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 215, 110, 0.85)";
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (rig.state === "completed") {
        ctx.beginPath();
        ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(114, 255, 227, 0.65)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Outer ballast ring
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle =
        rig.state === "completed"
          ? "rgba(10, 48, 52, 0.94)"
          : rig.state === "selected"
            ? "rgba(18, 44, 66, 0.96)"
            : "rgba(8, 28, 44, 0.92)";
      ctx.fill();
      ctx.lineWidth = rig.state === "selected" || isHover ? 3 : 2;
      ctx.strokeStyle =
        rig.state === "completed"
          ? "#72ffe3"
          : rig.state === "selected"
            ? "#ffd76e"
            : isHover
              ? "#8ef0ff"
              : "rgba(105, 215, 255, 0.55)";
      ctx.stroke();

      // Rotatable cross-filter lens (animated displayAngle)
      ctx.rotate((rig.displayAngle * Math.PI) / 180);
      ctx.strokeStyle = "#68e8ff";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 0);
      ctx.lineTo(16, 0);
      ctx.stroke();

      ctx.strokeStyle = "rgba(255, 195, 110, 0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.stroke();

      ctx.restore();
    }
  }

  function drawDepthGradient() {
    if (state.pressure <= 0 && state.surge.phase === "recovery") return;
    const h = canvas.height * Math.max(state.pressure, state.surge.phase === "active" ? 0.35 : 0.12) * 0.42;
    const grad = ctx.createLinearGradient(0, canvas.height - h, 0, canvas.height);
    if (state.surge.phase === "active") {
      grad.addColorStop(0, "rgba(255, 65, 65, 0)");
      grad.addColorStop(1, "rgba(120, 12, 22, 0.88)");
    } else if (state.surge.phase === "warning") {
      grad.addColorStop(0, "rgba(255, 165, 60, 0)");
      grad.addColorStop(1, "rgba(95, 45, 10, 0.72)");
    } else {
      grad.addColorStop(0, "rgba(0, 0, 0, 0)");
      grad.addColorStop(1, "rgba(2, 6, 14, 0.92)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, canvas.height - h, canvas.width, h);

    if (state.surge.phase === "warning" || state.surge.phase === "active") {
      ctx.save();
      ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = state.surge.phase === "active" ? "#ff7b7b" : "#ffd07b";
      const msg =
        state.surge.phase === "active"
          ? "CRUSHING DEPTH SURGE ACTIVE"
          : "WARNING: DEPTH SURGE IMMINENT";
      ctx.fillText(msg, canvas.width * 0.5, canvas.height - 16);
      ctx.restore();
    }
  }

  function drawIntroHint() {
    if (state.mode !== "playing" || state.sectorIndex !== 0 || state.introHintDismissed) return;
    const rig = state.rigs[0];
    if (!rig) return;

    ctx.save();
    ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    const text = "Click rig to rotate cross-filter 45°";
    const tw = ctx.measureText(text).width;
    const bx = rig.x - tw * 0.5 - 12;
    const by = rig.y - 68;

    ctx.fillStyle = "rgba(4, 16, 28, 0.9)";
    ctx.strokeStyle = "rgba(110, 235, 255, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw + 24, 28, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e8fbff";
    ctx.fillText(text, rig.x, by + 18);
    ctx.restore();
  }

  function render() {
    drawBackground();
    drawBridges();
    drawRigs();
    drawIntroHint();
    drawDepthGradient();
  }

  function loop(ts) {
    if (!state.lastTs) state.lastTs = ts;
    const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
    state.lastTs = ts;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  function getCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((evt.clientX - rect.left) / rect.width) * canvas.width,
      y: ((evt.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  canvas.addEventListener("mousemove", (evt) => {
    const pos = getCanvasCoords(evt);
    let found = -1;
    for (const rig of state.rigs) {
      const dx = pos.x - rig.x;
      const dy = pos.y - rig.y;
      if (dx * dx + dy * dy <= 30 * 30) {
        found = rig.id;
        break;
      }
    }
    state.hoveredRig = found;
  });

  function selectRig(rigId) {
    state.selectedRig = rigId;
    updateBridgeStates();
    updateHud();
  }

  function rotateSelectedRig() {
    if (state.mode !== "playing" || state.rigs.length === 0) return;
    if (state.selectedRig < 0 || state.selectedRig >= state.rigs.length) {
      state.selectedRig = 0;
    }
    const rig = state.rigs[state.selectedRig];
    rig.angleIdx = (rig.angleIdx + 1) % ANGLES.length;
    rig.pulse = 1;
    playCue("action");
    updateBridgeStates();
    updateHud();
  }

  function cycleSelectedRig(dir) {
    if (state.mode !== "playing" || state.rigs.length === 0) return;
    const base = state.selectedRig < 0 ? 0 : state.selectedRig;
    const next = (base + dir + state.rigs.length) % state.rigs.length;
    selectRig(next);
  }

  function markRevealedBridge(bridge) {
    if (!bridge || bridge.state !== "completed" || !bridge.aligned || bridge.marked) {
      return false;
    }
    bridge.marked = true;
    playCue("action");
    updateHud();
    return true;
  }

  canvas.addEventListener("click", (evt) => {
    if (state.mode !== "playing") return;
    const pos = getCanvasCoords(evt);
    for (const rig of state.rigs) {
      const dx = pos.x - rig.x;
      const dy = pos.y - rig.y;
      if (dx * dx + dy * dy <= rig.radius * rig.radius) {
        selectRig(rig.id);
        rotateSelectedRig();
        return;
      }
    }
    for (const b of state.bridges) {
      if (!b.aligned || b.marked) continue;
      const rigA = state.rigs[b.a];
      const rigB = state.rigs[b.b];
      const mx = (rigA.x + rigB.x) * 0.5;
      const my = (rigA.y + rigB.y) * 0.5;
      const dx = pos.x - mx;
      const dy = pos.y - my;
      const hitR = b.markRadius || 12;
      if (dx * dx + dy * dy <= hitR * hitR) {
        markRevealedBridge(b);
        return;
      }
    }
  });

  window.addEventListener("keydown", (evt) => {
    if (evt.repeat) return;
    const key = evt.key.toLowerCase();
    state.heldKeys.add(key);

    if (key === "r" && state.mode !== "menu") {
      evt.preventDefault();
      resetSector();
      state.mode = "playing";
      overlay.classList.remove("visible");
      return;
    }

    if (state.mode !== "playing") return;
    if (key === " " || key === "e" || key === "enter") {
      evt.preventDefault();
      rotateSelectedRig();
    } else if (key === "arrowright" || key === "d") {
      evt.preventDefault();
      cycleSelectedRig(1);
    } else if (key === "arrowleft" || key === "a") {
      evt.preventDefault();
      cycleSelectedRig(-1);
    } else if (key === "m") {
      evt.preventDefault();
      const targetBridge = state.bridges.find(
        (b) => b.aligned && !b.marked && (state.selectedRig < 0 || b.a === state.selectedRig || b.b === state.selectedRig)
      );
      if (!markRevealedBridge(targetBridge) && state.selectedRig >= 0) {
        state.rigs[state.selectedRig].invalidCue = 1;
      }
    }
  });

  window.addEventListener("keyup", (evt) => {
    state.heldKeys.delete(evt.key.toLowerCase());
  });

  window.addEventListener("blur", () => {
    state.heldKeys.clear();
  });

  startBtn.addEventListener("click", () => {
    nextBtn.classList.add("hidden");
    startGame();
  });
  nextBtn.addEventListener("click", () => {
    nextBtn.classList.add("hidden");
    loadSector(1);
    state.mode = "playing";
    overlay.classList.remove("visible");
  });
  muteBtn.addEventListener("click", () => {
    state.muted = !state.muted;
    muteBtn.textContent = state.muted ? "SOUND: OFF" : "SOUND: ON";
  });
  retryBtn.addEventListener("click", () => {
    if (state.mode === "menu") {
      startGame();
      return;
    }
    resetSector();
    state.mode = "playing";
    overlay.classList.remove("visible");
  });

  loadSector(0);
  requestAnimationFrame(loop);
})();
