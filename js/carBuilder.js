/**
 * EXTREME RACING 3D - Detailed Procedural 3D Sports & AI Traffic Car Builder
 * Coordinate convention: Front of car faces -Z, Rear faces +Z, Left is -X, Right is +X.
 */
import * as THREE from 'three';

function createBodyProfileShape(style) {
  const s = new THREE.Shape();
  // Coordinates in (z, y) before rotation: x_shape -> -Z (front) is +2.2, +Z (rear) is -2.2
  // Wait: let's define shape in (x2d, y2d) where x2d = +2.3 is front (-Z after rotateY(-PI/2))
  // RotateY(-PI/2): local X becomes +Z, local Z becomes -X? Let's verify:
  // Rotation by -PI/2 around Y: (x, y, z) -> (-z, y, x).
  // Wait: rotY(theta): x' = x cos + z sin, z' = -x sin + z cos.
  // For theta = +PI/2: x' = z, z' = -x. So +x_shape becomes -z (FRONT)!
  // Let's use theta = +PI/2, and center extrude depth around X = 0.
  if (style === 'wedge') {
    s.moveTo(-2.28, 0.24);
    s.lineTo(2.35, 0.20);
    s.lineTo(2.30, 0.42);
    s.lineTo(1.20, 0.62);
    s.lineTo(0.25, 1.04);
    s.lineTo(-0.85, 1.04);
    s.lineTo(-2.12, 0.72);
    s.lineTo(-2.30, 0.42);
    s.closePath();
  } else if (style === 'prototype') {
    s.moveTo(-2.32, 0.22);
    s.lineTo(2.38, 0.20);
    s.lineTo(2.32, 0.48);
    s.lineTo(1.25, 0.68);
    s.lineTo(0.38, 1.08);
    s.lineTo(-0.78, 1.08);
    s.lineTo(-2.18, 0.74);
    s.lineTo(-2.34, 0.36);
    s.closePath();
  } else if (style === 'track') {
    s.moveTo(-2.22, 0.22);
    s.lineTo(2.28, 0.20);
    s.lineTo(2.22, 0.46);
    s.lineTo(1.12, 0.66);
    s.lineTo(0.32, 1.12);
    s.lineTo(-0.75, 1.10);
    s.lineTo(-2.05, 0.72);
    s.lineTo(-2.25, 0.38);
    s.closePath();
  } else {
    // 'coupe' (Apex V8 GT)
    s.moveTo(-2.24, 0.22);
    s.lineTo(2.26, 0.20);
    s.lineTo(2.22, 0.48);
    s.lineTo(1.08, 0.68);
    s.lineTo(0.28, 1.14);
    s.lineTo(-0.82, 1.12);
    s.lineTo(-2.04, 0.74);
    s.lineTo(-2.26, 0.38);
    s.closePath();
  }
  return s;
}

function createWheel(radius = 0.36, width = 0.28, caliperColor = 0xff2244) {
  const wheelGroup = new THREE.Group();

  // Tire rubber
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x16181d,
    roughness: 0.85,
    metalness: 0.1,
  });
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  wheelGroup.add(tire);

  // Inner alloy barrel
  const rimRadius = radius * 0.68;
  const rimGeo = new THREE.CylinderGeometry(rimRadius, rimRadius, width + 0.012, 18);
  rimGeo.rotateZ(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x20252e,
    roughness: 0.3,
    metalness: 0.85,
  });
  wheelGroup.add(new THREE.Mesh(rimGeo, rimMat));

  // Silver/chrome outer lip + 5 twin-spokes
  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0xd9e2f0,
    roughness: 0.2,
    metalness: 0.92,
  });

  const lipGeo = new THREE.TorusGeometry(rimRadius, 0.024, 8, 24);
  lipGeo.rotateY(Math.PI / 2);
  const lipLeft = new THREE.Mesh(lipGeo, spokeMat);
  lipLeft.position.x = -width * 0.5;
  const lipRight = new THREE.Mesh(lipGeo, spokeMat);
  lipRight.position.x = width * 0.5;
  wheelGroup.add(lipLeft, lipRight);

  const spokeGeo = new THREE.BoxGeometry(width + 0.025, rimRadius * 1.85, 0.038);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.rotation.x = (i * Math.PI) / 5;
    wheelGroup.add(spoke);
  }

  // Center hubcap
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, width + 0.03, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({ color: caliperColor, metalness: 0.6, roughness: 0.25 });
  wheelGroup.add(new THREE.Mesh(hubGeo, hubMat));

  return wheelGroup;
}

export function buildSportsCar(carSpec, paintHex, carbonTexture) {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group(); // Suspended chassis for pitch/roll animation
  root.add(bodyTilt);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex ?? carSpec.defaultPaint,
    metalness: 0.68,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.45,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    map: carbonTexture || null,
    color: 0x222630,
    roughness: 0.36,
    metalness: 0.45,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x10131a,
    roughness: 0.7,
    metalness: 0.2,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x09111e,
    metalness: 0.15,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 1.8,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: carSpec.accentColor,
    emissive: carSpec.accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.6,
  });

  // 1. Sculpted Main Body (Extruded profile)
  const profile = createBodyProfileShape(carSpec.geometryStyle);
  const extrudeGeo = new THREE.ExtrudeGeometry(profile, {
    depth: 1.66,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  // Center extrusion in Z before rotating so X ends up centered at 0
  extrudeGeo.translate(0, 0, -0.83);
  extrudeGeo.rotateY(Math.PI / 2);

  const mainBody = new THREE.Mesh(extrudeGeo, paintMat);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyTilt.add(mainBody);

  // 2. Widebody Side Pods / Fender Flares
  const flareGeo = new THREE.BoxGeometry(0.18, 0.34, 0.92);
  const flarePositions = [
    [-0.92, 0.38, -1.42],
    [0.92, 0.38, -1.42],
    [-0.94, 0.40, 1.38],
    [0.94, 0.40, 1.38],
  ];
  for (const [fx, fy, fz] of flarePositions) {
    const flare = new THREE.Mesh(flareGeo, paintMat);
    flare.position.set(fx, fy, fz);
    flare.castShadow = true;
    bodyTilt.add(flare);
  }

  // Dark wheel well cutouts
  const wellGeo = new THREE.BoxGeometry(0.28, 0.42, 0.84);
  for (const [wx, wy, wz] of [
    [-0.82, 0.34, -1.42],
    [0.82, 0.34, -1.42],
    [-0.82, 0.35, 1.38],
    [0.82, 0.35, 1.38],
  ]) {
    const well = new THREE.Mesh(wellGeo, darkTrimMat);
    well.position.set(wx, wy, wz);
    bodyTilt.add(well);
  }

  // 3. Tinted Cockpit Windshield + Side Windows + Rear Louver
  const canopyGeo = new THREE.BoxGeometry(1.42, 0.36, 1.72);
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.set(0, 0.88, -0.05);
  canopy.rotation.x = 0.14;
  bodyTilt.add(canopy);

  // Sloped front windshield plate
  const windshieldGeo = new THREE.BoxGeometry(1.38, 0.05, 0.96);
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 0.84, -0.78);
  windshield.rotation.x = 0.46;
  bodyTilt.add(windshield);

  // Roof scoop for prototype/track variants
  if (carSpec.geometryStyle === 'prototype' || carSpec.geometryStyle === 'track') {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.65), carbonMat);
    scoop.position.set(0, 1.15, 0.12);
    bodyTilt.add(scoop);
  }

  // Side mirrors
  const mirrorGeo = new THREE.BoxGeometry(0.22, 0.08, 0.14);
  const mirrorL = new THREE.Mesh(mirrorGeo, carbonMat);
  mirrorL.position.set(-0.98, 0.72, -0.58);
  const mirrorR = new THREE.Mesh(mirrorGeo, carbonMat);
  mirrorR.position.set(0.98, 0.72, -0.58);
  bodyTilt.add(mirrorL, mirrorR);

  // 4. Carbon Aero Kit (Front Splitter, Side Skirts, Rear Diffuser, GT Wing)
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.06, 0.45), carbonMat);
  splitter.position.set(0, 0.17, -2.25);
  bodyTilt.add(splitter);

  const skirtGeo = new THREE.BoxGeometry(0.14, 0.07, 2.25);
  const skirtL = new THREE.Mesh(skirtGeo, carbonMat);
  skirtL.position.set(-0.96, 0.18, 0);
  const skirtR = new THREE.Mesh(skirtGeo, carbonMat);
  skirtR.position.set(0.96, 0.18, 0);
  bodyTilt.add(skirtL, skirtR);

  // Accent neon/racing stripe along skirts
  const accentStripeGeo = new THREE.BoxGeometry(0.03, 0.03, 2.0);
  const stripeL = new THREE.Mesh(accentStripeGeo, accentMat);
  stripeL.position.set(-1.02, 0.21, 0);
  const stripeR = new THREE.Mesh(accentStripeGeo, accentMat);
  stripeR.position.set(1.02, 0.21, 0);
  bodyTilt.add(stripeL, stripeR);

  // Rear Diffuser + Vertical Fins
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.18, 0.34), carbonMat);
  diffuser.position.set(0, 0.22, 2.22);
  bodyTilt.add(diffuser);
  for (let fx = -0.6; fx <= 0.6; fx += 0.3) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.36), darkTrimMat);
    fin.position.set(fx, 0.21, 2.24);
    bodyTilt.add(fin);
  }

  // Rear GT Wing Spoiler
  const wingWidth = carSpec.geometryStyle === 'track' ? 2.02 : 1.88;
  const wingHeight = carSpec.geometryStyle === 'track' ? 1.18 : 1.08;
  const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(wingWidth, 0.05, 0.34), carbonMat);
  wingBlade.position.set(0, wingHeight, 2.05);
  wingBlade.rotation.x = 0.12;
  wingBlade.castShadow = true;
  bodyTilt.add(wingBlade);

  const endPlateGeo = new THREE.BoxGeometry(0.04, 0.22, 0.42);
  const endL = new THREE.Mesh(endPlateGeo, paintMat);
  endL.position.set(-wingWidth * 0.5, wingHeight - 0.02, 2.06);
  const endR = new THREE.Mesh(endPlateGeo, paintMat);
  endR.position.set(wingWidth * 0.5, wingHeight - 0.02, 2.06);
  bodyTilt.add(endL, endR);

  const pylonGeo = new THREE.BoxGeometry(0.05, wingHeight - 0.72, 0.18);
  const pylonL = new THREE.Mesh(pylonGeo, carbonMat);
  pylonL.position.set(-0.46, (wingHeight + 0.72) * 0.5 - 0.02, 2.0);
  const pylonR = new THREE.Mesh(pylonGeo, carbonMat);
  pylonR.position.set(0.46, (wingHeight + 0.72) * 0.5 - 0.02, 2.0);
  bodyTilt.add(pylonL, pylonR);

  // 5. Front Grille & LED Headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.18, 0.08), darkTrimMat);
  grille.position.set(0, 0.28, -2.32);
  bodyTilt.add(grille);

  const headLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xdaf4ff,
    emissiveIntensity: 3.0,
    roughness: 0.1,
  });
  const hlGeo = new THREE.BoxGeometry(0.42, 0.08, 0.12);
  const hlL = new THREE.Mesh(hlGeo, headLightMat);
  hlL.position.set(-0.62, 0.42, -2.28);
  hlL.rotation.y = 0.18;
  const hlR = new THREE.Mesh(hlGeo, headLightMat);
  hlR.position.set(0.62, 0.42, -2.28);
  hlR.rotation.y = -0.18;
  bodyTilt.add(hlL, hlR);

  // Headlight volumetric beam cones projecting onto road ahead
  const beamGeo = new THREE.ConeGeometry(1.1, 6.5, 16, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xcceeff,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.position.set(-0.62, 0.36, -5.5);
  const beamR = new THREE.Mesh(beamGeo, beamMat);
  beamR.position.set(0.62, 0.36, -5.5);
  bodyTilt.add(beamL, beamR);

  // 6. Rear LED Taillight Bar (brightens on braking)
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xff1133,
    emissive: 0xff1133,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.07, 0.08), tailLightMat);
  tailBar.position.set(0, 0.56, 2.29);
  bodyTilt.add(tailBar);

  // 7. Dual Exhaust Pipes + Blue Nitro Flame Cones
  const pipeGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.22, 14);
  pipeGeo.rotateX(Math.PI / 2);
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x8fa0b5, metalness: 0.9, roughness: 0.2 });

  const exhaustPositions = [-0.48, -0.30, 0.30, 0.48];
  const nitroFlames = [];
  for (const ex of exhaustPositions) {
    const pipe = new THREE.Mesh(pipeGeo, pipeMat);
    pipe.position.set(ex, 0.25, 2.30);
    bodyTilt.add(pipe);
  }

  // Twin main flame jets (outer blue + inner white-cyan core)
  const outerFlameGeo = new THREE.ConeGeometry(0.15, 1.35, 12);
  outerFlameGeo.rotateX(Math.PI / 2);
  outerFlameGeo.translate(0, 0, 0.65);

  const innerFlameGeo = new THREE.ConeGeometry(0.075, 0.85, 10);
  innerFlameGeo.rotateX(Math.PI / 2);
  innerFlameGeo.translate(0, 0, 0.42);

  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x0088ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xaaffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const fx of [-0.39, 0.39]) {
    const flameGroup = new THREE.Group();
    flameGroup.position.set(fx, 0.25, 2.34);
    flameGroup.visible = false;
    flameGroup.add(new THREE.Mesh(outerFlameGeo, outerFlameMat));
    flameGroup.add(new THREE.Mesh(innerFlameGeo, innerFlameMat));
    bodyTilt.add(flameGroup);
    nitroFlames.push(flameGroup);
  }

  // Dynamic Blue Nitro Underglow/Exhaust PointLight
  const nitroLight = new THREE.PointLight(0x00b7ff, 0, 11);
  nitroLight.position.set(0, 0.4, 2.8);
  bodyTilt.add(nitroLight);

  // 8. 4 Wheels (front pivots for steering + wheel spin)
  const wheels = [];
  const frontPivots = [];
  const wheelCoords = [
    { x: -0.90, y: 0.35, z: -1.42, front: true },
    { x: 0.90,  y: 0.35, z: -1.42, front: true },
    { x: -0.92, y: 0.36, z: 1.38,  front: false },
    { x: 0.92,  y: 0.36, z: 1.38,  front: false },
  ];

  for (const wc of wheelCoords) {
    const w = createWheel(wc.front ? 0.35 : 0.36, wc.front ? 0.26 : 0.30, carSpec.accentColor);
    if (wc.front) {
      const pivot = new THREE.Group();
      pivot.position.set(wc.x, wc.y, wc.z);
      pivot.add(w);
      root.add(pivot);
      frontPivots.push(pivot);
    } else {
      w.position.set(wc.x, wc.y, wc.z);
      root.add(w);
    }
    wheels.push(w);
  }

  // Soft Ground Ambient Shadow Plane
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d');
  const sGrad = sCtx.createRadialGradient(64, 128, 12, 64, 128, 62);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.78)');
  sGrad.addColorStop(0.65, 'rgba(0,0,0,0.4)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 256);

  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const aoPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  aoPlane.rotation.x = -Math.PI / 2;
  aoPlane.position.y = 0.015;
  root.add(aoPlane);

  return {
    root,
    bodyTilt,
    paintMat,
    tailLightMat,
    nitroFlames,
    nitroLight,
    wheels,
    frontPivots,
    setPaint(hex) {
      paintMat.color.setHex(hex);
    },
    updateVisuals({ speedMs, steerInput, braking, nitroActive, pitch, roll, dt, time }) {
      // Spin all wheels
      const spinDelta = (speedMs / 0.35) * dt;
      for (const w of wheels) {
        w.rotation.x -= spinDelta;
      }

      // Steer front wheels
      const targetSteerAngle = -steerInput * 0.32;
      for (const p of frontPivots) {
        p.rotation.y += (targetSteerAngle - p.rotation.y) * Math.min(1, dt * 14);
      }

      // Body suspension pitch & roll
      bodyTilt.rotation.x += (pitch - bodyTilt.rotation.x) * Math.min(1, dt * 10);
      bodyTilt.rotation.z += (roll - bodyTilt.rotation.z) * Math.min(1, dt * 10);

      // Taillight glow on brake
      tailLightMat.emissiveIntensity = braking ? 5.5 : 2.1;

      // Nitro blue flame pulse
      for (let i = 0; i < nitroFlames.length; i++) {
        const fg = nitroFlames[i];
        fg.visible = nitroActive;
        if (nitroActive) {
          const flicker = 0.85 + Math.sin(time * 48 + i * 2.1) * 0.25 + Math.random() * 0.18;
          fg.scale.set(1, 1, flicker);
        }
      }
      nitroLight.intensity = nitroActive ? 3.5 + Math.random() * 1.4 : 0;
    },
  };
}

/**
 * Builds varied AI Traffic Vehicles (sedan, suv, coupe, box-truck)
 */
const TRAFFIC_COLORS = [0xdedfe6, 0x2f3848, 0x1a5fb4, 0xc01c28, 0xe5a50a, 0x26a269, 0x613583, 0x865e3c];

export function buildTrafficVehicle(type = 'sedan') {
  const root = new THREE.Group();
  const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color,
    metalness: type === 'truck' ? 0.25 : 0.62,
    roughness: type === 'truck' ? 0.55 : 0.22,
    clearcoat: type === 'truck' ? 0.2 : 0.9,
  });

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.1,
    metalness: 0.4,
  });

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc5cedb, metalness: 0.85, roughness: 0.25 });

  let length = 4.4;
  let width = 1.85;
  let height = 1.42;

  if (type === 'suv') {
    length = 4.65;
    width = 1.96;
    height = 1.72;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, 0.72, length), bodyMat);
    lower.position.y = 0.58;
    lower.castShadow = true;
    root.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.68, 2.75), bodyMat);
    cabin.position.set(0, 1.24, 0.22);
    cabin.castShadow = true;
    root.add(cabin);

    const win = new THREE.Mesh(new THREE.BoxGeometry(width - 0.08, 0.52, 2.52), glassMat);
    win.position.set(0, 1.24, 0.22);
    root.add(win);
  } else if (type === 'truck') {
    length = 6.4;
    width = 2.25;
    height = 2.85;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 1.75, 1.85), bodyMat);
    cab.position.set(0, 1.15, -2.05);
    cab.castShadow = true;
    root.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(width - 0.18, 0.75, 0.1), glassMat);
    windshield.position.set(0, 1.45, -2.96);
    root.add(windshield);

    const cargoMat = new THREE.MeshStandardMaterial({ color: 0xe9edf5, roughness: 0.65, metalness: 0.15 });
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(width, 2.28, 4.15), cargoMat);
    cargo.position.set(0, 1.54, 1.0);
    cargo.castShadow = true;
    root.add(cargo);
  } else if (type === 'coupe') {
    length = 4.35;
    width = 1.90;
    height = 1.28;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, 0.56, length), bodyMat);
    lower.position.y = 0.46;
    lower.castShadow = true;
    root.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.48, 1.95), glassMat);
    cabin.position.set(0, 0.94, 0.15);
    root.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.28, 0.09, 1.25), bodyMat);
    roof.position.set(0, 1.18, 0.2);
    root.add(roof);
  } else {
    // 'sedan'
    length = 4.45;
    width = 1.84;
    height = 1.44;
    const lower = new THREE.Mesh(new THREE.BoxGeometry(width, 0.62, length), bodyMat);
    lower.position.y = 0.50;
    lower.castShadow = true;
    root.add(lower);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.56, 2.15), glassMat);
    cabin.position.set(0, 1.05, 0.12);
    root.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.1, 1.55), bodyMat);
    roof.position.set(0, 1.33, 0.15);
    root.add(roof);
  }

  // Headlights (-Z) & Taillights (+Z)
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 1.8 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1a33, emissive: 0xff1122, emissiveIntensity: 2.0 });

  const hlGeo = new THREE.BoxGeometry(0.32, 0.12, 0.08);
  const hlL = new THREE.Mesh(hlGeo, hlMat);
  hlL.position.set(-width * 0.34, 0.52, -length * 0.5);
  const hlR = new THREE.Mesh(hlGeo, hlMat);
  hlR.position.set(width * 0.34, 0.52, -length * 0.5);

  const tlL = new THREE.Mesh(hlGeo, tlMat);
  tlL.position.set(-width * 0.34, 0.58, length * 0.5);
  const tlR = new THREE.Mesh(hlGeo, tlMat);
  tlR.position.set(width * 0.34, 0.58, length * 0.5);
  root.add(hlL, hlR, tlL, tlR);

  // Wheels
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.255, 12);
  hubGeo.rotateZ(Math.PI / 2);

  const zOff = type === 'truck' ? 2.0 : 1.35;
  const xOff = width * 0.5 - 0.08;
  for (const [wx, wz] of [
    [-xOff, -zOff],
    [xOff, -zOff],
    [-xOff, zOff],
    [xOff, zOff],
  ]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.34, wz);
    wg.add(new THREE.Mesh(wheelGeo, tireMat));
    wg.add(new THREE.Mesh(hubGeo, rimMat));
    root.add(wg);
    wheels.push(wg);
  }

  return {
    root,
    wheels,
    width,
    length,
    height,
    type,
  };
}
