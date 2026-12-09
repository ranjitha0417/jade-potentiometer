/**
 * levels.js
 * Level definitions for all 5 playable levels of G1368: Jade Potentiometer.
 * World coordinate bounds: width = 830, height = 620 (outer wall thickness = 22).
 */

const WORLD_WIDTH = 830;
const WORLD_HEIGHT = 620;

const LEVELS = [
  // =========================================================================
  // LEVEL 1: JADE AWAKENING (Easy - Tutorial, No Hazards)
  // =========================================================================
  {
    id: 1,
    name: "Jade Awakening",
    difficulty: "Easy",
    subtitle: "Peaceful Imperial Terrace Garden",
    objectiveText: "Balance Motor A (7.0V) & Motor B (3.0V), activate motors, and reach the exit.",
    hasShadow: false,
    shadowDelay: 3.0,
    fastShadow: false,
    limitedEnergy: false,
    energyDrainRate: 0,
    timeLimit: 0,
    initialWiper: 0.5,
    playerStart: { x: 92, y: 310 },
    exit: { x: 750, y: 310, r: 24 },
    motorAWorldPos: { x: 330, y: 155 },
    motorBWorldPos: { x: 330, y: 465 },
    checkpoints: [
      {
        id: "cp1",
        label: "Awakening Pedestal",
        x: 245,
        y: 310,
        r: 34,
        totalVoltage: 10,
        targetA: 7,
        targetB: 3,
        tolerance: 0.45,
        requireProximity: false
      }
    ],
    walls: [
      // Outer terrace borders
      { x: 0, y: 0, w: 830, h: 22 },
      { x: 0, y: 598, w: 830, h: 22 },
      { x: 0, y: 0, w: 22, h: 620 },
      { x: 808, y: 0, w: 22, h: 620 },
      // Garden stone dividers leaving center bridge & gate corridor
      { x: 560, y: 22, w: 24, h: 220 },
      { x: 560, y: 378, w: 24, h: 220 }
    ],
    chasms: [
      // Peaceful lotus water channel across the terrace
      { x: 380, y: 22, w: 96, h: 576 }
    ],
    bridges: [
      // Jade bridge activates when both motors run at correct voltage
      { id: "b1", x: 376, y: 266, w: 104, h: 88, poweredBy: "bothMotors" }
    ],
    gates: [
      { id: "g1", x: 560, y: 242, w: 24, h: 136, type: "bothMotors", label: "Jade Gate" }
    ],
    platforms: [],
    switches: [],
    plates: [],
    counterweights: [],
    hazards: [],
    pickups: []
  },

  // =========================================================================
  // LEVEL 2: THE RETURNING SHADOW (Medium - 3s Shadow + Cracking Counterweights)
  // =========================================================================
  {
    id: 2,
    name: "The Returning Shadow",
    difficulty: "Medium",
    subtitle: "Mysterious Terrace Garden",
    objectiveText: "Match 8.0V / 4.0V, evade the 3s Shadow & Counterweights, and escape.",
    hasShadow: true,
    shadowDelay: 3.0,
    fastShadow: false,
    limitedEnergy: false,
    energyDrainRate: 0,
    timeLimit: 0,
    initialWiper: 0.5,
    playerStart: { x: 85, y: 525 },
    exit: { x: 748, y: 105, r: 24 },
    motorAWorldPos: { x: 420, y: 80 },
    motorBWorldPos: { x: 420, y: 540 },
    checkpoints: [
      {
        id: "cp1",
        label: "Terrace Conduit",
        x: 415,
        y: 310,
        r: 34,
        totalVoltage: 12,
        targetA: 8,
        targetB: 4,
        tolerance: 0.45,
        requireProximity: false
      }
    ],
    walls: [
      { x: 0, y: 0, w: 830, h: 22 },
      { x: 0, y: 598, w: 830, h: 22 },
      { x: 0, y: 0, w: 22, h: 620 },
      { x: 808, y: 0, w: 22, h: 620 },
      // Terrace stone pillars creating looping paths to avoid the shadow
      { x: 175, y: 150, w: 34, h: 290 },
      { x: 350, y: 150, w: 34, h: 120 },
      { x: 350, y: 350, w: 34, h: 120 },
      { x: 645, y: 22, w: 24, h: 55 },
      { x: 645, y: 165, w: 24, h: 280 }
    ],
    chasms: [],
    bridges: [],
    gates: [
      { id: "g1", x: 645, y: 77, w: 24, h: 88, type: "bothMotors", label: "Sanctum Seal" }
    ],
    platforms: [],
    switches: [],
    plates: [],
    counterweights: [
      {
        id: "cw1",
        x1: 265,
        y1: 95,
        x2: 265,
        y2: 525,
        w: 52,
        h: 52,
        speed: 135,
        phase: 0
      },
      {
        id: "cw2",
        x1: 520,
        y1: 525,
        x2: 520,
        y2: 95,
        w: 52,
        h: 52,
        speed: 150,
        phase: 0.4
      }
    ],
    hazards: [],
    pickups: []
  },

  // =========================================================================
  // LEVEL 3: TWIN MOTOR TRIAL (Medium - Separate Gates, Moving Platforms, Timed Gate)
  // =========================================================================
  {
    id: 3,
    name: "Twin Motor Trial",
    difficulty: "Medium",
    subtitle: "Ancient Jade-Powered Temple",
    objectiveText: "Power Gate A (10V) & Gate B (5V), trip the timed lever, and cross the chasm.",
    hasShadow: false,
    shadowDelay: 3.0,
    fastShadow: false,
    limitedEnergy: false,
    energyDrainRate: 0,
    timeLimit: 0,
    initialWiper: 0.5,
    playerStart: { x: 86, y: 505 },
    exit: { x: 750, y: 495, r: 24 },
    motorAWorldPos: { x: 260, y: 65 },
    motorBWorldPos: { x: 560, y: 555 },
    checkpoints: [
      {
        id: "cp1",
        label: "Twin Harmonizer",
        x: 165,
        y: 310,
        r: 32,
        totalVoltage: 15,
        targetA: 10,
        targetB: 5,
        tolerance: 0.45,
        requireProximity: false
      }
    ],
    walls: [
      { x: 0, y: 0, w: 830, h: 22 },
      { x: 0, y: 598, w: 830, h: 22 },
      { x: 0, y: 0, w: 22, h: 620 },
      { x: 808, y: 0, w: 22, h: 620 },
      // West wing divider with Gate A
      { x: 255, y: 22, w: 24, h: 72 },
      { x: 255, y: 204, w: 24, h: 170 },
      // East wing divider with Gate B and Timed Gate
      { x: 545, y: 230, w: 24, h: 185 },
      { x: 545, y: 525, w: 24, h: 73 },
      { x: 660, y: 22, w: 24, h: 425 },
      { x: 660, y: 557, w: 24, h: 41 }
    ],
    chasms: [
      // Temple abyss spanning center-right
      { x: 365, y: 22, w: 120, h: 576 }
    ],
    bridges: [],
    gates: [
      // Motor A opens North-West Gate A
      { id: "gA", x: 255, y: 94, w: 24, h: 110, type: "motorA", label: "Gate A" },
      // Motor B opens South-East Gate B
      { id: "gB", x: 545, y: 415, w: 24, h: 110, type: "motorB", label: "Gate B" },
      // Timed gate opened by switch sw1
      { id: "gT", x: 660, y: 447, w: 24, h: 110, type: "timed", switchId: "sw1", label: "Timed Seal" }
    ],
    platforms: [
      // North moving platform (left <-> right across abyss)
      { id: "p1", x1: 345, y1: 145, x2: 465, y2: 145, w: 72, h: 64, speed: 95, phase: 0 },
      // South moving platform
      { id: "p2", x1: 465, y1: 470, x2: 345, y2: 470, w: 72, h: 64, speed: 95, phase: 0.5 }
    ],
    switches: [
      // Across the North platform on the east bank
      { id: "sw1", x: 595, y: 145, r: 18, duration: 13, label: "Temple Lever" }
    ],
    plates: [],
    counterweights: [],
    hazards: [],
    pickups: []
  },

  // =========================================================================
  // LEVEL 4: CRUMBLING IMPERIAL GARDENS (Hard - Timer, Limited Energy, Plates, Switches, 2 CPs)
  // =========================================================================
  {
    id: 4,
    name: "Crumbling Imperial Gardens",
    difficulty: "Hard",
    subtitle: "Collapsing Imperial Terrace",
    objectiveText: "Stabilize both checkpoints, manage energy, and escape before collapse!",
    hasShadow: true,
    shadowDelay: 3.0,
    fastShadow: true,
    limitedEnergy: true,
    energyDrainRate: 2.3,
    timeLimit: 115,
    initialWiper: 0.5,
    playerStart: { x: 78, y: 525 },
    exit: { x: 756, y: 92, r: 24 },
    motorAWorldPos: { x: 110, y: 70 },
    motorBWorldPos: { x: 720, y: 540 },
    checkpoints: [
      {
        id: "cp1",
        label: "West Altar",
        x: 195,
        y: 135,
        r: 34,
        totalVoltage: 10,
        targetA: 2,
        targetB: 8,
        tolerance: 0.45,
        requireProximity: true
      },
      {
        id: "cp2",
        label: "East Altar",
        x: 735,
        y: 300,
        r: 34,
        totalVoltage: 16,
        targetA: 12,
        targetB: 4,
        tolerance: 0.5,
        requireProximity: true
      }
    ],
    walls: [
      { x: 0, y: 0, w: 830, h: 22 },
      { x: 0, y: 598, w: 830, h: 22 },
      { x: 0, y: 0, w: 22, h: 620 },
      { x: 808, y: 0, w: 22, h: 620 },
      // Architectural ruins
      { x: 315, y: 22, w: 24, h: 408 },
      { x: 315, y: 525, w: 24, h: 73 },
      { x: 640, y: 22, w: 24, h: 373 },
      { x: 640, y: 495, w: 24, h: 103 },
      { x: 664, y: 175, w: 38, h: 24 }
    ],
    chasms: [],
    bridges: [],
    gates: [
      // Pressure plate gate in lower west-central corridor
      { id: "gP", x: 315, y: 430, w: 24, h: 95, type: "plate", plateId: "pl1", label: "Stone Ward" },
      // Timed gate opened by switch sw1
      { id: "gT", x: 640, y: 395, w: 24, h: 100, type: "timed", switchId: "sw1", label: "Garden Gate" },
      // Exit gate opens after both checkpoints stabilized
      { id: "gExit", x: 702, y: 175, w: 106, h: 24, type: "checkpoint", label: "Collapse Exit" }
    ],
    platforms: [],
    switches: [
      { id: "sw1", x: 560, y: 520, r: 18, duration: 14, label: "Bronze Switch" }
    ],
    plates: [
      { id: "pl1", x: 165, y: 495, r: 22, latch: true, label: "Pressure Plate" }
    ],
    counterweights: [
      { id: "cw1", x1: 260, y1: 210, x2: 260, y2: 435, w: 46, h: 46, speed: 195, phase: 0 },
      { id: "cw2", x1: 425, y1: 105, x2: 425, y2: 515, w: 46, h: 46, speed: 210, phase: 0.5 },
      { id: "cw3", x1: 585, y1: 120, x2: 585, y2: 395, w: 44, h: 44, speed: 190, phase: 0.25 }
    ],
    hazards: [
      { id: "hz1", x1: 105, y1: 265, x2: 280, y2: 265, r: 15, speed: 155, phase: 0 },
      { id: "hz2", x1: 710, y1: 210, x2: 710, y2: 485, r: 15, speed: 170, phase: 0.5 }
    ],
    pickups: [
      { id: "e1", x: 95, y: 120, r: 13, energy: 28 },
      { id: "e2", x: 495, y: 95, r: 13, energy: 28 },
      { id: "e3", x: 745, y: 525, r: 13, energy: 28 }
    ]
  },

  // =========================================================================
  // LEVEL 5: JADE MASTERY (Final Challenge - All Mechanics + 3 Checkpoints)
  // =========================================================================
  {
    id: 5,
    name: "Jade Mastery",
    difficulty: "Final Challenge",
    subtitle: "Grand Imperial Jade Chamber",
    objectiveText: "Complete all 3 chamber voltage checkpoints and stabilize the Grand Core!",
    hasShadow: true,
    shadowDelay: 3.0,
    fastShadow: false,
    limitedEnergy: true,
    energyDrainRate: 2.1,
    timeLimit: 145,
    initialWiper: 0.5,
    playerStart: { x: 82, y: 525 },
    exit: { x: 752, y: 112, r: 26 },
    motorAWorldPos: { x: 255, y: 65 },
    motorBWorldPos: { x: 565, y: 555 },
    checkpoints: [
      {
        id: "cp1",
        label: "North-West Seal",
        x: 150,
        y: 125,
        r: 33,
        totalVoltage: 12,
        targetA: 9,
        targetB: 3,
        tolerance: 0.45,
        requireProximity: true
      },
      {
        id: "cp2",
        label: "South Chamber Seal",
        x: 455,
        y: 500,
        r: 33,
        totalVoltage: 20,
        targetA: 6,
        targetB: 14,
        tolerance: 0.55,
        requireProximity: true
      },
      {
        id: "cp3",
        label: "East Sanctum Seal",
        x: 615,
        y: 285,
        r: 33,
        totalVoltage: 14,
        targetA: 7,
        targetB: 7,
        tolerance: 0.45,
        requireProximity: true
      }
    ],
    walls: [
      { x: 0, y: 0, w: 830, h: 22 },
      { x: 0, y: 598, w: 830, h: 22 },
      { x: 0, y: 0, w: 22, h: 620 },
      { x: 808, y: 0, w: 22, h: 620 },
      // Chamber structure
      { x: 255, y: 22, w: 24, h: 200 },
      { x: 255, y: 380, w: 24, h: 218 },
      { x: 545, y: 22, w: 24, h: 170 },
      { x: 545, y: 350, w: 24, h: 100 },
      { x: 675, y: 22, w: 24, h: 42 },
      { x: 675, y: 174, w: 24, h: 424 }
    ],
    chasms: [
      // Grand Jade Moat in center
      { x: 350, y: 22, w: 110, h: 375 }
    ],
    bridges: [
      // Jade bridge spans center moat when motors are running balanced
      { id: "b1", x: 346, y: 235, w: 118, h: 82, poweredBy: "bothMotors" }
    ],
    gates: [
      // Timed gate guarding south-east approach
      { id: "gT", x: 545, y: 450, w: 24, h: 148, type: "timed", switchId: "sw1", label: "Chamber Timed Gate" },
      // Final Grand Core gate opens when all 3 checkpoints are stabilized
      { id: "gCore", x: 675, y: 64, w: 24, h: 110, type: "checkpoint", label: "Grand Jade Seal" }
    ],
    platforms: [],
    switches: [
      { id: "sw1", x: 310, y: 525, r: 18, duration: 14, label: "Chamber Lever" }
    ],
    plates: [],
    counterweights: [
      { id: "cw1", x1: 195, y1: 225, x2: 195, y2: 455, w: 46, h: 46, speed: 190, phase: 0 },
      { id: "cw2", x1: 498, y1: 100, x2: 498, y2: 410, w: 46, h: 46, speed: 205, phase: 0.45 },
      { id: "cw3", x1: 615, y1: 110, x2: 615, y2: 430, w: 44, h: 44, speed: 185, phase: 0.8 }
    ],
    hazards: [
      { id: "hz1", x1: 80, y1: 290, x2: 230, y2: 290, r: 15, speed: 150, phase: 0 },
      { id: "hz2", x1: 580, y1: 515, x2: 655, y2: 515, r: 14, speed: 135, phase: 0.3 }
    ],
    pickups: [
      { id: "e1", x: 80, y: 200, r: 13, energy: 28 },
      { id: "e2", x: 315, y: 110, r: 13, energy: 28 },
      { id: "e3", x: 510, y: 540, r: 13, energy: 28 },
      { id: "e4", x: 750, y: 480, r: 13, energy: 28 }
    ]
  }
];

if (typeof module === "object" && module.exports) {
  module.exports = { WORLD_WIDTH, WORLD_HEIGHT, LEVELS };
}
