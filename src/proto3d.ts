import * as THREE from 'three';

/**
 * Prototipo Motor 3D Cel-Shaded estilo Guilty Gear Strive (Three.js WebGL)
 * - MeshToonMaterial con mapa de 3 bandas nítidas (anime cel-shading real)
 * - Contornos de tinta negra con técnica Inverted-Hull (BackSide)
 * - Estadio 3D con césped texturizado, arcos 3D, gradas, público y torres de reflectores
 * - Cámara 2.5D dinámica con zoom cinematográfico en Súper Tiros (Overdrive) + Hit-Stop + KO 3D
 */

const viewport = document.getElementById('viewport') as HTMLDivElement;
const fpsBadge = document.getElementById('fps-badge') as HTMLDivElement;
const calloutEl = document.getElementById('gg-callout') as HTMLDivElement;
const calloutTitle = document.getElementById('callout-title') as HTMLHeadingElement;
const calloutSub = document.getElementById('callout-sub') as HTMLParagraphElement;
const btnAtmo = document.getElementById('btn-atmo') as HTMLButtonElement;
const btnCam = document.getElementById('btn-cam') as HTMLButtonElement;

// --- RENDERER WEBGL ---
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 220);
camera.position.set(0, 14, 24);

// --- MAPA DE 3 BANDAS PARA ANIME CEL-SHADING (Estilo Guilty Gear) ---
function createToonGradient(): THREE.DataTexture {
  const data = new Uint8Array([
    85, 85, 85, 255, // sombra profunda
    185, 185, 185, 255, // tono medio
    255, 255, 255, 255, // luz brillante
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}
const toonGradient = createToonGradient();

const outlineMat = new THREE.MeshBasicMaterial({
  color: 0x090d16,
  side: THREE.BackSide,
});

function toonMat(color: number, emissive = 0x000000, emissiveIntensity = 0): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient,
    emissive,
    emissiveIntensity,
  });
}

/** Añade un contorno de tinta negra estilo Guilty Gear (Inverted-Hull) a cualquier mesh */
function addInkOutline(mesh: THREE.Mesh, thickness = 1.09): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(thickness);
  mesh.add(outline);
  return mesh;
}

// --- ILUMINACIÓN + ATMÓSFERAS ANIME ---
type AtmosphereMode = 'sunset' | 'night' | 'storm';
let atmoMode: AtmosphereMode = 'sunset';
let camStyle: '2.5d' | 'dynamic' = '2.5d';

const hemiLight = new THREE.HemisphereLight(0xffedd5, 0x1e3a2f, 0.85);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.0);
sunLight.position.set(16, 28, 18);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 90;
sunLight.shadow.camera.left = -28;
sunLight.shadow.camera.right = 28;
sunLight.shadow.camera.top = 20;
sunLight.shadow.camera.bottom = -20;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
rimLight.position.set(-18, 12, -16);
scene.add(rimLight);

const stormFlashLight = new THREE.PointLight(0xe0f2fe, 0, 120);
stormFlashLight.position.set(0, 26, 0);
scene.add(stormFlashLight);

function applyAtmosphere(mode: AtmosphereMode): void {
  atmoMode = mode;
  if (mode === 'sunset') {
    scene.background = new THREE.Color(0x1f1638);
    scene.fog = new THREE.Fog(0x2d1b4e, 38, 115);
    hemiLight.color.setHex(0xffd7a8);
    hemiLight.groundColor.setHex(0x14532d);
    hemiLight.intensity = 0.95;
    sunLight.color.setHex(0xffdfa8);
    sunLight.intensity = 2.1;
    rimLight.color.setHex(0xf472b6);
    rimLight.intensity = 0.95;
    btnAtmo.textContent = '🌅 Atardecer Anime';
  } else if (mode === 'night') {
    scene.background = new THREE.Color(0x070d1f);
    scene.fog = new THREE.Fog(0x0a132c, 36, 110);
    hemiLight.color.setHex(0x93c5fd);
    hemiLight.groundColor.setHex(0x064e3b);
    hemiLight.intensity = 0.8;
    sunLight.color.setHex(0xe0f2fe);
    sunLight.intensity = 1.9;
    rimLight.color.setHex(0x38bdf8);
    rimLight.intensity = 1.3;
    btnAtmo.textContent = '🌃 Estadio Noche';
  } else {
    scene.background = new THREE.Color(0x0b1220);
    scene.fog = new THREE.Fog(0x111827, 28, 95);
    hemiLight.color.setHex(0x64748b);
    hemiLight.groundColor.setHex(0x0f291e);
    hemiLight.intensity = 0.7;
    sunLight.color.setHex(0xbae6fd);
    sunLight.intensity = 1.35;
    rimLight.color.setHex(0x38bdf8);
    rimLight.intensity = 1.5;
    btnAtmo.textContent = '⛈️ Tormenta Eléctrica';
  }
}

// --- ESTADIO 3D: CÉSPED TEXTURIZADO HD + LÍNEAS + ARCOS 3D + GRADAS ---
const PITCH_W = 42;
const PITCH_D = 22;

function createPitchTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const g = c.getContext('2d')!;

  // Franjas de césped sintético vibrante
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 === 0 ? '#1e8e3e' : '#197a34';
    g.fillRect((i * c.width) / stripes, 0, c.width / stripes + 1, c.height);
  }

  // Micro-textura de briznas de césped
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * c.width;
    const y = Math.random() * c.height;
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
    g.fillRect(x, y, 2, 2);
  }

  // Líneas reglamentarias blancas nítidas
  g.strokeStyle = 'rgba(255,255,255,0.94)';
  g.lineWidth = 7;
  const pad = 26;
  g.strokeRect(pad, pad, c.width - pad * 2, c.height - pad * 2);

  // Línea media y círculo central
  g.beginPath();
  g.moveTo(c.width / 2, pad);
  g.lineTo(c.width / 2, c.height - pad);
  g.stroke();

  g.beginPath();
  g.arc(c.width / 2, c.height / 2, 68, 0, Math.PI * 2);
  g.stroke();

  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(c.width / 2, c.height / 2, 7, 0, Math.PI * 2);
  g.fill();

  // Áreas grandes y chicas
  g.strokeRect(pad, c.height / 2 - 122, 138, 244);
  g.strokeRect(c.width - pad - 138, c.height / 2 - 122, 138, 244);
  g.strokeRect(pad, c.height / 2 - 64, 54, 128);
  g.strokeRect(c.width - pad - 54, c.height / 2 - 64, 54, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

const pitchMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(PITCH_W, PITCH_D),
  new THREE.MeshToonMaterial({ map: createPitchTexture(), gradientMap: toonGradient })
);
pitchMesh.rotation.x = -Math.PI / 2;
pitchMesh.receiveShadow = true;
scene.add(pitchMesh);

// Borde exterior oscuro del estadio
const surroundMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(PITCH_W + 26, PITCH_D + 24),
  toonMat(0x0f172a)
);
surroundMesh.rotation.x = -Math.PI / 2;
surroundMesh.position.y = -0.05;
surroundMesh.receiveShadow = true;
scene.add(surroundMesh);

// Vallas LED luminosas alrededor del campo
function createAdBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, c.width, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.25, '#1d4ed8');
  grad.addColorStop(0.5, '#0f172a');
  grad.addColorStop(0.75, '#dc2626');
  grad.addColorStop(1, '#0f172a');
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fde047';
  g.font = '900 32px sans-serif';
  g.textAlign = 'center';
  g.fillText('★ SUPER KO SOCCER 3D ★   LAW GAMES   ★ OVERDRIVE CUP ★', c.width / 2, 43);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

const ledBoard = new THREE.Mesh(
  new THREE.BoxGeometry(PITCH_W + 1, 1.35, 0.35),
  new THREE.MeshBasicMaterial({ map: createAdBoardTexture() })
);
ledBoard.position.set(0, 0.68, -PITCH_D / 2 - 1.1);
scene.add(ledBoard);

// Gradas 3D escalonadas con público anime colorido
const standsGroup = new THREE.Group();
for (let tier = 0; tier < 4; tier++) {
  const step = new THREE.Mesh(
    new THREE.BoxGeometry(PITCH_W + 8, 1.1, 2.2),
    toonMat(tier % 2 === 0 ? 0x1e293b : 0x334155)
  );
  step.position.set(0, 1.1 + tier * 1.15, -PITCH_D / 2 - 3.2 - tier * 2.1);
  step.receiveShadow = true;
  standsGroup.add(step);

  // Espectadores estilizados en la grada
  const crowdColors = [0xfacc15, 0x38bdf8, 0xf43f5e, 0x4ade80, 0xffffff, 0xf97316];
  for (let i = -20; i <= 20; i += 1.45) {
    if (Math.random() < 0.22) continue;
    const fan = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.72, 0.4),
      toonMat(crowdColors[Math.floor(Math.random() * crowdColors.length)])
    );
    fan.position.set(i + (Math.random() - 0.5) * 0.4, 2.0 + tier * 1.15, -PITCH_D / 2 - 3.0 - tier * 2.1);
    fan.userData.phase = Math.random() * Math.PI * 2;
    fan.userData.baseY = fan.position.y;
    standsGroup.add(fan);
  }
}
scene.add(standsGroup);

// 4 Torres de reflectores de estadio en las esquinas
const towerPositions: Array<[number, number]> = [
  [-PITCH_W / 2 - 3, -PITCH_D / 2 - 3],
  [PITCH_W / 2 + 3, -PITCH_D / 2 - 3],
  [-PITCH_W / 2 - 3, PITCH_D / 2 + 3],
  [PITCH_W / 2 + 3, PITCH_D / 2 + 3],
];
towerPositions.forEach(([tx, tz]) => {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 14, 8), toonMat(0x475569));
  pole.position.set(tx, 7, tz);
  scene.add(pole);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 1.4, 0.6),
    new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
  );
  head.position.set(tx, 14.2, tz);
  head.lookAt(0, 0, 0);
  scene.add(head);
});

// Arcos 3D con postes cilíndricos y red semitransparente
function buildGoal3D(side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  const postMat = toonMat(0xf8fafc);
  const goalH = 3.6;
  const goalW = 7.4;
  const goalD = 2.4;

  const postGeo = new THREE.CylinderGeometry(0.14, 0.14, goalH, 10);
  const p1 = addInkOutline(new THREE.Mesh(postGeo, postMat), 1.18);
  p1.position.set(0, goalH / 2, -goalW / 2);
  p1.castShadow = true;
  const p2 = addInkOutline(new THREE.Mesh(postGeo, postMat), 1.18);
  p2.position.set(0, goalH / 2, goalW / 2);
  p2.castShadow = true;

  const bar = addInkOutline(
    new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, goalW + 0.25, 10), postMat),
    1.18
  );
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0, goalH, 0);
  bar.castShadow = true;

  // Red translúcida con patrón de malla
  const netMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(goalW, goalH, 10, 6), netMat);
  backNet.rotation.y = Math.PI / 2;
  backNet.position.set(side * goalD, goalH / 2, 0);

  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(goalD, goalW, 4, 10), netMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set((side * goalD) / 2, goalH, 0);

  g.add(p1, p2, bar, backNet, topNet);
  g.position.set(side * (PITCH_W / 2 - 1.1), 0, 0);
  return g;
}
scene.add(buildGoal3D(-1));
scene.add(buildGoal3D(1));

// --- JUGADORES 3D CEL-SHADED ARTICULADOS (ESTILO GUILTY GEAR) ---
interface Player3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  koStars: THREE.Group;
  auraRing: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  facing: number;
  role: 'captain' | 'defender' | 'keeper';
  koTimer: number;
  animTime: number;
  homeX: number;
  homeZ: number;
}

function createAnimePlayer3D(opts: {
  jersey: number;
  accent: number;
  shorts: number;
  skin: number;
  hair: number;
  headband?: number;
  isKeeper?: boolean;
  role: Player3D['role'];
  x: number;
  z: number;
}): Player3D {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Sombra de contacto en el césped
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.85, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  // Piernas articuladas
  const makeLeg = (offsetZ: number) => {
    const leg = new THREE.Group();
    leg.position.set(0, 1.05, offsetZ);
    const thigh = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.38, 6, 10), toonMat(opts.shorts)), 1.14);
    thigh.position.y = -0.25;
    thigh.castShadow = true;
    const sock = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.32, 6, 10), toonMat(0xf8fafc)), 1.14);
    sock.position.y = -0.68;
    const boot = addInkOutline(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.32), toonMat(0x111827)), 1.14);
    boot.position.set(0.1, -0.94, 0);
    leg.add(thigh, sock, boot);
    return leg;
  };
  const leftLeg = makeLeg(-0.26);
  const rightLeg = makeLeg(0.26);
  bodyGroup.add(leftLeg, rightLeg);

  // Torso deportivo con franja + contorno de tinta negra
  const torso = addInkOutline(
    new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.65, 8, 12), toonMat(opts.jersey)),
    1.1
  );
  torso.position.y = 1.65;
  torso.castShadow = true;
  bodyGroup.add(torso);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.24, 14),
    toonMat(opts.accent)
  );
  stripe.position.y = 1.62;
  bodyGroup.add(stripe);

  // Brazos articulados (con guantes blancos para el arquero!)
  const makeArm = (offsetZ: number) => {
    const arm = new THREE.Group();
    arm.position.set(0, 1.98, offsetZ);
    const sleeve = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.24, 6, 10), toonMat(opts.jersey)), 1.14);
    sleeve.position.y = -0.18;
    const fore = addInkOutline(new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.34, 6, 10), toonMat(opts.skin)), 1.14);
    fore.position.y = -0.5;
    const hand = addInkOutline(
      new THREE.Mesh(
        new THREE.SphereGeometry(opts.isKeeper ? 0.23 : 0.17, 10, 10),
        toonMat(opts.isKeeper ? 0xf8fafc : opts.skin)
      ),
      1.16
    );
    hand.position.y = -0.76;
    arm.add(sleeve, fore, hand);
    return arm;
  };
  const leftArm = makeArm(-0.56);
  const rightArm = makeArm(0.56);
  bodyGroup.add(leftArm, rightArm);

  // Cabeza anime expresiva + ojos + pelo spiky estilo Guilty Gear
  const head = addInkOutline(new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 14), toonMat(opts.skin)), 1.09);
  head.position.y = 2.66;
  head.castShadow = true;
  bodyGroup.add(head);

  // Ojos grandes expresivos orientados hacia +X
  const eyeGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x090d16 });
  [-0.18, 0.18].forEach((ez) => {
    const eye = new THREE.Mesh(eyeGeo, whiteMat);
    eye.position.set(0.47, 2.7, ez);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), pupilMat);
    pupil.position.set(0.56, 2.7, ez);
    bodyGroup.add(eye, pupil);
  });

  // Pelo anime puntiagudo
  const hairCap = addInkOutline(
    new THREE.Mesh(new THREE.SphereGeometry(0.59, 12, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), toonMat(opts.hair)),
    1.08
  );
  hairCap.position.set(-0.04, 2.72, 0);
  bodyGroup.add(hairCap);
  for (let s = 0; s < 4; s++) {
    const spike = addInkOutline(new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.62, 6), toonMat(opts.hair)), 1.14);
    spike.position.set(-0.25 + s * 0.14, 3.22, (s % 2 === 0 ? -1 : 1) * 0.15);
    spike.rotation.z = 0.45 - s * 0.25;
    bodyGroup.add(spike);
  }

  // Banda anime en la frente
  if (opts.headband) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.57, 0.08, 8, 20),
      toonMat(opts.headband, opts.headband, 0.25)
    );
    band.rotation.x = Math.PI / 2;
    band.position.y = 2.86;
    bodyGroup.add(band);
  }

  // Estrellitas doradas giratorias para KO 3D
  const koStars = new THREE.Group();
  koStars.position.y = 3.6;
  koStars.visible = false;
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0xffffff })
    );
    const a = (i * Math.PI * 2) / 4;
    st.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85);
    koStars.add(st);
  }
  root.add(koStars);

  // Aura de energía Overdrive en el suelo
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.55, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;
  root.add(auraRing);

  root.position.set(opts.x, 0, opts.z);
  scene.add(root);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    koStars,
    auraRing,
    x: opts.x,
    y: 0,
    z: opts.z,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: opts.role === 'captain' ? 1 : -1,
    role: opts.role,
    koTimer: 0,
    animTime: Math.random() * 6,
    homeX: opts.x,
    homeZ: opts.z,
  };
}

// Crear Capitán Colombia + 2 Defensas rivales + Arquero rival
const captain = createAnimePlayer3D({
  jersey: 0xfacc15,
  accent: 0x1d4ed8,
  shorts: 0x1e3a8a,
  skin: 0xd99b66,
  hair: 0x1f140d,
  headband: 0xef4444,
  role: 'captain',
  x: -8,
  z: 0,
});

const defenders: Player3D[] = [
  createAnimePlayer3D({
    jersey: 0x9333ea,
    accent: 0xf472b6,
    shorts: 0x3b0764,
    skin: 0xf1c27d,
    hair: 0xf59e0b,
    role: 'defender',
    x: 2.5,
    z: -1.4,
  }),
  createAnimePlayer3D({
    jersey: 0x9333ea,
    accent: 0xf472b6,
    shorts: 0x3b0764,
    skin: 0x8d5524,
    hair: 0x111827,
    role: 'defender',
    x: 9.5,
    z: 1.5,
  }),
];

const keeper = createAnimePlayer3D({
  jersey: 0x0ea5e9,
  accent: 0x0f172a,
  shorts: 0x0f172a,
  skin: 0xf5cba7,
  hair: 0xfacc15,
  isKeeper: true,
  role: 'keeper',
  x: 18.2,
  z: 0,
});

const allPlayers = [captain, ...defenders, keeper];

// --- BALÓN 3D + SÚPER TIRO METEORITO LLAMEANTE 3D ---
const ballGroup = new THREE.Group();
const ballCore = addInkOutline(
  new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 1), toonMat(0xffffff)),
  1.15
);
ballCore.castShadow = true;
ballGroup.add(ballCore);

// Corona de fuego anime 3D (se activa durante Súper Tiro!)
const fireShell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(0.95, 1),
  new THREE.MeshBasicMaterial({
    color: 0xf97316,
    wireframe: false,
    transparent: true,
    opacity: 0,
  })
);
const fireInner = new THREE.Mesh(
  new THREE.SphereGeometry(0.68, 12, 12),
  new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0,
  })
);
ballGroup.add(fireShell, fireInner);
scene.add(ballGroup);

const ballState = {
  x: -6.8,
  y: 0.46,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  superActive: false,
  superPhase: 'none' as 'none' | 'charge' | 'rise' | 'plunge',
  superTimer: 0,
};

// --- PARTÍCULAS 3D (FUEGO, IMPACTO STARBURST, LLUVIA) ---
interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}
const particles: Particle3D[] = [];
const particleGeo = new THREE.OctahedronGeometry(0.26);

function spawnParticles3D(
  x: number,
  y: number,
  z: number,
  color: number,
  count: number,
  speed = 9
): void {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(particleGeo, new THREE.MeshBasicMaterial({ color }));
    m.position.set(x, y, z);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      mesh: m,
      vx: Math.cos(a) * sp,
      vy: 2 + Math.random() * speed * 0.8,
      vz: Math.sin(a) * sp,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.75,
    });
  }
}

// Lluvia 3D para modo Tormenta Eléctrica
const rainGeo = new THREE.BufferGeometry();
const rainCount = 320;
const rainPos = new Float32Array(rainCount * 3);
for (let i = 0; i < rainCount; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 52;
  rainPos[i * 3 + 1] = Math.random() * 22;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainPoints = new THREE.Points(
  rainGeo,
  new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.18, transparent: true, opacity: 0.75 })
);
rainPoints.visible = false;
scene.add(rainPoints);

// --- CONTROLES (TECLADO + TÁCTIL) ---
const keys = new Set<string>();
window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'Space') triggerJump();
  if (e.code === 'KeyX' || e.code === 'KeyB') triggerOverdrive();
  if (e.code === 'KeyR') resetDemo();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

let touchMove = { x: 0, z: 0 };
let dragOrigin: { id: number; x: number; y: number } | null = null;
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.clientX < window.innerWidth * 0.55) {
    dragOrigin = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }
});
window.addEventListener('pointermove', (e) => {
  if (!dragOrigin || e.pointerId !== dragOrigin.id) return;
  const dx = e.clientX - dragOrigin.x;
  const dy = e.clientY - dragOrigin.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 8) {
    const k = Math.min(1, dist / 50);
    touchMove.x = (dx / dist) * k;
    touchMove.z = (dy / dist) * k;
  } else {
    touchMove = { x: 0, z: 0 };
  }
});
window.addEventListener('pointerup', (e) => {
  if (dragOrigin && e.pointerId === dragOrigin.id) {
    dragOrigin = null;
    touchMove = { x: 0, z: 0 };
  }
});

// --- EVENTOS CINEMATOGRÁFICOS ESTILO GUILTY GEAR ---
let hitStopTimer = 0;
let shakeTimer = 0;
let calloutTimer = 0;
let overdriveZoom = 0; // 0..1 interpolación de cámara dramática!
let lightningTimer = 4;

function showCallout(title: string, sub: string, dur = 1.4): void {
  calloutTitle.textContent = title;
  calloutSub.textContent = sub;
  calloutEl.classList.add('show');
  calloutTimer = dur;
}

function triggerJump(): void {
  if (captain.y <= 0.05) {
    captain.vy = 10.5;
    spawnParticles3D(captain.x, 0.2, captain.z, 0xfef08a, 8, 5);
  }
}

function triggerOverdrive(): void {
  if (ballState.superActive) return;
  ballState.superActive = true;
  ballState.superPhase = 'charge';
  ballState.superTimer = 0.72;
  ballState.x = captain.x + 1.1;
  ballState.y = 1.2;
  ballState.z = captain.z;
  ballState.vx = 0;
  ballState.vy = 0;
  ballState.vz = 0;
  captain.vy = 9.5;
  overdriveZoom = 1;
  shakeTimer = 0.35;
  showCallout('⚡ ¡OVERDRIVE!', 'TIRO METEORITO 3D', 1.35);
  spawnParticles3D(captain.x, 1.5, captain.z, 0xf97316, 22, 11);
}

function resetDemo(): void {
  captain.x = -8;
  captain.y = 0;
  captain.z = 0;
  captain.vx = 0;
  captain.vy = 0;
  captain.vz = 0;
  captain.koTimer = 0;

  for (const p of [...defenders, keeper]) {
    p.x = p.homeX;
    p.y = 0;
    p.z = p.homeZ;
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    p.koTimer = 0;
    p.bodyGroup.rotation.set(0, 0, 0);
    p.koStars.visible = false;
  }

  ballState.x = captain.x + 1.2;
  ballState.y = 0.46;
  ballState.z = 0;
  ballState.vx = 0;
  ballState.vy = 0;
  ballState.vz = 0;
  ballState.superActive = false;
  ballState.superPhase = 'none';
  overdriveZoom = 0;
}

document.getElementById('btn-overdrive')?.addEventListener('click', triggerOverdrive);
document.getElementById('btn-jump')?.addEventListener('click', triggerJump);
document.getElementById('btn-reset')?.addEventListener('click', resetDemo);
btnAtmo.addEventListener('click', () => {
  const next: AtmosphereMode =
    atmoMode === 'sunset' ? 'night' : atmoMode === 'night' ? 'storm' : 'sunset';
  applyAtmosphere(next);
  rainPoints.visible = next === 'storm';
});
btnCam.addEventListener('click', () => {
  camStyle = camStyle === '2.5d' ? 'dynamic' : '2.5d';
  btnCam.textContent = camStyle === '2.5d' ? '🎥 Cámara 2.5D' : '🎬 Cámara Dinámica';
});

applyAtmosphere('sunset');

// --- BUCLE PRINCIPAL 60 FPS ---
let lastTime = performance.now();
let fpsAccum = 0;
let fpsFrames = 0;

function animate(now: number): void {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  fpsAccum += rawDt;
  fpsFrames += 1;
  if (fpsAccum >= 0.4) {
    const fps = Math.round(fpsFrames / fpsAccum);
    fpsBadge.textContent = `${fps} FPS`;
    fpsAccum = 0;
    fpsFrames = 0;
  }

  if (calloutTimer > 0) {
    calloutTimer -= rawDt;
    if (calloutTimer <= 0) calloutEl.classList.remove('show');
  }

  // Hit-Stop dramático estilo Guilty Gear
  if (hitStopTimer > 0) {
    hitStopTimer -= rawDt;
    renderer.render(scene, camera);
    return;
  }

  const dt = rawDt;

  // Animación del público en gradas
  standsGroup.children.forEach((child) => {
    if (child.userData.baseY !== undefined) {
      child.position.y =
        child.userData.baseY + Math.abs(Math.sin(now * 0.006 + child.userData.phase)) * 0.22;
    }
  });

  // Lluvia y relámpagos en modo Tormenta
  if (atmoMode === 'storm') {
    const arr = rainGeo.attributes.position.array as Float32Array;
    for (let i = 0; i < rainCount; i++) {
      arr[i * 3 + 1] -= 28 * dt;
      arr[i * 3] -= 6 * dt;
      if (arr[i * 3 + 1] < 0) {
        arr[i * 3 + 1] = 20 + Math.random() * 4;
        arr[i * 3] = (Math.random() - 0.5) * 52;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      stormFlashLight.intensity = 12;
      lightningTimer = 3.5 + Math.random() * 4;
    }
    stormFlashLight.intensity = Math.max(0, stormFlashLight.intensity - 35 * dt);
  } else {
    stormFlashLight.intensity = 0;
  }

  // Movimiento del capitán
  let mx = touchMove.x;
  let mz = touchMove.z;
  if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) mz += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) mz -= 1;
  const mLen = Math.hypot(mx, mz);
  if (mLen > 1) {
    mx /= mLen;
    mz /= mLen;
  }

  if (ballState.superPhase !== 'charge') {
    captain.vx = mx * 11.5;
    captain.vz = mz * 10.5;
    captain.x = THREE.MathUtils.clamp(captain.x + captain.vx * dt, -PITCH_W / 2 + 2, PITCH_W / 2 - 2);
    captain.z = THREE.MathUtils.clamp(captain.z + captain.vz * dt, -PITCH_D / 2 + 1.5, PITCH_D / 2 - 1.5);
    if (Math.abs(mx) > 0.1) captain.facing = mx > 0 ? 1 : -1;
  }

  // Física vertical del capitán
  if (captain.y > 0 || captain.vy > 0) {
    captain.y += captain.vy * dt;
    captain.vy -= 26 * dt;
    if (captain.y <= 0) {
      captain.y = 0;
      captain.vy = 0;
    }
  }

  // Lógica del balón + Súper Tiro Meteorito 3D
  if (!ballState.superActive) {
    // El balón acompaña al capitán al regatear
    const tx = captain.x + captain.facing * 1.15;
    const tz = captain.z;
    ballState.x += (tx - ballState.x) * Math.min(1, dt * 16);
    ballState.z += (tz - ballState.z) * Math.min(1, dt * 16);
    ballState.y = 0.46 + Math.abs(Math.sin(now * 0.012)) * (mLen > 0.1 ? 0.18 : 0.02);
    (fireShell.material as THREE.MeshBasicMaterial).opacity = 0;
    (fireInner.material as THREE.MeshBasicMaterial).opacity = 0;
    (captain.auraRing.material as THREE.MeshBasicMaterial).opacity = 0;
    overdriveZoom = Math.max(0, overdriveZoom - dt * 2.5);
  } else {
    ballState.superTimer -= dt;
    (fireShell.material as THREE.MeshBasicMaterial).opacity = 0.72;
    (fireInner.material as THREE.MeshBasicMaterial).opacity = 0.92;
    fireShell.rotation.x += 12 * dt;
    fireShell.rotation.y += 16 * dt;

    if (ballState.superPhase === 'charge') {
      (captain.auraRing.material as THREE.MeshBasicMaterial).opacity = 0.85;
      captain.auraRing.scale.setScalar(1 + Math.sin(now * 0.03) * 0.18);
      ballState.x = captain.x + 1.0;
      ballState.y = 1.6 + Math.sin(now * 0.04) * 0.25;
      ballState.z = captain.z;
      if (Math.random() < 0.7) {
        spawnParticles3D(captain.x, 0.5, captain.z, 0xfacc15, 1, 6);
      }
      if (ballState.superTimer <= 0) {
        ballState.superPhase = 'rise';
        ballState.superTimer = 0.75;
        (captain.auraRing.material as THREE.MeshBasicMaterial).opacity = 0;
      }
    } else if (ballState.superPhase === 'rise') {
      overdriveZoom = Math.max(0.35, overdriveZoom - dt * 1.2);
      ballState.y += 14 * dt;
      spawnParticles3D(ballState.x, ballState.y, ballState.z, 0xf97316, 2, 4);
      if (ballState.superTimer <= 0) {
        ballState.superPhase = 'plunge';
        const dx = 20.5 - ballState.x;
        const dy = 1.1 - ballState.y;
        const dz = 0 - ballState.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        ballState.vx = (dx / len) * 34;
        ballState.vy = (dy / len) * 34;
        ballState.vz = (dz / len) * 34;
      }
    } else if (ballState.superPhase === 'plunge') {
      overdriveZoom = Math.max(0, overdriveZoom - dt * 1.5);
      ballState.x += ballState.vx * dt;
      ballState.y = Math.max(0.55, ballState.y + ballState.vy * dt);
      ballState.z += ballState.vz * dt;
      spawnParticles3D(ballState.x, ballState.y, ballState.z, 0xfacc15, 2, 5);

      // Colisión contra defensas y arquero -> ¡HIT-STOP + VUELO KO 3D!
      for (const rival of [...defenders, keeper]) {
        if (rival.koTimer > 0) continue;
        const d = Math.hypot(rival.x - ballState.x, rival.z - ballState.z);
        if (d < 2.2) {
          rival.koTimer = 3.6;
          rival.vx = 11 + Math.random() * 5;
          rival.vy = 13.5;
          rival.vz = (rival.z >= ballState.z ? 1 : -1) * (5 + Math.random() * 4);
          hitStopTimer = 0.065;
          shakeTimer = 0.35;
          spawnParticles3D(rival.x, 1.5, rival.z, 0xfde047, 18, 12);
          spawnParticles3D(rival.x, 1.5, rival.z, 0xef4444, 10, 9);
        }
      }

      // ¡GOL en el arco derecho!
      if (ballState.x >= PITCH_W / 2 - 0.8) {
        ballState.superActive = false;
        ballState.superPhase = 'none';
        shakeTimer = 0.45;
        showCallout('🔥 ¡GOOOOL!', 'OVERDRIVE FINISH!', 1.8);
        spawnParticles3D(PITCH_W / 2 - 1, 2, 0, 0xfacc15, 30, 14);
        spawnParticles3D(PITCH_W / 2 - 1, 2, 0, 0xf97316, 20, 12);
        setTimeout(() => resetDemo(), 1950);
      }
    }
  }

  ballGroup.position.set(ballState.x, ballState.y, ballState.z);
  ballCore.rotation.z -= dt * (ballState.superActive ? 18 : mLen * 8);

  // Actualizar animaciones y físicas de todos los jugadores 3D
  for (const p of allPlayers) {
    p.animTime += dt;
    if (p.koTimer > 0) {
      p.koTimer -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.vx *= 0.96;
      p.vz *= 0.96;
      p.y += p.vy * dt;
      p.vy -= 26 * dt;
      if (p.y <= 0) {
        p.y = 0;
        p.vy = Math.abs(p.vy) > 4 ? -p.vy * 0.35 : 0;
      }
      p.bodyGroup.rotation.z = p.y > 0.2 ? p.bodyGroup.rotation.z - 12 * dt : Math.PI / 2;
      p.koStars.visible = p.y <= 0.25;
      p.koStars.rotation.y += 7 * dt;
      if (p.koTimer <= 0) {
        p.bodyGroup.rotation.set(0, 0, 0);
        p.koStars.visible = false;
      }
    } else {
      const speed = p === captain ? Math.hypot(captain.vx, captain.vz) : 0;
      const stride = speed > 0.4 ? Math.sin(p.animTime * 14) * 0.75 : 0;
      p.leftLeg.rotation.z = stride;
      p.rightLeg.rotation.z = -stride;
      p.leftArm.rotation.z = -stride * 0.8;
      p.rightArm.rotation.z = stride * 0.8;
      p.bodyGroup.position.y = speed > 0.4 ? Math.abs(Math.sin(p.animTime * 14)) * 0.16 : Math.sin(p.animTime * 4) * 0.04;
      p.bodyGroup.rotation.y = p.facing > 0 ? 0 : Math.PI;
    }
    p.root.position.set(p.x, p.y, p.z);
  }

  // Actualizar partículas 3D
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      particles.splice(i, 1);
      continue;
    }
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.vy -= 18 * dt;
    pt.mesh.scale.setScalar(Math.max(0.05, pt.life / pt.maxLife));
    pt.mesh.rotation.x += 10 * dt;
    pt.mesh.rotation.y += 8 * dt;
  }

  // Cámara 2.5D estilo Guilty Gear con zoom dramático en Overdrive + screen shake!
  const focusX = ballState.superPhase === 'charge' ? captain.x : ballState.x * 0.65 + captain.x * 0.35;
  const focusZ = ballState.superPhase === 'charge' ? captain.z : ballState.z * 0.5;
  const baseY = camStyle === '2.5d' ? 12.5 : 9.5;
  const baseZ = camStyle === '2.5d' ? 21.5 : 16.5;

  const targetCamX = THREE.MathUtils.lerp(focusX, captain.x + 1.5, overdriveZoom);
  const targetCamY = THREE.MathUtils.lerp(baseY, 4.4, overdriveZoom);
  const targetCamZ = THREE.MathUtils.lerp(baseZ + focusZ * 0.35, captain.z + 8.5, overdriveZoom);

  camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 6);
  camera.position.y += (targetCamY - camera.position.y) * Math.min(1, dt * 6);
  camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 6);

  if (shakeTimer > 0) {
    shakeTimer -= dt;
    camera.position.x += (Math.random() - 0.5) * 0.55;
    camera.position.y += (Math.random() - 0.5) * 0.45;
  }

  camera.lookAt(focusX, overdriveZoom > 0.2 ? 2.1 : 1.1, focusZ);
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(animate);
