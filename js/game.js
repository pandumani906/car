/**
 * EXTREME RACING 3D - Core Three.js Engine, Physics, Camera Rig & Game Loop
 */
import * as THREE from 'three';
import { CARS, DIFFICULTY_TIERS, ROAD_CONFIG } from './config.js';
import { createCarbonTexture, createShowroomEnvMap } from './textures.js';
import { buildSportsCar } from './carBuilder.js';
import { HighwayEnvironment } from './environment.js';
import { TrafficManager } from './traffic.js';
import { ParticleSystem } from './particles.js';

export class ExtremeRacingGame {
  constructor(canvas, audio, uiCallbacks) {
    this.canvas = canvas;
    this.audio = audio;
    this.ui = uiCallbacks;

    this.mode = 'menu'; // 'menu' | 'garage' | 'playing' | 'paused' | 'gameover'
    this.selectedCarIdx = 0;
    this.selectedPaintHex = CARS[0].defaultPaint;

    this.input = {
      accel: false,
      brake: false,
      left: false,
      right: false,
      nitro: false,
    };

    this.mouseMode = 'move'; // 'move' | 'buttons' | 'off'
    this.mouseInput = {
      steer: 0,
      active: false,
      leftBtn: false,
      rightBtn: false,
      middleBtn: false,
    };

    // Player physics & race telemetry
    this.player = {
      x: ROAD_CONFIG.laneCenters[1],
      z: 0,
      vx: 0,
      speedMs: 0,
      headingYaw: 0,
      nitro: 100,
      integrity: 100,
      maxIntegrity: 100,
      invulnTimer: 0,
      distanceM: 0,
      score: 0,
      runCoins: 0,
      nearMisses: 0,
      topSpeedKmh: 0,
    };

    this.cameraShake = 0;
    this.showroomYaw = 0.55;
    this.isDraggingGarage = false;
    this.lastDragX = 0;
    this.currentTierIdx = 0;

    this._initRendererAndScene();
    this._initLighting();

    this.carbonTex = createCarbonTexture();
    this.environment = new HighwayEnvironment(this.scene, this.maxAnisotropy);
    this.traffic = new TrafficManager(this.scene);
    this.particles = new ParticleSystem(this.scene);

    this.carMesh = null;
    this.spawnPlayerCar();

    this._bindEvents();
    this.setMode('menu');

    this.clock = new THREE.Clock();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x101c33);
    this.scene.fog = new THREE.FogExp2(0x1c2c4a, 0.0034);
    this.scene.environment = createShowroomEnvMap(this.renderer);

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.2,
      700
    );
  }

  _initLighting() {
    const hemi = new THREE.HemisphereLight(0x8ec5ff, 0x1a1e2e, 0.95);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xffdfb8, 2.35);
    this.sunLight.position.set(22, 34, -20);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 120;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Cool blue fill light for dramatic car contours
    const rimLight = new THREE.DirectionalLight(0x40a8ff, 0.85);
    rimLight.position.set(-18, 12, 18);
    this.scene.add(rimLight);
  }

  spawnPlayerCar() {
    if (this.carMesh) {
      this.scene.remove(this.carMesh.root);
    }
    const spec = CARS[this.selectedCarIdx];
    this.carMesh = buildSportsCar(spec, this.selectedPaintHex, this.carbonTex);
    this.scene.add(this.carMesh.root);
  }

  selectCar(index, paintHex = null) {
    this.selectedCarIdx = ((index % CARS.length) + CARS.length) % CARS.length;
    if (paintHex !== null) {
      this.selectedPaintHex = paintHex;
    } else {
      this.selectedPaintHex = CARS[this.selectedCarIdx].defaultPaint;
    }
    this.spawnPlayerCar();
  }

  setPaint(paintHex) {
    this.selectedPaintHex = paintHex;
    if (this.carMesh) {
      this.carMesh.setPaint(paintHex);
    }
  }

  setMode(newMode) {
    this.mode = newMode;
    this.environment.setMode(newMode);

    if (newMode === 'menu' || newMode === 'garage') {
      this.audio.stopEngine();
      this.traffic.reset();
      this.particles.clear();
      this.carMesh.root.position.set(0, 0.22, 0);
      this.carMesh.root.rotation.set(0, this.showroomYaw, 0);
      this.carMesh.updateVisuals({
        speedMs: 0,
        steerInput: 0,
        braking: false,
        nitroActive: false,
        pitch: 0,
        roll: 0,
        dt: 0.016,
        time: 0,
      });
      this.scene.fog.density = newMode === 'menu' || newMode === 'garage' ? 0.012 : 0.0034;
    } else if (newMode === 'playing') {
      this.scene.fog.density = 0.0034;
      this.audio.startEngine();
    } else if (newMode === 'paused' || newMode === 'gameover') {
      this.audio.updateTelemetry(0, false, 0, true);
    }
  }

  startNewRace() {
    const spec = CARS[this.selectedCarIdx];
    this.player.x = ROAD_CONFIG.laneCenters[1];
    this.player.z = 0;
    this.player.vx = 0;
    this.player.speedMs = 24; // Rolling flying start (~86 KM/H)
    this.player.headingYaw = 0;
    this.player.nitro = 100;
    this.player.maxIntegrity = spec.physics.durability;
    this.player.integrity = spec.physics.durability;
    this.player.invulnTimer = 0;
    this.player.distanceM = 0;
    this.player.score = 0;
    this.player.runCoins = 0;
    this.player.nearMisses = 0;
    this.player.topSpeedKmh = 86;

    this.currentTierIdx = 0;
    this.cameraShake = 0;

    this.carMesh.root.position.set(this.player.x, 0, this.player.z);
    this.carMesh.root.rotation.set(0, 0, 0);

    this.particles.clear();
    this.traffic.reset();
    this.traffic.seedInitial(this.player.z);

    // Position highway segments cleanly around Z=0
    for (let i = 0; i < this.environment.segments.length; i++) {
      this.environment.segments[i].position.z =
        -i * ROAD_CONFIG.segmentLength + ROAD_CONFIG.segmentLength;
    }

    // Snap camera behind car
    this.camera.position.set(this.player.x * 0.6, 3.3, 7.6);
    this.camera.lookAt(this.player.x * 0.5, 1.0, -20);

    this.setMode('playing');
    this.mouseInput.leftBtn = false;
    this.mouseInput.rightBtn = false;
    this.mouseInput.middleBtn = false;
    this.ui.onTierChange(DIFFICULTY_TIERS[0].label);
  }

  cycleMouseMode() {
    const order = ['move', 'buttons', 'off'];
    const nextIdx = (order.indexOf(this.mouseMode) + 1) % order.length;
    this.mouseMode = order[nextIdx];
    this.mouseInput.active = false;
    this.mouseInput.leftBtn = false;
    this.mouseInput.rightBtn = false;
    this.mouseInput.middleBtn = false;
    return this.mouseMode;
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.setMode('paused');
      this.ui.onPauseState(true, this.player);
    } else if (this.mode === 'paused') {
      this.setMode('playing');
      this.ui.onPauseState(false, this.player);
    }
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Garage drag rotation + In-game OS Mouse controls (move L/R & L/R clicks)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.mode === 'garage' || this.mode === 'menu') {
        this.isDraggingGarage = true;
        this.lastDragX = e.clientX;
      } else if (this.mode === 'playing' && e.pointerType === 'mouse' && this.mouseMode !== 'off') {
        if (e.button === 0) this.mouseInput.leftBtn = true;
        if (e.button === 1) {
          e.preventDefault();
          this.mouseInput.middleBtn = true;
        }
        if (e.button === 2) this.mouseInput.rightBtn = true;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.isDraggingGarage && (this.mode === 'garage' || this.mode === 'menu')) {
        const dx = e.clientX - this.lastDragX;
        this.lastDragX = e.clientX;
        this.showroomYaw += dx * 0.01;
      } else if (this.mode === 'playing' && e.pointerType === 'mouse' && this.mouseMode === 'move') {
        const nx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2));
        const deadzone = 0.07;
        let steer = 0;
        if (Math.abs(nx) > deadzone) {
          steer = (Math.sign(nx) * (Math.abs(nx) - deadzone)) / (1 - deadzone);
        }
        this.mouseInput.steer = Math.max(-1, Math.min(1, steer));
        this.mouseInput.active = true;
      }
    });

    window.addEventListener('pointerup', (e) => {
      this.isDraggingGarage = false;
      if (e.pointerType === 'mouse') {
        if (e.button === 0) this.mouseInput.leftBtn = false;
        if (e.button === 1) this.mouseInput.middleBtn = false;
        if (e.button === 2) this.mouseInput.rightBtn = false;
      }
    });

    window.addEventListener('blur', () => {
      this.mouseInput.leftBtn = false;
      this.mouseInput.rightBtn = false;
      this.mouseInput.middleBtn = false;
      this.mouseInput.active = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      if (this.mode === 'playing' && this.mouseMode !== 'off') {
        e.preventDefault();
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        if (this.mode === 'playing') e.preventDefault();
      }
      if (code === 'KeyW' || code === 'ArrowUp') this.input.accel = true;
      if (code === 'KeyS' || code === 'ArrowDown') this.input.brake = true;
      if (code === 'KeyA' || code === 'ArrowLeft') {
        this.input.left = true;
        this.mouseInput.active = false;
      }
      if (code === 'KeyD' || code === 'ArrowRight') {
        this.input.right = true;
        this.mouseInput.active = false;
      }
      if (code === 'Space') this.input.nitro = true;
      if (code === 'KeyP' && !e.repeat) {
        if (this.mode === 'playing' || this.mode === 'paused') {
          this.togglePause();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') this.input.accel = false;
      if (code === 'KeyS' || code === 'ArrowDown') this.input.brake = false;
      if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = false;
      if (code === 'KeyD' || code === 'ArrowRight') this.input.right = false;
      if (code === 'Space') this.input.nitro = false;
    });
  }

  _getCurrentTier() {
    let idx = 0;
    for (let i = DIFFICULTY_TIERS.length - 1; i >= 0; i--) {
      if (this.player.distanceM >= DIFFICULTY_TIERS[i].minDistM) {
        idx = i;
        break;
      }
    }
    if (idx !== this.currentTierIdx) {
      this.currentTierIdx = idx;
      this.ui.onTierChange(DIFFICULTY_TIERS[idx].label);
      this.ui.showCallout(DIFFICULTY_TIERS[idx].label, 'cyan');
    }
    return DIFFICULTY_TIERS[idx];
  }

  _handleCollision(info) {
    this.particles.emitSparks(info.impactX, 0.7, info.impactZ, info.isSideSwipe ? 18 : 34);
    this.audio.playCollision(info.isSideSwipe ? 0.65 : 1.15);

    this.cameraShake = info.isSideSwipe ? 0.35 : 0.75;
    this.player.invulnTimer = 0.75;

    // Lateral impulse & speed loss
    this.player.vx += info.pushDir * (info.isSideSwipe ? 9.5 : 6.0);
    this.player.speedMs *= info.isSideSwipe ? 0.74 : 0.45;
    this.player.speedMs = Math.max(12, this.player.speedMs);

    // Damage calculation
    const damage = info.isSideSwipe
      ? 22
      : Math.min(58, 32 + info.relSpeedMs * 0.45);
    this.player.integrity = Math.max(0, this.player.integrity - damage);

    this.ui.flashDamage();
    this.ui.showCallout(info.isSideSwipe ? 'SIDE SCRAPE!' : 'HEAVY IMPACT!', 'danger');

    if (this.player.integrity <= 0) {
      this.setMode('gameover');
      this.audio.stopEngine();
      this.ui.onGameOver(this.player);
    }
  }

  _updatePlaying(dt, elapsed) {
    const spec = CARS[this.selectedCarIdx];
    const phys = spec.physics;
    const tier = this._getCurrentTier();

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer -= dt;
    }

    // Combine Keyboard, Touch & OS Mouse Controls
    const keySteer = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    let steerInput = keySteer;
    let accelInput = this.input.accel;
    let brakeInput = this.input.brake;
    let nitroInput = this.input.nitro;

    if (this.mouseMode === 'move') {
      if (keySteer === 0 && this.mouseInput.active) {
        steerInput = this.mouseInput.steer;
      }
      accelInput = accelInput || this.mouseInput.leftBtn;
      brakeInput = brakeInput || this.mouseInput.rightBtn;
      nitroInput = nitroInput || this.mouseInput.middleBtn || (this.mouseInput.leftBtn && this.mouseInput.rightBtn);
    } else if (this.mouseMode === 'buttons') {
      const btnSteer = (this.mouseInput.rightBtn ? 1 : 0) - (this.mouseInput.leftBtn ? 1 : 0);
      if (keySteer === 0 && btnSteer !== 0) {
        steerInput = btnSteer;
      }
      accelInput = accelInput || !brakeInput; // Auto-drive while steering with L/R clicks
      nitroInput = nitroInput || this.mouseInput.middleBtn || (this.mouseInput.leftBtn && this.mouseInput.rightBtn);
    }

    // 1. Nitro Logic
    const canNitro = nitroInput && this.player.nitro > 1.5 && this.player.speedMs > 10;
    const nitroActive = canNitro;
    if (nitroActive) {
      this.player.nitro = Math.max(0, this.player.nitro - phys.nitroDrain * dt);
      this.particles.emitNitroExhaust(this.player.x, this.player.z, this.player.speedMs);
      this.cameraShake = Math.max(this.cameraShake, 0.08);
    } else {
      this.player.nitro = Math.min(100, this.player.nitro + phys.nitroRegen * dt);
    }

    // 2. Longitudinal Speed Physics (m/s <-> KM/H)
    const maxSpeedMs = (nitroActive ? phys.nitroMaxSpeedKmh : phys.maxSpeedKmh) / 3.6;
    const cruiseMinMs = 15; // Minimum highway rolling speed unless braking hard

    if (brakeInput) {
      this.player.speedMs -= phys.brakeRate * dt;
    } else if (accelInput || nitroActive) {
      const accelBoost = nitroActive ? 1.85 : 1.0;
      // Realistic diminishing acceleration curve near top speed
      const speedRatio = Math.min(1, this.player.speedMs / maxSpeedMs);
      const torqueFactor = 0.35 + (1 - speedRatio) * 0.9;
      this.player.speedMs += phys.accelRate * accelBoost * torqueFactor * dt;
    } else {
      // Gentle aerodynamic coasting drag
      this.player.speedMs -= (6.5 + this.player.speedMs * 0.08) * dt;
      if (this.player.speedMs < cruiseMinMs) {
        this.player.speedMs = Math.min(cruiseMinMs, this.player.speedMs + 12 * dt);
      }
    }

    this.player.speedMs = Math.max(4, Math.min(maxSpeedMs * 1.02, this.player.speedMs));
    const speedKmh = this.player.speedMs * 3.6;
    if (speedKmh > this.player.topSpeedKmh) {
      this.player.topSpeedKmh = speedKmh;
    }

    // 3. Steering, Lateral Drift & Guardrail Physics
    const speedSteerScale = 0.65 + 0.35 * Math.min(1, this.player.speedMs / 35);
    const targetVx = steerInput * phys.steerSpeed * speedSteerScale;
    this.player.vx += (targetVx - this.player.vx) * Math.min(1, dt * 10.5);

    this.player.x += this.player.vx * dt;
    this.player.z -= this.player.speedMs * dt;

    // Guardrail Boundary Bounce + Sparks
    if (this.player.x < -ROAD_CONFIG.halfRoadLimit) {
      this.player.x = -ROAD_CONFIG.halfRoadLimit;
      if (this.player.vx < -3) {
        this.particles.emitSparks(this.player.x - 0.9, 0.4, this.player.z, 6);
        this.player.speedMs *= 0.95;
      }
      this.player.vx = Math.max(0, -this.player.vx * 0.25);
    } else if (this.player.x > ROAD_CONFIG.halfRoadLimit) {
      this.player.x = ROAD_CONFIG.halfRoadLimit;
      if (this.player.vx > 3) {
        this.particles.emitSparks(this.player.x + 0.9, 0.4, this.player.z, 6);
        this.player.speedMs *= 0.95;
      }
      this.player.vx = Math.min(0, -this.player.vx * 0.25);
    }

    // Drift Slip Angle & Tire Smoke
    const driftIntensity = Math.abs(this.player.vx) > 5.5 && speedKmh > 130
      ? Math.min(1, (Math.abs(this.player.vx) - 5.5) / 6.5)
      : 0;

    if (driftIntensity > 0.2) {
      this.particles.emitTireSmoke(this.player.x, this.player.z, -Math.sign(this.player.vx));
      this.player.score += driftIntensity * 28 * tier.scoreMult * dt;
    }

    // Yaw & Chassis Suspension Pitch/Roll
    const targetYaw = -this.player.vx * 0.028;
    this.player.headingYaw += (targetYaw - this.player.headingYaw) * Math.min(1, dt * 12);

    const pitch = brakeInput
      ? -0.045
      : (accelInput || nitroActive) ? 0.028 : 0;
    const roll = -this.player.vx * 0.0085;

    // Apply Transform + Flash on Invulnerability
    this.carMesh.root.position.set(this.player.x, 0, this.player.z);
    this.carMesh.root.rotation.set(0, this.player.headingYaw, 0);
    this.carMesh.root.visible =
      this.player.invulnTimer <= 0 || Math.floor(elapsed * 20) % 2 === 0;

    this.carMesh.updateVisuals({
      speedMs: this.player.speedMs,
      steerInput,
      braking: brakeInput,
      nitroActive,
      pitch,
      roll,
      dt,
      time: elapsed,
    });

    // 4. Distance & Score Accumulation
    const distStep = this.player.speedMs * dt;
    this.player.distanceM += distStep;
    this.player.score += distStep * 1.4 * tier.scoreMult * (nitroActive ? 1.5 : 1.0);

    // 5. Update World, Traffic, Particles & Shadows
    this.environment.update(this.player.z);

    this.sunLight.position.set(this.player.x * 0.4 + 22, 34, this.player.z - 20);
    this.sunLight.target.position.set(this.player.x * 0.5, 0, this.player.z - 8);
    this.sunLight.target.updateMatrixWorld();

    this.traffic.update(dt, this.player, tier, {
      onCollision: (info) => this._handleCollision(info),
      onNearMiss: () => {
        this.player.nearMisses += 1;
        this.player.score += 150 * tier.scoreMult;
        this.player.nitro = Math.min(100, this.player.nitro + 12);
        this.audio.playNearMiss();
        this.ui.showCallout(`NEAR MISS! +${Math.round(150 * tier.scoreMult)}`, 'cyan');
      },
      onCoinPickup: (cx, cy, cz) => {
        this.player.runCoins += 1;
        this.player.score += 50;
        this.player.nitro = Math.min(100, this.player.nitro + 5);
        this.particles.emitCoinBurst(cx, cy, cz);
        this.audio.playCoin();
      },
    });

    this.particles.update(dt);

    // 6. Dynamic Third-Person Chase Camera (FOV + Spring Lag + Shake)
    const speedRatio = Math.min(1.25, speedKmh / spec.physics.maxSpeedKmh);
    const targetFov = 60 + speedRatio * 18 + (nitroActive ? 8 : 0);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
    this.camera.updateProjectionMatrix();

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.4);
    }
    const shakeX = (Math.random() - 0.5) * this.cameraShake * 0.45;
    const shakeY = (Math.random() - 0.5) * this.cameraShake * 0.35;

    const camBack = 7.4 + (nitroActive ? 0.95 : 0);
    const camHeight = 3.15 - (nitroActive ? 0.22 : 0);
    const desiredCamX = this.player.x * 0.78 + shakeX;
    this.camera.position.x += (desiredCamX - this.camera.position.x) * Math.min(1, dt * 8.5);
    this.camera.position.y += (camHeight + shakeY - this.camera.position.y) * Math.min(1, dt * 8);
    this.camera.position.z = this.player.z + camBack;

    this.camera.lookAt(this.player.x * 0.85, 1.05, this.player.z - 22);

    // 7. Audio & HUD Telemetry Sync
    this.audio.updateTelemetry(speedRatio, nitroActive, driftIntensity, false);
    this.ui.updateHud({
      speedKmh,
      maxSpeedKmh: spec.physics.nitroMaxSpeedKmh,
      nitro: this.player.nitro,
      nitroActive,
      distanceM: this.player.distanceM,
      score: Math.floor(this.player.score),
      coins: this.player.runCoins,
      integrityPct: (this.player.integrity / this.player.maxIntegrity) * 100,
      steerInput,
      mouseMode: this.mouseMode,
      mouseActive: this.mouseInput.active || this.mouseInput.leftBtn || this.mouseInput.rightBtn,
    });
  }

  _updateShowroom(dt) {
    if (!this.isDraggingGarage) {
      this.showroomYaw += dt * 0.42;
    }
    this.carMesh.root.visible = true;
    this.carMesh.root.position.set(0, 0.22, 0);
    this.carMesh.root.rotation.set(0, this.showroomYaw, 0);

    this.sunLight.position.set(10, 18, 12);
    this.sunLight.target.position.set(0, 0.5, 0);
    this.sunLight.target.updateMatrixWorld();

    const targetFov = 46;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
      this.camera.updateProjectionMatrix();
    }

    // Offset camera slightly to frame car nicely next to the UI panels
    const desiredPos = this.mode === 'menu'
      ? new THREE.Vector3(2.4, 2.0, 5.6)
      : new THREE.Vector3(-1.3, 2.1, 5.8);
    const desiredLook = this.mode === 'menu'
      ? new THREE.Vector3(-1.1, 0.7, 0)
      : new THREE.Vector3(0.6, 0.72, 0);

    this.camera.position.lerp(desiredPos, Math.min(1, dt * 5));
    this.camera.lookAt(desiredLook);
  }

  _animate() {
    requestAnimationFrame(this._animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.mode === 'playing') {
      this._updatePlaying(dt, elapsed);
    } else if (this.mode === 'menu' || this.mode === 'garage') {
      this._updateShowroom(dt);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
