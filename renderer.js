/**
 * renderer.js
 * High-detail HTML5 Canvas renderer for G1368: Jade Potentiometer.
 * Renders the Imperial Terrace Garden (left 830x620) and interactive Jade Tablet Console (right 290x620).
 */

const JadeRenderer = (function () {
  const PANEL_X = 830;
  const PANEL_W = 290;
  const CANVAS_W = 1120;
  const CANVAS_H = 620;

  // Interactive UI bounds inside the right-hand Jade Tablet (used by game.js for mouse hit-testing)
  const UI_BOUNDS = {
    trackX: PANEL_X + 28,
    trackY: 132,
    trackW: PANEL_W - 56,
    trackH: 18,
    wiperHitRadius: 20,
    motorBtn: { x: PANEL_X + 22, y: 492, w: PANEL_W - 44, h: 46 },
    interactBtn: { x: PANEL_X + 22, y: 550, w: PANEL_W - 44, h: 38 }
  };

  function getUIBounds() {
    return UI_BOUNDS;
  }

  /** Draw a rounded rectangle path. */
  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  /** Render the complete frame. */
  function render(ctx, state) {
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    // 1. Terrace Garden Floor & Decorative Architecture
    drawGardenFloor(ctx, state);

    // 2. Chasms / Lotus Water Channels
    drawChasms(ctx, state);

    // 3. Bridges & Moving Platforms
    drawBridges(ctx, state);
    drawPlatforms(ctx, state);

    // 4. Counterweight Tracks & Plates & Switches & Checkpoints & Pickups & Exit
    drawCounterweightTracks(ctx, state);
    drawPlates(ctx, state);
    drawSwitches(ctx, state);
    drawCheckpoints(ctx, state);
    drawPickups(ctx, state);
    drawExitPortal(ctx, state);

    // 5. Glowing Voltage Conduit Lines (from Tablet to Motors)
    drawVoltageConduits(ctx, state);

    // 6. Stone Walls & Ancient Gates
    drawWalls(ctx, state);
    drawGates(ctx, state);

    // 7. World Twin Motors
    drawWorldMotor(ctx, state.level.motorAWorldPos, "A", state.motorAState, state.motorsActive, state.va, state.time);
    drawWorldMotor(ctx, state.level.motorBWorldPos, "B", state.motorBState, state.motorsActive, state.vb, state.time);

    // 8. Hazards & Cracking Stone Counterweights
    drawMovingHazards(ctx, state);
    drawCounterweights(ctx, state);

    // 9. Shadow Trail & 3-Second Trailing Shadow
    if (state.level.hasShadow) {
      drawShadowSystem(ctx, state);
    }

    // 10. Player Character
    drawPlayer(ctx, state);

    // 11. Particle Effects
    drawParticles(ctx, state.particles);

    // 12. Right-Side Interactive Jade Tablet Console
    drawJadeTablet(ctx, state);

    // 13. Level Transition or Victory Overlay Animation on Canvas
    if (state.transitionTimer > 0) {
      drawLevelTransition(ctx, state);
    }
    if (state.victoryAnimActive) {
      drawVictoryAnimation(ctx, state);
    }
  }

  /** Draw stone terrace tiles, moss accents, and imperial floor medallions. */
  function drawGardenFloor(ctx, state) {
    const grad = ctx.createLinearGradient(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    grad.addColorStop(0, "#132022");
    grad.addColorStop(0.5, "#172628");
    grad.addColorStop(1, "#101b1d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle stone grid tiles
    const tile = 46;
    ctx.strokeStyle = "rgba(56, 120, 108, 0.12)";
    ctx.lineWidth = 1;
    for (let x = 22; x < WORLD_WIDTH - 22; x += tile) {
      ctx.beginPath();
      ctx.moveTo(x, 22);
      ctx.lineTo(x, WORLD_HEIGHT - 22);
      ctx.stroke();
    }
    for (let y = 22; y < WORLD_HEIGHT - 22; y += tile) {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(WORLD_WIDTH - 22, y);
      ctx.stroke();
    }

    // Imperial lotus floor emblem in center
    ctx.save();
    ctx.translate(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
    ctx.strokeStyle = "rgba(212, 175, 55, 0.11)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 44, Math.sin(a) * 44, 24, 10, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle crumbling tremor vignette in Level 4 & 5
    if (state.level.timeLimit > 0 && state.timeLeft < 25) {
      const pulse = 0.14 + 0.08 * Math.sin(state.time * 7);
      ctx.fillStyle = `rgba(210, 50, 45, ${pulse})`;
      ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    }
  }

  /** Draw water channels / chasms with ripples and lotus pads. */
  function drawChasms(ctx, state) {
    for (const ch of state.level.chasms) {
      const waterGrad = ctx.createLinearGradient(ch.x, ch.y, ch.x + ch.w, ch.y + ch.h);
      waterGrad.addColorStop(0, "#091c2b");
      waterGrad.addColorStop(0.5, "#0d2b40");
      waterGrad.addColorStop(1, "#081926");
      ctx.fillStyle = waterGrad;
      ctx.fillRect(ch.x, ch.y, ch.w, ch.h);

      // Carved stone rim
      ctx.strokeStyle = "#3e595e";
      ctx.lineWidth = 3;
      ctx.strokeRect(ch.x, ch.y, ch.w, ch.h);

      // Animated water ripples & lily pads
      ctx.save();
      ctx.beginPath();
      ctx.rect(ch.x + 2, ch.y + 2, ch.w - 4, ch.h - 4);
      ctx.clip();

      for (let ry = ch.y + 35; ry < ch.y + ch.h - 20; ry += 64) {
        const waveX = ch.x + ch.w * 0.5 + Math.sin(state.time * 1.4 + ry * 0.04) * 14;
        ctx.strokeStyle = "rgba(78, 165, 235, 0.24)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(waveX, ry, 24, 7, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Lily pad
        if (Math.floor(ry) % 128 < 64) {
          ctx.fillStyle = "#195c48";
          ctx.beginPath();
          ctx.arc(ch.x + 24, ry + 14, 9, 0.25, Math.PI * 2 - 0.25);
          ctx.lineTo(ch.x + 24, ry + 14);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  /** Draw energy jade bridges over chasms. */
  function drawBridges(ctx, state) {
    for (const br of state.level.bridges) {
      const active = state.isBridgeActive(br);
      if (active) {
        const grad = ctx.createLinearGradient(br.x, br.y, br.x + br.w, br.y);
        grad.addColorStop(0, "#186b52");
        grad.addColorStop(0.5, "#26ad82");
        grad.addColorStop(1, "#186b52");
        ctx.fillStyle = grad;
        roundRect(ctx, br.x, br.y, br.w, br.h, 6);
        ctx.fill();

        // Jade planks & gold railings
        ctx.strokeStyle = "#f7da78";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(br.x, br.y + 4);
        ctx.lineTo(br.x + br.w, br.y + 4);
        ctx.moveTo(br.x, br.y + br.h - 4);
        ctx.lineTo(br.x + br.w, br.y + br.h - 4);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255,255,255,0.22)";
        ctx.lineWidth = 1.5;
        for (let px = br.x + 16; px < br.x + br.w - 8; px += 18) {
          ctx.beginPath();
          ctx.moveTo(px, br.y + 6);
          ctx.lineTo(px, br.y + br.h - 6);
          ctx.stroke();
        }
      } else {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = "rgba(56, 232, 171, 0.42)";
        ctx.lineWidth = 2;
        roundRect(ctx, br.x, br.y, br.w, br.h, 6);
        ctx.stroke();
        ctx.fillStyle = "rgba(29, 165, 119, 0.08)";
        ctx.fill();
        ctx.restore();
      }
    }
  }

  /** Draw moving jade rafts / platforms. */
  function drawPlatforms(ctx, state) {
    for (const p of state.runtimePlatforms) {
      // Guide rail beneath platform
      ctx.save();
      ctx.strokeStyle = "rgba(212, 175, 55, 0.35)";
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(p.x1 + p.w / 2, p.y1 + p.h / 2);
      ctx.lineTo(p.x2 + p.w / 2, p.y2 + p.h / 2);
      ctx.stroke();
      ctx.restore();

      // Platform raft
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
      grad.addColorStop(0, "#248f6c");
      grad.addColorStop(1, "#124c3a");
      ctx.fillStyle = grad;
      roundRect(ctx, p.x, p.y, p.w, p.h, 8);
      ctx.fill();

      ctx.strokeStyle = "#f7da78";
      ctx.lineWidth = 2;
      roundRect(ctx, p.x + 2, p.y + 2, p.w - 4, p.h - 4, 6);
      ctx.stroke();

      // Glowing corner nodes
      ctx.fillStyle = "#38e8ab";
      const corners = [
        [p.x + 8, p.y + 8],
        [p.x + p.w - 8, p.y + 8],
        [p.x + 8, p.y + p.h - 8],
        [p.x + p.w - 8, p.y + p.h - 8]
      ];
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Draw carved counterweight tracks on the floor. */
  function drawCounterweightTracks(ctx, state) {
    for (const cw of state.runtimeCounterweights) {
      ctx.save();
      ctx.strokeStyle = "rgba(180, 120, 80, 0.35)";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cw.x1, cw.y1);
      ctx.lineTo(cw.x2, cw.y2);
      ctx.stroke();

      ctx.strokeStyle = "rgba(247, 218, 120, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(cw.x1, cw.y1);
      ctx.lineTo(cw.x2, cw.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Draw pressure plates. */
  function drawPlates(ctx, state) {
    for (const pl of state.runtimePlates) {
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.fillStyle = pl.pressed ? "#27be8b" : "#44585c";
      ctx.strokeStyle = pl.pressed ? "#f7da78" : "#8c6a1c";
      ctx.lineWidth = 2.5;
      roundRect(ctx, -pl.r, -pl.r, pl.r * 2, pl.r * 2, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pl.pressed ? "#e7fff6" : "#a8bab6";
      ctx.font = "bold 10px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillText(pl.pressed ? "LOCKED" : "PLATE", 0, 4);
      ctx.restore();
    }
  }

  /** Draw mechanical switches / levers. */
  function drawSwitches(ctx, state) {
    for (const sw of state.runtimeSwitches) {
      const dist = Math.hypot(state.player.x - sw.x, state.player.y - sw.y);
      const near = dist < 56;
      ctx.save();
      ctx.translate(sw.x, sw.y);

      if (near) {
        ctx.fillStyle = "rgba(247, 218, 120, 0.16)";
        ctx.beginPath();
        ctx.arc(0, 0, sw.r + 12, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = sw.timer > 0 ? "#1f9970" : "#2d3c40";
      ctx.strokeStyle = sw.timer > 0 ? "#38e8ab" : "#d4af37";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, sw.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lever arm
      const angle = sw.timer > 0 ? 0.65 : -0.65;
      ctx.strokeStyle = "#f7da78";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(angle) * 16, -Math.cos(angle) * 16);
      ctx.stroke();

      ctx.fillStyle = "#eef5f2";
      ctx.font = "bold 10px Segoe UI";
      ctx.textAlign = "center";
      if (sw.timer > 0) {
        ctx.fillText(`${sw.timer.toFixed(1)}s`, 0, sw.r + 14);
      } else if (near) {
        ctx.fillStyle = "#f7da78";
        ctx.fillText("[E] FLIP", 0, sw.r + 14);
      }
      ctx.restore();
    }
  }

  /** Draw voltage checkpoint altars. */
  function drawCheckpoints(ctx, state) {
    state.level.checkpoints.forEach((cp, idx) => {
      const done = idx < state.currentCheckpointIdx || state.allCheckpointsDone;
      const active = idx === state.currentCheckpointIdx && !state.allCheckpointsDone;

      ctx.save();
      ctx.translate(cp.x, cp.y);

      // Outer rune ring
      ctx.strokeStyle = done
        ? "#38e8ab"
        : active
        ? "#f7da78"
        : "rgba(130, 155, 160, 0.35)";
      ctx.lineWidth = active ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, cp.r, 0, Math.PI * 2);
      ctx.stroke();

      if (active) {
        ctx.rotate(state.time * 0.9);
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = "#38e8ab";
        ctx.beginPath();
        ctx.arc(0, 0, cp.r + 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.rotate(-state.time * 0.9);

        if (state.cpHoldTimer > 0) {
          const frac = Math.min(1, state.cpHoldTimer / 0.45);
          ctx.strokeStyle = "#f7da78";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(0, 0, cp.r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
          ctx.stroke();
        }
      }

      // Inner jade circle
      ctx.fillStyle = done
        ? "rgba(56, 232, 171, 0.28)"
        : active
        ? "rgba(247, 218, 120, 0.16)"
        : "rgba(35, 50, 54, 0.45)";
      ctx.beginPath();
      ctx.arc(0, 0, cp.r - 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = done ? "#38e8ab" : active ? "#f7da78" : "#899c99";
      ctx.font = "bold 11px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillText(done ? "OK" : `CP ${idx + 1}`, 0, 4);

      if (active && cp.requireProximity) {
        ctx.font = "bold 10px Segoe UI";
        ctx.fillStyle = "#f7da78";
        ctx.fillText(`${cp.targetA}V / ${cp.targetB}V`, 0, cp.r + 19);
      }
      ctx.restore();
    });
  }

  /** Draw Energy Crystal pickups. */
  function drawPickups(ctx, state) {
    for (const pk of state.runtimePickups) {
      if (pk.collected) continue;
      const bob = Math.sin(state.time * 4 + pk.x) * 3;
      ctx.save();
      ctx.translate(pk.x, pk.y + bob);

      // Glow
      ctx.fillStyle = "rgba(56, 232, 171, 0.22)";
      ctx.beginPath();
      ctx.arc(0, 0, pk.r + 7, 0, Math.PI * 2);
      ctx.fill();

      // Crystal diamond
      ctx.fillStyle = "#38e8ab";
      ctx.strokeStyle = "#f7da78";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -pk.r);
      ctx.lineTo(pk.r * 0.72, 0);
      ctx.lineTo(0, pk.r);
      ctx.lineTo(-pk.r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Draw Exit Portal / Grand Jade Core. */
  function drawExitPortal(ctx, state) {
    const ex = state.level.exit;
    const unlocked = state.isExitUnlocked();

    ctx.save();
    ctx.translate(ex.x, ex.y);

    // Rotating arcane rings
    ctx.save();
    ctx.rotate(state.time * (unlocked ? 1.8 : 0.4));
    ctx.strokeStyle = unlocked ? "#38e8ab" : "#516669";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, ex.r + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, ex.r);
    if (unlocked) {
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.4, "#38e8ab");
      grad.addColorStop(1, "rgba(14, 79, 59, 0.15)");
    } else {
      grad.addColorStop(0, "#3b4c4f");
      grad.addColorStop(1, "rgba(20, 30, 32, 0.3)");
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, ex.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = unlocked ? "#fff6cc" : "#8ea2a6";
    ctx.font = "bold 10px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(unlocked ? "EXIT" : "SEALED", 0, ex.r + 18);
    ctx.restore();
  }

  /** Draw glowing voltage conduits connecting Tablet terminals to World Motors. */
  function drawVoltageConduits(ctx, state) {
    drawSingleConduit(
      ctx,
      { x: PANEL_X, y: 265 },
      state.level.motorAWorldPos,
      state.va,
      state.motorAState,
      state.motorsActive,
      state.time
    );
    drawSingleConduit(
      ctx,
      { x: PANEL_X, y: 375 },
      state.level.motorBWorldPos,
      state.vb,
      state.motorBState,
      state.motorsActive,
      state.time
    );
  }

  function drawSingleConduit(ctx, start, end, volts, motorState, active, time) {
    const midX = (start.x + end.x) * 0.52;
    let color = "rgba(65, 110, 115, 0.45)";
    if (active) {
      if (motorState === "correct") color = "#38e8ab";
      else if (motorState === "low") color = "#4ea5eb";
      else if (motorState === "unstable") color = "#f09c38";
      else if (motorState === "overheat") color = "#ff5544";
    } else if (volts > 0.2) {
      color = "rgba(212, 175, 55, 0.45)";
    }

    ctx.save();
    ctx.strokeStyle = "rgba(10, 18, 20, 0.8)";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(midX, start.y);
    ctx.lineTo(midX, end.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    ctx.strokeStyle = color;
    ctx.lineWidth = active ? 3 : 2;
    ctx.stroke();

    // Animated pulse along conduit
    if (active) {
      const speed = motorState === "low" ? 0.5 : motorState === "overheat" ? 2.4 : 1.3;
      const t = (time * speed) % 1;
      const pt = sampleOrthoPath(start, midX, end, t);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function sampleOrthoPath(start, midX, end, t) {
    const seg1 = Math.abs(midX - start.x);
    const seg2 = Math.abs(end.y - start.y);
    const seg3 = Math.abs(end.x - midX);
    const total = seg1 + seg2 + seg3 || 1;
    const d = t * total;
    if (d <= seg1) {
      const f = d / (seg1 || 1);
      return { x: start.x + (midX - start.x) * f, y: start.y };
    }
    if (d <= seg1 + seg2) {
      const f = (d - seg1) / (seg2 || 1);
      return { x: midX, y: start.y + (end.y - start.y) * f };
    }
    const f = (d - seg1 - seg2) / (seg3 || 1);
    return { x: midX + (end.x - midX) * f, y: end.y };
  }

  /** Draw carved dark-stone garden walls with golden trim. */
  function drawWalls(ctx, state) {
    for (const w of state.level.walls) {
      const g = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y + w.h);
      g.addColorStop(0, "#26363a");
      g.addColorStop(1, "#162023");
      ctx.fillStyle = g;
      ctx.fillRect(w.x, w.y, w.w, w.h);

      ctx.strokeStyle = "#486369";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

      // Decorative jade inlay dot on internal pillars
      if (w.x > 0 && w.y > 0 && w.x + w.w < WORLD_WIDTH && w.y + w.h < WORLD_HEIGHT) {
        ctx.fillStyle = "rgba(212, 175, 55, 0.35)";
        ctx.fillRect(w.x + 4, w.y + 4, Math.max(2, w.w - 8), Math.max(2, w.h - 8));
      }
    }
  }

  /** Draw ancient mechanical gates (motor, timed, plate, checkpoint). */
  function drawGates(ctx, state) {
    for (const g of state.level.gates) {
      const open = state.isGateOpen(g);
      ctx.save();
      if (open) {
        ctx.strokeStyle = "rgba(56, 232, 171, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(g.x, g.y, g.w, g.h);
        ctx.fillStyle = "rgba(56, 232, 171, 0.08)";
        ctx.fillRect(g.x, g.y, g.w, g.h);
      } else {
        let accent = "#d4af37";
        if (g.type === "motorA") accent = "#38e8ab";
        else if (g.type === "motorB") accent = "#4ea5eb";
        else if (g.type === "timed") accent = "#f09c38";

        ctx.fillStyle = "#192629";
        ctx.fillRect(g.x, g.y, g.w, g.h);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(g.x + 1, g.y + 1, g.w - 2, g.h - 2);

        // Engraved bars
        ctx.strokeStyle = "rgba(247, 218, 120, 0.45)";
        ctx.lineWidth = 2;
        if (g.h > g.w) {
          for (let y = g.y + 14; y < g.y + g.h - 8; y += 16) {
            ctx.beginPath();
            ctx.moveTo(g.x + 4, y);
            ctx.lineTo(g.x + g.w - 4, y);
            ctx.stroke();
          }
        } else {
          for (let x = g.x + 14; x < g.x + g.w - 8; x += 16) {
            ctx.beginPath();
            ctx.moveTo(x, g.y + 4);
            ctx.lineTo(x, g.y + g.h - 4);
            ctx.stroke();
          }
        }
      }

      // Label
      ctx.fillStyle = open ? "#38e8ab" : "#f7da78";
      ctx.font = "bold 9px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillText(g.label, g.x + g.w / 2, g.y - 6);
      ctx.restore();
    }
  }

  /** Draw animated twin motor unit inside the world. */
  function drawWorldMotor(ctx, pos, label, mState, active, volts, time) {
    ctx.save();
    const jitter =
      active && (mState === "unstable" || mState === "overheat")
        ? Math.sin(time * 55) * (mState === "overheat" ? 2.5 : 1.3)
        : 0;
    ctx.translate(pos.x + jitter, pos.y - jitter * 0.5);

    let ringColor = "#556e72";
    let speed = 0;
    if (active) {
      if (mState === "correct") {
        ringColor = "#38e8ab";
        speed = 4.2;
      } else if (mState === "low") {
        ringColor = "#4ea5eb";
        speed = 1.2;
      } else if (mState === "unstable") {
        ringColor = "#f09c38";
        speed = 6.5;
      } else if (mState === "overheat") {
        ringColor = "#ff4e42";
        speed = 11;
      }
    }

    if (active) {
      ctx.fillStyle =
        mState === "correct"
          ? "rgba(56, 232, 171, 0.18)"
          : mState === "overheat"
          ? "rgba(255, 78, 66, 0.28)"
          : "rgba(78, 165, 235, 0.16)";
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer casing
    ctx.fillStyle = "#172326";
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spinning rotor blades
    ctx.save();
    ctx.rotate(time * speed);
    ctx.strokeStyle = "#f7da78";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 16, Math.sin(a) * 16);
      ctx.stroke();
    }
    ctx.restore();

    // Center hub
    ctx.fillStyle = ringColor;
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#eef5f2";
    ctx.font = "bold 10px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(`M-${label} ${volts.toFixed(1)}V`, 0, 35);
    ctx.restore();
  }

  /** Draw moving energy orb hazards. */
  function drawMovingHazards(ctx, state) {
    for (const hz of state.runtimeHazards) {
      ctx.save();
      ctx.translate(hz.x, hz.y);
      ctx.fillStyle = "rgba(255, 92, 66, 0.25)";
      ctx.beginPath();
      ctx.arc(0, 0, hz.r + 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ff5b45";
      ctx.strokeStyle = "#ffd36e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, hz.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(state.time * 5);
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-hz.r + 3, 0);
      ctx.lineTo(hz.r - 3, 0);
      ctx.moveTo(0, -hz.r + 3);
      ctx.lineTo(0, hz.r - 3);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Draw cracking stone counterweights with animated fissure glow. */
  function drawCounterweights(ctx, state) {
    for (const cw of state.runtimeCounterweights) {
      const x = cw.x - cw.w / 2;
      const y = cw.y - cw.h / 2;

      ctx.save();
      // Drop shadow
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      roundRect(ctx, x + 4, y + 5, cw.w, cw.h, 6);
      ctx.fill();

      // Carved stone block
      const g = ctx.createLinearGradient(x, y, x + cw.w, y + cw.h);
      g.addColorStop(0, "#4e5352");
      g.addColorStop(1, "#2a2e2e");
      ctx.fillStyle = g;
      roundRect(ctx, x, y, cw.w, cw.h, 6);
      ctx.fill();

      ctx.strokeStyle = "#d49448";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing animated cracks
      const pulse = 0.55 + 0.45 * Math.sin(state.time * 6 + cw.phase * 10);
      ctx.strokeStyle = `rgba(255, 118, 56, ${pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 6);
      ctx.lineTo(cw.x - 4, cw.y - 2);
      ctx.lineTo(x + cw.w - 9, y + cw.h - 10);
      ctx.moveTo(cw.x - 4, cw.y - 2);
      ctx.lineTo(x + 11, y + cw.h - 7);
      ctx.stroke();

      ctx.restore();
    }
  }

  /** Draw the 3-second trailing shadow and optional breadcrumb path. */
  function drawShadowSystem(ctx, state) {
    // Optional breadcrumbs
    if (state.settings.showShadowTrail && state.shadowHistory.length > 2) {
      ctx.save();
      ctx.strokeStyle = "rgba(182, 74, 224, 0.25)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      const step = Math.max(1, Math.floor(state.shadowHistory.length / 40));
      for (let i = 0; i < state.shadowHistory.length; i += step) {
        const pt = state.shadowHistory[i];
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (!state.shadowActive) {
      const rem = Math.max(0, state.level.shadowDelay - state.levelElapsed);
      const start = state.level.playerStart;
      ctx.save();
      ctx.translate(start.x, start.y);
      ctx.strokeStyle = "rgba(198, 86, 255, 0.65)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - rem / state.level.shadowDelay));
      ctx.stroke();
      ctx.fillStyle = "#e3a6ff";
      ctx.font = "bold 10px Segoe UI";
      ctx.textAlign = "center";
      ctx.fillText(`SHADOW ${rem.toFixed(1)}s`, 0, -26);
      ctx.restore();
      return;
    }

    const sh = state.shadow;
    ctx.save();
    ctx.translate(sh.x, sh.y);

    // Threat aura
    const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, sh.r + 14);
    aura.addColorStop(0, "rgba(170, 35, 190, 0.65)");
    aura.addColorStop(1, "rgba(20, 5, 30, 0)");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, sh.r + 14, 0, Math.PI * 2);
    ctx.fill();

    // Dark spectral cloak
    ctx.fillStyle = "#1a0824";
    ctx.strokeStyle = "#d94dff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, sh.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing eyes
    ctx.fillStyle = "#ff5577";
    ctx.beginPath();
    ctx.arc(-5, -2, 2.7, 0, Math.PI * 2);
    ctx.arc(5, -2, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /** Draw the 2D Imperial Engineer player character. */
  function drawPlayer(ctx, state) {
    const p = state.player;
    if (p.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow under feet
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jade robe body
    ctx.fillStyle = "#19966c";
    ctx.strokeStyle = "#f7da78";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner collar / crest
    ctx.fillStyle = "#0e4f3b";
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Facing lantern / jade staff indicator
    const lx = Math.cos(p.facing) * (p.r + 2);
    const ly = Math.sin(p.facing) * (p.r + 2);
    ctx.fillStyle = "#fff1a8";
    ctx.beginPath();
    ctx.arc(lx, ly, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Engineer head/hat
    ctx.fillStyle = "#f3d26b";
    ctx.beginPath();
    ctx.arc(0, -1, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /** Draw particle effects. */
  function drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Draw the interactive Right-Hand Jade Tablet Potentiometer Console. */
  function drawJadeTablet(ctx, state) {
    const bg = ctx.createLinearGradient(PANEL_X, 0, CANVAS_W, CANVAS_H);
    bg.addColorStop(0, "#10211f");
    bg.addColorStop(1, "#0a1314");
    ctx.fillStyle = bg;
    ctx.fillRect(PANEL_X, 0, PANEL_W, CANVAS_H);

    // Gold border divider
    ctx.strokeStyle = "#b58d2b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(PANEL_X, 0);
    ctx.lineTo(PANEL_X, CANVAS_H);
    ctx.stroke();

    // Header
    ctx.fillStyle = "#f7da78";
    ctx.font = "bold 15px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText("JADE POTENTIOMETER", PANEL_X + PANEL_W / 2, 30);

    const cp = state.getCurrentCheckpoint();
    const wiperPct = Math.round(state.wiperX * 100);
    ctx.fillStyle = "#38e8ab";
    ctx.font = "bold 12px Segoe UI";
    ctx.fillText(`TOTAL V = ${cp.totalVoltage.toFixed(1)}V   |   x = ${state.wiperX.toFixed(2)} (${wiperPct}%)`, PANEL_X + PANEL_W / 2, 54);

    // Formula reminder
    ctx.fillStyle = "#95b3ad";
    ctx.font = "11px Segoe UI";
    ctx.fillText("VA = V(1 - x)    |    VB = V(x)", PANEL_X + PANEL_W / 2, 74);

    // Resistance Track Box
    const { trackX, trackY, trackW, trackH } = UI_BOUNDS;
    ctx.fillStyle = "#081011";
    ctx.strokeStyle = "#2b4f48";
    ctx.lineWidth = 2;
    roundRect(ctx, trackX - 10, trackY - 30, trackW + 20, 86, 10);
    ctx.fill();
    ctx.stroke();

    // Terminal Labels
    ctx.fillStyle = "#38e8ab";
    ctx.font = "bold 10px Segoe UI";
    ctx.textAlign = "left";
    ctx.fillText("TERM A (1-x)", trackX - 2, trackY - 12);
    ctx.textAlign = "right";
    ctx.fillStyle = "#4ea5eb";
    ctx.fillText("TERM B (x)", trackX + trackW + 2, trackY - 12);

    // Resistance Track Groove
    const trackGrad = ctx.createLinearGradient(trackX, trackY, trackX + trackW, trackY);
    trackGrad.addColorStop(0, "#1d7a5b");
    trackGrad.addColorStop(0.5, "#3b4f52");
    trackGrad.addColorStop(1, "#1e5d94");
    ctx.fillStyle = trackGrad;
    roundRect(ctx, trackX, trackY, trackW, trackH, 8);
    ctx.fill();
    ctx.strokeStyle = "#d4af37";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Scale Ticks (0.0 to 1.0)
    ctx.fillStyle = "#8aa5a1";
    ctx.font = "10px Segoe UI";
    ctx.textAlign = "center";
    for (let i = 0; i <= 10; i++) {
      const tx = trackX + (trackW * i) / 10;
      ctx.strokeStyle = i % 5 === 0 ? "#f7da78" : "rgba(212, 175, 55, 0.45)";
      ctx.lineWidth = i % 5 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(tx, trackY + trackH + 3);
      ctx.lineTo(tx, trackY + trackH + (i % 5 === 0 ? 10 : 6));
      ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillText((i / 10).toFixed(1), tx, trackY + trackH + 22);
      }
    }

    ctx.fillStyle = "#7a9792";
    ctx.font = "10px Segoe UI";
    ctx.fillText("Shift: Fine Tune  •  Scroll: Adjust", PANEL_X + PANEL_W / 2, trackY + trackH + 42);

    // Level 1 Tutorial Subtle Target Tick Helper
    if (state.level.id === 1) {
      const targetX = cp.targetB / cp.totalVoltage;
      const hx = trackX + targetX * trackW;
      ctx.strokeStyle = "rgba(56, 232, 171, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(hx, trackY - 6);
      ctx.lineTo(hx, trackY + trackH + 6);
      ctx.stroke();
    }

    // Movable Jade Wiper Jewel
    const wiperPx = trackX + state.wiperX * trackW;
    const wiperPy = trackY + trackH / 2;
    ctx.save();
    ctx.translate(wiperPx, wiperPy);
    ctx.fillStyle = "rgba(56, 232, 171, 0.24)";
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = state.draggingWiper ? "#5ef5c0" : "#24b584";
    ctx.strokeStyle = "#f7da78";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(11, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-11, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Twin Motor Schematic Cards
    drawTabletMotorCard(ctx, PANEL_X + 20, 210, PANEL_W - 40, 120, "MOTOR A", state.va, cp.targetA, cp.totalVoltage, state.motorAState, state.motorsActive, state.time);
    drawTabletMotorCard(ctx, PANEL_X + 20, 346, PANEL_W - 40, 120, "MOTOR B", state.vb, cp.targetB, cp.totalVoltage, state.motorBState, state.motorsActive, state.time);

    // Interactive ACTIVATE MOTORS Button
    const mb = UI_BOUNDS.motorBtn;
    const bothMatch = state.motorAState === "correct" && state.motorBState === "correct";
    ctx.fillStyle = state.motorsActive
      ? "#196f54"
      : bothMatch
      ? "#21a87a"
      : "#1d2c30";
    ctx.strokeStyle = state.motorsActive || bothMatch ? "#38e8ab" : "#b58d2b";
    ctx.lineWidth = 2;
    roundRect(ctx, mb.x, mb.y, mb.w, mb.h, 9);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = state.motorsActive || bothMatch ? "#ffffff" : "#f7da78";
    ctx.font = "bold 13px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(state.motorsActive ? "DEACTIVATE MOTORS [SPACE]" : "ACTIVATE MOTORS [SPACE]", mb.x + mb.w / 2, mb.y + 28);

    // Interactive OBJECT INTERACT Button
    const ib = UI_BOUNDS.interactBtn;
    const nearObj = state.getNearbyInteractable();
    ctx.fillStyle = nearObj ? "#254a6b" : "#141f22";
    ctx.strokeStyle = nearObj ? "#4ea5eb" : "#35494e";
    ctx.lineWidth = 1.5;
    roundRect(ctx, ib.x, ib.y, ib.w, ib.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = nearObj ? "#e6f4ff" : "#7e9599";
    ctx.font = "bold 12px Segoe UI";
    ctx.fillText(nearObj ? `INTERACT: ${nearObj.label} [E]` : "NO NEARBY OBJECT [E]", ib.x + ib.w / 2, ib.y + 23);
  }

  function drawTabletMotorCard(ctx, x, y, w, h, title, volts, target, totalV, mState, active, time) {
    let border = "#2c464a";
    let statusText = "STANDBY";
    let statusColor = "#9eb3ae";

    if (mState === "correct") {
      border = "#38e8ab";
      statusText = active ? "RUNNING SMOOTHLY" : "BALANCED (READY)";
      statusColor = "#38e8ab";
    } else if (mState === "low") {
      border = "#4ea5eb";
      statusText = active ? "LOW VOLTAGE (SLOW)" : "LOW VOLTAGE";
      statusColor = "#6bb9f5";
    } else if (mState === "unstable") {
      border = "#f09c38";
      statusText = active ? "UNSTABLE!" : "HIGH VOLTAGE";
      statusColor = "#f09c38";
    } else if (mState === "overheat") {
      border = "#ff4e42";
      statusText = active ? "OVERHEATING!" : "EXCESS VOLTAGE!";
      statusColor = "#ff685e";
    }

    ctx.fillStyle = "rgba(8, 15, 17, 0.88)";
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    // Mini animated motor dial
    const cx = x + 36;
    const cy = y + 48;
    const rotSpeed = !active ? 0 : mState === "correct" ? 4 : mState === "low" ? 1.2 : mState === "unstable" ? 6.5 : 11;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = border;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(time * rotSpeed);
    ctx.strokeStyle = "#f7da78";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.restore();

    // Text readouts
    ctx.textAlign = "left";
    ctx.fillStyle = "#f7da78";
    ctx.font = "bold 12px Segoe UI";
    ctx.fillText(title, x + 70, y + 25);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 19px Segoe UI";
    ctx.fillText(`${volts.toFixed(1)} V`, x + 70, y + 50);

    ctx.fillStyle = "#9ec0b8";
    ctx.font = "11px Segoe UI";
    ctx.fillText(`Target: ${target.toFixed(1)} V`, x + 150, y + 49);

    // Voltage bar & target marker
    const bx = x + 14;
    const by = y + 80;
    const bw = w - 28;
    const bh = 10;
    ctx.fillStyle = "#0b1416";
    roundRect(ctx, bx, by, bw, bh, 5);
    ctx.fill();

    const fillW = Math.max(0, Math.min(1, volts / totalV)) * bw;
    ctx.fillStyle = statusColor;
    roundRect(ctx, bx, by, fillW, bh, 5);
    ctx.fill();

    // Target line on bar
    const tPos = bx + (target / totalV) * bw;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tPos, by - 3);
    ctx.lineTo(tPos, by + bh + 3);
    ctx.stroke();

    // Status line
    ctx.fillStyle = statusColor;
    ctx.font = "bold 10.5px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(statusText, x + w / 2, y + 109);
  }

  /** Draw sweeping jade-gold level transition intro banner. */
  function drawLevelTransition(ctx, state) {
    const p = Math.min(1, state.transitionTimer / 1.15);
    ctx.save();
    ctx.fillStyle = `rgba(9, 17, 19, ${p * 0.78})`;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.globalAlpha = Math.min(1, p * 1.4);
    ctx.fillStyle = "#38e8ab";
    ctx.font = "bold 14px Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText(`LEVEL ${state.level.id}`, CANVAS_W / 2, CANVAS_H / 2 - 28);

    ctx.fillStyle = "#f7da78";
    ctx.font = "bold 32px Segoe UI";
    ctx.fillText(state.level.name.toUpperCase(), CANVAS_W / 2, CANVAS_H / 2 + 10);

    ctx.fillStyle = "#cfe0dc";
    ctx.font = "14px Segoe UI";
    ctx.fillText(state.level.subtitle, CANVAS_W / 2, CANVAS_H / 2 + 40);
    ctx.restore();
  }

  /** Draw special Canvas Victory Animation after Level 5 completion. */
  function drawVictoryAnimation(ctx, state) {
    const t = state.victoryAnimTimer;
    const cx = state.level.exit.x;
    const cy = state.level.exit.y;

    ctx.save();
    const radius = 30 + t * 240;
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
    grad.addColorStop(0, "rgba(255, 245, 190, 0.85)");
    grad.addColorStop(0.35, "rgba(56, 232, 171, 0.55)");
    grad.addColorStop(0.75, "rgba(212, 175, 55, 0.2)");
    grad.addColorStop(1, "rgba(10, 20, 22, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sacred lotus mandala at center of chamber
    ctx.translate(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
    ctx.rotate(t * 1.2);
    const scale = Math.min(1.4, t * 0.7);
    ctx.scale(scale, scale);
    ctx.strokeStyle = "rgba(247, 218, 120, 0.8)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 90, Math.sin(a) * 90, 48, 16, a, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    render,
    getUIBounds
  };
})();
