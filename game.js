/**
 * game.js
 * Core game engine, state machine, physics, potentiometer math, shadow recorder,
 * collision detection, and UI controller for G1368: Jade Potentiometer.
 */

(function () {
  const STORAGE_KEY = "g1368_jade_potentiometer_save_v1";
  const GAME_STATES = {
    MENU: "MENU",
    LEVEL_SELECT: "LEVEL_SELECT",
    TUTORIAL: "TUTORIAL",
    SETTINGS: "SETTINGS",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY"
  };

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // Persistent progression & settings
  let saveData = loadProgress();

  // Keyboard input state
  const keys = {};

  // Master runtime game state object (passed to JadeRenderer)
  const state = {
    gameState: GAME_STATES.MENU,
    previousOverlayReturn: GAME_STATES.MENU,
    level: LEVELS[0],
    levelIndex: 0,
    time: 0,
    levelElapsed: 0,
    timeLeft: 0,
    transitionTimer: 0,
    victoryAnimActive: false,
    victoryAnimTimer: 0,

    // Potentiometer & Motors
    wiperX: 0.5,
    va: 5,
    vb: 5,
    motorsActive: false,
    motorAState: "low",
    motorBState: "low",
    draggingWiper: false,

    // Player stats & physics
    player: {
      x: 90,
      y: 310,
      r: 14,
      speed: 218,
      facing: 0,
      health: 100,
      maxHealth: 100,
      stability: 100,
      energy: 100,
      invulnTimer: 0
    },

    // Checkpoints
    currentCheckpointIdx: 0,
    cpHoldTimer: 0,
    allCheckpointsDone: false,

    // Shadow hazard
    shadowHistory: [],
    shadowActive: false,
    shadow: { x: 0, y: 0, r: 14 },

    // Runtime world objects
    runtimePlatforms: [],
    runtimeCounterweights: [],
    runtimeHazards: [],
    runtimeSwitches: [],
    runtimePlates: [],
    runtimePickups: [],
    particles: [],

    settings: saveData.settings,

    // Helper methods exposed to renderer
    getCurrentCheckpoint: () => getCurrentCheckpoint(),
    isBridgeActive: (br) => isBridgeActive(br),
    isGateOpen: (g) => isGateOpen(g),
    isExitUnlocked: () => isExitUnlocked(),
    getNearbyInteractable: () => getNearbyInteractable()
  };

  // DOM References
  const dom = {
    hudBar: document.getElementById("hud-bar"),
    levelBadge: document.getElementById("hud-level-badge"),
    levelName: document.getElementById("hud-level-name"),
    objective: document.getElementById("hud-objective"),
    healthVal: document.getElementById("hud-health-val"),
    healthFill: document.getElementById("hud-health-fill"),
    stabilityVal: document.getElementById("hud-stability-val"),
    stabilityFill: document.getElementById("hud-stability-fill"),
    energyVal: document.getElementById("hud-energy-val"),
    energyFill: document.getElementById("hud-energy-fill"),
    va: document.getElementById("hud-va"),
    vb: document.getElementById("hud-vb"),
    targetA: document.getElementById("hud-target-a"),
    targetB: document.getElementById("hud-target-b"),
    timerBox: document.getElementById("hud-timer-box"),
    timer: document.getElementById("hud-timer"),
    checkpoint: document.getElementById("hud-checkpoint"),
    tutorialBanner: document.getElementById("tutorial-banner"),
    tutorialText: document.getElementById("tutorial-banner-text"),

    screens: {
      MENU: document.getElementById("screen-menu"),
      LEVEL_SELECT: document.getElementById("screen-levels"),
      TUTORIAL: document.getElementById("screen-instructions"),
      SETTINGS: document.getElementById("screen-settings"),
      PAUSED: document.getElementById("screen-pause"),
      LEVEL_COMPLETE: document.getElementById("screen-complete"),
      GAME_OVER: document.getElementById("screen-gameover"),
      VICTORY: document.getElementById("screen-victory")
    },

    levelGrid: document.getElementById("level-grid"),
    levelSelectSummary: document.getElementById("level-select-summary"),
    completeTitle: document.getElementById("complete-title"),
    completeMessage: document.getElementById("complete-message"),
    completeStats: document.getElementById("complete-stats"),
    btnNextLevel: document.getElementById("btn-next-level"),
    gameoverReason: document.getElementById("gameover-reason"),
    victoryStats: document.getElementById("victory-stats"),

    btnMute: document.getElementById("btn-mute"),
    settingAudioEnabled: document.getElementById("setting-audio-enabled"),
    settingVolume: document.getElementById("setting-volume"),
    settingArrowMode: document.getElementById("setting-arrow-mode"),
    settingTrailVis: document.getElementById("setting-trail-vis")
  };

  // =========================================================================
  // 1. INITIALIZATION & SAVE SYSTEM
  // =========================================================================

  function loadProgress() {
    const defaults = {
      unlockedLevel: 1,
      completedLevels: [],
      bestTimes: {},
      settings: {
        audioEnabled: true,
        volume: 0.65,
        arrowMode: "wiper",
        showShadowTrail: true
      }
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return {
        unlockedLevel: Math.max(1, Math.min(LEVELS.length, parsed.unlockedLevel || 1)),
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
        bestTimes: parsed.bestTimes || {},
        settings: Object.assign({}, defaults.settings, parsed.settings || {})
      };
    } catch (e) {
      return defaults;
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (e) {
      // Ignore storage quota errors
    }
  }

  function unlockNextLevel(completedId) {
    if (!saveData.completedLevels.includes(completedId)) {
      saveData.completedLevels.push(completedId);
    }
    const prevBest = saveData.bestTimes[completedId];
    if (!prevBest || state.levelElapsed < prevBest) {
      saveData.bestTimes[completedId] = Number(state.levelElapsed.toFixed(1));
    }
    if (completedId >= saveData.unlockedLevel && completedId < LEVELS.length) {
      saveData.unlockedLevel = completedId + 1;
    }
    saveProgress();
  }

  function initGame() {
    applySettingsToUI();
    bindUIEvents();
    bindInputEvents();
    loadLevel(1);
    setGameState(GAME_STATES.MENU);
    requestAnimationFrame(gameLoop);
  }

  // =========================================================================
  // 2. GAME STATE MANAGEMENT
  // =========================================================================

  function setGameState(newState) {
    state.gameState = newState;

    // Hide all overlay screens first
    Object.values(dom.screens).forEach((el) => el.classList.add("hidden"));

    if (dom.screens[newState]) {
      dom.screens[newState].classList.remove("hidden");
    }

    const showHud =
      newState === GAME_STATES.PLAYING ||
      newState === GAME_STATES.PAUSED ||
      newState === GAME_STATES.LEVEL_COMPLETE ||
      newState === GAME_STATES.GAME_OVER;

    dom.hudBar.classList.toggle("hidden", !showHud);
    dom.tutorialBanner.classList.toggle("hidden", newState !== GAME_STATES.PLAYING);

    if (newState !== GAME_STATES.PLAYING) {
      JadeAudio.updateMotorRunning(false, "off");
      state.draggingWiper = false;
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
    }

    JadeAudio.setPaused(newState === GAME_STATES.PAUSED);

    if (newState === GAME_STATES.LEVEL_SELECT) {
      renderLevelSelectGrid();
    }
  }

  function togglePause() {
    if (state.victoryAnimActive) return;
    if (state.gameState === GAME_STATES.PLAYING) {
      setGameState(GAME_STATES.PAUSED);
    } else if (state.gameState === GAME_STATES.PAUSED) {
      setGameState(GAME_STATES.PLAYING);
    }
  }

  // =========================================================================
  // 3. LEVEL MANAGEMENT & RESTART LOGIC
  // =========================================================================

  function loadLevel(levelId) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelId - 1));
    state.levelIndex = idx;
    state.level = LEVELS[idx];
    state.levelElapsed = 0;
    state.timeLeft = state.level.timeLimit || 0;
    state.transitionTimer = 1.15;
    state.victoryAnimActive = false;
    state.victoryAnimTimer = 0;

    // Reset player
    state.player.x = state.level.playerStart.x;
    state.player.y = state.level.playerStart.y;
    state.player.facing = 0;
    state.player.health = 100;
    state.player.stability = 100;
    state.player.energy = 100;
    state.player.invulnTimer = 0;

    // Reset potentiometer & motors
    state.motorsActive = false;
    state.currentCheckpointIdx = 0;
    state.cpHoldTimer = 0;
    state.allCheckpointsDone = false;
    setWiperPosition(state.level.initialWiper, true);

    // Reset shadow
    state.shadowHistory = [{ t: 0, x: state.player.x, y: state.player.y }];
    state.shadowActive = false;
    state.shadow.x = state.player.x;
    state.shadow.y = state.player.y;

    // Clone runtime dynamic entities
    state.runtimePlatforms = state.level.platforms.map((p) => {
      const len = Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
      return {
        ...p,
        x: p.x1,
        y: p.y1,
        dx: 0,
        dy: 0,
        progress: p.phase || 0,
        dir: 1,
        pathLen: len || 1
      };
    });

    state.runtimeCounterweights = state.level.counterweights.map((cw) => ({
      ...cw,
      x: cw.x1,
      y: cw.y1,
      progress: cw.phase || 0,
      dir: 1,
      pathLen: Math.hypot(cw.x2 - cw.x1, cw.y2 - cw.y1) || 1
    }));

    state.runtimeHazards = state.level.hazards.map((hz) => ({
      ...hz,
      x: hz.x1,
      y: hz.y1,
      progress: hz.phase || 0,
      dir: 1,
      pathLen: Math.hypot(hz.x2 - hz.x1, hz.y2 - hz.y1) || 1
    }));

    state.runtimeSwitches = state.level.switches.map((sw) => ({
      ...sw,
      timer: 0
    }));

    state.runtimePlates = state.level.plates.map((pl) => ({
      ...pl,
      pressed: false
    }));

    state.runtimePickups = state.level.pickups.map((pk) => ({
      ...pk,
      collected: false
    }));

    state.particles = [];
    updateHUD();
  }

  function restartLevel() {
    JadeAudio.ensureContext();
    loadLevel(state.level.id);
    setGameState(GAME_STATES.PLAYING);
  }

  function getCurrentCheckpoint() {
    const cps = state.level.checkpoints;
    return cps[Math.min(state.currentCheckpointIdx, cps.length - 1)];
  }

  // =========================================================================
  // 4. POTENTIOMETER, VOLTAGE CALCULATION & MOTOR ACTIVATION
  // =========================================================================

  /** Set wiper position x clamped to [0, 1] and recalculate voltages. */
  function setWiperPosition(x, silent = false) {
    const clamped = JadeEngine.clampWiper(x);
    const changed = Math.abs(clamped - state.wiperX) > 0.002;
    state.wiperX = clamped;
    calculateVoltages();
    evaluateMotorStates();
    if (changed && !silent) {
      JadeAudio.playWiperMove(clamped);
    }
  }

  /** Keyboard potentiometer control (ArrowLeft / ArrowRight or Q / C). */
  function updatePotentiometer(dt) {
    const arrowWiper = state.settings.arrowMode === "wiper";
    let delta = 0;
    if ((arrowWiper && keys["ArrowLeft"]) || keys["KeyQ"]) delta -= 1;
    if ((arrowWiper && keys["ArrowRight"]) || keys["KeyC"]) delta += 1;

    if (delta !== 0) {
      const speed = keys["ShiftLeft"] || keys["ShiftRight"] ? 0.18 : 0.42;
      setWiperPosition(state.wiperX + delta * speed * dt);
    }
  }

  /** Core Voltage Divider Formula: VA = V * (1 - x), VB = V * x. */
  function calculateVoltages() {
    const cp = getCurrentCheckpoint();
    const result = JadeEngine.calculateDividerVoltages(cp.totalVoltage, state.wiperX);
    state.va = result.va;
    state.vb = result.vb;
  }

  /** Classify each motor's voltage response: correct | low | unstable | overheat. */
  function classifyMotor(volts, target, tolerance) {
    return JadeEngine.classifyMotorVoltage(volts, target, tolerance);
  }

  function evaluateMotorStates() {
    const cp = getCurrentCheckpoint();
    state.motorAState = classifyMotor(state.va, cp.targetA, cp.tolerance);
    state.motorBState = classifyMotor(state.vb, cp.targetB, cp.tolerance);
  }

  /** Activate or deactivate twin motors via Spacebar or Canvas button. */
  function toggleMotors() {
    if (state.gameState !== GAME_STATES.PLAYING || state.victoryAnimActive) return;
    JadeAudio.ensureContext();

    if (state.motorsActive) {
      state.motorsActive = false;
      JadeAudio.playMotorDeactivate();
      JadeAudio.updateMotorRunning(false, "off");
      return;
    }

    if (state.level.limitedEnergy && state.player.energy <= 0) {
      triggerGameOver("Jade Energy reserve depleted.");
      return;
    }

    state.motorsActive = true;
    const bothBalanced = state.motorAState === "correct" && state.motorBState === "correct";
    JadeAudio.playMotorActivate(bothBalanced);

    // Emit sparks on activation
    spawnBurst(state.level.motorAWorldPos.x, state.level.motorAWorldPos.y, bothBalanced ? "#38e8ab" : "#f09c38", 12);
    spawnBurst(state.level.motorBWorldPos.x, state.level.motorBWorldPos.y, bothBalanced ? "#38e8ab" : "#f09c38", 12);
  }

  /** Update motor running effects, stability/energy drain, and checkpoint completion. */
  function updateMotors(dt) {
    if (!state.motorsActive) {
      JadeAudio.updateMotorRunning(false, "off");
      return;
    }

    const sA = state.motorAState;
    const sB = state.motorBState;

    // Determine combined audio/visual severity
    let overall = "correct";
    if (sA === "overheat" || sB === "overheat") overall = "overheat";
    else if (sA === "unstable" || sB === "unstable") overall = "unstable";
    else if (sA === "low" || sB === "low") overall = "low";

    JadeAudio.updateMotorRunning(true, overall);

    // Stability & Energy effects
    if (overall === "overheat") {
      state.player.stability = Math.max(0, state.player.stability - 12 * dt);
      if (state.level.limitedEnergy) {
        state.player.energy = Math.max(0, state.player.energy - 8 * dt);
      }
      if (Math.random() < 0.35) {
        const mPos = sA === "overheat" ? state.level.motorAWorldPos : state.level.motorBWorldPos;
        spawnBurst(mPos.x, mPos.y, "#ff5533", 2);
      }
    } else if (overall === "unstable") {
      state.player.stability = Math.max(0, state.player.stability - 5.5 * dt);
      if (Math.random() < 0.2) {
        const mPos = sA === "unstable" ? state.level.motorAWorldPos : state.level.motorBWorldPos;
        spawnBurst(mPos.x, mPos.y, "#f09c38", 1);
      }
    } else if (overall === "correct") {
      // Gentle stability recovery when running harmoniously
      state.player.stability = Math.min(100, state.player.stability + 1.5 * dt);
    }

    if (state.level.limitedEnergy) {
      const drain = state.level.energyDrainRate * (overall === "correct" ? 0.85 : 1.35);
      state.player.energy = Math.max(0, state.player.energy - drain * dt);
    }

    // Check active checkpoint stabilization
    if (!state.allCheckpointsDone) {
      const cp = getCurrentCheckpoint();
      const bothOk = sA === "correct" && sB === "correct";
      const dist = Math.hypot(state.player.x - cp.x, state.player.y - cp.y);
      const inRange = !cp.requireProximity || dist <= cp.r + state.player.r + 16;

      if (bothOk && inRange) {
        state.cpHoldTimer += dt;
        if (state.cpHoldTimer >= 0.45) {
          stabilizeCurrentCheckpoint();
        }
      } else {
        state.cpHoldTimer = 0;
      }
    }
  }

  function stabilizeCurrentCheckpoint() {
    const cp = getCurrentCheckpoint();
    spawnBurst(cp.x, cp.y, "#f7da78", 22);
    spawnBurst(cp.x, cp.y, "#38e8ab", 16);
    JadeAudio.playCheckpoint();
    state.cpHoldTimer = 0;
    state.player.stability = Math.min(100, state.player.stability + 15);

    if (state.currentCheckpointIdx + 1 < state.level.checkpoints.length) {
      state.currentCheckpointIdx++;
      state.motorsActive = false; // Require fresh activation for next target
      calculateVoltages();
      evaluateMotorStates();
    } else {
      state.allCheckpointsDone = true;
    }
  }

  // =========================================================================
  // 5. MECHANISMS: BRIDGES, GATES, PLATFORMS, HAZARDS & SHADOW
  // =========================================================================

  function isBridgeActive(br) {
    if (br.poweredBy === "bothMotors") {
      return state.motorsActive && state.motorAState === "correct" && state.motorBState === "correct";
    }
    return false;
  }

  function isGateOpen(g) {
    if (g.type === "motorA") {
      return state.motorsActive && state.motorAState === "correct";
    }
    if (g.type === "motorB") {
      return state.motorsActive && state.motorBState === "correct";
    }
    if (g.type === "bothMotors") {
      return state.motorsActive && state.motorAState === "correct" && state.motorBState === "correct";
    }
    if (g.type === "timed") {
      const sw = state.runtimeSwitches.find((s) => s.id === g.switchId);
      return sw ? sw.timer > 0 : false;
    }
    if (g.type === "plate") {
      const pl = state.runtimePlates.find((p) => p.id === g.plateId);
      return pl ? pl.pressed : false;
    }
    if (g.type === "checkpoint") {
      return state.allCheckpointsDone;
    }
    return false;
  }

  function isExitUnlocked() {
    const exitGatesCleared = state.level.gates
      .filter((g) => g.type === "bothMotors" || g.type === "checkpoint")
      .every((g) => isGateOpen(g));
    return state.allCheckpointsDone && exitGatesCleared;
  }

  function updatePlatforms(dt) {
    for (const p of state.runtimePlatforms) {
      const oldX = p.x;
      const oldY = p.y;
      p.progress += (p.speed * dt * p.dir) / p.pathLen;
      if (p.progress >= 1) {
        p.progress = 1;
        p.dir = -1;
      } else if (p.progress <= 0) {
        p.progress = 0;
        p.dir = 1;
      }
      p.x = p.x1 + (p.x2 - p.x1) * p.progress;
      p.y = p.y1 + (p.y2 - p.y1) * p.progress;
      p.dx = p.x - oldX;
      p.dy = p.y - oldY;

      // Carry player smoothly if standing on platform
      if (
        state.player.x >= p.x - 6 &&
        state.player.x <= p.x + p.w + 6 &&
        state.player.y >= p.y - 6 &&
        state.player.y <= p.y + p.h + 6
      ) {
        state.player.x += p.dx;
        state.player.y += p.dy;
      }
    }
  }

  function updateCounterweights(dt) {
    for (const cw of state.runtimeCounterweights) {
      cw.progress += (cw.speed * dt * cw.dir) / cw.pathLen;
      let slammed = false;
      if (cw.progress >= 1) {
        cw.progress = 1;
        cw.dir = -1;
        slammed = true;
      } else if (cw.progress <= 0) {
        cw.progress = 0;
        cw.dir = 1;
        slammed = true;
      }
      cw.x = cw.x1 + (cw.x2 - cw.x1) * cw.progress;
      cw.y = cw.y1 + (cw.y2 - cw.y1) * cw.progress;

      if (slammed) {
        spawnBurst(cw.x, cw.y, "#c78b52", 6);
        JadeAudio.playStoneCrack();
      }
    }
  }

  function updateMovingHazards(dt) {
    for (const hz of state.runtimeHazards) {
      hz.progress += (hz.speed * dt * hz.dir) / hz.pathLen;
      if (hz.progress >= 1) {
        hz.progress = 1;
        hz.dir = -1;
      } else if (hz.progress <= 0) {
        hz.progress = 0;
        hz.dir = 1;
      }
      hz.x = hz.x1 + (hz.x2 - hz.x1) * hz.progress;
      hz.y = hz.y1 + (hz.y2 - hz.y1) * hz.progress;
    }
  }

  function updateSwitchesAndPlates(dt) {
    for (const sw of state.runtimeSwitches) {
      if (sw.timer > 0) {
        sw.timer = Math.max(0, sw.timer - dt);
      }
    }

    for (const pl of state.runtimePlates) {
      const dist = Math.hypot(state.player.x - pl.x, state.player.y - pl.y);
      if (dist <= pl.r + state.player.r * 0.6) {
        if (!pl.pressed) {
          pl.pressed = true;
          JadeAudio.playSwitch();
          spawnBurst(pl.x, pl.y, "#38e8ab", 10);
        }
      } else if (!pl.latch) {
        pl.pressed = false;
      }
    }
  }

  /** Record player's movement path for the 3-second trailing shadow. */
  function recordShadowPath() {
    if (!state.level.hasShadow) return;
    state.shadowHistory.push({
      t: state.levelElapsed,
      x: state.player.x,
      y: state.player.y
    });
    // Trim old entries beyond 8 seconds
    const cutoff = state.levelElapsed - 8;
    while (state.shadowHistory.length > 2 && state.shadowHistory[1].t < cutoff) {
      state.shadowHistory.shift();
    }
  }

  /** Replay recorded path after 3.0s delay and warn when nearby. */
  function updateShadowHazard() {
    if (!state.level.hasShadow) return;

    const baseDelay = state.level.shadowDelay; // 3.0s
    if (state.levelElapsed < baseDelay) {
      state.shadowActive = false;
      return;
    }
    state.shadowActive = true;

    // On Level 4 (fastShadow), shadow still awakens at 3.0s and progressively tightens lag slightly
    const lag = state.level.fastShadow
      ? Math.max(2.05, baseDelay - Math.max(0, state.levelElapsed - 5) * 0.025)
      : baseDelay;

    const targetTime = Math.max(0, state.levelElapsed - lag);
    const hist = state.shadowHistory;
    if (hist.length === 0) return;

    let pt = hist[0];
    for (let i = 0; i < hist.length - 1; i++) {
      if (hist[i].t <= targetTime && hist[i + 1].t >= targetTime) {
        const span = hist[i + 1].t - hist[i].t || 1;
        const frac = (targetTime - hist[i].t) / span;
        pt = {
          x: hist[i].x + (hist[i + 1].x - hist[i].x) * frac,
          y: hist[i].y + (hist[i + 1].y - hist[i].y) * frac
        };
        break;
      }
      pt = hist[i + 1];
    }

    state.shadow.x = pt.x;
    state.shadow.y = pt.y;

    const dist = Math.hypot(state.player.x - state.shadow.x, state.player.y - state.shadow.y);
    if (dist < 120) {
      JadeAudio.playShadowWarning();
    }
  }

  // =========================================================================
  // 6. PLAYER MOVEMENT & COLLISION DETECTION
  // =========================================================================

  function updatePlayerMovement(dt) {
    let mx = 0;
    let my = 0;
    const allowArrowsForMove = state.settings.arrowMode === "player";

    if (keys["KeyW"] || (allowArrowsForMove && keys["ArrowUp"])) my -= 1;
    if (keys["KeyS"] || (allowArrowsForMove && keys["ArrowDown"])) my += 1;
    if (keys["KeyA"] || (allowArrowsForMove && keys["ArrowLeft"])) mx -= 1;
    if (keys["KeyD"] || (allowArrowsForMove && keys["ArrowRight"])) mx += 1;

    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      mx /= len;
      my /= len;
      state.player.facing = Math.atan2(my, mx);
    }

    const prevX = state.player.x;
    const prevY = state.player.y;

    // Separate axis resolution for silky corner sliding
    state.player.x += mx * state.player.speed * dt;
    resolveSolidCollisions("x", prevX, prevY);

    state.player.y += my * state.player.speed * dt;
    resolveSolidCollisions("y", prevX, prevY);

    if (state.player.invulnTimer > 0) {
      state.player.invulnTimer = Math.max(0, state.player.invulnTimer - dt);
    }
  }

  function circleIntersectsRect(cx, cy, cr, rx, ry, rw, rh) {
    return JadeEngine.circleIntersectsRect(cx, cy, cr, rx, ry, rw, rh);
  }

  function pointInRect(px, py, r) {
    return JadeEngine.pointInRect(px, py, r);
  }

  function isPlayerSupportedOverChasm(x, y) {
    for (const br of state.level.bridges) {
      if (isBridgeActive(br) && pointInRect(x, y, br)) return true;
    }
    for (const p of state.runtimePlatforms) {
      if (x >= p.x - 6 && x <= p.x + p.w + 6 && y >= p.y - 6 && y <= p.y + p.h + 6) return true;
    }
    return false;
  }

  function resolveSolidCollisions(axis, prevX, prevY) {
    const p = state.player;
    const solids = [...state.level.walls];

    // Closed gates act as solid walls
    for (const g of state.level.gates) {
      if (!isGateOpen(g)) solids.push(g);
    }

    for (const r of solids) {
      if (circleIntersectsRect(p.x, p.y, p.r, r.x, r.y, r.w, r.h)) {
        if (axis === "x") {
          if (p.x > prevX) p.x = r.x - p.r - 0.1;
          else if (p.x < prevX) p.x = r.x + r.w + p.r + 0.1;
          else p.x = prevX;
        } else {
          if (p.y > prevY) p.y = r.y - p.r - 0.1;
          else if (p.y < prevY) p.y = r.y + r.h + p.r + 0.1;
          else p.y = prevY;
        }
      }
    }

    // Prevent stepping into unbridged chasms / water
    for (const ch of state.level.chasms) {
      if (pointInRect(p.x, p.y, ch) && !isPlayerSupportedOverChasm(p.x, p.y)) {
        if (axis === "x") p.x = prevX;
        else p.y = prevY;
      }
    }

    // Clamp inside world bounds
    p.x = Math.max(22 + p.r, Math.min(WORLD_WIDTH - 22 - p.r, p.x));
    p.y = Math.max(22 + p.r, Math.min(WORLD_HEIGHT - 22 - p.r, p.y));
  }

  function checkCollisions() {
    const p = state.player;

    // Pickups
    for (const pk of state.runtimePickups) {
      if (!pk.collected && Math.hypot(p.x - pk.x, p.y - pk.y) < p.r + pk.r) {
        pk.collected = true;
        p.energy = Math.min(100, p.energy + pk.energy);
        p.health = Math.min(p.maxHealth, p.health + 10);
        JadeAudio.playPickup();
        spawnBurst(pk.x, pk.y, "#38e8ab", 14);
      }
    }

    // Cracking Stone Counterweights
    for (const cw of state.runtimeCounterweights) {
      if (circleIntersectsRect(p.x, p.y, p.r, cw.x - cw.w / 2, cw.y - cw.h / 2, cw.w, cw.h)) {
        applyDamage(20, 8, cw.x, cw.y, "Crushed by cracking stone counterweight.");
      }
    }

    // Moving Orb Hazards
    for (const hz of state.runtimeHazards) {
      if (Math.hypot(p.x - hz.x, p.y - hz.y) < p.r + hz.r - 2) {
        applyDamage(18, 6, hz.x, hz.y, "Struck by rogue jade-fire hazard.");
      }
    }

    // 3-Second Trailing Shadow
    if (state.level.hasShadow && state.shadowActive) {
      if (Math.hypot(p.x - state.shadow.x, p.y - state.shadow.y) < p.r + state.shadow.r - 3) {
        applyDamage(22, 6, state.shadow.x, state.shadow.y, "Consumed by the three-second shadow.");
      }
    }

    // Exit Portal
    const ex = state.level.exit;
    if (isExitUnlocked() && Math.hypot(p.x - ex.x, p.y - ex.y) < p.r + ex.r * 0.75) {
      completeCurrentLevel();
    }
  }

  function applyDamage(hpLoss, stabilityLoss, srcX, srcY, _reason) {
    const p = state.player;
    if (p.invulnTimer > 0 || state.transitionTimer > 0.6) return;

    p.health = Math.max(0, p.health - hpLoss);
    p.stability = Math.max(0, p.stability - stabilityLoss);
    p.invulnTimer = 1.05;
    JadeAudio.playDamage();
    spawnBurst(p.x, p.y, "#ff5544", 16);

    // Gentle knockback away from source
    const angle = Math.atan2(p.y - srcY, p.x - srcX);
    const prevX = p.x;
    const prevY = p.y;
    p.x += Math.cos(angle) * 20;
    resolveSolidCollisions("x", prevX, prevY);
    p.y += Math.sin(angle) * 20;
    resolveSolidCollisions("y", prevX, prevY);
  }

  function getNearbyInteractable() {
    const p = state.player;
    for (const sw of state.runtimeSwitches) {
      if (Math.hypot(p.x - sw.x, p.y - sw.y) <= 56) {
        return { kind: "switch", obj: sw, label: sw.label };
      }
    }
    return null;
  }

  function interactWithNearbyObject() {
    if (state.gameState !== GAME_STATES.PLAYING) return;
    JadeAudio.ensureContext();
    const near = getNearbyInteractable();
    if (!near) return;

    if (near.kind === "switch") {
      near.obj.timer = near.obj.duration;
      JadeAudio.playSwitch();
      spawnBurst(near.obj.x, near.obj.y, "#f7da78", 14);
    }
  }

  // =========================================================================
  // 7. WIN / LOSE CONDITIONS & PARTICLES
  // =========================================================================

  function checkLoseConditions() {
    if (state.player.health <= 0) {
      triggerGameOver("Your health dropped to zero.");
    } else if (state.player.stability <= 0) {
      triggerGameOver("Chamber stability collapsed to 0%.");
    } else if (state.level.limitedEnergy && state.player.energy <= 0) {
      triggerGameOver("Jade Energy reserve ran out.");
    } else if (state.level.timeLimit > 0 && state.timeLeft <= 0) {
      triggerGameOver("The imperial garden collapsed before you escaped!");
    }
  }

  function triggerGameOver(reason) {
    JadeAudio.playGameOver();
    dom.gameoverReason.textContent = reason;
    setGameState(GAME_STATES.GAME_OVER);
  }

  function completeCurrentLevel() {
    unlockNextLevel(state.level.id);

    if (state.level.id === LEVELS.length) {
      // Trigger Level 5 special Victory Animation first!
      state.victoryAnimActive = true;
      state.victoryAnimTimer = 0;
      state.motorsActive = false;
      JadeAudio.playVictory();
      return;
    }

    JadeAudio.playLevelComplete();
    dom.completeTitle.textContent = `LEVEL ${state.level.id} COMPLETED`;
    dom.completeMessage.textContent = `${state.level.name} stabilized cleanly!`;
    dom.completeStats.innerHTML = `
      <div class="stat-box"><div class="stat-k">Clear Time</div><div class="stat-v">${state.levelElapsed.toFixed(1)}s</div></div>
      <div class="stat-box"><div class="stat-k">Stability</div><div class="stat-v">${Math.round(state.player.stability)}%</div></div>
      <div class="stat-box"><div class="stat-k">Health</div><div class="stat-v">${Math.round(state.player.health)}</div></div>
      <div class="stat-box"><div class="stat-k">Energy</div><div class="stat-v">${Math.round(state.player.energy)}%</div></div>
    `;
    dom.btnNextLevel.classList.remove("hidden");
    setGameState(GAME_STATES.LEVEL_COMPLETE);
  }

  function getTotalBestTime() {
    return LEVELS.reduce((sum, lv) => sum + (Number(saveData.bestTimes[lv.id]) || 0), 0);
  }

  function showFinalVictoryScreen() {
    state.victoryAnimActive = false;
    const totalBest = getTotalBestTime();
    dom.victoryStats.innerHTML = `
      <div class="stat-box"><div class="stat-k">Final Level Time</div><div class="stat-v">${state.levelElapsed.toFixed(1)}s</div></div>
      <div class="stat-box"><div class="stat-k">Final Stability</div><div class="stat-v">${Math.round(state.player.stability)}%</div></div>
      <div class="stat-box"><div class="stat-k">Levels Cleared</div><div class="stat-v">5 / 5</div></div>
      <div class="stat-box"><div class="stat-k">Combined Best</div><div class="stat-v">${totalBest.toFixed(1)}s</div></div>
    `;
    setGameState(GAME_STATES.VICTORY);
  }

  function spawnBurst(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 115;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2 + Math.random() * 3,
        color,
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75
      });
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  // =========================================================================
  // 8. HUD & TUTORIAL UPDATES
  // =========================================================================

  function updateHUD() {
    const lv = state.level;
    const cp = getCurrentCheckpoint();

    dom.levelBadge.textContent = `LVL ${lv.id}`;
    dom.levelName.textContent = lv.name;
    dom.objective.textContent = lv.objectiveText;

    const hp = Math.round(state.player.health);
    const stab = Math.round(state.player.stability);
    const eng = Math.round(state.player.energy);

    dom.healthVal.textContent = `${hp}/100`;
    dom.healthFill.style.width = `${hp}%`;
    dom.stabilityVal.textContent = `${stab}%`;
    dom.stabilityFill.style.width = `${stab}%`;
    dom.energyVal.textContent = lv.limitedEnergy ? `${eng}%` : "INF";
    dom.energyFill.style.width = `${lv.limitedEnergy ? eng : 100}%`;

    dom.va.textContent = `${state.va.toFixed(1)}V`;
    dom.vb.textContent = `${state.vb.toFixed(1)}V`;
    dom.targetA.textContent = `Target: ${cp.targetA.toFixed(1)}V`;
    dom.targetB.textContent = `Target: ${cp.targetB.toFixed(1)}V`;

    const pillA = dom.va.parentElement;
    const pillB = dom.vb.parentElement;
    pillA.classList.toggle("match", state.motorAState === "correct");
    pillA.classList.toggle("overheat", state.motorAState === "overheat");
    pillB.classList.toggle("match", state.motorBState === "correct");
    pillB.classList.toggle("overheat", state.motorBState === "overheat");

    if (lv.timeLimit > 0) {
      dom.timer.textContent = JadeEngine.formatCountdown(state.timeLeft);
      dom.timerBox.classList.toggle("urgent", state.timeLeft <= 20);
    } else {
      dom.timer.textContent = `${state.levelElapsed.toFixed(0)}s`;
      dom.timerBox.classList.remove("urgent");
    }

    const doneCount = state.allCheckpointsDone ? lv.checkpoints.length : state.currentCheckpointIdx;
    dom.checkpoint.textContent = `CP ${doneCount}/${lv.checkpoints.length}`;

    updateTutorialBanner();
  }

  function updateTutorialBanner() {
    if (state.gameState !== GAME_STATES.PLAYING) return;
    const lv = state.level;
    const cp = getCurrentCheckpoint();

    if (lv.id === 1) {
      const wiperKeys = state.settings.arrowMode === "player" ? "Q / C" : "← / →";
      const moveKeys = state.settings.arrowMode === "player" ? "WASD / Arrow Keys" : "WASD";
      if (state.motorAState !== "correct" || state.motorBState !== "correct") {
        dom.tutorialText.textContent =
          `Tutorial (1/3): Drag the Jade Wiper or press ${wiperKeys} until Motor A = 7.0V and Motor B = 3.0V (x = 0.30).`;
      } else if (!state.motorsActive) {
        dom.tutorialText.textContent =
          "Tutorial (2/3): Perfect balance! Press SPACE or click ACTIVATE MOTORS to power the Jade Bridge.";
      } else {
        dom.tutorialText.textContent =
          `Tutorial (3/3): Motors synchronized! Use ${moveKeys} to cross the Jade Bridge and enter the Exit Portal.`;
      }
    } else if (lv.id === 2) {
      dom.tutorialText.textContent = state.shadowActive
        ? "Shadow active (3.0s delay)! Match 8.0V / 4.0V, activate motors, and avoid counterweights & your shadow."
        : "Your 3-second trailing shadow awakens shortly. Keep moving and balance 8.0V / 4.0V!";
    } else if (lv.id === 3) {
      dom.tutorialText.textContent =
        "Set 10.0V / 5.0V (SPACE) to open Gate A & Gate B. Ride the north platform to flip the Temple Lever [E]!";
    } else {
      if (state.allCheckpointsDone) {
        dom.tutorialText.textContent = "All checkpoints stabilized! Reach the Exit Portal before collapse!";
      } else {
        dom.tutorialText.textContent = `Active ${cp.label}: Stand inside ring, match ${cp.targetA.toFixed(1)}V / ${cp.targetB.toFixed(1)}V, and press SPACE.`;
      }
    }
  }

  // =========================================================================
  // 9. MAIN GAME LOOP
  // =========================================================================

  let lastFrameTime = 0;

  function gameLoop(timestamp) {
    if (!lastFrameTime) lastFrameTime = timestamp;
    const dt = Math.min(0.05, (timestamp - lastFrameTime) / 1000);
    lastFrameTime = timestamp;

    if (state.gameState === GAME_STATES.PLAYING) {
      state.time += dt;

      if (state.victoryAnimActive) {
        state.victoryAnimTimer += dt;
        if (Math.random() < 0.6) {
          spawnBurst(
            state.level.exit.x + (Math.random() - 0.5) * 160,
            state.level.exit.y + (Math.random() - 0.5) * 160,
            Math.random() < 0.5 ? "#f7da78" : "#38e8ab",
            3
          );
        }
        updateParticles(dt);
        if (state.victoryAnimTimer >= 3.2) {
          showFinalVictoryScreen();
        }
      } else {
        state.levelElapsed += dt;
        if (state.transitionTimer > 0) {
          state.transitionTimer = Math.max(0, state.transitionTimer - dt);
        }
        if (state.level.timeLimit > 0) {
          state.timeLeft = Math.max(0, state.timeLeft - dt);
        }

        updatePotentiometer(dt);
        updatePlatforms(dt);
        updatePlayerMovement(dt);
        updateCounterweights(dt);
        updateMovingHazards(dt);
        updateSwitchesAndPlates(dt);
        recordShadowPath();
        updateShadowHazard();
        updateMotors(dt);
        checkCollisions();
        updateParticles(dt);
        checkLoseConditions();
      }
      updateHUD();
    }

    JadeRenderer.render(ctx, state);
    requestAnimationFrame(gameLoop);
  }

  // =========================================================================
  // 10. INPUT & UI EVENT BINDINGS
  // =========================================================================

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function updateWiperFromMouseX(canvasX) {
    const { trackX, trackW } = JadeRenderer.getUIBounds();
    const ratio = (canvasX - trackX) / trackW;
    setWiperPosition(ratio);
  }

  function bindInputEvents() {
    window.addEventListener("keydown", (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
        if (state.gameState === GAME_STATES.PLAYING || state.gameState === GAME_STATES.PAUSED) {
          e.preventDefault();
        }
      }

      keys[e.code] = true;

      if (e.repeat) return;

      if (e.code === "Space" && state.gameState === GAME_STATES.PLAYING) {
        toggleMotors();
      } else if (e.code === "KeyE" && state.gameState === GAME_STATES.PLAYING) {
        interactWithNearbyObject();
      } else if (e.code === "KeyP" || e.code === "Escape") {
        if (state.gameState === GAME_STATES.PLAYING || state.gameState === GAME_STATES.PAUSED) {
          togglePause();
        } else if (e.code === "Escape") {
          if (state.gameState === GAME_STATES.TUTORIAL || state.gameState === GAME_STATES.SETTINGS) {
            setGameState(state.previousOverlayReturn || GAME_STATES.MENU);
          } else if (state.gameState === GAME_STATES.LEVEL_SELECT) {
            setGameState(GAME_STATES.MENU);
          }
        }
      } else if (e.code === "KeyR" && !state.victoryAnimActive) {
        if (
          state.gameState === GAME_STATES.PLAYING ||
          state.gameState === GAME_STATES.PAUSED ||
          state.gameState === GAME_STATES.GAME_OVER
        ) {
          restartLevel();
        }
      } else if (e.code === "Enter") {
        if (state.gameState === GAME_STATES.LEVEL_COMPLETE && state.level.id < LEVELS.length) {
          loadLevel(state.level.id + 1);
          setGameState(GAME_STATES.PLAYING);
        } else if (state.gameState === GAME_STATES.GAME_OVER) {
          restartLevel();
        }
      } else if (state.gameState === GAME_STATES.LEVEL_SELECT && /^Digit[1-5]$/.test(e.code)) {
        const chosenId = Number(e.code.slice(5));
        if (chosenId <= saveData.unlockedLevel) {
          JadeAudio.ensureContext();
          loadLevel(chosenId);
          setGameState(GAME_STATES.PLAYING);
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      keys[e.code] = false;
    });

    window.addEventListener("blur", () => {
      Object.keys(keys).forEach((k) => {
        keys[k] = false;
      });
      state.draggingWiper = false;
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden && state.gameState === GAME_STATES.PLAYING && !state.victoryAnimActive) {
        setGameState(GAME_STATES.PAUSED);
      }
    });

    function handleCanvasPointerDown(pt) {
      if (state.gameState !== GAME_STATES.PLAYING || state.victoryAnimActive) return;
      JadeAudio.ensureContext();
      const ui = JadeRenderer.getUIBounds();

      // Check resistance track / wiper click-and-drag
      if (
        pt.x >= ui.trackX - 18 &&
        pt.x <= ui.trackX + ui.trackW + 18 &&
        pt.y >= ui.trackY - 22 &&
        pt.y <= ui.trackY + ui.trackH + 22
      ) {
        state.draggingWiper = true;
        updateWiperFromMouseX(pt.x);
        return;
      }

      // Check Activate Motors button
      const mb = ui.motorBtn;
      if (pt.x >= mb.x && pt.x <= mb.x + mb.w && pt.y >= mb.y && pt.y <= mb.y + mb.h) {
        toggleMotors();
        return;
      }

      // Check Interact button
      const ib = ui.interactBtn;
      if (pt.x >= ib.x && pt.x <= ib.x + ib.w && pt.y >= ib.y && pt.y <= ib.y + ib.h) {
        interactWithNearbyObject();
        return;
      }

      // Direct world click on nearby switch
      for (const sw of state.runtimeSwitches) {
        if (Math.hypot(pt.x - sw.x, pt.y - sw.y) <= sw.r + 14) {
          if (Math.hypot(state.player.x - sw.x, state.player.y - sw.y) <= 68) {
            sw.timer = sw.duration;
            JadeAudio.playSwitch();
            spawnBurst(sw.x, sw.y, "#f7da78", 14);
          }
          return;
        }
      }
    }

    canvas.addEventListener("mousedown", (e) => {
      handleCanvasPointerDown(getCanvasCoords(e.clientX, e.clientY));
    });

    canvas.addEventListener(
      "touchstart",
      (e) => {
        if (state.gameState !== GAME_STATES.PLAYING || state.victoryAnimActive) return;
        const touch = e.touches[0];
        if (!touch) return;
        e.preventDefault();
        handleCanvasPointerDown(getCanvasCoords(touch.clientX, touch.clientY));
      },
      { passive: false }
    );

    canvas.addEventListener(
      "touchmove",
      (e) => {
        if (!state.draggingWiper || state.gameState !== GAME_STATES.PLAYING) return;
        const touch = e.touches[0];
        if (!touch) return;
        e.preventDefault();
        updateWiperFromMouseX(getCanvasCoords(touch.clientX, touch.clientY).x);
      },
      { passive: false }
    );

    window.addEventListener("touchend", () => {
      state.draggingWiper = false;
    });
    window.addEventListener("touchcancel", () => {
      state.draggingWiper = false;
    });

    window.addEventListener("mousemove", (e) => {
      if (state.gameState !== GAME_STATES.PLAYING) {
        canvas.style.cursor = "default";
        return;
      }
      const pt = getCanvasCoords(e.clientX, e.clientY);
      if (state.draggingWiper) {
        canvas.style.cursor = "grabbing";
        updateWiperFromMouseX(pt.x);
        return;
      }

      const ui = JadeRenderer.getUIBounds();
      const onTrack =
        pt.x >= ui.trackX - 18 &&
        pt.x <= ui.trackX + ui.trackW + 18 &&
        pt.y >= ui.trackY - 22 &&
        pt.y <= ui.trackY + ui.trackH + 22;
      const mb = ui.motorBtn;
      const onMotorBtn = pt.x >= mb.x && pt.x <= mb.x + mb.w && pt.y >= mb.y && pt.y <= mb.y + mb.h;
      const ib = ui.interactBtn;
      const onInteractBtn =
        getNearbyInteractable() && pt.x >= ib.x && pt.x <= ib.x + ib.w && pt.y >= ib.y && pt.y <= ib.y + ib.h;
      const onSwitch = state.runtimeSwitches.some(
        (sw) =>
          Math.hypot(pt.x - sw.x, pt.y - sw.y) <= sw.r + 14 &&
          Math.hypot(state.player.x - sw.x, state.player.y - sw.y) <= 68
      );

      canvas.style.cursor = onTrack ? "grab" : onMotorBtn || onInteractBtn || onSwitch ? "pointer" : "default";
    });

    window.addEventListener("mouseup", () => {
      state.draggingWiper = false;
      if (canvas.style.cursor === "grabbing") canvas.style.cursor = "grab";
    });

    canvas.addEventListener(
      "wheel",
      (e) => {
        if (state.gameState !== GAME_STATES.PLAYING || state.victoryAnimActive) return;
        e.preventDefault();
        JadeAudio.ensureContext();
        const step = e.shiftKey ? 0.005 : 0.02;
        const dir = e.deltaY < 0 ? 1 : -1;
        setWiperPosition(state.wiperX + dir * step);
      },
      { passive: false }
    );
  }

  function renderLevelSelectGrid() {
    const clearedCount = saveData.completedLevels.length;
    const totalBest = getTotalBestTime();
    if (dom.levelSelectSummary) {
      dom.levelSelectSummary.textContent =
        clearedCount > 0
          ? `Trials cleared: ${clearedCount}/${LEVELS.length} • Combined Best: ${totalBest.toFixed(1)}s (Press 1–5 to launch)`
          : "Complete each trial to unlock the next chamber. Progress is saved automatically.";
    }
    dom.levelGrid.innerHTML = "";
    LEVELS.forEach((lv) => {
      const unlocked = lv.id <= saveData.unlockedLevel;
      const completed = saveData.completedLevels.includes(lv.id);
      const best = saveData.bestTimes[lv.id];

      const btn = document.createElement("button");
      btn.className = `level-tile${unlocked ? "" : " locked"}${completed ? " completed" : ""}`;
      btn.disabled = !unlocked;
      btn.innerHTML = `
        <span class="tile-num">LEVEL ${lv.id} ${unlocked ? "" : "🔒"}</span>
        <span class="tile-name">${lv.name}</span>
        <span class="tile-diff">${lv.difficulty}</span>
        <span class="tile-status">${
          !unlocked ? "Locked" : completed ? `Cleared (${best}s)` : "Unlocked"
        }</span>
      `;
      if (unlocked) {
        btn.addEventListener("click", () => {
          JadeAudio.ensureContext();
          loadLevel(lv.id);
          setGameState(GAME_STATES.PLAYING);
        });
      }
      dom.levelGrid.appendChild(btn);
    });
  }

  function applySettingsToUI() {
    const s = saveData.settings;
    JadeAudio.setMuted(!s.audioEnabled);
    JadeAudio.setVolume(s.volume);
    dom.btnMute.textContent = s.audioEnabled ? "🔊" : "🔇";
    dom.settingAudioEnabled.checked = s.audioEnabled;
    dom.settingVolume.value = Math.round(s.volume * 100);
    dom.settingArrowMode.value = s.arrowMode;
    dom.settingTrailVis.checked = s.showShadowTrail;
  }

  function bindUIEvents() {
    // Main Menu
    document.getElementById("btn-start-game").addEventListener("click", () => {
      JadeAudio.ensureContext();
      loadLevel(saveData.unlockedLevel);
      setGameState(GAME_STATES.PLAYING);
    });
    document.getElementById("btn-level-select").addEventListener("click", () => {
      setGameState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-instructions").addEventListener("click", () => {
      state.previousOverlayReturn = GAME_STATES.MENU;
      setGameState(GAME_STATES.TUTORIAL);
    });
    document.getElementById("btn-settings").addEventListener("click", () => {
      state.previousOverlayReturn = GAME_STATES.MENU;
      setGameState(GAME_STATES.SETTINGS);
    });

    // Level Select
    document.getElementById("btn-levels-back").addEventListener("click", () => {
      setGameState(GAME_STATES.MENU);
    });

    // Instructions
    document.getElementById("btn-instructions-back").addEventListener("click", () => {
      setGameState(state.previousOverlayReturn || GAME_STATES.MENU);
    });

    // Settings
    dom.settingAudioEnabled.addEventListener("change", () => {
      saveData.settings.audioEnabled = dom.settingAudioEnabled.checked;
      applySettingsToUI();
      saveProgress();
    });
    dom.settingVolume.addEventListener("input", () => {
      saveData.settings.volume = Number(dom.settingVolume.value) / 100;
      applySettingsToUI();
      saveProgress();
    });
    dom.settingArrowMode.addEventListener("change", () => {
      saveData.settings.arrowMode = dom.settingArrowMode.value;
      saveProgress();
    });
    dom.settingTrailVis.addEventListener("change", () => {
      saveData.settings.showShadowTrail = dom.settingTrailVis.checked;
      saveProgress();
    });
    const btnResetProgress = document.getElementById("btn-reset-progress");
    let resetConfirmTimer = null;
    btnResetProgress.addEventListener("click", () => {
      if (btnResetProgress.dataset.armed !== "true") {
        btnResetProgress.dataset.armed = "true";
        btnResetProgress.textContent = "Confirm Reset?";
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(() => {
          btnResetProgress.dataset.armed = "false";
          btnResetProgress.textContent = "Reset Saved Progress";
        }, 4000);
        return;
      }

      clearTimeout(resetConfirmTimer);
      btnResetProgress.dataset.armed = "false";
      saveData.unlockedLevel = 1;
      saveData.completedLevels = [];
      saveData.bestTimes = {};
      saveProgress();
      renderLevelSelectGrid();
      btnResetProgress.textContent = "Progress Cleared";
      resetConfirmTimer = setTimeout(() => {
        btnResetProgress.textContent = "Reset Saved Progress";
      }, 1800);
    });
    document.getElementById("btn-settings-back").addEventListener("click", () => {
      setGameState(state.previousOverlayReturn || GAME_STATES.MENU);
    });

    // HUD Action Buttons
    dom.btnMute.addEventListener("click", () => {
      JadeAudio.ensureContext();
      saveData.settings.audioEnabled = !saveData.settings.audioEnabled;
      applySettingsToUI();
      saveProgress();
    });
    document.getElementById("btn-help-hud").addEventListener("click", () => {
      if (state.gameState === GAME_STATES.PLAYING) {
        state.previousOverlayReturn = GAME_STATES.PAUSED;
        setGameState(GAME_STATES.TUTORIAL);
      }
    });
    document.getElementById("btn-restart-hud").addEventListener("click", restartLevel);
    document.getElementById("btn-pause-hud").addEventListener("click", togglePause);

    // Pause Menu
    document.getElementById("btn-resume").addEventListener("click", () => setGameState(GAME_STATES.PLAYING));
    document.getElementById("btn-pause-restart").addEventListener("click", restartLevel);
    document.getElementById("btn-pause-instructions").addEventListener("click", () => {
      state.previousOverlayReturn = GAME_STATES.PAUSED;
      setGameState(GAME_STATES.TUTORIAL);
    });
    document.getElementById("btn-pause-settings").addEventListener("click", () => {
      state.previousOverlayReturn = GAME_STATES.PAUSED;
      setGameState(GAME_STATES.SETTINGS);
    });
    document.getElementById("btn-pause-levels").addEventListener("click", () => {
      setGameState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-pause-menu").addEventListener("click", () => {
      setGameState(GAME_STATES.MENU);
    });

    // Level Completed
    dom.btnNextLevel.addEventListener("click", () => {
      loadLevel(Math.min(LEVELS.length, state.level.id + 1));
      setGameState(GAME_STATES.PLAYING);
    });
    document.getElementById("btn-complete-replay").addEventListener("click", restartLevel);
    document.getElementById("btn-complete-menu").addEventListener("click", () => {
      setGameState(GAME_STATES.MENU);
    });

    // Game Over
    document.getElementById("btn-gameover-retry").addEventListener("click", restartLevel);
    document.getElementById("btn-gameover-levels").addEventListener("click", () => {
      setGameState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-gameover-menu").addEventListener("click", () => {
      setGameState(GAME_STATES.MENU);
    });

    // Victory
    document.getElementById("btn-victory-levels").addEventListener("click", () => {
      setGameState(GAME_STATES.LEVEL_SELECT);
    });
    document.getElementById("btn-victory-menu").addEventListener("click", () => {
      setGameState(GAME_STATES.MENU);
    });
  }

  // Boot the game
  initGame();
})();
