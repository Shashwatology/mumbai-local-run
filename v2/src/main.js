import * as THREE from 'three';

/* ------------------------------------------------------------------ config */
const LANES = [-3.6, 0, 3.6];
const RAIL_GAUGE = 1.676;
const CORRIDOR_KM = 51.3;
const RUN_SPEED = 16;          // m/s cruise
const SPRINT_SPEED = 26;
const QS = new URLSearchParams(location.search);
const START_S = QS.has('s') ? parseFloat(QS.get('s')) : 620;   // metres along corridor
const WARP = QS.has('t') ? parseFloat(QS.get('t')) : 0;

const STATIONS = [
  [0, 'कल्याण जं.', 'KALYAN JN'], [2000, 'ठाकुर्ली', 'THAKURLI'],
  [3900, 'डोंबिवली', 'DOMBIVLI'], [5300, 'कोपर', 'KOPAR'],
  [6700, 'दिवा जं.', 'DIVA JN'], [8800, 'मुंब्रा', 'MUMBRA'],
  [10600, 'कळवा', 'KALWA'], [12100, 'ठाणे', 'THANE'],
  [14300, 'मुलुंड', 'MULUND'], [15800, 'नाहूर', 'NAHUR'],
  [17100, 'भांडुप', 'BHANDUP'], [18600, 'कांजुरमार्ग', 'KANJURMARG'],
  [20100, 'विक्रोळी', 'VIKHROLI'], [21800, 'घाटकोपर', 'GHATKOPAR'],
  [23200, 'विद्याविहार', 'VIDYAVIHAR'], [24700, 'कुर्ला', 'KURLA'],
  [26300, 'सायन', 'SION'], [27800, 'माटुंगा', 'MATUNGA'],
  [29100, 'दादर', 'DADAR'], [30600, 'परळ', 'PAREL'],
  [31600, 'करी रोड', 'CURREY ROAD'], [32600, 'चिंचपोकळी', 'CHINCHPOKLI'],
  [33600, 'भायखळा', 'BYCULLA'], [34800, 'सँडहर्स्ट रोड', 'SANDHURST RD'],
  [36000, 'मशीद', 'MASJID'], [37000, 'मुंबई छ.जं.', 'CSMT']
];


/* ------------------------------------------------------------ time of day */
// The game renders Mumbai at the player's own local clock. ?hour=6.5 overrides.
const now = new Date();
const HOUR = QS.has('hour') ? parseFloat(QS.get('hour'))
  : now.getHours() + now.getMinutes() / 60;

function bell(h, c, s) { const d = (h - c) / s; return Math.exp(-0.5 * d * d); }

const SKY_KEYS = [
  { h: 0.0, top: '#04070f', mid: '#0a1220', bot: '#141d2e', fog: '#0b121d', sun: '#8ea6c8', sunI: 0.05, hemi: 0.16, amb: 0.10, exp: 0.72, lamp: 1.0 },
  { h: 5.0, top: '#0a1424', mid: '#1b2436', bot: '#3a3a44', fog: '#1d2431', sun: '#c98a63', sunI: 0.25, hemi: 0.30, amb: 0.14, exp: 0.80, lamp: 0.8 },
  { h: 6.5, top: '#3f6480', mid: '#b89b83', bot: '#e8b483', fog: '#c2a992', sun: '#ffb877', sunI: 1.45, hemi: 0.55, amb: 0.22, exp: 0.95, lamp: 0.35 },
  { h: 9.0, top: '#5f8aa8', mid: '#b8c4c6', bot: '#dcd6c6', fog: '#b9c3c2', sun: '#ffe6c2', sunI: 2.55, hemi: 0.85, amb: 0.30, exp: 1.02, lamp: 0.0 },
  { h: 13.0, top: '#4d86b0', mid: '#a9c2cf', bot: '#d8dcd4', fog: '#c3cdcd', sun: '#fff4dc', sunI: 2.9, hemi: 0.95, amb: 0.34, exp: 1.05, lamp: 0.0 },
  { h: 17.5, top: '#5a86a4', mid: '#c9bda6', bot: '#e6c092', fog: '#c9bda8', sun: '#ffd39a', sunI: 2.3, hemi: 0.80, amb: 0.30, exp: 1.02, lamp: 0.15 },
  { h: 19.2, top: '#33506e', mid: '#a97b68', bot: '#e0955f', fog: '#a98a76', sun: '#ff9d5c', sunI: 1.35, hemi: 0.45, amb: 0.20, exp: 0.94, lamp: 0.7 },
  { h: 21.0, top: '#0b1526', mid: '#17253a', bot: '#2b3646', fog: '#141d2a', sun: '#93a9c4', sunI: 0.12, hemi: 0.22, amb: 0.12, exp: 0.78, lamp: 1.0 },
  { h: 24.0, top: '#04070f', mid: '#0a1220', bot: '#141d2e', fog: '#0b121d', sun: '#8ea6c8', sunI: 0.05, hemi: 0.16, amb: 0.10, exp: 0.72, lamp: 1.0 }
];

function todAt(h) {
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (h >= SKY_KEYS[i].h && h <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
  const C = (k) => new THREE.Color(a[k]).lerp(new THREE.Color(b[k]), t);
  const N = (k) => a[k] + (b[k] - a[k]) * t;
  return {
    top: C('top'), mid: C('mid'), bot: C('bot'), fog: C('fog'), sun: C('sun'),
    sunI: N('sunI'), hemi: N('hemi'), amb: N('amb'), exp: N('exp'), lamp: N('lamp')
  };
}

const TOD = todAt(HOUR);
// how full the railway is: morning and evening peaks, quiet at noon and at night
const CROWD = Math.min(1, 0.08 + 1.05 * Math.max(bell(HOUR, 8.6, 1.7), bell(HOUR, 18.9, 1.8))
  + 0.25 * Math.max(bell(HOUR, 13.0, 2.2), bell(HOUR, 22.0, 2.0)));

/* ------------------------------------------------------------------ scene */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = TOD.exp;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const FOG = TOD.fog.clone();
scene.fog = new THREE.Fog(FOG, 70, 560);
scene.background = FOG;

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 3000);
camera.position.set(0, 3.4, 8);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

/* ------------------------------------------------------------------ light */
const hemi = new THREE.HemisphereLight(0xd6e6ee, 0x554b40, TOD.hemi);
scene.add(hemi);

const sun = new THREE.DirectionalLight(TOD.sun, TOD.sunI);
sun.position.set(95, 58, -30);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera;
sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 400;
sun.shadow.bias = -0.0006;
scene.add(sun);
scene.add(sun.target);

/* sky dome: warm haze at the horizon, cool above */
const skyGeo = new THREE.SphereGeometry(1600, 32, 16);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    top: { value: TOD.top },
    mid: { value: TOD.mid },
    bot: { value: TOD.bot }
  },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot;
    void main(){ float h = normalize(vP).y;
      vec3 c = mix(bot, mid, smoothstep(-0.02, 0.30, h));
      c = mix(vec3(0.93,0.86,0.76), c, smoothstep(0.0, 0.10, h));
      c = mix(c, top, smoothstep(0.18, 0.75, h));
      gl_FragColor = vec4(c, 1.0); }`
});
scene.add(new THREE.Mesh(skyGeo, skyMat));
scene.add(new THREE.AmbientLight(0xb8c8d0, TOD.amb));

/* ------------------------------------------------------------------ ground */
const groundMat = new THREE.MeshStandardMaterial({ color: 0x3a342c, roughness: 0.97, metalness: 0 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 6200), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.02, -2600);
ground.receiveShadow = true;
scene.add(ground);

/* ballast strip under the three tracks */
const ballast = new THREE.Mesh(
  new THREE.PlaneGeometry(26, 6000),
  new THREE.MeshStandardMaterial({ color: 0x4b4438, roughness: 1 })
);
ballast.rotation.x = -Math.PI / 2;
ballast.position.set(0, 0.01, -2600);
ballast.receiveShadow = true;
scene.add(ballast);

/* ------------------------------------------------------------------ track */
const railMat = new THREE.MeshStandardMaterial({ color: 0x9aa2a8, roughness: 0.34, metalness: 0.85 });
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3d372c, roughness: 0.95 });

const railGeo = new THREE.BoxGeometry(0.09, 0.14, 6000);
for (const lane of LANES) {
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(lane + s * RAIL_GAUGE / 2, 0.16, -2600);
    rail.castShadow = false;
    scene.add(rail);
  }
}

const sleeperGeo = new THREE.BoxGeometry(5.4, 0.16, 0.26);
const sleeperCount = 2600;
const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount * 3);
sleepers.receiveShadow = true;
const m4 = new THREE.Matrix4();
let si = 0;
for (let i = 0; i < sleeperCount; i++) {
  for (const lane of LANES) {
    m4.makeTranslation(lane, 0.06, -i * 1.35 - 2);
    sleepers.setMatrixAt(si++, m4);
  }
}
sleepers.count = si;
scene.add(sleepers);

/* ------------------------------------------------------------------ buildings (OSM) */
function facadeTexture(wall, win, cols, rows) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = wall; x.fillRect(0, 0, 128, 128);
  const cw = 128 / cols, ch = 128 / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const lit = Math.random() < 0.12;
      x.fillStyle = lit ? '#f2d9a0' : win;
      x.fillRect(i * cw + cw * 0.22, j * ch + ch * 0.2, cw * 0.56, ch * 0.44);
    }
  }
  // grime band at the base of each tile
  const g = x.createLinearGradient(0, 100, 0, 128);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
  x.fillStyle = g; x.fillRect(0, 100, 128, 28);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const buildingBuckets = [
  { max: 13, tex: facadeTexture('#c9bda6', '#4a4d52', 3, 3), rep: [1, 1] },
  { max: 32, tex: facadeTexture('#bfae95', '#3f444a', 5, 6), rep: [1, 1] },
  { max: 999, tex: facadeTexture('#a9a49b', '#353a40', 7, 10), rep: [1, 1] }
];

let buildingsReady = false;
fetch('./data/buildings-central.json').then(r => r.json()).then(data => {
  const list = data.b.filter(b => {
    const [d, , w, dp] = b;
    const reach = 0.5 * Math.hypot(w, dp);
    return Math.abs(d) - reach > 10.5;      // keep the railway boundary clear
  });
  const groups = [[], [], []];
  for (const b of list) {
    const h = b[5];
    const gi = h < 13 ? 0 : h < 32 ? 1 : 2;
    groups[gi].push(b);
  }
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  groups.forEach((arr, gi) => {
    if (!arr.length) return;
    const mat = new THREE.MeshStandardMaterial({
      map: buildingBuckets[gi].tex, roughness: 0.95, metalness: 0.02
    });
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, arr.length);
    mesh.castShadow = true; mesh.receiveShadow = true;
    arr.forEach((b, i) => {
      const [d, sdist, w, dp, th, h] = b;
      dummy.position.set(d, h / 2, -sdist);
      dummy.rotation.set(0, -th, 0);
      dummy.scale.set(w, h, dp);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      const t = Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1);
      const sh = 0.82 + t * 0.36;
      col.setRGB(sh, sh * 0.985, sh * 0.95);
      mesh.setColorAt(i, col);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
  });
  buildingsReady = true;
  document.getElementById('load').classList.add('hide');
}).catch(e => {
  document.getElementById('load').textContent = 'OSM extract failed: ' + e.message;
});

/* ------------------------------------------------------------------ rake */
function person(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.5, 3, 6),
    new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  body.position.y = 0.62; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x7a5236, roughness: 0.9 }));
  head.position.y = 1.02; g.add(head);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.5, 0.2),
    new THREE.MeshStandardMaterial({ color: 0x232a33, roughness: 0.95 }));
  legs.position.y = 0.25; g.add(legs);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

const COACH_L = 20.5, COACH_W = 3.05, COACH_H = 4.0;
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7b2b3d, roughness: 0.55, metalness: 0.15 });
const bandMat = new THREE.MeshStandardMaterial({ color: 0xe4cf94, roughness: 0.6 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.25, metalness: 0.5 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x585a5e, roughness: 0.8 });
const peopleColors = [0xd9d2c3, 0x2f6f8f, 0xb8452f, 0x6b7f4a, 0xd0a13c, 0x4a4a6a, 0x8d2b2b, 0x2b5d6b];

function makeCoach(idx) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(COACH_W, COACH_H, COACH_L), bodyMat);
  body.position.y = COACH_H / 2 + 0.85;
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  const band = new THREE.Mesh(new THREE.BoxGeometry(COACH_W + 0.02, 0.34, COACH_L), bandMat);
  band.position.y = 2.25;
  g.add(band);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(COACH_W + 0.1, 0.22, COACH_L), roofMat);
  roof.position.y = COACH_H + 0.9;
  g.add(roof);

  const under = new THREE.Mesh(new THREE.BoxGeometry(COACH_W - 0.4, 0.7, COACH_L - 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 1 }));
  under.position.y = 0.55;
  g.add(under);

  // windows + doors on the platform-facing side (+x)
  for (let i = 0; i < 11; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 1.25), glassMat);
    win.position.set(COACH_W / 2 + 0.02, 3.0, -COACH_L / 2 + 1.6 + i * 1.75);
    g.add(win);
  }
  // grab rails along the coach side under the windows
  const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, COACH_L - 1.2),
    new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.85, roughness: 0.35 }));
  railBar.position.set(COACH_W / 2 + 0.05, 2.42, 0);
  g.add(railBar);
  // three doorways, open, with people leaning out
  for (let d = 0; d < 3; d++) {
    const dz = -COACH_L / 2 + 3.4 + d * 6.4;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x0a0d11, roughness: 1 }));
    door.position.set(COACH_W / 2 - 0.02, 1.95, dz);
    g.add(door);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 1.7),
      new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.9 }));
    lip.position.set(COACH_W / 2 + 0.1, 0.86, dz);
    g.add(lip);
    // grab poles
    for (const pz of [-0.62, 0.62]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 6),
        new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 0.8, roughness: 0.35 }));
      pole.position.set(COACH_W / 2 - 0.1, 1.95, dz + pz);
      g.add(pole);
    }
    // riders hanging out of the doorway
    const n = Math.max(1, Math.round(1 + CROWD * 4.2 + ((idx + d) % 2) * 0.4));
    for (let p = 0; p < n; p++) {
      const pr = person(peopleColors[(idx * 3 + d + p) % peopleColors.length]);
      pr.position.set(COACH_W / 2 - 0.16 + (p % 2) * 0.14, 0.62, dz + (p - (n - 1) / 2) * 0.40);
      pr.rotation.y = Math.PI / 2 + (p % 2 ? 0.35 : -0.35);
      pr.rotation.z = 0.10 * (p % 2 ? 1 : -1);
      g.add(pr);
    }
  }
  return g;
}

function makeRake(coaches, z0, x) {
  const rake = new THREE.Group();
  for (let i = 0; i < coaches; i++) {
    const c = makeCoach(i);
    c.position.set(0, 0, -i * (COACH_L + 0.55));
    rake.add(c);
  }
  rake.position.set(x, 0, z0);
  return rake;
}

const rake1 = makeRake(12, -(START_S + 34), LANES[0]);
scene.add(rake1);
for (let i = 0; i < 8; i++) {
  const r = makeRake(12, -(START_S + 600 + i * 640), i % 2 ? LANES[2] : LANES[0]);
  if (i % 2) r.rotation.y = Math.PI;
  scene.add(r);
}

/* ------------------------------------------------------------------ station */
function nameBoard(dv, en) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#0f2c46'; x.fillRect(0, 0, 1024, 256);
  x.strokeStyle = '#e8c46a'; x.lineWidth = 10; x.strokeRect(14, 14, 996, 228);
  x.fillStyle = '#f7f3e6'; x.textAlign = 'center';
  x.font = '700 108px "Noto Sans Devanagari", sans-serif';
  x.fillText(dv, 512, 122);
  x.fillStyle = '#bcd6e6';
  x.font = '700 62px "Baloo 2", sans-serif';
  x.fillText(en, 512, 210);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25),
    new THREE.MeshBasicMaterial({ map: tex }));
}

function makeStation(s, dv, en) {
  const g = new THREE.Group();
  g.position.z = -s;
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x8b8779, roughness: 0.95 });
  const roofMat2 = new THREE.MeshStandardMaterial({ color: 0x40474f, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.0, 210), slabMat);
    slab.position.set(side * 6.6, 0.5, 0);
    slab.receiveShadow = true; slab.castShadow = true;
    g.add(slab);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 210),
      new THREE.MeshStandardMaterial({ color: 0xe3d9b6, roughness: 0.9 }));
    edge.position.set(side * 4.6, 1.02, 0);
    g.add(edge);
    for (let i = 0; i < 14; i++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 3.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x2f343b, roughness: 0.7 }));
      col.position.set(side * 7.6, 2.7, -105 + i * 15);
      col.castShadow = true;
      g.add(col);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.28, 210), roofMat2);
    roof.position.set(side * 6.4, 4.5, 0);
    roof.castShadow = true;
    g.add(roof);
    // platform lamps
    for (let i = 0; i < 7; i++) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe0a8).multiplyScalar(0.35 + TOD.lamp) }));
      lamp.position.set(side * 6.0, 3.9, -90 + i * 30);
      g.add(lamp);
    }
  }
  // foot overbridge with the station name
  const fob = new THREE.Mesh(new THREE.BoxGeometry(17, 1.6, 4),
    new THREE.MeshStandardMaterial({ color: 0x39404a, roughness: 0.8 }));
  fob.position.set(0, 6.2, 0);
  fob.castShadow = true;
  g.add(fob);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(1.0, 6.2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x2f343b }));
    leg.position.set(side * 7.4, 3.1, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  const board = nameBoard(dv, en);
  board.position.set(0, 5.0, 2.1);
  g.add(board);
  const board2 = nameBoard(dv, en);
  board2.position.set(0, 5.0, -2.1);
  board2.rotation.y = Math.PI;
  g.add(board2);
  return g;
}

const stationGroup = new THREE.Group();
scene.add(stationGroup);
STATIONS.forEach(([s, dv, en]) => {
  if (s > START_S - 260 && s < START_S + 2600) stationGroup.add(makeStation(s, dv, en));
});

/* ------------------------------------------------------------------ player */
const runner = new THREE.Group();
const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.85 });
const shirt = new THREE.MeshStandardMaterial({ color: 0x2f6f8f, roughness: 0.9 });
const pant = new THREE.MeshStandardMaterial({ color: 0x26303c, roughness: 0.95 });
const shoe = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.9 });
const bagMat = new THREE.MeshStandardMaterial({ color: 0x7c3f2a, roughness: 0.9 });

const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.5, 4, 8), shirt);
torso.position.y = 1.12; torso.castShadow = true; runner.add(torso);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), skin);
head.position.y = 1.62; head.castShadow = true; runner.add(head);
const hair = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
  new THREE.MeshStandardMaterial({ color: 0x141018, roughness: 1 }));
hair.position.y = 1.64; runner.add(hair);
const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.26), bagMat);
bag.position.set(0, 1.18, 0.24); bag.castShadow = true; runner.add(bag);

const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.42, 3, 6), shirt);
const armR = armL.clone();
armL.position.set(-0.33, 1.16, 0); armR.position.set(0.33, 1.16, 0);
runner.add(armL, armR);

const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.5, 3, 6), pant);
const legR = legL.clone();
legL.position.set(-0.13, 0.52, 0); legR.position.set(0.13, 0.52, 0);
runner.add(legL, legR);
const shoeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.28), shoe);
const shoeR = shoeL.clone();
shoeL.position.set(-0.13, 0.06, 0.04); shoeR.position.set(0.13, 0.06, 0.04);
runner.add(shoeL, shoeR);

runner.position.set(0, 0, 0);
scene.add(runner);

/* ------------------------------------------------------------------ input */
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });

let camYaw = 0, camPitch = 0, dragging = false, lastX = 0, lastY = 0;
renderer.domElement.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; });
addEventListener('pointerup', () => dragging = false);
addEventListener('pointermove', e => {
  if (!dragging) return;
  camYaw -= (e.clientX - lastX) * 0.0035;
  camPitch = Math.max(-0.5, Math.min(0.55, camPitch - (e.clientY - lastY) * 0.0025));
  lastX = e.clientX; lastY = e.clientY;
});

/* ------------------------------------------------------------------ state */
const state = {
  s: START_S, lane: 1, x: 0, y: 0, vy: 0, speed: RUN_SPEED,
  phase: 0, slide: 0
};
const clock = new THREE.Clock();
let hudTick = 0;
let firstFrame = true;

function chasePos() {
  return new THREE.Vector3(state.x + Math.sin(camYaw) * 7.2, 3.35 + camPitch * 4, -state.s + Math.cos(camYaw) * 7.2);
}
if (WARP > 0) {
  for (let i = 0; i < WARP * 60; i++) { state.s += state.speed * (1 / 60); state.phase += (1 / 60) * 9; }
}
camera.position.copy(chasePos());
camera.lookAt(state.x * 0.6, 1.5, -state.s - 26);

function nearestStation(s) {
  let best = STATIONS[0], bd = Infinity;
  for (const st of STATIONS) { const d = Math.abs(st[0] - s); if (d < bd) { bd = d; best = st; } }
  return best;
}

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  state.phase += dt * 9;

  const sprint = keys['ShiftLeft'] || keys['ShiftRight'];
  const target = sprint ? SPRINT_SPEED : RUN_SPEED;
  state.speed += (target - state.speed) * Math.min(1, dt * 2.2);
  state.s += state.speed * dt;

  if (keys['KeyA'] || keys['ArrowLeft']) { state.lane = Math.max(0, state.lane - 1); keys['KeyA'] = keys['ArrowLeft'] = false; }
  if (keys['KeyD'] || keys['ArrowRight']) { state.lane = Math.min(2, state.lane + 1); keys['KeyD'] = keys['ArrowRight'] = false; }

  const tx = LANES[state.lane];
  state.x += (tx - state.x) * Math.min(1, dt * 8);

  if ((keys['Space'] || keys['KeyW'] || keys['ArrowUp']) && state.y <= 0.001) {
    state.vy = 7.4; state.y = 0.01;
  }
  state.y += state.vy * dt;
  state.vy -= 22 * dt;
  if (state.y < 0) { state.y = 0; state.vy = 0; }

  runner.position.set(state.x, state.y, -state.s);
  runner.rotation.z = (tx - state.x) * 0.12;
  legL.rotation.x = Math.sin(state.phase) * 0.9;
  legR.rotation.x = -Math.sin(state.phase) * 0.9;
  armL.rotation.x = -Math.sin(state.phase) * 0.75;
  armR.rotation.x = Math.sin(state.phase) * 0.75;
  torso.position.y = 1.12 + Math.abs(Math.sin(state.phase * 2)) * 0.035;

  // camera: chase with a little look-around
  const back = 7.2, up = 3.3;
  const cy = camYaw;
  const cx = state.x + Math.sin(cy) * back;
  const cz = -state.s + Math.cos(cy) * back;
  if (firstFrame) { camera.position.set(cx, up + camPitch * 4, cz); firstFrame = false; }
  else camera.position.lerp(new THREE.Vector3(cx, up + state.y * 0.5 + camPitch * 4, cz), Math.min(1, dt * 6));
  camera.lookAt(state.x * 0.6, 1.5 + state.y * 0.4, -state.s - 26);

  const az = (HOUR - 6) / 12 * Math.PI;
  const elev = Math.max(0.06, Math.sin(az));
  sun.position.set(state.x + Math.cos(az) * 120, elev * 130, -state.s - Math.sin(az) * 70);
  sun.target.position.set(state.x, 0, -state.s - 45);
  sun.target.updateMatrixWorld();

  if (hudTick++ % 6 === 0) {
    document.getElementById('km').textContent = (state.s / 1000).toFixed(2);
    const st = nearestStation(state.s);
    document.getElementById('st-dv').textContent = st[1];
    document.getElementById('st-en').textContent = st[2];
    const hh = Math.floor(HOUR), mm = Math.round((HOUR - hh) * 60);
    document.getElementById('clk').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();
