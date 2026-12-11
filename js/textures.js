/**
 * EXTREME RACING 3D - Procedural HD PBR Textures & Environment Reflections
 */
import * as THREE from 'three';

export function createRoadTextures(maxAnisotropy = 8) {
  const width = 1024;
  const height = 1024;

  // Diffuse Asphalt + Lane Markings
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = width;
  diffCanvas.height = height;
  const ctx = diffCanvas.getContext('2d');

  // Roughness Map
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 512;
  roughCanvas.height = 512;
  const rCtx = roughCanvas.getContext('2d');

  // Base dark asphalt
  ctx.fillStyle = '#1b1f27';
  ctx.fillRect(0, 0, width, height);

  rCtx.fillStyle = '#a8a8a8';
  rCtx.fillRect(0, 0, 512, 512);

  // Aggregate asphalt grain
  for (let i = 0; i < 42000; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const shade = 20 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const val = 110 + Math.floor(Math.random() * 110);
    rCtx.fillStyle = `rgb(${val},${val},${val})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  // Shoulders (left & right ~9.5% of roadWidth 18.8 -> 1.8/18.8 = 0.0957)
  const shoulderPx = Math.floor(width * (1.8 / 18.8));
  ctx.fillStyle = '#14171d';
  ctx.fillRect(0, 0, shoulderPx, height);
  ctx.fillRect(width - shoulderPx, 0, shoulderPx, height);

  // Subtle darker tire-wear tracks in each of the 4 lanes
  const laneAreaWidth = width - shoulderPx * 2;
  const lanePx = laneAreaWidth / 4;
  for (let l = 0; l < 4; l++) {
    const lx = shoulderPx + l * lanePx;
    const grad1 = ctx.createLinearGradient(lx + lanePx * 0.2, 0, lx + lanePx * 0.4, 0);
    grad1.addColorStop(0, 'rgba(0,0,0,0)');
    grad1.addColorStop(0.5, 'rgba(6,8,12,0.34)');
    grad1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad1;
    ctx.fillRect(lx + lanePx * 0.15, 0, lanePx * 0.3, height);

    const grad2 = ctx.createLinearGradient(lx + lanePx * 0.6, 0, lx + lanePx * 0.8, 0);
    grad2.addColorStop(0, 'rgba(0,0,0,0)');
    grad2.addColorStop(0.5, 'rgba(6,8,12,0.34)');
    grad2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad2;
    ctx.fillRect(lx + lanePx * 0.55, 0, lanePx * 0.3, height);

    // Glossy polished tire wear in roughness map (darker = smoother/more reflective)
    rCtx.fillStyle = 'rgba(70,70,70,0.28)';
    const rx = (lx / width) * 512;
    const rLane = (lanePx / width) * 512;
    rCtx.fillRect(rx + rLane * 0.22, 0, rLane * 0.14, 512);
    rCtx.fillRect(rx + rLane * 0.64, 0, rLane * 0.14, 512);
  }

  // Rumble strips along outer edges (red & white alternating)
  const stripeCount = 16;
  const stripeH = height / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e62e3d' : '#eef3fa';
    ctx.fillRect(0, i * stripeH, 24, stripeH);
    ctx.fillRect(width - 24, i * stripeH, 24, stripeH);
  }

  // Solid amber/yellow edge boundary lines
  ctx.fillStyle = '#f5b82e';
  ctx.fillRect(shoulderPx - 10, 0, 11, height);
  ctx.fillRect(width - shoulderPx - 1, 0, 11, height);

  // Crisp dashed white lane dividers (3 dividers between 4 lanes)
  ctx.fillStyle = '#e8eef8';
  const dashCount = 4;
  const dashStep = height / dashCount;
  const dashLen = dashStep * 0.52;
  for (let d = 1; d <= 3; d++) {
    const dx = shoulderPx + d * lanePx - 5;
    for (let i = 0; i < dashCount; i++) {
      ctx.fillRect(dx, i * dashStep + dashStep * 0.18, 10, dashLen);
    }
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(1, 4);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

export function createCarbonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#12151c';
  ctx.fillRect(0, 0, 64, 64);

  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = '#252a36';
      ctx.fillRect(x, y, 4, 4);
      ctx.fillStyle = '#1b1f29';
      ctx.fillRect(x + 4, y + 4, 4, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingTexture(accentHex = '#48c6ff') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#131926';
  ctx.fillRect(0, 0, 256, 512);

  // Subtle concrete/steel vertical mullions
  ctx.fillStyle = '#1d2536';
  for (let x = 0; x < 256; x += 32) {
    ctx.fillRect(x, 0, 4, 512);
  }

  // Lit & unlit reflective glass windows
  for (let y = 12; y < 500; y += 20) {
    for (let x = 8; x < 248; x += 24) {
      const r = Math.random();
      if (r < 0.28) {
        ctx.fillStyle = '#ffe4a8';
      } else if (r < 0.44) {
        ctx.fillStyle = accentHex;
      } else if (r < 0.72) {
        ctx.fillStyle = '#2b3b55';
      } else {
        ctx.fillStyle = '#182130';
      }
      ctx.fillRect(x, y, 14, 11);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRadialGlowTexture(innerColor, midColor, outerColor = 'rgba(0,0,0,0)') {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, midColor);
  grad.addColorStop(1, outerColor);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an HDR-like procedural reflection cubemap via PMREMGenerator
 * so clearcoat car paint & glass show realistic sky, sun, and horizon streaks.
 */
export function createShowroomEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  // Sky-to-ground gradient sphere
  const skyGeo = new THREE.SphereGeometry(50, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(0x0c1e4a) },
      horizonColor: { value: new THREE.Color(0xff9b54) },
      groundColor: { value: new THREE.Color(0x111520) },
    },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      varying vec3 vPos;
      void main() {
        float h = normalize(vPos).y;
        vec3 col = mix(horizonColor, topColor, smoothstep(0.0, 0.55, max(h, 0.0)));
        col = mix(groundColor, col, smoothstep(-0.18, 0.05, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  // Bright overhead studio light strips for crisp car body highlights
  const stripMat1 = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const stripMat2 = new THREE.MeshBasicMaterial({ color: 0x66e0ff });
  const stripMat3 = new THREE.MeshBasicMaterial({ color: 0xffb366 });

  const strip1 = new THREE.Mesh(new THREE.PlaneGeometry(36, 4), stripMat1);
  strip1.position.set(0, 22, 0);
  strip1.rotation.x = Math.PI / 2;
  envScene.add(strip1);

  const strip2 = new THREE.Mesh(new THREE.PlaneGeometry(34, 3), stripMat2);
  strip2.position.set(-18, 12, 0);
  strip2.rotation.y = Math.PI / 2;
  envScene.add(strip2);

  const strip3 = new THREE.Mesh(new THREE.PlaneGeometry(34, 3), stripMat3);
  strip3.position.set(18, 12, 0);
  strip3.rotation.y = -Math.PI / 2;
  envScene.add(strip3);

  const envRT = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  skyGeo.dispose();
  skyMat.dispose();

  return envRT.texture;
}
