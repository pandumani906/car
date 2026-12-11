/**
 * EXTREME RACING 3D - AI Traffic Manager, Collectible Coins & Collision Physics
 */
import * as THREE from 'three';
import { ROAD_CONFIG } from './config.js';
import { buildTrafficVehicle } from './carBuilder.js';

const TRAFFIC_TYPES = ['sedan', 'sedan', 'suv', 'coupe', 'truck'];

export class TrafficManager {
  constructor(scene) {
    this.scene = scene;
    this.vehicles = [];
    this.coins = [];

    this.spawnTimer = 0;
    this.coinTimer = 1.2;

    // Shared 3D coin geometry & material
    this.coinGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 20);
    this.coinGeo.rotateX(Math.PI / 2);
    this.coinMat = new THREE.MeshStandardMaterial({
      color: 0xffd000,
      emissive: 0xff9900,
      emissiveIntensity: 0.55,
      metalness: 0.92,
      roughness: 0.16,
    });
  }

  reset() {
    for (const v of this.vehicles) {
      this.scene.remove(v.mesh.root);
    }
    this.vehicles = [];

    for (const c of this.coins) {
      this.scene.remove(c.mesh);
    }
    this.coins = [];

    this.spawnTimer = 0.4;
    this.coinTimer = 0.8;
  }

  seedInitial(playerZ) {
    // Place a few initial cars well ahead so the highway feels alive immediately
    for (let i = 0; i < 6; i++) {
      const lane = Math.floor(Math.random() * ROAD_CONFIG.laneCount);
      const z = playerZ - 75 - i * 42;
      this._spawnVehicleAt(lane, z, 1.0);
    }
    this._spawnCoinRow(Math.floor(Math.random() * ROAD_CONFIG.laneCount), playerZ - 65);
  }

  _isLaneBandSafe(laneIdx, zPos, minGap = 28) {
    const laneX = ROAD_CONFIG.laneCenters[laneIdx];
    for (const v of this.vehicles) {
      if (Math.abs(v.x - laneX) < 1.8 && Math.abs(v.z - zPos) < minGap) {
        return false;
      }
    }
    return true;
  }

  _countOccupiedLanesNear(zPos, band = 26) {
    const occupied = new Set();
    for (const v of this.vehicles) {
      if (Math.abs(v.z - zPos) < band) {
        occupied.add(v.laneIdx);
      }
    }
    return occupied.size;
  }

  _spawnVehicleAt(laneIdx, zPos, aiSpeedMult) {
    if (!this._isLaneBandSafe(laneIdx, zPos, 28)) return false;
    // Always keep at least 1 lane open in any 26m longitudinal band
    if (this._countOccupiedLanesNear(zPos, 26) >= ROAD_CONFIG.laneCount - 1) return false;

    const type = TRAFFIC_TYPES[Math.floor(Math.random() * TRAFFIC_TYPES.length)];
    const mesh = buildTrafficVehicle(type);
    const x = ROAD_CONFIG.laneCenters[laneIdx];

    mesh.root.position.set(x, 0, zPos);
    this.scene.add(mesh.root);

    // Faster lanes on the left (lower index), slower trucks on right
    const baseLaneSpeed = type === 'truck' ? 19 : 21 + (3 - laneIdx) * 3.2 + Math.random() * 4;

    this.vehicles.push({
      mesh,
      laneIdx,
      targetLaneIdx: laneIdx,
      x,
      z: zPos,
      speedMs: baseLaneSpeed * aiSpeedMult,
      nearMissed: false,
      hitCooldown: 0,
      laneChangeTimer: 2.5 + Math.random() * 5,
    });
    return true;
  }

  _spawnCoinRow(laneIdx, startZ) {
    const x = ROAD_CONFIG.laneCenters[laneIdx];
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      const z = startZ - i * 4.6;
      const coinMesh = new THREE.Mesh(this.coinGeo, this.coinMat);
      coinMesh.position.set(x, 0.95, z);
      this.scene.add(coinMesh);
      this.coins.push({
        mesh: coinMesh,
        x,
        z,
        collected: false,
      });
    }
  }

  update(dt, playerState, tier, callbacks) {
    const { z: playerZ, x: playerX, speedMs: playerSpeed, invulnTimer } = playerState;

    // 1. Spawn Traffic Ahead
    this.spawnTimer -= dt * tier.trafficDensity;
    if (this.spawnTimer <= 0 && this.vehicles.length < 22) {
      this.spawnTimer = 0.52 + Math.random() * 0.55;
      const lane = Math.floor(Math.random() * ROAD_CONFIG.laneCount);
      const spawnZ = playerZ - (230 + Math.random() * 95);
      this._spawnVehicleAt(lane, spawnZ, tier.aiSpeedMult);
    }

    // 2. Spawn Collectible Coin Rows
    this.coinTimer -= dt;
    if (this.coinTimer <= 0 && this.coins.length < 25) {
      this.coinTimer = 2.6 + Math.random() * 2.2;
      const lane = Math.floor(Math.random() * ROAD_CONFIG.laneCount);
      this._spawnCoinRow(lane, playerZ - 210);
    }

    // 3. Update Vehicles + Check Collisions & Near Misses
    const pHalfW = 0.88;
    const pHalfL = 2.15;

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      v.z -= v.speedMs * dt;
      if (v.hitCooldown > 0) v.hitCooldown -= dt;

      // Occasional AI lane switch when far enough ahead
      v.laneChangeTimer -= dt;
      if (v.laneChangeTimer <= 0 && v.z < playerZ - 45) {
        v.laneChangeTimer = 3.5 + Math.random() * 4;
        const dir = Math.random() < 0.5 ? -1 : 1;
        const nextLane = v.laneIdx + dir;
        if (nextLane >= 0 && nextLane < ROAD_CONFIG.laneCount) {
          if (this._isLaneBandSafe(nextLane, v.z, 26)) {
            v.targetLaneIdx = nextLane;
            v.laneIdx = nextLane;
          }
        }
      }

      // Smooth lateral lane interpolation
      const targetX = ROAD_CONFIG.laneCenters[v.targetLaneIdx];
      const dxLane = targetX - v.x;
      v.x += dxLane * Math.min(1, dt * 3.5);
      v.mesh.root.position.set(v.x, 0, v.z);
      v.mesh.root.rotation.y = -dxLane * 0.08;

      // Spin AI wheels
      const wheelRot = (v.speedMs / 0.34) * dt;
      for (const w of v.mesh.wheels) {
        w.rotation.x -= wheelRot;
      }

      // Remove if passed far behind camera or too far ahead
      if (v.z - playerZ > 36 || playerZ - v.z > 420) {
        this.scene.remove(v.mesh.root);
        this.vehicles.splice(i, 1);
        continue;
      }

      // Collision Check (AABB)
      const vHalfW = v.mesh.width * 0.45;
      const vHalfL = v.mesh.length * 0.47;
      const overlapX = (pHalfW + vHalfW) - Math.abs(playerX - v.x);
      const overlapZ = (pHalfL + vHalfL) - Math.abs(playerZ - v.z);

      if (overlapX > 0 && overlapZ > 0) {
        if (invulnTimer <= 0 && v.hitCooldown <= 0) {
          v.hitCooldown = 0.85;
          const isSideSwipe = overlapX < 0.55 && overlapZ > 0.6;
          const pushDir = playerX >= v.x ? 1 : -1;
          callbacks.onCollision({
            isSideSwipe,
            pushDir,
            impactX: (playerX + v.x) * 0.5,
            impactZ: (playerZ + v.z) * 0.5,
            relSpeedMs: Math.max(8, playerSpeed - v.speedMs),
          });
          // Nudge AI vehicle slightly away
          v.z -= 3.5;
        }
      } else if (!v.nearMissed && playerSpeed > 33) {
        // Near miss when passing closely laterally without hitting
        const latGap = Math.abs(playerX - v.x) - (pHalfW + vHalfW);
        if (latGap > 0 && latGap < 1.35 && Math.abs(playerZ - v.z) < 2.6) {
          v.nearMissed = true;
          callbacks.onNearMiss();
        }
      }
    }

    // 4. Update & Collect Coins
    const time = performance.now() * 0.004;
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.mesh.rotation.y = time + i * 0.4;
      c.mesh.position.y = 0.92 + Math.sin(time * 1.4 + i) * 0.14;

      if (c.z - playerZ > 24) {
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
        continue;
      }

      if (Math.abs(playerX - c.x) < 1.45 && Math.abs(playerZ - c.z) < 2.6) {
        callbacks.onCoinPickup(c.x, 1.0, c.z);
        this.scene.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }
  }
}
