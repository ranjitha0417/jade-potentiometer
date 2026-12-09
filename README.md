# G1368: Jade Potentiometer

A complete 2D browser-based Resource Management puzzle-action game built with **HTML5**, **CSS3**, **JavaScript**, **HTML5 Canvas**, and the **Web Audio API**.

## Project Structure

```text
G1368-Jade-Potentiometer/
├── index.html          # Main page, HUD bar, Canvas stage, and UI overlays
├── style.css           # Imperial jade, gold, dark stone, and responsive styling
├── engine.js           # Pure voltage-divider math, motor state, and geometry helpers
├── audio.js            # Synthesized Web Audio API sound effects (zero external assets)
├── levels.js           # Definitions for all 5 progressive levels
├── renderer.js         # 2D Canvas rendering for terrace world, motors, shadow & Jade Tablet
├── game.js             # Core engine, physics, shadow recorder, input & state machine
├── tests/
│   └── engine.test.js  # Node.js unit tests for math helpers & level integrity
├── package.json        # Test script configuration (`npm test`)
└── README.md           # Project documentation
```

## How to Run

1. **Direct Browser Open:** Double-click `index.html` to launch directly in any modern browser (Chrome, Edge, Firefox).
2. **Local Server (Optional):**
   ```bash
   python -m http.server 8080
   ```
   Then open `http://localhost:8080`.
3. **Run Unit Tests (Node.js):**
   ```bash
   npm test
   ```

## Core Mechanics

- **Voltage Divider Formula:**
  - `VA = V * (1 - x)`
  - `VB = V * x`
  - Where `V` is the constant total voltage and `x` is the wiper position from `0.00` to `1.00`.
- **Motor Visual & Physical States:**
  - **Correct Voltage:** Smooth rotation, powers bridges, gates, and checkpoints.
  - **Low Voltage:** Sluggish rotation, insufficient output.
  - **Incorrect Voltage:** Unstable jitter & sparks; drains Chamber Stability.
  - **Excess Voltage:** Overheating warning; rapidly drains Stability and Energy.

## Controls

| Input | Action |
| :--- | :--- |
| **W / A / S / D** | Move Imperial Engineer (Arrow keys optional in Settings) |
| **Mouse/Touch Drag, Wheel, or ← →** | Slide Potentiometer Wiper (`Q` / `C` also supported; hold `Shift` to fine-tune) |
| **Space** or **Seal Button** | Activate / Deactivate Twin Motors |
| **E** or **Click Switch** | Interact with Temple Levers / Switches |
| **P** / **Esc** | Pause / Resume |
| **R** | Restart Current Level |
| **1–5 / Enter** | Quick-launch unlocked levels in Level Select / advance or retry screens |

## Five Playable Levels

1. **Level 1 — Jade Awakening (Easy):** Interactive tutorial introducing voltage division (`10V -> 7V / 3V`), twin motors, and the Jade Bridge.
2. **Level 2 — The Returning Shadow (Medium):** Introduces the 3-second trailing shadow that replays your path and cracking stone counterweights.
3. **Level 3 — Twin Motor Trial (Medium):** Separate Motor A and Motor B gates, moving jade platforms across an abyss, and a timed temple switch.
4. **Level 4 — Crumbling Imperial Gardens (Hard):** Countdown collapse timer, limited energy with crystal pickups, pressure plates, mechanical switches, faster counterweights, and 2 checkpoints.
5. **Level 5 — Jade Mastery (Final Challenge):** Grand chamber combining every mechanic across 3 sequential voltage checkpoints and a special victory celebration.
