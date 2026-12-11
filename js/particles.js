/**
 * EXTREME RACING 3D - Pooled 3D Particle System (Nitro Flames, Tire Smoke, Sparks & Gold Bursts)
 */
import * as THREE from 'three';
import { createRadialGlowTexture } from './textures.js';

class ParticlePool {
  constructor(scene, maxCount, size, texture, additive = false) {
    this.maxCount = maxCount;
    this.positions = new Float32Array(maxCount * 3);
    this.colors = new Float32Array(maxCount * 3);
    this.velocities = new Float32Array(maxCount * 3);
    this.ages = new Float32Array(maxCount);
    this.lifetimes = new Float32Array(maxCount);
    this.alive = new Uint8Array(maxCount);
    this.cursor = 0;

    // Move dead particles far away
    for (let i = 0; i < maxCount; i++) {
      this.positions[i * 3 + 1] = -9999;
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));

    this.material = new THREE.PointsMaterial({
      size,
      map: texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      opacity: additive ? 0.92 : 0.42,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  spawn(x, y, z, vx, vy, vz, r, g, b, lifetime) {
    const idx = this.cursor;
    this.cursor = (this.cursor + 1) % this.maxCount;

    const i3 = idx * 3;
    this.positions[i3] = x;
    this.positions[i3 + 1] = y;
    this.positions[i3 + 2] = z;

    this.velocities[i3] = vx;
    this.velocities[i3 + 1] = vy;
    this.velocities[i3 + 2] = vz;

    this.colors[i3] = r;
    this.colors[i3 + 1] = g;
    this.colors[i3 + 2] = b;

    this.ages[idx] = 0;
    this.lifetimes[idx] = lifetime;
    this.alive[idx] = 1;
  }

  update(dt, gravity = 0) {
    let anyChanged = false;
    for (let i = 0; i < this.maxCount; i++) {
      if (!this.alive[i]) continue;
      anyChanged = true;

      this.ages[i] += dt;
      if (this.ages[i] >= this.lifetimes[i]) {
        this.alive[i] = 0;
        this.positions[i * 3 + 1] = -9999;
        continue;
      }

      const i3 = i * 3;
      this.velocities[i3 + 1] += gravity * dt;
      this.positions[i3] += this.velocities[i3] * dt;
      this.positions[i3 + 1] += this.velocities[i3 + 1] * dt;
      this.positions[i3 + 2] += this.velocities[i3 + 2] * dt;

      // Fade color intensity over lifetime
      const fade = 1 - (this.ages[i] / this.lifetimes[i]) * 0.55 * dt * 10;
      this.colors[i3] *= Math.max(0.85, fade);
      this.colors[i3 + 1] *= Math.max(0.85, fade);
      this.colors[i3 + 2] *= Math.max(0.85, fade);
    }

    if (anyChanged) {
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.color.needsUpdate = true;
    }
  }

  clear() {
    for (let i = 0; i < this.maxCount; i++) {
      this.alive[i] = 0;
      this.positions[i * 3 + 1] = -9999;
    }
    this.geometry.attributes.position.needsUpdate = true;
  }
}

export class ParticleSystem {
  constructor(scene) {
    const smokeTex = createRadialGlowTexture(
      'rgba(230,235,245,0.85)',
      'rgba(180,190,205,0.35)',
      'rgba(120,130,145,0)'
    );
    const sparkTex = createRadialGlowTexture(
      'rgba(255,255,255,1)',
      'rgba(160,230,255,0.7)',
      'rgba(0,0,0,0)'
    );

    this.smokePool = new ParticlePool(scene, 220, 1.35, smokeTex, false);
    this.glowPool = new ParticlePool(scene, 320, 0.72, sparkTex, true);
  }

  emitTireSmoke(x, z, sideSign = 1) {
    for (let i = 0; i < 2; i++) {
      const wheelX = x + (i === 0 ? -0.92 : 0.92);
      this.smokePool.spawn(
        wheelX + (Math.random() - 0.5) * 0.16,
        0.18,
        z + 1.38 + (Math.random() - 0.5) * 0.2,
        sideSign * (0.4 + Math.random() * 0.9),
        0.65 + Math.random() * 0.7,
        2.5 + Math.random() * 2.0,
        0.78, 0.80, 0.85,
        0.48 + Math.random() * 0.25
      );
    }
  }

  emitNitroExhaust(x, z, carSpeedMs) {
    for (const ex of [-0.39, 0.39]) {
      this.glowPool.spawn(
        x + ex + (Math.random() - 0.5) * 0.08,
        0.26 + (Math.random() - 0.5) * 0.06,
        z + 2.45,
        (Math.random() - 0.5) * 0.8,
        (Math.random() - 0.2) * 0.6,
        carSpeedMs * 0.15 + 10 + Math.random() * 6,
        0.15, 0.75 + Math.random() * 0.25, 1.0,
        0.18 + Math.random() * 0.12
      );
    }
  }

  emitSparks(x, y, z, count = 24) {
    for (let i = 0; i < count; i++) {
      this.glowPool.spawn(
        x + (Math.random() - 0.5) * 0.6,
        y + Math.random() * 0.5,
        z + (Math.random() - 0.5) * 0.6,
        (Math.random() - 0.5) * 14,
        2.5 + Math.random() * 8,
        (Math.random() - 0.5) * 12,
        1.0, 0.45 + Math.random() * 0.45, 0.08,
        0.35 + Math.random() * 0.35
      );
    }
  }

  emitCoinBurst(x, y, z) {
    for (let i = 0; i < 14; i++) {
      this.glowPool.spawn(
        x, y, z,
        (Math.random() - 0.5) * 6,
        2 + Math.random() * 5,
        (Math.random() - 0.5) * 6,
        1.0, 0.85, 0.15,
        0.32 + Math.random() * 0.2
      );
    }
  }

  update(dt) {
    this.smokePool.update(dt, 0.4);
    this.glowPool.update(dt, -12);
  }

  clear() {
    this.smokePool.clear();
    this.glowPool.clear();
  }
}
