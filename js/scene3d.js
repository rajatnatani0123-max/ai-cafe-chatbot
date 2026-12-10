import * as THREE from '../vendor/three.module.min.js';

const MOODS = {
  nocturne: {
    keyColor: 0xffd296,
    keyIntensity: 3.1,
    rimColor: 0xd49442,
    rimIntensity: 2.8,
    fillColor: 0x3b2718,
    fillIntensity: 1.1,
    ambientColor: 0x261a12,
    ambientIntensity: 0.9,
    cremaTint: new THREE.Color('#c8823c'),
    exposure: 1.16,
  },
  dawn: {
    keyColor: 0xfff0d8,
    keyIntensity: 3.6,
    rimColor: 0xe6b472,
    rimIntensity: 2.3,
    fillColor: 0x6b4730,
    fillIntensity: 1.5,
    ambientColor: 0x3d2a1c,
    ambientIntensity: 1.25,
    cremaTint: new THREE.Color('#dba058'),
    exposure: 1.28,
  },
  origin: {
    keyColor: 0xf4c474,
    keyIntensity: 3.4,
    rimColor: 0x9c6c34,
    rimIntensity: 3.2,
    fillColor: 0x1b2b22,
    fillIntensity: 1.15,
    ambientColor: 0x171b16,
    ambientIntensity: 0.85,
    cremaTint: new THREE.Color('#b6702d'),
    exposure: 1.12,
  },
};

/**
 * Builds a procedural studio reflection environment using PMREMGenerator
 * so metallic gold rims and glazed porcelain catch realistic highlights
 * without external HDR network requests.
 */
function createStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0806);

  const panelGeo = new THREE.PlaneGeometry(1, 1);

  const makePanel = (color, intensity, pos, scale, lookAt) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(panelGeo, mat);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Warm gold overhead strip light
  makePanel(0xffe0b2, 4.2, [0, 8, 1], [10, 3.2, 1], [0, 0, 0]);
  // Key studio softbox on upper right
  makePanel(0xf5c882, 3.4, [7, 4, 5], [5, 6, 1], [0, 0, 0]);
  // Subtle warm rim strip on left back
  makePanel(0xc4823a, 2.6, [-7, 3, -4], [4.5, 5, 1], [0, 0, 0]);
  // Soft ivory bounce below
  makePanel(0x3a2819, 1.2, [0, -6, 2], [12, 12, 1], [0, 0, 0]);

  const rt = pmrem.fromScene(envScene, 0.04);
  panelGeo.dispose();
  pmrem.dispose();
  return rt.texture;
}

/**
 * Creates a sculpted 3D roasted coffee bean geometry with flat underside and center crease.
 */
function createCoffeeBeanGeometry() {
  const geo = new THREE.SphereGeometry(1, 24, 18);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Elongate along Z, compress thickness along Y, shape width along X
    let x = v.x * 0.68;
    let y = v.y * 0.44;
    let z = v.z * 0.96;

    // Flatten underside & sculpt signature S-curve crease
    if (y < 0) {
      y *= 0.42;
      const creaseCenter = Math.sin(z * 1.45) * 0.065;
      const distFromCrease = Math.abs(x - creaseCenter);
      const creaseDepth = Math.exp(-distFromCrease * distFromCrease * 28.0) * 0.14;
      y += creaseDepth;
    }

    // Subtle organic taper toward poles
    const poleFactor = 1.0 - 0.12 * (z * z);
    x *= poleFactor;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom GLSL shader for animated tiger-striped espresso crema.
 */
function createCremaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color('#c8823c') },
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        float dist = length(uv - 0.5) * 2.0;
        p.z += sin(dist * 10.0 - uTime * 1.6) * 0.006 * (1.0 - dist);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uTint;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float r = length(centered);
        float angle = atan(centered.y, centered.x);

        // Gentle rotating swirl
        float swirl = angle + r * 3.4 - uTime * 0.18;
        vec2 warp = vec2(cos(swirl), sin(swirl)) * r * 2.6;
        float n1 = noise(warp + uTime * 0.08);
        float n2 = noise(warp * 2.3 - uTime * 0.12);
        float tiger = smoothstep(0.28, 0.78, n1 * 0.65 + n2 * 0.35);

        vec3 darkEspresso = vec3(0.11, 0.055, 0.025);
        vec3 hazelnut = uTint * 0.72;
        vec3 goldenFoam = uTint * 1.18 + vec3(0.08, 0.05, 0.02);

        vec3 col = mix(darkEspresso, hazelnut, tiger);
        // Brighter golden crema ring near porcelain wall
        float rimFoam = smoothstep(0.58, 0.96, r);
        col = mix(col, goldenFoam, rimFoam * 0.68);
        // Subtle specular sheen highlight
        float sheen = exp(-pow(length(centered - vec2(-0.28, 0.32)) * 2.3, 2.0)) * 0.24;
        col += vec3(1.0, 0.88, 0.68) * sheen;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Creates rising soft volumetric-style steam particles above the espresso cup.
 */
function createSteamSystem() {
  const count = 42;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    seeds[i] = Math.random();
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * 0.38;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.random() * 1.9;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.24 },
    },
    vertexShader: `
      attribute float aSeed;
      varying float vLife;
      varying float vSeed;
      uniform float uTime;

      void main() {
        vSeed = aSeed;
        float life = fract(aSeed + uTime * 0.12);
        vLife = life;

        vec3 p = position;
        p.y = 0.72 + life * 2.1;
        p.x += sin(uTime * 0.9 + aSeed * 18.0 + life * 4.0) * (0.12 + life * 0.28);
        p.z += cos(uTime * 0.75 + aSeed * 12.0 + life * 3.5) * (0.10 + life * 0.22);

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = (62.0 + life * 110.0) * (1.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying float vLife;
      varying float vSeed;
      uniform float uOpacity;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        float soft = pow(1.0 - d * 2.0, 2.2);
        float fadeIn = smoothstep(0.0, 0.22, vLife);
        float fadeOut = 1.0 - smoothstep(0.55, 1.0, vLife);
        float alpha = soft * fadeIn * fadeOut * uOpacity;

        vec3 steamCol = mix(vec3(0.95, 0.84, 0.68), vec3(0.84, 0.66, 0.42), vSeed);
        gl_FragColor = vec4(steamCol, alpha);
      }
    `,
  });

  return { points: new THREE.Points(geo, mat), material: mat, geometry: geo };
}

/**
 * Builds the complete Atelier Espresso Vessel (cup, gold rim, handle, saucer, crema, steam).
 */
function createEspressoVessel() {
  const vesselGroup = new THREE.Group();

  const obsidianPorcelain = new THREE.MeshPhysicalMaterial({
    color: 0x15100d,
    roughness: 0.3,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.25,
  });

  const antiqueGold = new THREE.MeshStandardMaterial({
    color: 0xd9a659,
    metalness: 0.92,
    roughness: 0.2,
    envMapIntensity: 1.5,
  });

  // 1. Sculpted Espresso Cup via LatheGeometry
  const cupProfile = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.42, 0.02),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.62, 0.42),
    new THREE.Vector2(0.74, 0.82),
    new THREE.Vector2(0.77, 1.06),
    new THREE.Vector2(0.75, 1.12),
    new THREE.Vector2(0.69, 1.11),
    new THREE.Vector2(0.66, 0.86),
    new THREE.Vector2(0.52, 0.34),
    new THREE.Vector2(0.32, 0.16),
    new THREE.Vector2(0.0, 0.15),
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, 64);
  const cupMesh = new THREE.Mesh(cupGeo, obsidianPorcelain);
  vesselGroup.add(cupMesh);

  // Gold Rim & Base Collar
  const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.022, 16, 72), antiqueGold);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 1.11;
  vesselGroup.add(rimTorus);

  const footTorus = new THREE.Mesh(new THREE.TorusGeometry(0.445, 0.015, 12, 64), antiqueGold);
  footTorus.rotation.x = Math.PI / 2;
  footTorus.position.y = 0.05;
  vesselGroup.add(footTorus);

  // 2. Sculpted Handle
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.71, 0.92, 0),
    new THREE.Vector3(1.06, 0.94, 0),
    new THREE.Vector3(1.13, 0.65, 0),
    new THREE.Vector3(0.95, 0.39, 0),
    new THREE.Vector3(0.56, 0.31, 0),
  ]);
  const handleGeo = new THREE.TubeGeometry(handleCurve, 40, 0.064, 16, false);
  const handleMesh = new THREE.Mesh(handleGeo, obsidianPorcelain);
  vesselGroup.add(handleMesh);

  // 3. Matching Porcelain Saucer
  const saucerProfile = [
    new THREE.Vector2(0.0, -0.06),
    new THREE.Vector2(0.54, -0.06),
    new THREE.Vector2(0.66, -0.03),
    new THREE.Vector2(1.24, 0.06),
    new THREE.Vector2(1.38, 0.11),
    new THREE.Vector2(1.37, 0.14),
    new THREE.Vector2(1.22, 0.10),
    new THREE.Vector2(0.64, 0.02),
    new THREE.Vector2(0.48, 0.01),
    new THREE.Vector2(0.0, 0.01),
  ];
  const saucerMesh = new THREE.Mesh(new THREE.LatheGeometry(saucerProfile, 64), obsidianPorcelain);
  saucerMesh.position.y = -0.02;
  vesselGroup.add(saucerMesh);

  const saucerRim = new THREE.Mesh(new THREE.TorusGeometry(1.37, 0.014, 12, 80), antiqueGold);
  saucerRim.rotation.x = Math.PI / 2;
  saucerRim.position.y = 0.105;
  vesselGroup.add(saucerRim);

  // 4. Espresso Liquid & Animated GLSL Crema
  const cremaMat = createCremaMaterial();
  const cremaMesh = new THREE.Mesh(new THREE.CircleGeometry(0.675, 64), cremaMat);
  cremaMesh.rotation.x = -Math.PI / 2;
  cremaMesh.position.y = 0.96;
  vesselGroup.add(cremaMesh);

  // 5. Rising Steam Wisps
  const steam = createSteamSystem();
  vesselGroup.add(steam.points);

  // Subtle brushed dark pedestal halo beneath saucer
  const haloGeo = new THREE.RingGeometry(1.42, 2.35, 64);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xd4a45a,
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.y = -0.08;
  vesselGroup.add(haloMesh);

  return { vesselGroup, cremaMat, steam };
}

/**
 * Initializes the interactive 3D WebGL stage.
 */
export function initAtelier3D(canvas, fallbackEl) {
  if (!canvas) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    if (fallbackEl) fallbackEl.classList.add('active');
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = MOODS.nocturne.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = createStudioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(
    36,
    window.innerWidth / window.innerHeight,
    0.1,
    60
  );
  camera.position.set(0, 1.45, 6.4);

  // Studio Lights
  const ambientLight = new THREE.AmbientLight(MOODS.nocturne.ambientColor, MOODS.nocturne.ambientIntensity);
  scene.add(ambientLight);

  const keyLight = new THREE.SpotLight(MOODS.nocturne.keyColor, MOODS.nocturne.keyIntensity, 24, Math.PI / 4, 0.55, 1.2);
  keyLight.position.set(4.5, 5.2, 4.8);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(MOODS.nocturne.rimColor, MOODS.nocturne.rimIntensity, 18, 1.4);
  rimLight.position.set(-4.2, 2.8, -3.2);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(MOODS.nocturne.fillColor, MOODS.nocturne.fillIntensity, 16, 1.5);
  fillLight.position.set(-3.2, -1.2, 3.8);
  scene.add(fillLight);

  // Root Assembly positioned smoothly according to viewport & scroll
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  const { vesselGroup, cremaMat, steam } = createEspressoVessel();
  vesselGroup.position.set(0, -0.55, 0);
  worldRoot.add(vesselGroup);

  // Orbiting 3D Roasted Coffee Beans
  const beanGroup = new THREE.Group();
  worldRoot.add(beanGroup);

  const beanGeo = createCoffeeBeanGeometry();
  const beanMat = new THREE.MeshPhysicalMaterial({
    color: 0x2c190e,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    envMapIntensity: 1.2,
  });

  const beans = [];
  const beanCount = 18;
  for (let i = 0; i < beanCount; i++) {
    const mesh = new THREE.Mesh(beanGeo, beanMat);
    const scale = 0.14 + (i % 4) * 0.025;
    mesh.scale.setScalar(scale);

    const orbitRadius = 1.68 + (i % 3) * 0.38;
    const baseAngle = (i / beanCount) * Math.PI * 2;
    const heightOffset = -0.35 + ((i * 7) % 11) * 0.14;
    const tiltSpeed = 0.35 + (i % 5) * 0.12;

    mesh.rotation.set(i * 0.8, i * 1.1, i * 0.4);
    beanGroup.add(mesh);

    beans.push({
      mesh,
      orbitRadius,
      baseAngle,
      heightOffset,
      speed: 0.14 + (i % 3) * 0.04,
      tiltSpeed,
    });
  }

  // Atmospheric Golden Dust Motes
  const dustCount = 140;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 14;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 8;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xe6be7a,
    size: 0.032,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  // Interactive & Scroll State
  const state = {
    scrollProgress: 0,
    ritualStage: 0,
    inRitualSection: false,
    pointerX: 0,
    pointerY: 0,
    dragYaw: -0.45,
    dragPitch: 0.16,
    targetYaw: -0.45,
    targetPitch: 0.16,
    isDragging: false,
    moodTarget: MOODS.nocturne,
    rafId: null,
    disposed: false,
  };

  function getDesktopHeroXOffset() {
    if (window.innerWidth <= 780) return 0;
    if (window.innerWidth <= 1080) return 1.15;
    return 1.55;
  }

  function applyMoodImmediate(moodKey) {
    const m = MOODS[moodKey] || MOODS.nocturne;
    state.moodTarget = m;
  }

  function handleResize() {
    if (state.disposed) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function handlePointerMove(e) {
    state.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    state.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('pointermove', handlePointerMove, { passive: true });

  function bindHeroStage(stageEl) {
    if (!stageEl) return;
    let lastX = 0;
    let lastY = 0;

    stageEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a')) return;
      state.isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      stageEl.classList.add('is-dragging');
      if (stageEl.setPointerCapture) {
        try { stageEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    stageEl.addEventListener('pointermove', (e) => {
      if (!state.isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.targetYaw += dx * 0.0085;
      state.targetPitch = THREE.MathUtils.clamp(state.targetPitch + dy * 0.0055, -0.25, 0.65);
    });

    const endDrag = () => {
      state.isDragging = false;
      stageEl.classList.remove('is-dragging');
    };

    stageEl.addEventListener('pointerup', endDrag);
    stageEl.addEventListener('pointercancel', endDrag);
  }

  const clock = new THREE.Clock();
  const targetCamPos = new THREE.Vector3(0, 1.55, 6.4);
  const targetLookAt = new THREE.Vector3(0, 0.05, 0);
  const currentLookAt = new THREE.Vector3(0, 0.05, 0);
  const targetColorKey = new THREE.Color();
  const targetColorRim = new THREE.Color();

  function renderFrame() {
    if (state.disposed) return;

    const elapsed = reducedMotion ? 0 : clock.getElapsedTime();

    // Update GLSL shaders
    cremaMat.uniforms.uTime.value = elapsed;
    steam.material.uniforms.uTime.value = elapsed;
    cremaMat.uniforms.uTint.value.lerp(state.moodTarget.cremaTint, 0.05);

    // Smooth lighting mood transitions
    targetColorKey.setHex(state.moodTarget.keyColor);
    targetColorRim.setHex(state.moodTarget.rimColor);
    keyLight.color.lerp(targetColorKey, 0.06);
    rimLight.color.lerp(targetColorRim, 0.06);
    keyLight.intensity = THREE.MathUtils.lerp(keyLight.intensity, state.moodTarget.keyIntensity, 0.06);
    rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, state.moodTarget.rimIntensity, 0.06);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(
      renderer.toneMappingExposure,
      state.moodTarget.exposure,
      0.06
    );

    // Compute camera & worldRoot choreography based on scroll & ritual stage
    const p = state.scrollProgress;
    const heroX = getDesktopHeroXOffset();

    // Smoothly transition vessel horizontal placement as user scrolls down
    let desiredWorldX = THREE.MathUtils.lerp(heroX, 0, Math.min(1, p * 2.2));
    let desiredWorldY = THREE.MathUtils.lerp(0.0, -0.15, p);

    // Camera choreography
    if (p > 0.34 && p < 0.72 && window.innerWidth > 1080) {
      // During Ritual section, frame slightly left inside aperture
      desiredWorldX = -1.2;
      if (state.ritualStage === 0) {
        targetCamPos.set(0.15, 1.35, 6.35);
        targetLookAt.set(desiredWorldX, 0.15, 0);
      } else if (state.ritualStage === 1) {
        targetCamPos.set(1.2, 2.05, 5.2);
        targetLookAt.set(desiredWorldX, 0.25, 0);
      } else {
        targetCamPos.set(-0.2, 1.75, 4.35);
        targetLookAt.set(desiredWorldX, 0.42, 0);
      }
    } else {
      const camZ = THREE.MathUtils.lerp(6.4, 7.6, p);
      const camY = THREE.MathUtils.lerp(1.55, 1.9, p);
      targetCamPos.set(state.pointerX * 0.35, camY - state.pointerY * 0.2, camZ);
      targetLookAt.set(0, 0.02, 0);
    }

    worldRoot.position.x = THREE.MathUtils.lerp(worldRoot.position.x, desiredWorldX, 0.06);
    worldRoot.position.y = THREE.MathUtils.lerp(worldRoot.position.y, desiredWorldY, 0.06);

    camera.position.lerp(targetCamPos, 0.06);
    currentLookAt.lerp(targetLookAt, 0.06);
    camera.lookAt(currentLookAt);

    // Gentle auto-drift + interactive drag rotation
    if (!state.isDragging && !reducedMotion) {
      state.targetYaw += 0.0022;
    }
    state.dragYaw = THREE.MathUtils.lerp(state.dragYaw, state.targetYaw + state.pointerX * 0.22, 0.08);
    state.dragPitch = THREE.MathUtils.lerp(state.dragPitch, state.targetPitch + state.pointerY * 0.08, 0.08);

    vesselGroup.rotation.y = state.dragYaw;
    vesselGroup.rotation.x = state.dragPitch * 0.45;
    vesselGroup.position.y = -0.55 + Math.sin(elapsed * 0.9) * 0.045;

    // Animate orbiting roasted coffee beans
    const beanRadiusBoost = state.ritualStage === 1 ? 0.88 : state.ritualStage === 0 ? 1.12 : 1.0;
    const beanSpeedBoost = state.ritualStage === 1 ? 1.75 : 1.0;

    for (let i = 0; i < beans.length; i++) {
      const b = beans[i];
      const ang = b.baseAngle + elapsed * b.speed * beanSpeedBoost;
      const rad = b.orbitRadius * beanRadiusBoost;
      b.mesh.position.set(
        Math.cos(ang) * rad,
        b.heightOffset + Math.sin(elapsed * 0.8 + i) * 0.14,
        Math.sin(ang) * rad
      );
      b.mesh.rotation.x += 0.005 * b.tiltSpeed;
      b.mesh.rotation.y += 0.007 * b.tiltSpeed;
    }

    // Subtle rotation of atmospheric dust motes
    dustPoints.rotation.y = elapsed * 0.025;

    renderer.render(scene, camera);
  }

  function animate() {
    if (state.disposed) return;
    renderFrame();
    if (!reducedMotion && !document.hidden) {
      state.rafId = requestAnimationFrame(animate);
    }
  }

  function handleVisibility() {
    if (document.hidden) {
      if (state.rafId) cancelAnimationFrame(state.rafId);
      state.rafId = null;
    } else if (!reducedMotion && !state.disposed) {
      clock.getDelta();
      animate();
    }
  }

  document.addEventListener('visibilitychange', handleVisibility);

  // Start rendering
  renderFrame();
  if (!reducedMotion) {
    state.rafId = requestAnimationFrame(animate);
  }

  return {
    bindHeroStage,
    setMood: applyMoodImmediate,
    setRitualStage(stageIndex) {
      state.ritualStage = Number(stageIndex) || 0;
      if (reducedMotion) renderFrame();
    },
    setScrollProgress(progress) {
      state.scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
      if (reducedMotion) renderFrame();
    },
    destroy() {
      state.disposed = true;
      if (state.rafId) cancelAnimationFrame(state.rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibility);
      renderer.dispose();
    },
  };
}
