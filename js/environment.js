/**
 * EXTREME RACING 3D - Dynamic Highway Environment, City Skyline, Mountains & Showroom
 */
import * as THREE from 'three';
import { ROAD_CONFIG } from './config.js';
import { createRoadTextures, createBuildingTexture } from './textures.js';

export class HighwayEnvironment {
  constructor(scene, maxAnisotropy) {
    this.scene = scene;
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.segments = [];
    this.roadTextures = createRoadTextures(maxAnisotropy);
    this.buildingTex1 = createBuildingTexture('#42d4ff');
    this.buildingTex2 = createBuildingTexture('#ff7b3b');

    this._buildSkyAndMountains();
    this._buildHighwayPool();
    this._buildShowroom();
  }

  _buildSkyAndMountains() {
    // Dynamic Gradient Sky Dome with Sun Disc
    const skyGeo = new THREE.SphereGeometry(520, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x0b1a3d) },
        midColor: { value: new THREE.Color(0x284b82) },
        horizonColor: { value: new THREE.Color(0xff8e53) },
        sunDir: { value: new THREE.Vector3(0.25, 0.22, -0.94).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
          col = mix(col, topColor, smoothstep(0.18, 0.72, h));

          float sunDot = max(dot(normalize(vWorldDir), sunDir), 0.0);
          col += vec3(1.0, 0.65, 0.35) * pow(sunDot, 16.0) * 0.45;
          col += vec3(1.0, 0.92, 0.78) * smoothstep(0.996, 0.9992, sunDot) * 1.4;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.worldGroup.add(this.skyDome);

    // Horizon Mountain Ring (follows player Z)
    this.mountainRing = new THREE.Group();
    const mountainMat = new THREE.MeshStandardMaterial({
      color: 0x162238,
      roughness: 0.92,
      metalness: 0.05,
      flatShading: true,
    });

    const peakCount = 28;
    for (let i = 0; i < peakCount; i++) {
      const angle = (i / peakCount) * Math.PI * 2;
      // Keep the direct highway corridor clear (-Z and +Z narrow band)
      if (Math.abs(Math.sin(angle)) < 0.12 && Math.cos(angle) < 0) continue;

      const radius = 290 + (i % 3) * 28;
      const peakH = 42 + ((i * 17) % 58);
      const peakW = 36 + ((i * 11) % 30);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(peakW, peakH, 5), mountainMat);
      cone.position.set(
        Math.sin(angle) * radius,
        peakH * 0.42 - 4,
        Math.cos(angle) * radius
      );
      cone.rotation.y = i * 0.7;
      this.mountainRing.add(cone);
    }
    this.worldGroup.add(this.mountainRing);
  }

  _buildHighwayPool() {
    const segLen = ROAD_CONFIG.segmentLength;

    const roadGeo = new THREE.PlaneGeometry(ROAD_CONFIG.roadWidth, segLen);
    roadGeo.rotateX(-Math.PI / 2);

    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTextures.map,
      roughnessMap: this.roadTextures.roughnessMap,
      roughness: 0.85,
      metalness: 0.18,
    });

    const terrainGeo = new THREE.PlaneGeometry(180, segLen);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x111a18,
      roughness: 0.96,
      metalness: 0.02,
    });

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xaab4c4,
      metalness: 0.75,
      roughness: 0.35,
    });
    const postMat = new THREE.MeshStandardMaterial({
      color: 0x4b5568,
      metalness: 0.6,
      roughness: 0.5,
    });
    const lampBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb85c,
      emissiveIntensity: 3.2,
    });

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.9 });
    const foliageMat1 = new THREE.MeshStandardMaterial({ color: 0x164228, roughness: 0.85, flatShading: true });
    const foliageMat2 = new THREE.MeshStandardMaterial({ color: 0x1f5934, roughness: 0.85, flatShading: true });

    const bldgMats = [
      new THREE.MeshStandardMaterial({ map: this.buildingTex1, roughness: 0.35, metalness: 0.4, emissive: 0x0a1e33, emissiveIntensity: 0.6 }),
      new THREE.MeshStandardMaterial({ map: this.buildingTex2, roughness: 0.35, metalness: 0.4, emissive: 0x22120a, emissiveIntensity: 0.55 }),
    ];

    for (let i = 0; i < ROAD_CONFIG.segmentCount; i++) {
      const seg = new THREE.Group();

      // Road Surface
      const road = new THREE.Mesh(roadGeo, roadMat);
      road.receiveShadow = true;
      seg.add(road);

      // Left & Right Terrain Ground Planes
      const leftTerrain = new THREE.Mesh(terrainGeo, terrainMat);
      leftTerrain.position.set(-ROAD_CONFIG.roadWidth * 0.5 - 90, -0.06, 0);
      leftTerrain.receiveShadow = true;
      const rightTerrain = new THREE.Mesh(terrainGeo, terrainMat);
      rightTerrain.position.set(ROAD_CONFIG.roadWidth * 0.5 + 90, -0.06, 0);
      rightTerrain.receiveShadow = true;
      seg.add(leftTerrain, rightTerrain);

      // Guardrails
      const railGeo = new THREE.BoxGeometry(0.14, 0.28, segLen);
      const railX = ROAD_CONFIG.roadWidth * 0.5 + 0.15;
      const railL = new THREE.Mesh(railGeo, railMat);
      railL.position.set(-railX, 0.55, 0);
      const railR = new THREE.Mesh(railGeo, railMat);
      railR.position.set(railX, 0.55, 0);
      seg.add(railL, railR);

      // Guardrail posts & streetlamps
      const postGeo = new THREE.BoxGeometry(0.14, 0.72, 0.14);
      for (let z = -segLen * 0.5 + 5; z < segLen * 0.5; z += 10) {
        const pL = new THREE.Mesh(postGeo, postMat);
        pL.position.set(-railX - 0.08, 0.36, z);
        const pR = new THREE.Mesh(postGeo, postMat);
        pR.position.set(railX + 0.08, 0.36, z);
        seg.add(pL, pR);
      }

      // 2 pairs of highway streetlights per segment
      for (const lz of [-segLen * 0.25, segLen * 0.25]) {
        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 7.6, 8), postMat);
          pole.position.set(side * (railX + 0.65), 3.8, lz);
          seg.add(pole);

          const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.1), postMat);
          arm.position.set(side * (railX - 0.35), 7.55, lz);
          seg.add(arm);

          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.28), lampBulbMat);
          bulb.position.set(side * (railX - 1.25), 7.45, lz);
          seg.add(bulb);
        }
      }

      // Trees flanking highway embankment
      for (let t = 0; t < 7; t++) {
        const tz = -segLen * 0.5 + t * (segLen / 7) + Math.random() * 6;
        for (const side of [-1, 1]) {
          const tx = side * (railX + 4.5 + Math.random() * 14);
          const scale = 0.85 + Math.random() * 0.9;
          const tree = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.8, 6), trunkMat);
          trunk.position.y = 0.9;
          const cone1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 3.2, 7), t % 2 === 0 ? foliageMat1 : foliageMat2);
          cone1.position.y = 3.0;
          const cone2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.4, 7), foliageMat2);
          cone2.position.y = 4.6;
          tree.add(trunk, cone1, cone2);
          tree.position.set(tx, -0.05, tz);
          tree.scale.setScalar(scale);
          seg.add(tree);
        }
      }

      // Distant City Skyline Skyscrapers
      for (let b = 0; b < 4; b++) {
        const bz = -segLen * 0.4 + b * (segLen / 4) + (Math.random() - 0.5) * 6;
        for (const side of [-1, 1]) {
          const bw = 9 + Math.random() * 11;
          const bd = 9 + Math.random() * 11;
          const bh = 22 + Math.random() * 54;
          const bx = side * (32 + Math.random() * 44);
          const bldg = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, bd),
            bldgMats[(i + b) % bldgMats.length]
          );
          bldg.position.set(bx, bh * 0.5 - 0.2, bz);
          seg.add(bldg);
        }
      }

      // Overhead Highway Gantry Arch every 3 segments
      if (i % 3 === 0) {
        const gantry = new THREE.Group();
        const pillarGeo = new THREE.CylinderGeometry(0.22, 0.26, 7.8, 8);
        const pL = new THREE.Mesh(pillarGeo, postMat);
        pL.position.set(-railX - 0.5, 3.9, 0);
        const pR = new THREE.Mesh(pillarGeo, postMat);
        pR.position.set(railX + 0.5, 3.9, 0);
        const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_CONFIG.roadWidth + 1.8, 0.45, 0.45), postMat);
        beam.position.set(0, 7.6, 0);

        const signBoard = new THREE.Mesh(
          new THREE.BoxGeometry(7.2, 1.85, 0.18),
          new THREE.MeshStandardMaterial({ color: 0x0b5c3b, roughness: 0.4 })
        );
        signBoard.position.set(0, 7.5, 0.25);

        const signGlowStrip = new THREE.Mesh(
          new THREE.BoxGeometry(6.8, 0.12, 0.2),
          new THREE.MeshBasicMaterial({ color: 0x00e5ff })
        );
        signGlowStrip.position.set(0, 6.65, 0.28);

        gantry.add(pL, pR, beam, signBoard, signGlowStrip);
        seg.add(gantry);
      }

      // Position segments from +80 behind camera to -560 ahead
      seg.position.z = -i * segLen + segLen;
      this.worldGroup.add(seg);
      this.segments.push(seg);
    }
  }

  _buildShowroom() {
    this.showroomGroup = new THREE.Group();

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(14, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0a0e18,
        roughness: 0.16,
        metalness: 0.72,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.showroomGroup.add(floor);

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 3.7, 0.22, 48),
      new THREE.MeshStandardMaterial({
        color: 0x161d2e,
        roughness: 0.22,
        metalness: 0.85,
      })
    );
    platform.position.y = 0.11;
    platform.receiveShadow = true;
    this.showroomGroup.add(platform);

    const neonRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.48, 0.045, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x00e5ff })
    );
    neonRing.rotation.x = Math.PI / 2;
    neonRing.position.y = 0.22;
    this.showroomGroup.add(neonRing);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(5.2, 0.03, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0xff2255 })
    );
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.02;
    this.showroomGroup.add(outerRing);

    this.scene.add(this.showroomGroup);
  }

  setMode(mode) {
    const isShowroom = mode === 'menu' || mode === 'garage';
    this.showroomGroup.visible = isShowroom;
    this.worldGroup.visible = !isShowroom;
  }

  update(playerZ) {
    const segLen = ROAD_CONFIG.segmentLength;
    const totalLen = segLen * ROAD_CONFIG.segmentCount;

    // Keep sky dome & mountains centered on player Z
    this.skyDome.position.z = playerZ;
    this.mountainRing.position.z = playerZ;

    // Recycle highway segments that pass behind the camera (+Z relative to playerZ)
    for (const seg of this.segments) {
      if (seg.position.z - playerZ > segLen * 1.5) {
        seg.position.z -= totalLen;
      }
    }
  }
}
