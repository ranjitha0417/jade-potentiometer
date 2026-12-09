const test = require("node:test");
const assert = require("node:assert/strict");
const JadeEngine = require("../engine.js");
const { WORLD_WIDTH, WORLD_HEIGHT, LEVELS } = require("../levels.js");

test("clampWiper bounds finite values and falls back for non-finite inputs", () => {
  assert.equal(JadeEngine.clampWiper(-0.25), 0);
  assert.equal(JadeEngine.clampWiper(1.5), 1);
  assert.equal(JadeEngine.clampWiper(0.3), 0.3);
  assert.equal(JadeEngine.clampWiper(Number.NaN), 0.5);
});

test("calculateDividerVoltages preserves total voltage across terminals", () => {
  const split = JadeEngine.calculateDividerVoltages(10, 0.3);
  assert.ok(Math.abs(split.va - 7) < 1e-9);
  assert.ok(Math.abs(split.vb - 3) < 1e-9);
  assert.ok(Math.abs(split.va + split.vb - 10) < 1e-9);

  const clamped = JadeEngine.calculateDividerVoltages(12, 2);
  assert.equal(clamped.va, 0);
  assert.equal(clamped.vb, 12);
});

test("classifyMotorVoltage categorizes correct, low, unstable, and overheat", () => {
  assert.equal(JadeEngine.classifyMotorVoltage(7.2, 7.0, 0.45), "correct");
  assert.equal(JadeEngine.classifyMotorVoltage(5.5, 7.0, 0.45), "low");
  assert.equal(JadeEngine.classifyMotorVoltage(8.0, 7.0, 0.45), "unstable");
  assert.equal(JadeEngine.classifyMotorVoltage(9.5, 7.0, 0.45), "overheat");
});

test("geometry helpers detect circle-rect intersection and point containment", () => {
  assert.equal(JadeEngine.circleIntersectsRect(50, 50, 14, 60, 40, 20, 40), true);
  assert.equal(JadeEngine.circleIntersectsRect(20, 50, 14, 60, 40, 20, 40), false);
  assert.equal(JadeEngine.pointInRect(15, 25, { x: 10, y: 20, w: 10, h: 10 }), true);
  assert.equal(JadeEngine.pointInRect(25, 25, { x: 10, y: 20, w: 10, h: 10 }), false);
});

test("formatCountdown formats MM:SS and clamps negatives", () => {
  assert.equal(JadeEngine.formatCountdown(115), "01:55");
  assert.equal(JadeEngine.formatCountdown(5), "00:05");
  assert.equal(JadeEngine.formatCountdown(-12), "00:00");
});

test("all 5 levels have valid checkpoints, bounds, and switch/plate references", () => {
  assert.equal(LEVELS.length, 5);
  const seenIds = new Set();

  for (const lv of LEVELS) {
    assert.ok(!seenIds.has(lv.id), `Duplicate level id ${lv.id}`);
    seenIds.add(lv.id);

    assert.ok(lv.playerStart.x > 22 && lv.playerStart.x < WORLD_WIDTH - 22);
    assert.ok(lv.playerStart.y > 22 && lv.playerStart.y < WORLD_HEIGHT - 22);
    assert.ok(lv.exit.x > 22 && lv.exit.x < WORLD_WIDTH - 22);
    assert.ok(lv.exit.y > 22 && lv.exit.y < WORLD_HEIGHT - 22);
    assert.ok(lv.checkpoints.length >= 1);

    for (const cp of lv.checkpoints) {
      assert.equal(cp.targetA + cp.targetB, cp.totalVoltage, `${lv.name} ${cp.id} target sum`);
      assert.ok(cp.tolerance > 0);
      const solveX = cp.targetB / cp.totalVoltage;
      const voltages = JadeEngine.calculateDividerVoltages(cp.totalVoltage, solveX);
      assert.equal(JadeEngine.classifyMotorVoltage(voltages.va, cp.targetA, cp.tolerance), "correct");
      assert.equal(JadeEngine.classifyMotorVoltage(voltages.vb, cp.targetB, cp.tolerance), "correct");
    }

    const switchIds = new Set(lv.switches.map((s) => s.id));
    const plateIds = new Set(lv.plates.map((p) => p.id));
    for (const gate of lv.gates) {
      if (gate.type === "timed") {
        assert.ok(switchIds.has(gate.switchId), `Missing switch ${gate.switchId} in level ${lv.id}`);
      }
      if (gate.type === "plate") {
        assert.ok(plateIds.has(gate.plateId), `Missing plate ${gate.plateId} in level ${lv.id}`);
      }
    }
  }
});
