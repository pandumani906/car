# EXTREME RACING 3D

A high-speed, 3D highway car racing game built with **HTML5, CSS3, JavaScript (ES Modules), and Three.js**.

## Project Structure

```text
game pro/
├── index.html          # Main entry HTML, Three.js importmap, Menus, HUD, Touch Controls
├── css/
│   └── styles.css      # Responsive glassmorphic racing UI & mobile touch layout
├── js/
│   ├── main.js         # Application bootstrap
│   ├── config.js       # Car specs, metallic paint palette, highway & difficulty tiers
│   ├── audio.js        # Procedural Web Audio API sound engine (RPM, nitro, drift, impacts)
│   ├── textures.js     # Procedural PBR asphalt, carbon-fiber, skyline & PMREM env textures
│   ├── carBuilder.js   # Sculpted 3D sports cars & AI traffic vehicles
│   ├── environment.js  # Infinite 4-lane highway, guardrails, mountains, trees, city & showroom
│   ├── particles.js    # Pooled 3D particle system (nitro flames, tire smoke, sparks, coin bursts)
│   ├── traffic.js      # Smart AI traffic spawner, lane-changing, coins, near-miss & collisions
│   ├── game.js         # Core Three.js render loop, vehicle physics & dynamic chase camera
│   └── ui.js           # Dashboard telemetry, car selection garage, pause/game-over & touch input
└── README.md
```

## Controls

| Action | Keyboard | Mouse (Move / L-R Click Mode) | Mobile / Touch |
| :--- | :--- | :--- | :--- |
| Accelerate | `W` or `Arrow Up` | Left Click (Move mode) / Auto (L-R Click mode) | `GAS` button |
| Brake | `S` or `Arrow Down` | Right Click (Move mode) | `BRAKE` button |
| Steer Left / Right | `A` / `D` or `←` / `→` | Move Mouse L/R (Move mode) or Left/Right Click (L-R Click mode) | `◀` / `▶` buttons |
| Nitro Boost | `Space` | Middle Click or Left+Right Click | `⚡ NITRO` button |
| Pause / Resume | `P` | — | `❚❚` HUD button |

*(Click the `🖱️` HUD button to cycle mouse modes: **Move L/R to Steer**, **Left/Right Click to Steer**, or **Off**. Desktop users can also toggle on-screen touch controls using the `🎮` HUD button.)*

## How to Run Locally

Because the project uses native JavaScript ES Modules (`type="module"`), serve the folder over a local HTTP server:

### Option 1: Using Python
```bash
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

### Option 2: Using Node.js
```bash
npx --yes serve -l 8080 .
```
Then open `http://localhost:8080` in your browser.
