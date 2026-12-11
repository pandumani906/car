/**
 * EXTREME RACING 3D - UI Controller, Dashboard Telemetry & Mobile Touch Controls
 */
import { CARS, PAINT_PALETTE, STORAGE_KEYS } from './config.js';

export class UIController {
  constructor(audio) {
    this.audio = audio;
    this.game = null;

    this.totalCoins = Number(localStorage.getItem(STORAGE_KEYS.coins) || 0);
    this.bestScore = Number(localStorage.getItem(STORAGE_KEYS.bestScore) || 0);
    this.savedCarId = localStorage.getItem(STORAGE_KEYS.selectedCar) || CARS[0].id;
    this.savedPaintHex = Number(localStorage.getItem(STORAGE_KEYS.selectedPaint) || CARS[0].defaultPaint);
    this.muted = localStorage.getItem(STORAGE_KEYS.muted) === 'true';
    this.audio.setMuted(this.muted);

    this.forceTouchControls =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;

    this._cacheElements();
    this._buildPaintSwatches();
    this._bindButtons();
    this._bindTouchControls();
    this._syncSoundIcons();
  }

  attachGame(game) {
    this.game = game;
    const idx = Math.max(0, CARS.findIndex((c) => c.id === this.savedCarId));
    this.game.selectCar(idx, this.savedPaintHex);
    this._updateMenuAndGarageUI();
  }

  _cacheElements() {
    this.screens = {
      menu: document.getElementById('main-menu'),
      garage: document.getElementById('garage-screen'),
      hud: document.getElementById('racing-hud'),
      pause: document.getElementById('pause-screen'),
      gameover: document.getElementById('gameover-screen'),
    };

    // Menu
    this.elMenuCoins = document.getElementById('menu-coins');
    this.elMenuBest = document.getElementById('menu-best-score');
    this.elMenuCar = document.getElementById('menu-active-car');

    // Garage
    this.elGarageCoins = document.getElementById('garage-coins');
    this.elGarageClass = document.getElementById('garage-car-class');
    this.elGarageName = document.getElementById('garage-car-name');
    this.elGarageDesc = document.getElementById('garage-car-desc');
    this.elPaintRow = document.getElementById('paint-swatches');
    this.elStatSpeed = document.getElementById('stat-speed');
    this.elStatSpeedVal = document.getElementById('stat-speed-val');
    this.elStatAccel = document.getElementById('stat-accel');
    this.elStatAccelVal = document.getElementById('stat-accel-val');
    this.elStatHandling = document.getElementById('stat-handling');
    this.elStatHandlingVal = document.getElementById('stat-handling-val');
    this.elStatNitro = document.getElementById('stat-nitro');
    this.elStatNitroVal = document.getElementById('stat-nitro-val');

    // HUD
    this.elHudScore = document.getElementById('hud-score');
    this.elHudDist = document.getElementById('hud-distance');
    this.elHudCoins = document.getElementById('hud-coins');
    this.elHudIntegrity = document.getElementById('hud-integrity-fill');
    this.elHudTier = document.getElementById('hud-difficulty-badge');
    this.elHudSpeed = document.getElementById('hud-speed');
    this.elHudGear = document.getElementById('hud-gear');
    this.elSpeedoArc = document.getElementById('speedo-arc');
    this.elSpeedoNeedle = document.getElementById('speedo-needle');
    this.elNitroFill = document.getElementById('hud-nitro-fill');
    this.elNitroPct = document.getElementById('hud-nitro-pct');
    this.elCalloutFeed = document.getElementById('hud-callout-feed');
    this.elNitroVignette = document.getElementById('nitro-vignette');
    this.elDamageVignette = document.getElementById('damage-vignette');
    this.elMobileControls = document.getElementById('mobile-controls');
    this.elMouseBtn = document.getElementById('btn-hud-mouse');
    this.elMouseIndicator = document.getElementById('mouse-steer-indicator');
    this.elMouseLabel = document.getElementById('mouse-steer-label');
    this.elMouseDot = document.getElementById('mouse-steer-dot');

    // Pause & Game Over
    this.elPauseScore = document.getElementById('pause-score');
    this.elPauseDist = document.getElementById('pause-distance');
    this.elGoScore = document.getElementById('go-score');
    this.elGoBest = document.getElementById('go-best');
    this.elGoDist = document.getElementById('go-distance');
    this.elGoTopSpeed = document.getElementById('go-topspeed');
    this.elGoCoins = document.getElementById('go-coins');
    this.elGoNearMiss = document.getElementById('go-nearmiss');
  }

  _buildPaintSwatches() {
    this.elPaintRow.innerHTML = '';
    for (const p of PAINT_PALETTE) {
      const btn = document.createElement('button');
      btn.className = 'swatch-btn';
      btn.style.background = p.css;
      btn.title = p.name;
      btn.setAttribute('aria-label', p.name);
      btn.dataset.hex = String(p.hex);
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.savedPaintHex = p.hex;
        localStorage.setItem(STORAGE_KEYS.selectedPaint, String(p.hex));
        this.game?.setPaint(p.hex);
        this._highlightActiveSwatch();
      });
      this.elPaintRow.appendChild(btn);
    }
  }

  _highlightActiveSwatch() {
    const hex = this.game ? this.game.selectedPaintHex : this.savedPaintHex;
    for (const btn of this.elPaintRow.children) {
      btn.classList.toggle('active', Number(btn.dataset.hex) === hex);
    }
  }

  _bindButtons() {
    // Main Menu
    document.getElementById('btn-start-game').addEventListener('click', () => {
      this.audio.playClick();
      this.startRace();
    });
    document.getElementById('btn-open-garage').addEventListener('click', () => {
      this.audio.playClick();
      this.showGarage();
    });
    document.getElementById('btn-sound-menu').addEventListener('click', () => this._toggleSound());

    // Garage
    document.getElementById('btn-garage-back').addEventListener('click', () => {
      this.audio.playClick();
      this.showMenu();
    });
    document.getElementById('btn-prev-car').addEventListener('click', () => {
      this.audio.playClick();
      this._cycleCar(-1);
    });
    document.getElementById('btn-next-car').addEventListener('click', () => {
      this.audio.playClick();
      this._cycleCar(1);
    });
    document.getElementById('btn-select-car').addEventListener('click', () => {
      this.audio.playClick();
      this.startRace();
    });

    // HUD Buttons
    document.getElementById('btn-hud-pause').addEventListener('click', () => {
      this.audio.playClick();
      this.game?.togglePause();
    });
    document.getElementById('btn-hud-restart').addEventListener('click', () => {
      this.audio.playClick();
      this.startRace();
    });
    document.getElementById('btn-hud-sound').addEventListener('click', () => this._toggleSound());
    document.getElementById('btn-hud-touch-toggle').addEventListener('click', () => {
      this.audio.playClick();
      this.forceTouchControls = !this.forceTouchControls;
      this.elMobileControls.classList.toggle('visible', this.forceTouchControls);
    });
    this.elMouseBtn.addEventListener('click', () => {
      this.audio.playClick();
      const mode = this.game?.cycleMouseMode() || 'move';
      this.elMouseBtn.classList.toggle('active', mode !== 'off');
      const labels = {
        move: 'MOUSE: MOVE L/R TO STEER',
        buttons: 'MOUSE: L-CLICK LEFT / R-CLICK RIGHT',
        off: 'MOUSE STEER: OFF',
      };
      this.showCallout(labels[mode], 'cyan');
    });

    // Pause Modal
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.audio.playClick();
      this.game?.togglePause();
    });
    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      this.audio.playClick();
      this.startRace();
    });
    document.getElementById('btn-pause-garage').addEventListener('click', () => {
      this.audio.playClick();
      this.showGarage();
    });
    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      this.audio.playClick();
      this.showMenu();
    });

    // Game Over Modal
    document.getElementById('btn-go-restart').addEventListener('click', () => {
      this.audio.playClick();
      this.startRace();
    });
    document.getElementById('btn-go-garage').addEventListener('click', () => {
      this.audio.playClick();
      this.showGarage();
    });
    document.getElementById('btn-go-menu').addEventListener('click', () => {
      this.audio.playClick();
      this.showMenu();
    });
  }

  _bindTouchControls() {
    const bindHold = (id, inputKey) => {
      const el = document.getElementById(id);
      const setPressed = (val, e) => {
        if (e) e.preventDefault();
        if (this.game) this.game.input[inputKey] = val;
        el.classList.toggle('pressed', val);
      };
      el.addEventListener('pointerdown', (e) => setPressed(true, e));
      el.addEventListener('pointerup', (e) => setPressed(false, e));
      el.addEventListener('pointercancel', (e) => setPressed(false, e));
      el.addEventListener('pointerleave', (e) => setPressed(false, e));
    };

    bindHold('touch-left', 'left');
    bindHold('touch-right', 'right');
    bindHold('touch-gas', 'accel');
    bindHold('touch-brake', 'brake');
    bindHold('touch-nitro', 'nitro');
  }

  _toggleSound() {
    this.muted = !this.muted;
    localStorage.setItem(STORAGE_KEYS.muted, String(this.muted));
    this.audio.setMuted(this.muted);
    this._syncSoundIcons();
    if (!this.muted) this.audio.playClick();
  }

  _syncSoundIcons() {
    const icon = this.muted ? '🔇' : '🔊';
    document.querySelector('#btn-sound-menu .sound-state-icon').textContent = icon;
    document.getElementById('btn-hud-sound').textContent = icon;
  }

  _cycleCar(delta) {
    if (!this.game) return;
    const nextIdx = (this.game.selectedCarIdx + delta + CARS.length) % CARS.length;
    const car = CARS[nextIdx];
    this.savedCarId = car.id;
    this.savedPaintHex = car.defaultPaint;
    localStorage.setItem(STORAGE_KEYS.selectedCar, car.id);
    localStorage.setItem(STORAGE_KEYS.selectedPaint, String(car.defaultPaint));
    this.game.selectCar(nextIdx, car.defaultPaint);
    this._updateMenuAndGarageUI();
  }

  _updateMenuAndGarageUI() {
    const idx = this.game ? this.game.selectedCarIdx : 0;
    const car = CARS[idx];

    this.elMenuCoins.textContent = this.totalCoins.toLocaleString();
    this.elMenuBest.textContent = this.bestScore.toLocaleString();
    this.elMenuCar.textContent = car.name;

    this.elGarageCoins.textContent = this.totalCoins.toLocaleString();
    this.elGarageClass.textContent = car.carClass;
    this.elGarageName.textContent = car.name;
    this.elGarageDesc.textContent = car.description;

    this.elStatSpeed.style.width = `${Math.min(100, (car.stats.topSpeed / 400) * 100)}%`;
    this.elStatSpeedVal.textContent = `${car.stats.topSpeed}`;
    this.elStatAccel.style.width = `${car.stats.accel}%`;
    this.elStatAccelVal.textContent = `${car.stats.accel}`;
    this.elStatHandling.style.width = `${car.stats.handling}%`;
    this.elStatHandlingVal.textContent = `${car.stats.handling}`;
    this.elStatNitro.style.width = `${car.stats.nitro}%`;
    this.elStatNitroVal.textContent = `${car.stats.nitro}`;

    this._highlightActiveSwatch();
  }

  _setActiveScreen(activeKey) {
    for (const [key, el] of Object.entries(this.screens)) {
      el.classList.toggle('active', key === activeKey);
    }
  }

  showMenu() {
    this.elNitroVignette.classList.remove('active');
    this.game?.setMode('menu');
    this._updateMenuAndGarageUI();
    this._setActiveScreen('menu');
  }

  showGarage() {
    this.elNitroVignette.classList.remove('active');
    this.game?.setMode('garage');
    this._updateMenuAndGarageUI();
    this._setActiveScreen('garage');
  }

  startRace() {
    this.elCalloutFeed.innerHTML = '';
    this.elNitroVignette.classList.remove('active');
    this.elMobileControls.classList.toggle('visible', this.forceTouchControls);
    this._setActiveScreen('hud');
    this.game?.startNewRace();
  }

  onTierChange(label) {
    this.elHudTier.textContent = label;
  }

  showCallout(text, variant = 'cyan') {
    const pill = document.createElement('div');
    pill.className = `callout-pill ${variant}`;
    pill.textContent = text;
    this.elCalloutFeed.appendChild(pill);
    setTimeout(() => pill.remove(), 1380);
  }

  flashDamage() {
    this.elDamageVignette.classList.add('active');
    setTimeout(() => this.elDamageVignette.classList.remove('active'), 220);
  }

  onPauseState(isPaused, player) {
    if (isPaused) {
      this.elPauseScore.textContent = Math.floor(player.score).toLocaleString();
      this.elPauseDist.textContent = `${(player.distanceM / 1000).toFixed(2)} KM`;
      this.screens.pause.classList.add('active');
    } else {
      this.screens.pause.classList.remove('active');
    }
  }

  onGameOver(player) {
    this.elNitroVignette.classList.remove('active');
    const finalScore = Math.floor(player.score);
    if (finalScore > this.bestScore) {
      this.bestScore = finalScore;
      localStorage.setItem(STORAGE_KEYS.bestScore, String(this.bestScore));
    }
    this.totalCoins += player.runCoins;
    localStorage.setItem(STORAGE_KEYS.coins, String(this.totalCoins));

    this.elGoScore.textContent = finalScore.toLocaleString();
    this.elGoBest.textContent = this.bestScore.toLocaleString();
    this.elGoDist.textContent = `${(player.distanceM / 1000).toFixed(2)} KM`;
    this.elGoTopSpeed.textContent = `${Math.round(player.topSpeedKmh)} KM/H`;
    this.elGoCoins.textContent = `+${player.runCoins}`;
    this.elGoNearMiss.textContent = String(player.nearMisses);

    this.screens.gameover.classList.add('active');
  }

  updateHud({ speedKmh, maxSpeedKmh, nitro, nitroActive, distanceM, score, coins, integrityPct, steerInput = 0, mouseMode = 'move', mouseActive = false }) {
    const speedInt = Math.round(speedKmh);
    this.elHudSpeed.textContent = String(speedInt);

    // Gear calculation (1-6)
    const ratio = Math.max(0, Math.min(1, speedKmh / maxSpeedKmh));
    const gear = Math.min(6, Math.max(1, Math.ceil(ratio * 6)));
    this.elHudGear.textContent = nitroActive ? `NITRO · G${gear}` : `GEAR ${gear}`;

    // Speedometer SVG arc & needle (-125 deg to +125 deg)
    const arcTotal = 376;
    this.elSpeedoArc.style.strokeDashoffset = String(arcTotal * (1 - ratio));
    const deg = -125 + ratio * 250;
    this.elSpeedoNeedle.setAttribute('transform', `rotate(${deg.toFixed(1)} 110 95)`);

    // Nitro bar & screen vignette
    const nitroPct = Math.round(nitro);
    this.elNitroFill.style.width = `${nitroPct}%`;
    this.elNitroPct.textContent = `${nitroPct}%`;
    this.elNitroVignette.classList.toggle('active', nitroActive);

    // Telemetry counters
    this.elHudScore.textContent = score.toLocaleString();
    this.elHudDist.innerHTML = `${(distanceM / 1000).toFixed(2)} <small>KM</small>`;
    this.elHudCoins.textContent = String(coins);

    // Integrity bar color
    const clampedInt = Math.max(0, Math.min(100, integrityPct));
    this.elHudIntegrity.style.width = `${clampedInt}%`;
    if (clampedInt < 32) {
      this.elHudIntegrity.style.background = 'linear-gradient(90deg, #ff1744, #ff5252)';
    } else if (clampedInt < 65) {
      this.elHudIntegrity.style.background = 'linear-gradient(90deg, #ff9100, #ffd600)';
    } else {
      this.elHudIntegrity.style.background = 'linear-gradient(90deg, #00e676, #00e5ff)';
    }

    // Mouse Steering Indicator
    const showMouseBar = mouseMode !== 'off' && !this.forceTouchControls;
    this.elMouseIndicator.classList.toggle('visible', showMouseBar);
    if (showMouseBar) {
      this.elMouseLabel.textContent =
        mouseMode === 'buttons' ? 'MOUSE L/R CLICK STEER' : 'MOUSE MOVE L/R STEER';
      const dotPct = 50 + Math.max(-1, Math.min(1, steerInput)) * 46;
      this.elMouseDot.style.left = `${dotPct}%`;
      this.elMouseIndicator.style.opacity = mouseActive ? '1' : '0.68';
    }
  }
}
