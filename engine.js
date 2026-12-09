/**
 * engine.js
 * Pure, environment-agnostic math and geometry helpers for G1368: Jade Potentiometer.
 * Exposes `JadeEngine` globally in browsers and via CommonJS `module.exports` in Node.js.
 */

(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.JadeEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  /** Clamp potentiometer wiper position x to [0, 1]. */
  function clampWiper(x) {
    const num = Number(x);
    if (!Number.isFinite(num)) return 0.5;
    return Math.max(0, Math.min(1, num));
  }

  /**
   * Compute twin-terminal divider voltages:
   *   VA = V * (1 - x)
   *   VB = V * x
   */
  function calculateDividerVoltages(totalVoltage, wiperX) {
    const x = clampWiper(wiperX);
    const v = Math.max(0, Number(totalVoltage) || 0);
    return {
      va: v * (1 - x),
      vb: v * x,
      wiperX: x
    };
  }

  /**
   * Classify a motor's operating state from its voltage, target, and tolerance.
   * Returns: "correct" | "low" | "unstable" | "overheat"
   */
  function classifyMotorVoltage(volts, target, tolerance) {
    const diff = volts - target;
    if (Math.abs(diff) <= tolerance) return "correct";
    if (diff < -tolerance) return "low";
    if (diff > tolerance * 3.0) return "overheat";
    return "unstable";
  }

  /** Return true if a circle intersects an axis-aligned rectangle. */
  function circleIntersectsRect(cx, cy, cr, rx, ry, rw, rh) {
    const nearX = Math.max(rx, Math.min(cx, rx + rw));
    const nearY = Math.max(ry, Math.min(cy, ry + rh));
    const dx = cx - nearX;
    const dy = cy - nearY;
    return dx * dx + dy * dy < cr * cr;
  }

  /** Return true if point (px, py) lies inside or on rectangle `rect` ({x, y, w, h}). */
  function pointInRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  /** Format a non-negative duration in seconds as MM:SS. */
  function formatCountdown(seconds) {
    const clamped = Math.max(0, Number(seconds) || 0);
    const mins = Math.floor(clamped / 60);
    const secs = Math.floor(clamped % 60);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  return {
    clampWiper,
    calculateDividerVoltages,
    classifyMotorVoltage,
    circleIntersectsRect,
    pointInRect,
    formatCountdown
  };
});
