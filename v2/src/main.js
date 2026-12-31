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
  { h: 0.0, top: '#070c18', mid: '#131f33', bot: '#1f2b40', fog: '#16202e', sun: '#8ea6c8', sunI: 0.08, hemi: 0.32, amb: 0.18, exp: 0.90, lamp: 1.0 },
  { h: 5.0, top: '#0a1424', mid: '#1b2436', bot: '#3a3a44', fog: '#1d2431', sun: '#c98a63', sunI: 0.25, hemi: 0.30, amb: 0.14, exp: 0.80, lamp: 0.8 },
  { h: 6.5, top: '#3f6480', mid: '#b89b83', bot: '#e8b483', fog: '#c2a992', sun: '#ffb877', sunI: 1.9, hemi: 0.8, amb: 0.40, exp: 1.02, lamp: 0.35 },
  { h: 9.0, top: '#5f8aa8', mid: '#b8c4c6', bot: '#dcd6c6', fog: '#b9c3c2', sun: '#ffe6c2', sunI: 3.0, hemi: 1.0, amb: 0.42, exp: 1.06, lamp: 0.0 },
  { h: 13.0, top: '#4d86b0', mid: '#a9c2cf', bot: '#d8dcd4', fog: '#c3cdcd', sun: '#fff4dc', sunI: 3.4, hemi: 1.05, amb: 0.44, exp: 1.12, lamp: 0.0 },
  { h: 17.5, top: '#5a86a4', mid: '#c9bda6', bot: '#e6c092', fog: '#c9bda8', sun: '#ffd39a', sunI: 2.3, hemi: 0.80, amb: 0.30, exp: 1.02, lamp: 0.15 },
  { h: 19.2, top: '#33506e', mid: '#a97b68', bot: '#e0955f', fog: '#a98a76', sun: '#ff9d5c', sunI: 1.35, hemi: 0.45, amb: 0.20, exp: 0.94, lamp: 0.7 },
  { h: 21.0, top: '#0b1526', mid: '#18263e', bot: '#314054', fog: '#18232f', sun: '#93a9c4', sunI: 0.16, hemi: 0.34, amb: 0.19, exp: 0.92, lamp: 1.0 },
  { h: 24.0, top: '#070c18', mid: '#131f33', bot: '#1f2b40', fog: '#16202e', sun: '#8ea6c8', sunI: 0.08, hemi: 0.32, amb: 0.18, exp: 0.90, lamp: 1.0 }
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
/* Phones are the design target, so the pixel budget is fixed rather than the
   device ratio: a 1.4 MP cap keeps a mid-range Android GPU at 60 fps even
   though its screen reports 2.5-3x. Desktop keeps up to 2x. */
function pixelRatioFor(w, h) {
  const budget = 1400000;
  const byBudget = Math.sqrt(budget / Math.max(1, w * h));
  return Math.max(1, Math.min(devicePixelRatio || 1, 2, byBudget));
}
renderer.setPixelRatio(pixelRatioFor(innerWidth, innerHeight));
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

/* Portrait is the primary shape. A phone in portrait sees a tall, narrow slice of
   the corridor, so the vertical field of view widens and the chase camera sits
   further back and higher: the rake, both walls and the track ahead stay in frame. */
function framing() {
  const portrait = innerWidth / innerHeight < 0.85;
  return portrait
    ? { fov: 72, back: 9.0, up: 4.3, look: -20, aim: 0.95 }
    : { fov: 62, back: 7.2, up: 3.35, look: -26, aim: 1.5 };
}
function applyFraming() {
  const f = framing();
  camera.aspect = innerWidth / innerHeight;
  camera.fov = f.fov;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(pixelRatioFor(innerWidth, innerHeight));
  renderer.setSize(innerWidth, innerHeight);
}

/* ------------------------------------------------------------------ post pass
   The scene renders into a target, then a full-screen pass treats it like film:
   depth of field down the corridor, restrained bloom on the lamps, a grade with
   warm shadows and slightly cool highlights, edge-only chromatic aberration,
   a soft vignette and animated grain that sits heavier in the shadows. */
const dbSize = new THREE.Vector2();
renderer.getDrawingBufferSize(dbSize);
const depthTex = new THREE.DepthTexture(dbSize.x, dbSize.y);
depthTex.type = THREE.UnsignedIntType;
const sceneTarget = new THREE.WebGLRenderTarget(dbSize.x, dbSize.y, {
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
  depthBuffer: true, depthTexture: depthTex
});
sceneTarget.texture.colorSpace = THREE.SRGBColorSpace;

const postScene = new THREE.Scene();
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const postMat = new THREE.ShaderMaterial({
  uniforms: {
    tDiffuse: { value: sceneTarget.texture },
    tDepth: { value: depthTex },
    res: { value: new THREE.Vector2(dbSize.x, dbSize.y) },
    time: { value: 0 },
    near: { value: camera.near },
    far: { value: camera.far },
    focus: { value: 11.0 },
    bloom: { value: 0.5 },
    grain: { value: 0.055 },
    vig: { value: 0.5 }
  },
  vertexShader: `varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 res;
    uniform float time, near, far, focus, bloom, grain, vig;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

    float viewDistance(vec2 uv){
      float d = texture2D(tDepth, uv).x;
      float z = d * 2.0 - 1.0;
      return (2.0 * near * far) / (far + near - z * (far - near));
    }

    void main(){
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c, c);

      // chromatic aberration, frame edges only
      float ca = 0.0016 * smoothstep(0.04, 0.32, r2);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + c * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - c * ca).b;
      // the scene target holds linear light; bring it into display space first
      col = pow(max(col, 0.0), vec3(0.4545));

      // depth of field: the far corridor softens, the runner stays sharp
      float dist = viewDistance(uv);
      float blur = clamp((dist - focus) / 60.0, 0.0, 1.0);
      if (blur > 0.015) {
        vec2 px = blur * 4.5 / res;
        vec3 acc = col;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * 0.7853982;
          vec2 off = vec2(cos(a), sin(a)) * px * (0.55 + 0.45 * fract(float(i) * 0.37));
          acc += texture2D(tDiffuse, uv + off).rgb;
        }
        col = acc / 9.0;
      }

      // restrained bloom off the brightest parts of the frame
      vec3 glow = vec3(0.0);
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.7853982;
        vec2 off = vec2(cos(a), sin(a)) * 11.0 / res;
        glow += max(texture2D(tDiffuse, uv + off).rgb - 0.74, 0.0);
      }
      col += glow * (bloom / 8.0);

      // grade: warm shadows, cool highlights, a little teal in the deepest dark
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(vec3(1.07, 0.99, 0.92), vec3(0.985, 1.0, 1.035), smoothstep(0.15, 0.8, luma));
      col = mix(col, col * vec3(0.90, 1.0, 1.09), (1.0 - smoothstep(0.0, 0.22, luma)) * 0.45);
      col = mix(vec3(luma), col, 0.92);

      // soft vignette, not a black circle
      col *= 1.0 - vig * smoothstep(0.10, 0.62, r2);

      // animated grain, heavier in the shadows
      float g = hash(uv * res + fract(time) * 137.0) - 0.5;
      col += g * grain * (1.0 - smoothstep(0.1, 0.8, luma));

      gl_FragColor = vec4(col, 1.0);
    }`
});
postMat.toneMapped = false;
postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

function resizePost() {
  const s = new THREE.Vector2();
  renderer.getDrawingBufferSize(s);
  sceneTarget.setSize(s.x, s.y);
  postMat.uniforms.res.value.set(s.x, s.y);
}

applyFraming();
addEventListener('resize', applyFraming);
addEventListener('orientationchange', () => setTimeout(applyFraming, 150));
if (window.visualViewport) visualViewport.addEventListener('resize', applyFraming);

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

/* Sky bounce: a corridor between buildings is never lit by the sun alone, the
   sky fills the shaded faces. Without it every wall away from the sun goes black. */
const fill = new THREE.DirectionalLight(0x9fb4c8, 0.4);
scene.add(fill);
scene.add(fill.target);

/* sky dome: warm haze at the horizon, cool above */
const skyGeo = new THREE.SphereGeometry(1600, 32, 16);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: {
    top: { value: TOD.top },
    mid: { value: TOD.mid },
    bot: { value: TOD.bot },
    haze: { value: TOD.bot.clone().multiplyScalar(1.5) },
    glow: { value: TOD.lamp }
  },
  vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `varying vec3 vP; uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 haze; uniform float glow;
    void main(){ float h = normalize(vP).y;
      vec3 c = mix(bot, mid, smoothstep(-0.02, 0.30, h));
      c = mix(haze, c, smoothstep(0.0, 0.12, h));
      // sodium skyglow: the whole city throws an orange dome up over the rooflines
      c += vec3(0.78, 0.40, 0.14) * (exp(-max(h, 0.0) * 7.0) * glow) * 1.25;
      c += vec3(0.20, 0.13, 0.08) * (exp(-max(h, 0.0) * 3.2) * glow) * 0.16;
      c = mix(c, top, smoothstep(0.22, 0.80, h));
      gl_FragColor = vec4(c, 1.0); }`
});
scene.add(new THREE.Mesh(skyGeo, skyMat));
scene.add(new THREE.AmbientLight(0xb8c8d0, TOD.amb));


/* ------------------------------------------------------------------ ground */
function noiseTexture(base, spots, size = 256, count = 2600) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < count; i++) {
    const r = 1 + Math.random() * 2.6;
    x.fillStyle = spots[(Math.random() * spots.length) | 0];
    x.beginPath();
    x.arc(Math.random() * size, Math.random() * size, r, 0, 6.2832);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData = { c, x };
  return t;
}

/* Ballast is drawn as actual stones rather than noise dots: at a phone camera
   height the old dot texture minified into horizontal streaks that read as
   wooden planks. Bigger ellipses with a lit top edge keep their shape down the
   corridor, and a broad tonal layer breaks the tile seam. */
function ballastTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#8b8880'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 44; i++) {
    const px = Math.random() * S, py = Math.random() * S, r = 40 + Math.random() * 130;
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, Math.random() < 0.5 ? 'rgba(84,80,74,0.30)' : 'rgba(176,170,160,0.30)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  const greys = ['#9a968e', '#85827c', '#a9a49b', '#6f6c67', '#b5afa5', '#5e5b56', '#beb8ae'];
  for (let i = 0; i < 2600; i++) {
    const px = Math.random() * S, py = Math.random() * S;
    const rx = 3.5 + Math.random() * 8, ry = rx * (0.7 + Math.random() * 0.6);
    x.save(); x.translate(px, py); x.rotate(Math.random() * Math.PI);
    x.fillStyle = greys[(Math.random() * greys.length) | 0];
    x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.10)';
    x.beginPath(); x.ellipse(-rx * 0.15, -ry * 0.3, rx * 0.7, ry * 0.45, 0, 0, 7); x.fill();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
const ballastTex = ballastTexture();
ballastTex.repeat.set(10, 2200);
/* the drawn stones stay as the fallback; the photograph replaces them when it loads */
loadPhoto('./textures/ballast_gravel.jpg', img => photoIntoCanvas(ballastTex, img, '#9d9a92'));
const groundTex = noiseTexture('#5c584f', ['#67625a', '#514d46', '#706a61'], 256, 1600);
loadPhoto('./textures/ground_asphalt.jpg', img => photoIntoCanvas(groundTex, img, '#8a857c'));
groundTex.repeat.set(86, 206);

const groundMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: groundTex, roughness: 0.98, metalness: 0 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2600, 6200), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.04, -2600);
ground.receiveShadow = true;
scene.add(ground);

/* ballast strip under the three tracks */
/* the stone texture is daylight-bright, so it is darkened at night to keep the
   corridor dark between the lamp pools */
const ballastMat = new THREE.MeshStandardMaterial({
  map: ballastTex, roughness: 1,
  color: new THREE.Color().setScalar(0.10 + 0.90 * (1 - TOD.lamp))
});
const ballast = new THREE.Mesh(new THREE.PlaneGeometry(27, 6000), ballastMat);
ballast.rotation.x = -Math.PI / 2;
ballast.position.set(0, 0.01, -2600);
ballast.receiveShadow = true;
scene.add(ballast);

/* cess: the darker walkway either side of the running lines */
const cessMat = new THREE.MeshStandardMaterial({ color: 0x494540, roughness: 1 });
for (const side of [-1, 1]) {
  const cess = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 6000), cessMat);
  cess.rotation.x = -Math.PI / 2;
  cess.position.set(side * 8.2, 0.012, -2600);
  cess.receiveShadow = true;
  scene.add(cess);
}

/* boundary wall + fence along both sides of the railway land */
const wallTex = noiseTexture('#968d7c', ['#a2988a', '#867d70', '#ab9f90'], 128, 700);
loadPhoto('./textures/stucco_white.jpg', img => photoIntoCanvas(wallTex, img, '#b9b2a4'));
wallTex.repeat.set(80, 2);
const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.95 });
const fenceMat = new THREE.MeshStandardMaterial({ color: 0x2b2f34, roughness: 0.7, metalness: 0.4 });
for (const side of [-1, 1]) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.1, 6000), wallMat);
  wall.position.set(side * 11.2, 1.05, -2600);
  wall.castShadow = true; wall.receiveShadow = true;
  scene.add(wall);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 6000),
    new THREE.MeshStandardMaterial({ color: 0x6e675c, roughness: 0.9 }));
  cap.position.set(side * 11.2, 2.16, -2600);
  scene.add(cap);
  // fence posts on top of the wall
  const postGeo = new THREE.BoxGeometry(0.08, 0.9, 0.08);
  const posts = new THREE.InstancedMesh(postGeo, fenceMat, 900);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 900; i++) {
    dm.position.set(side * 11.2, 2.65, -i * 6.6 - 4);
    dm.updateMatrix(); posts.setMatrixAt(i, dm.matrix);
  }
  posts.instanceMatrix.needsUpdate = true;
  scene.add(posts);
}

/* road and footpath outside the wall, so the corridor sits in a city */
const roadMat = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.95 });
const footMat = new THREE.MeshStandardMaterial({ color: 0x6d685f, roughness: 0.95 });
for (const side of [-1, 1]) {
  const road = new THREE.Mesh(new THREE.PlaneGeometry(11, 6000), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(side * 18.5, 0.0, -2600);
  road.receiveShadow = true;
  scene.add(road);
  const foot = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 6000), footMat);
  foot.rotation.x = -Math.PI / 2;
  foot.position.set(side * 12.9, 0.02, -2600);
  foot.receiveShadow = true;
  scene.add(foot);
}

/* ------------------------------------------------------------------ track */
const railMat = new THREE.MeshStandardMaterial({ color: 0x6b7076, roughness: 0.62, metalness: 0.72 });
const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x55514a, roughness: 0.95 });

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
/* Chawl detail: windows, balconies and railings drawn over whatever wall sits
   underneath (flat colour first, a real photograph once it decodes). */
function drawChawlDetail(x, ex, S) {
  const floors = 4, bays = 5;
  const fh = S / floors, bw = S / bays;
  for (let f = 0; f < floors; f++) {
    x.fillStyle = f % 2 ? 'rgba(150,120,96,0.26)' : 'rgba(120,110,96,0.22)';
    x.fillRect(0, f * fh + fh * 0.82, S, fh * 0.09);
    for (let b = 0; b < bays; b++) {
      if (Math.random() < 0.07) continue;                  // a bay with no opening
      const ww = bw * (0.5 + Math.random() * 0.22);
      const wh = fh * (0.34 + Math.random() * 0.16);
      const wx = b * bw + (bw - ww) / 2;
      const wy = f * fh + fh * 0.24;
      x.fillStyle = '#5a5147';
      x.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      const litWin = Math.random() < 0.34;
      x.fillStyle = litWin ? (Math.random() < 0.5 ? '#3b362f' : '#2e353b') : '#20262e';
      x.fillRect(wx, wy, ww, wh);
      if (litWin) {
        ex.fillStyle = Math.random() < 0.5 ? '#ffdca2' : '#f0b070';
        ex.fillRect(wx, wy, ww, wh);
      }
      if (Math.random() < 0.35) {                          // grille
        x.strokeStyle = 'rgba(24,26,28,0.8)'; x.lineWidth = 1.2;
        for (let gx = wx + 2; gx < wx + ww; gx += 4) { x.beginPath(); x.moveTo(gx, wy); x.lineTo(gx, wy + wh); x.stroke(); }
      }
      if (f < floors - 1) {                                // balcony slab and railing
        x.fillStyle = 'rgba(90,80,70,0.8)';
        x.fillRect(b * bw + bw * 0.08, f * fh + fh * 0.68, bw * 0.84, fh * 0.06);
        x.fillStyle = 'rgba(40,44,48,0.5)';
        for (let r = 0; r < 5; r++) x.fillRect(b * bw + bw * 0.12 + r * bw * 0.16, f * fh + fh * 0.55, bw * 0.02, fh * 0.13);
      }
    }
  }
  const g = x.createLinearGradient(0, S * 0.7, 0, S);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
  x.fillStyle = g; x.fillRect(0, S * 0.7, S, S * 0.3);
}

function chawlTexture() {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const em = document.createElement('canvas'); em.width = em.height = S;
  const ex = em.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);
  x.fillStyle = '#c9bda2'; x.fillRect(0, 0, S, S);
  drawChawlDetail(x, ex, S);

  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const et = new THREE.CanvasTexture(em);
  et.wrapS = et.wrapT = THREE.RepeatWrapping;
  et.colorSpace = THREE.SRGBColorSpace;
  t.userData = { c, x, em, ex, emissive: et };
  return t;
}

function chawlOverPhoto(t, img, tint) {
  const u = t.userData;
  const S = u.c.width;
  u.x.clearRect(0, 0, S, S);
  u.x.drawImage(img, 0, 0, S, S);
  if (tint) {
    u.x.globalCompositeOperation = 'multiply';
    u.x.fillStyle = tint; u.x.fillRect(0, 0, S, S);
    u.x.globalCompositeOperation = 'source-over';
  }
  u.ex.fillStyle = '#000'; u.ex.fillRect(0, 0, S, S);
  drawChawlDetail(u.x, u.ex, S);
  t.needsUpdate = true;
  u.emissive.needsUpdate = true;
}

/* Windows are drawn on top of whatever wall is underneath: first a flat colour,
   then, once the photograph has decoded, a real CC0 photo of a wall. The grid is
   deliberately irregular - per floor widths, bricked-up openings, grilles,
   curtains, AC boxes - because a perfect grid is the tell that a machine drew it. */
function drawFacadeWindows(x, ex, S, cols, rows, shopRow, win) {
  const bandHues = ['#7d3a35', '#3d5c63', '#8a6a3a', '#4c5a3c', '#6b4a6b', '#2f4a5c'];
  const fh = S / rows, bw = S / cols;
  const shopCut = shopRow ? rows - 1 : rows;

  for (let f = 0; f < shopCut; f++) {
    if (Math.random() < 0.5) {
      x.globalAlpha = 0.30 + Math.random() * 0.3;
      x.fillStyle = bandHues[(f * 3 + cols) % bandHues.length];
      x.fillRect(0, f * fh + fh * 0.02, S, fh * 0.09);
      x.globalAlpha = 1;
    }
    // every floor has its own rhythm, so no two rows line up
    const jitter = 0.75 + Math.random() * 0.5;
    for (let b = 0; b < cols; b++) {
      if (Math.random() < 0.08) continue;                  // gap where a bay was bricked up
      const ww = bw * (0.30 + Math.random() * 0.26) * jitter;
      const wh = fh * (0.30 + Math.random() * 0.24);
      const wx = b * bw + (bw - ww) / 2 + (Math.random() - 0.5) * bw * 0.10;
      const wy = f * fh + fh * 0.28 + (Math.random() - 0.5) * fh * 0.08;
      x.fillStyle = 'rgba(26,28,30,0.88)';
      x.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      const lit = Math.random() < 0.34;
      x.fillStyle = lit ? (Math.random() < 0.5 ? '#3a3630' : '#2b3238') : win;
      x.fillRect(wx, wy, ww, wh);
      if (lit) {
        ex.fillStyle = Math.random() < 0.5 ? '#ffdca2' : '#f0b070';
        ex.fillRect(wx, wy, ww, wh);
      }
      const kind = Math.random();
      if (kind < 0.26) {                                   // window grille
        x.strokeStyle = 'rgba(22,24,26,0.85)'; x.lineWidth = 1.3;
        for (let gx = wx + 2; gx < wx + ww; gx += 4) { x.beginPath(); x.moveTo(gx, wy); x.lineTo(gx, wy + wh); x.stroke(); }
      } else if (kind < 0.40) {                            // curtain
        x.fillStyle = 'rgba(232,222,200,0.5)';
        x.fillRect(wx, wy, ww * (0.3 + Math.random() * 0.35), wh);
      } else if (kind < 0.50) {                            // open window, dark inside
        x.fillStyle = 'rgba(8,10,14,0.8)';
        x.fillRect(wx + ww * 0.2, wy, ww * 0.6, wh);
      } else if (kind < 0.58) {                            // air-conditioner box
        x.fillStyle = 'rgba(206,204,196,0.92)';
        x.fillRect(wx - 1, wy + wh * 0.55, ww * 0.55, wh * 0.42);
        x.fillStyle = 'rgba(40,42,44,0.55)';
        x.fillRect(wx - 1, wy + wh * 0.55, ww * 0.55, 2);
      } else if (kind < 0.66) {                            // washing hung out
        x.strokeStyle = 'rgba(210,206,196,0.75)'; x.lineWidth = 1;
        x.beginPath(); x.moveTo(wx - 4, wy + wh + 3); x.lineTo(wx + ww + 4, wy + wh + 3); x.stroke();
        const cloth = ['#c8b8a0', '#9fb4c0', '#c08a7a', '#b8c0a0'];
        for (let k = 0; k < 3; k++) {
          x.fillStyle = cloth[(Math.random() * cloth.length) | 0];
          const cw = ww * (0.12 + Math.random() * 0.12);
          x.fillRect(wx + (k + 0.4) * (ww / 3.4), wy + wh + 3, cw, wh * (0.25 + Math.random() * 0.2));
        }
      }
      x.fillStyle = 'rgba(255,255,245,0.16)';
      x.fillRect(wx - 3, wy + wh + 2, ww + 6, 2);
      if (Math.random() < 0.3) {
        x.fillStyle = 'rgba(56,72,48,0.28)';
        x.fillRect(wx - 2, wy + wh + 4, ww + 4, 3);
      }
    }
  }

  if (shopRow) {
    const y0 = shopCut * fh;
    x.fillStyle = 'rgba(28,30,32,0.5)'; x.fillRect(0, y0, S, fh);
    const signs = ['#c0392b', '#1f6f8b', '#d68910', '#196f3d', '#7d3c98', '#b03a2e'];
    const bays = 4;
    for (let s = 0; s < bays; s++) {
      const sx = s * (S / bays) + 4, sw = S / bays - 8;
      const ac = signs[(s + cols) % signs.length];
      x.fillStyle = ac;
      x.fillRect(sx, y0 + fh * 0.04, sw, fh * 0.10);
      x.fillStyle = 'rgba(245,240,225,0.85)';
      for (let st = 0; st < 6; st++) x.fillRect(sx + st * sw / 6, y0 + fh * 0.04, sw / 12, fh * 0.10);
      x.fillStyle = Math.random() < 0.5 ? '#1b3b52' : '#8c2f22';
      x.fillRect(sx, y0 + fh * 0.18, sw, fh * 0.20);
      x.fillStyle = 'rgba(255,240,200,0.9)';
      const letters = 3 + Math.floor(Math.random() * 4);
      for (let L = 0; L < letters; L++) {
        const lw = sw / (letters * 1.8);
        x.fillRect(sx + 6 + L * (lw * 1.7), y0 + fh * 0.22, lw, fh * 0.12);
      }
      x.fillStyle = '#1a1c1f';
      x.fillRect(sx + sw * 0.1, y0 + fh * 0.42, sw * 0.8, fh * 0.5);
      if (Math.random() < 0.7) {
        const glow = Math.random() < 0.5 ? '#ffdfae' : '#ffcf94';
        x.fillStyle = glow;
        x.fillRect(sx + sw * 0.14, y0 + fh * 0.46, sw * 0.72, fh * 0.38);
        ex.fillStyle = glow;
        ex.fillRect(sx + sw * 0.14, y0 + fh * 0.46, sw * 0.72, fh * 0.38);
      }
    }
  }

  x.fillStyle = 'rgba(240,236,224,0.30)'; x.fillRect(0, 0, S, 4);
  x.fillStyle = 'rgba(24,22,20,0.35)'; x.fillRect(0, 4, S, 2);
}

function facadeTexture(wall, win, cols, rows, shopRow) {
  const S = 512;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const em = document.createElement('canvas'); em.width = em.height = S;
  const ex = em.getContext('2d');
  ex.fillStyle = '#000'; ex.fillRect(0, 0, S, S);

  x.fillStyle = wall; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 120; i++) {
    const px = Math.random() * S, py = Math.random() * S, r = 5 + Math.random() * 46;
    x.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,253,240' : '38,34,28') + ',' + (0.015 + Math.random() * 0.055).toFixed(3) + ')';
    x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  }
  drawFacadeWindows(x, ex, S, cols, rows, shopRow, win);

  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.colorSpace = THREE.SRGBColorSpace;
  const et = new THREE.CanvasTexture(em);
  et.wrapS = et.wrapT = THREE.RepeatWrapping;
  et.colorSpace = THREE.SRGBColorSpace;
  t.userData = { c, x, em, ex, cols, rows, shopRow, win, emissive: et };
  return t;
}

/* Repaint a facade over a real photograph of a wall: the photo supplies the
   plaster, stains and brick, the drawing supplies the windows. */
function facadeOverPhoto(t, img, tint) {
  const u = t.userData;
  const S = u.c.width;
  u.x.clearRect(0, 0, S, S);
  u.x.drawImage(img, 0, 0, S, S);
  if (tint) {
    u.x.globalCompositeOperation = 'multiply';
    u.x.fillStyle = tint; u.x.fillRect(0, 0, S, S);
    u.x.globalCompositeOperation = 'source-over';
  }
  u.ex.fillStyle = '#000'; u.ex.fillRect(0, 0, S, S);
  drawFacadeWindows(u.x, u.ex, S, u.cols, u.rows, u.shopRow, u.win);
  t.needsUpdate = true;
  u.emissive.needsUpdate = true;
}

const buildingBuckets = [
  { max: 11, rep: [1, 1], walls: ['#c9bda6', '#b7a488', '#d0c3a4'], cols: 4, rows: 3, shop: true },
  { max: 26, rep: [1, 1], walls: ['#bfae95', '#a89b86', '#c6b79c'], cols: 5, rows: 5, shop: true },
  { max: 48, rep: [2, 2], walls: ['#a9a49b', '#9b968c', '#b3ada1'], cols: 6, rows: 8, shop: false },
  { max: 999, rep: [2, 3], walls: ['#9d9a92', '#8f8d88', '#a8a49a'], cols: 7, rows: 12, shop: false }
];
buildingBuckets.forEach(b => {
  b.texes = b.walls.map((w, i) => facadeTexture(w, i % 2 ? '#2a3036' : '#333a40', b.cols, b.rows, b.shop));
  b.texes.forEach(t => {
    t.repeat.set(b.rep[0], b.rep[1]);
    if (t.userData.emissive) t.userData.emissive.repeat.set(b.rep[0], b.rep[1]);
  });
});

/* CC0 photographs (Poly Haven) laid under the drawn detail. A real photograph of
   a wall carries the mess a shader will not: uneven plaster, damp patches, brick
   showing through paint. The drawings stay on top for windows and shopfronts. */
function loadPhoto(url, onReady) {
  const img = new Image();
  img.onload = () => onReady(img);
  img.onerror = () => console.warn('texture failed to load:', url);
  img.src = url;
}

/* Paint a photograph into an existing canvas texture, optionally tinted, keeping
   the texture's repeat settings. */
function photoIntoCanvas(t, img, tint) {
  const u = t.userData;
  if (!u || !u.c) return;
  const S = u.c.width;
  u.x.clearRect(0, 0, S, S);
  u.x.drawImage(img, 0, 0, S, S);
  if (tint) {
    u.x.globalCompositeOperation = 'multiply';
    u.x.fillStyle = tint; u.x.fillRect(0, 0, S, S);
    u.x.globalCompositeOperation = 'source-over';
  }
  t.needsUpdate = true;
}

const FACADE_PHOTOS = [
  ['./textures/plaster_damaged.jpg', './textures/plaster_peeling.jpg', './textures/plaster_clay.jpg'],
  ['./textures/plaster_painted.jpg', './textures/plaster_grey.jpg', './textures/brick_painted_worn.jpg'],
  ['./textures/concrete_wall.jpg', './textures/brick_painted_worn.jpg', './textures/plaster_grey.jpg'],
  ['./textures/concrete_wall.jpg', './textures/plaster_grey.jpg', './textures/plaster_damaged.jpg']
];
const FACADE_TINTS = [null, null, null, null];   // photos carry their own colour
buildingBuckets.forEach((b, gi) => {
  b.texes.forEach((t, vi) => {
    loadPhoto(FACADE_PHOTOS[gi][vi], img => facadeOverPhoto(t, img, FACADE_TINTS[gi]));
  });
});

let buildingsReady = false;
fetch('./data/buildings-central.json').then(r => r.json()).then(data => {
  const list = data.b.filter(b => {
    const [d, , w, dp] = b;
    const reach = 0.5 * Math.hypot(w, dp);
    return Math.abs(d) - reach > 6.8;       // buildings crowd the wall, tracks stay clear
  });
  const groups = buildingBuckets.map(() => [[], [], []]);
  list.forEach((b, idx) => {
    const h = b[5];
    const gi = h < 11 ? 0 : h < 26 ? 1 : h < 48 ? 2 : 3;
    const vi = (Math.abs(Math.sin(idx * 91.73) * 10000) | 0) % 3;
    groups[gi][vi].push(b);
  });
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  buildingBuckets.forEach((bucket, gi) => {
    bucket.texes.forEach((tex, vi) => {
      const arr = groups[gi][vi];
      if (!arr.length) return;
      const mat = new THREE.MeshStandardMaterial({
        map: tex, roughness: 0.95, metalness: 0.02,
        emissiveMap: tex.userData.emissive,
        emissive: new THREE.Color(0xffd9a0),
        emissiveIntensity: TOD.lamp * 0.85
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
        const t = Math.abs(Math.sin(i * 12.9898 + gi * 7.3 + vi * 3.1) * 43758.5453 % 1);
        const sh = 0.80 + t * 0.40;
        col.setRGB(sh, sh * (0.97 + t * 0.05), sh * (0.90 + t * 0.10));
        mesh.setColorAt(i, col);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
    });
  });
// street level: shopfronts and awnings under every building
  const shopTex = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#3a3730'; x.fillRect(0, 0, 256, 64);
    const signs = ['#c0392b', '#d0a13c', '#2f6f8f', '#6b7f4a', '#8d2b2b', '#c46a2f'];
    for (let i = 0; i < 4; i++) {
      x.fillStyle = signs[(Math.random() * signs.length) | 0];
      x.fillRect(i * 64 + 3, 4, 58, 16);
      x.fillStyle = 'rgba(10,14,20,0.85)';
      x.fillRect(i * 64 + 5, 24, 54, 36);
      x.fillStyle = 'rgba(255,236,190,0.28)';
      x.fillRect(i * 64 + 7, 26, 50, 30);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const shopMat = new THREE.MeshStandardMaterial({ map: shopTex, roughness: 0.85 });
  const shopMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), shopMat, list.length);
  shopMesh.castShadow = true; shopMesh.receiveShadow = true;
  const sd = new THREE.Object3D();
  list.forEach((b, i) => {
    const [d, sdist, w, dp, th, h] = b;
    sd.position.set(d, 2.0, -sdist);
    sd.rotation.set(0, -th, 0);
    sd.scale.set(w * 1.03, 4.0, dp * 1.03);
    sd.updateMatrix(); shopMesh.setMatrixAt(i, sd.matrix);
  });
  shopMesh.instanceMatrix.needsUpdate = true;
  scene.add(shopMesh);

  // rooftop water tanks: the thing that makes an Indian skyline read
  const tankGeo = new THREE.CylinderGeometry(1.15, 1.15, 1.9, 10);
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.95 });
  const tanks = [];
  list.forEach((b, i) => {
    if (b[5] > 34 || Math.random() > 0.42) return;
    tanks.push(b);
  });
  const tankMesh = new THREE.InstancedMesh(tankGeo, tankMat, tanks.length);
  tankMesh.castShadow = true;
  const td = new THREE.Object3D();
  tanks.forEach((b, i) => {
    const [d, sdist, w, dp, th, h] = b;
    td.position.set(d + (Math.random() - 0.5) * w * 0.5, h + 0.95, -sdist + (Math.random() - 0.5) * dp * 0.5);
    td.updateMatrix(); tankMesh.setMatrixAt(i, td.matrix);
  });
  tankMesh.instanceMatrix.needsUpdate = true;
  scene.add(tankMesh);

  buildingsReady = true;
  document.getElementById('load').classList.add('hide');
}).catch(e => {
  document.getElementById('load').textContent = 'OSM extract failed: ' + e.message;
});


/* ------------------------------------------------------------------ sodium lamps */
const LAMP_SPACING = 34;
const lampCount = Math.floor(1500 / LAMP_SPACING) * 2;
const lampPostGeo = new THREE.CylinderGeometry(0.075, 0.11, 7.2, 8);
const lampHeadGeo = new THREE.SphereGeometry(0.3, 8, 6);
const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.8, metalness: 0.3 });
const lampHeadMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb35c).multiplyScalar(0.2 + TOD.lamp * 1.6) });
const lampPosts = new THREE.InstancedMesh(lampPostGeo, lampPostMat, lampCount);
const lampHeads = new THREE.InstancedMesh(lampHeadGeo, lampHeadMat, lampCount);
lampPosts.castShadow = true;
const lampPositions = [];
{
  const dm = new THREE.Object3D();
  let i = 0;
  for (let side = -1; side <= 1; side += 2) {
    for (let z = 20; z < 1500; z += LAMP_SPACING) {
      if (i >= lampCount) break;
      const x = side * 9.7;
      dm.position.set(x, 3.6, -z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1);
      dm.updateMatrix(); lampPosts.setMatrixAt(i, dm.matrix);
      dm.position.set(x, 7.15, -z);
      dm.updateMatrix(); lampHeads.setMatrixAt(i, dm.matrix);
      lampPositions.push([x, -z]);
      i++;
    }
  }
  lampPosts.count = i; lampHeads.count = i;
  lampPosts.instanceMatrix.needsUpdate = true;
  lampHeads.instanceMatrix.needsUpdate = true;
  scene.add(lampPosts, lampHeads);
}

/* pools of light on the ground under each lamp */
const poolTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,190,110,0.85)');
  g.addColorStop(0.45, 'rgba(255,170,90,0.28)');
  g.addColorStop(1, 'rgba(255,160,80,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const poolMat = new THREE.MeshBasicMaterial({
  map: poolTex, transparent: true, blending: THREE.AdditiveBlending,
  depthWrite: false, opacity: Math.min(1, TOD.lamp * 0.8)
});
const poolGeo = new THREE.PlaneGeometry(17, 17);
const pools = new THREE.InstancedMesh(poolGeo, poolMat, lampPositions.length);
const haloMat = new THREE.MeshBasicMaterial({
  map: poolTex, transparent: true, blending: THREE.AdditiveBlending,
  depthWrite: false, opacity: Math.min(1, 0.06 + TOD.lamp * 0.45)
});
const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(9.5, 9.5), haloMat, lampPositions.length);
{
  const dm = new THREE.Object3D();
  lampPositions.forEach(([x, z], i) => {
    dm.position.set(x, 0.05, z); dm.rotation.set(-Math.PI / 2, 0, 0);
    dm.updateMatrix(); pools.setMatrixAt(i, dm.matrix);
    dm.position.set(x, 7.2, z); dm.rotation.set(0, 0, 0);
    dm.updateMatrix(); halos.setMatrixAt(i, dm.matrix);
  });
  pools.instanceMatrix.needsUpdate = true;
  halos.instanceMatrix.needsUpdate = true;
  halos.frustumCulled = false;
  scene.add(pools, halos);
}

/* three moving point lights so the nearest lamps actually light the ground */
const movingLamps = [0, 1, 2].map(() => {
  const l = new THREE.PointLight(0xffb066, 0, 19, 2.2);
  scene.add(l); return l;
});

/* ------------------------------------------------------------------ rake */
function person(color, opts) {
  opts = opts || {};
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: opts.skin || 0x7a5236, roughness: 0.9 });
  const shirtMat = new THREE.MeshStandardMaterial({ color, roughness: 0.92 });
  const legMat = new THREE.MeshStandardMaterial({ color: opts.pants || 0x232a33, roughness: 0.95 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.155, 0.56, 8), shirtMat);
  torso.position.y = 1.02; g.add(torso);
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 6), shirtMat);
  shoulders.scale.set(1.05, 0.5, 0.9); shoulders.position.y = 1.28; g.add(shoulders);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 6), skinMat);
  neck.position.y = 1.33; g.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), skinMat);
  head.scale.set(0.92, 1.06, 0.95); head.position.y = 1.46; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.128, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: 0x141018, roughness: 1 }));
  hair.position.y = 1.48; g.add(hair);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.52, 3, 6), legMat);
    leg.position.set(side * 0.085, 0.42, 0); g.add(leg);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.95 }));
    foot.position.set(side * 0.085, 0.035, 0.04); g.add(foot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 3, 6), shirtMat);
    arm.position.set(side * 0.24, 1.02, 0);
    arm.rotation.z = side * 0.1;
    g.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skinMat);
    hand.position.set(side * 0.27, 0.79, 0); g.add(hand);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

const COACH_L = 20.5, COACH_W = 3.05, COACH_H = 4.0;
const bodyMat = new THREE.MeshStandardMaterial({ color: 0x7b2b3d, roughness: 0.55, metalness: 0.15 });
const bandMat = new THREE.MeshStandardMaterial({ color: 0xe4cf94, roughness: 0.6 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x101820, roughness: 0.25, metalness: 0.5,
  emissive: new THREE.Color(0xffe0ae), emissiveIntensity: TOD.lamp * 0.7 });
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

/* headlight: the nearest rake throws a beam down the track at night */
const headlight = new THREE.SpotLight(0xfff0cf, 0, 70, 0.30, 0.6, 1.4);
headlight.position.set(LANES[0], 3.05, rake1.position.z + 0.8);
headlight.target.position.set(LANES[0], 0.4, rake1.position.z + 70);
scene.add(headlight, headlight.target);
const headlightGlow = new THREE.Mesh(new THREE.PlaneGeometry(7, 7),
  new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: TOD.lamp * 0.9 }));
headlightGlow.position.set(LANES[0], 3.05, rake1.position.z + 1.1);
scene.add(headlightGlow);
const lensMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff3d6).multiplyScalar(0.25 + TOD.lamp * 2.2) });
for (const dx of [-0.85, 0.85]) {
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 10), lensMat);
  lens.position.set(LANES[0] + dx, 2.55, rake1.position.z + 0.72);
  scene.add(lens);
}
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

/* chawls: a continuous low-rise row against the wall, so the corridor is never empty */
(function chawls() {
  const pal = [0xb9a98c, 0xa8997f, 0xc4b295, 0x9d9384, 0xb0a38a, 0x8f8a7d];
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const rows = [];
  for (const side of [-1, 1]) {
    for (let z = 4; z < 1400; z += 9 + Math.random() * 7) {
      rows.push([side, z, 7 + Math.random() * 9, 7 + Math.random() * 9]);
    }
  }
  const chawlTex = chawlTexture();
  loadPhoto('./textures/plaster_damaged.jpg', img => chawlOverPhoto(chawlTex, img, null));
  const mesh = new THREE.InstancedMesh(geo,
    new THREE.MeshStandardMaterial({ map: chawlTex, roughness: 0.95,
      emissiveMap: chawlTex.userData.emissive, emissive: new THREE.Color(0xffcf92),
      emissiveIntensity: TOD.lamp * 1.05 }), rows.length);
  mesh.castShadow = true; mesh.receiveShadow = true;
  const d = new THREE.Object3D(); const c = new THREE.Color();
  rows.forEach((r, i) => {
    const [side, z, w, h] = r;
    d.position.set(side * (13.6 + Math.random() * 2.4), h / 2, -z);
    d.scale.set(7.0 + Math.random() * 3.4, h, w);
    d.rotation.set(0, (Math.random() - 0.5) * 0.08, 0);
    d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
    c.setHex(pal[i % pal.length]); mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
})();

const stationGroup = new THREE.Group();
scene.add(stationGroup);
STATIONS.forEach(([s, dv, en]) => {
  if (s > START_S - 260 && s < START_S + 2600) stationGroup.add(makeStation(s, dv, en));
});

/* ------------------------------------------------------------------ vada pav stall */
const steamPuffs = [];
function vadaPavStall(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bfc4, metalness: 0.72, roughness: 0.36 });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x6f767c, metalness: 0.6, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({
    color: 0xcfe0e8, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.1
  });
  const canvasRed = new THREE.MeshStandardMaterial({ color: 0xb8452f, roughness: 0.92 });
  const canvasCream = new THREE.MeshStandardMaterial({ color: 0xe7dcc4, roughness: 0.94 });

  // cart body: panelled steel box on wheels, with a kick plate and drawer fronts
  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.95, 1.05), steel);
  cart.position.y = 1.0; cart.castShadow = true; cart.receiveShadow = true; g.add(cart);
  const kick = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 1.09), steelDark);
  kick.position.y = 0.56; g.add(kick);
  for (let i = 0; i < 3; i++) {
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.03), steelDark);
    drawer.position.set(-0.6 + i * 0.6, 1.18, 0.54); g.add(drawer);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), steelDark);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(-0.6 + i * 0.6, 1.12, 0.57); g.add(handle);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.07, 1.15), wood);
  top.position.y = 1.51; top.receiveShadow = true; g.add(top);
  // push handle
  for (const sx of [-0.85, 0.85]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 6), steelDark);
    bar.position.set(sx, 1.85, -0.62); bar.rotation.x = 0.22; g.add(bar);
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.75, 6), steelDark);
  grip.rotation.z = Math.PI / 2; grip.position.set(0, 2.16, -0.70); g.add(grip);

  // wheels
  for (const sx of [-0.75, 0.75]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.09, 14),
      new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.95 }));
    wheel.rotation.z = Math.PI / 2; wheel.position.set(sx, 0.27, 0.42); g.add(wheel);
  }

  // canopy: striped awning with a scalloped valance, on four thin posts
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.05, 1.5), canvasRed);
  canopy.position.y = 2.62; canopy.rotation.z = -0.05; canopy.castShadow = true; g.add(canopy);
  for (let i = 0; i < 6; i++) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.052, 1.5), canvasCream);
    stripe.position.set(-1.0 + i * 0.4, 2.625, 0); stripe.rotation.z = -0.05; g.add(stripe);
  }
  const valance = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 0.03), canvasRed);
  valance.position.set(0, 2.5, 0.76); g.add(valance);
  for (let i = 0; i < 9; i++) {
    const scallop = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 8, 1, false, 0, Math.PI), canvasRed);
    scallop.rotation.x = Math.PI / 2;
    scallop.position.set(-1.05 + i * 0.26, 2.42, 0.76); g.add(scallop);
  }
  for (const sx of [-1.1, 1.1]) for (const sz of [-0.65, 0.65]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.15, 6), steelDark);
    post.position.set(sx, 2.0, sz); g.add(post);
  }

  // glass display case with a tray of vada pavs and a chutney dabba
  const caseBody = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.42, 0.72), glass);
  caseBody.position.set(0.45, 1.75, 0); g.add(caseBody);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.03, 0.6), steel);
  tray.position.set(0.45, 1.56, 0); g.add(tray);
  const bun = new THREE.MeshStandardMaterial({ color: 0xd9a35c, roughness: 0.92 });
  const chutney = new THREE.MeshStandardMaterial({ color: 0x4e6b2a, roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bun);
    b.scale.y = 0.72;
    b.position.set(0.25 + (i % 3) * 0.2, 1.60, -0.13 + Math.floor(i / 3) * 0.24);
    g.add(b);
  }
  const dabba = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.1, 10), chutney);
  dabba.position.set(0.78, 1.62, 0.16); g.add(dabba);

  // karahi of hot oil with vadas frying, and the flame glow under it
  const karahi = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.2, 14), steelDark);
  karahi.position.set(-0.55, 1.64, 0); g.add(karahi);
  const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0xffb347, emissive: 0xff8c2a, emissiveIntensity: 2.0, roughness: 0.3 }));
  oil.position.set(-0.55, 1.73, 0); g.add(oil);
  for (let i = 0; i < 5; i++) {
    const vada = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xc98b3f, roughness: 0.8, emissive: 0x8a4a12, emissiveIntensity: 0.4 }));
    vada.scale.y = 0.6;
    const a = i * 1.256;
    vada.position.set(-0.55 + Math.cos(a) * 0.15, 1.76, Math.sin(a) * 0.15);
    g.add(vada);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 8),
    new THREE.MeshBasicMaterial({ color: 0x63b7ff, transparent: true, opacity: 0.75 }));
  flame.position.set(-0.55, 1.45, 0); g.add(flame);

  // gas cylinder with regulator and hose
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.68, 14),
    new THREE.MeshStandardMaterial({ color: 0x8d2b2b, roughness: 0.72, metalness: 0.25 }));
  cyl.position.set(1.05, 0.5, 0.34); cyl.castShadow = true; g.add(cyl);
  const regulator = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8), steelDark);
  regulator.position.set(1.05, 0.88, 0.34); g.add(regulator);
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.02, 6, 12, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.95 }));
  hose.position.set(0.55, 1.05, 0.34); hose.rotation.y = Math.PI / 2; g.add(hose);

  // menu board leaning on the cart
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x22282c, roughness: 0.95 }));
  board.position.set(-1.15, 0.35, 0.5); board.rotation.set(0.18, 0.3, 0.06); g.add(board);
  const boardText = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.5),
    new THREE.MeshBasicMaterial({ color: 0xe8dcc0 }));
  boardText.position.set(-1.15, 0.36, 0.52); boardText.rotation.set(0.18, 0.3, 0.06); g.add(boardText);

  // warm bulb under the canopy with a wire up to the awning
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.35, 4),
    new THREE.MeshBasicMaterial({ color: 0x101214 }));
  wire.position.set(0, 2.44, 0); g.add(wire);
  const bulb = new THREE.PointLight(0xffb066, 9.0, 14, 2);
  bulb.position.set(0, 2.3, 0); g.add(bulb);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffe0ae }));
  glow.position.set(0, 2.3, 0); g.add(glow);

  // vendor in an apron, two customers waiting
  const v = person(0xd9d2c3, { skin: 0x8a5a3b });
  v.position.set(-0.15, 0, 0.9); v.rotation.y = Math.PI; g.add(v);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.55, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x2f5d4a, roughness: 0.95 }));
  apron.position.set(-0.15, 0.85, 0.74); g.add(apron);
  const c1 = person(0x2f6f8f); c1.position.set(0.25, 0, 1.8); c1.rotation.y = Math.PI + 0.3; g.add(c1);
  const c2 = person(0x6b7f4a, { pants: 0x2b2f36 }); c2.position.set(-0.85, 0, 1.95); c2.rotation.y = Math.PI - 0.4; g.add(c2);

  // steam off the karahi
  for (let i = 0; i < 14; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.0, depthWrite: false }));
    puff.position.set(-0.55, 1.85, 0);
    puff.userData = { t: i / 14, base: -0.55 };
    g.add(puff); steamPuffs.push(puff);
  }
  scene.add(g);
  return g;
}

vadaPavStall(6.2, -(START_S + 30));

/* ------------------------------------------------------------------ player */
const runner = new THREE.Group();
/* A silhouette built from tapered limbs and pivots at the joints, not a stack of
   capsules: hip and shoulder groups so the swing reads as a run rather than a
   rock, a kurta that flares at the hem, and a backpack with straps. */
const skin = new THREE.MeshStandardMaterial({ color: 0x8a5a3b, roughness: 0.85 });
const shirt = new THREE.MeshStandardMaterial({ color: 0x2f6f8f, roughness: 0.9 });
const shirtDark = new THREE.MeshStandardMaterial({ color: 0x255a75, roughness: 0.92 });
const pant = new THREE.MeshStandardMaterial({ color: 0x26303c, roughness: 0.95 });
const shoe = new THREE.MeshStandardMaterial({ color: 0xe8e2d4, roughness: 0.9 });
const bagMat = new THREE.MeshStandardMaterial({ color: 0x7c3f2a, roughness: 0.9 });

// torso: a kurta that is wider at the shoulders and flares slightly at the hem
const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 0.62, 12), shirt);
torso.position.y = 1.18;
torso.castShadow = true;
runner.add(torso);
const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.16, 12), shirtDark);
hem.position.y = 0.90; runner.add(hem);

// neck and head
const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 8), skin);
neck.position.y = 1.53; runner.add(neck);
const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skin);
head.scale.set(0.92, 1.05, 0.95);
head.position.y = 1.66; head.castShadow = true; runner.add(head);
const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
  new THREE.MeshStandardMaterial({ color: 0x141018, roughness: 1 }));
hair.scale.set(0.94, 1.02, 0.98);
hair.position.y = 1.68; runner.add(hair);

// backpack: body, lid and two straps over the shoulders
const bag = new THREE.Group();
const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.22), bagMat);
bagBody.castShadow = true; bag.add(bagBody);
const bagLid = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.2),
  new THREE.MeshStandardMaterial({ color: 0x5f2f1f, roughness: 0.92 }));
bagLid.position.y = 0.24; bag.add(bagLid);
for (const sx of [-0.13, 0.13]) {
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.06), bagLid.material);
  strap.position.set(sx, 0.05, -0.16); bag.add(strap);
}
bag.position.set(0, 1.2, 0.22);
runner.add(bag);

// arms: shoulder pivot, upper arm, forearm, hand
function makeArm(side) {
  const g = new THREE.Group();
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 3, 8), shirt);
  upper.position.y = -0.16; g.add(upper);
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 3, 8), skin);
  fore.position.y = -0.46; g.add(fore);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skin);
  hand.position.y = -0.60; g.add(hand);
  g.position.set(side * 0.30, 1.42, 0);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const armL = makeArm(-1), armR = makeArm(1);
runner.add(armL, armR);

// legs: hip pivot, thigh, shin, shoe
function makeLeg(side) {
  const g = new THREE.Group();
  const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.30, 3, 8), pant);
  thigh.position.y = -0.23; g.add(thigh);
  const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.32, 3, 8), pant);
  shin.position.y = -0.64; g.add(shin);
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.09, 0.26), shoe);
  boot.position.set(0, -0.90, 0.05); g.add(boot);
  g.position.set(side * 0.12, 0.95, 0);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
const legL = makeLeg(-1), legR = makeLeg(1);
runner.add(legL, legR);
const shoeL = legL.children[2], shoeR = legR.children[2];

runner.position.set(0, 0, 0);
scene.add(runner);

/* ------------------------------------------------------------------ input */
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; if (e.code === 'Space') e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });

let camYaw = 0, camPitch = 0, dragging = false, lastX = 0, lastY = 0;
let touchActive = false, touchX0 = 0, touchY0 = 0;

/* one place where movement is triggered, so keys and swipes behave identically */
function changeLane(dir) { state.lane = Math.max(0, Math.min(2, state.lane + dir)); }
function doJump() { if (state.y <= 0.001) { state.vy = 7.4; state.y = 0.01; } }
function doDuck() { state.slide = 1; }
function dismissHint() {
  const h = document.getElementById('hint');
  if (h && !h.classList.contains('gone')) h.classList.add('gone');
}

renderer.domElement.addEventListener('pointerdown', e => {
  dismissHint();
  if (e.pointerType === 'touch') {
    touchActive = true; touchX0 = e.clientX; touchY0 = e.clientY; dragging = false;
  } else {
    dragging = true; lastX = e.clientX; lastY = e.clientY;
  }
});
addEventListener('pointerup', e => {
  if (e.pointerType === 'touch' && touchActive) {
    touchActive = false;
    const dx = e.clientX - touchX0, dy = e.clientY - touchY0;
    const ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 22 && ay < 22) doJump();                 // tap: jump
    else if (ax > ay) changeLane(dx > 0 ? 1 : -1);     // sideways: change line
    else if (dy < 0) doJump();                         // up: jump
    else doDuck();                                     // down: duck under
  }
  dragging = false;
});
addEventListener('pointercancel', () => { dragging = false; touchActive = false; });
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
  const f = framing();
  return new THREE.Vector3(state.x + Math.sin(camYaw) * f.back, f.up + camPitch * 4, -state.s + Math.cos(camYaw) * f.back);
}
if (WARP > 0) {
  for (let i = 0; i < WARP * 60; i++) { state.s += state.speed * (1 / 60); state.phase += (1 / 60) * 9; }
}
camera.position.copy(chasePos());
camera.lookAt(state.x * 0.6, framing().aim, -state.s + framing().look);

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

  if (keys['KeyA'] || keys['ArrowLeft']) { changeLane(-1); keys['KeyA'] = keys['ArrowLeft'] = false; }
  if (keys['KeyD'] || keys['ArrowRight']) { changeLane(1); keys['KeyD'] = keys['ArrowRight'] = false; }
  if (keys['KeyS'] || keys['ArrowDown']) { doDuck(); keys['KeyS'] = keys['ArrowDown'] = false; }

  const tx = LANES[state.lane];
  state.x += (tx - state.x) * Math.min(1, dt * 8);

  if (keys['Space'] || keys['KeyW'] || keys['ArrowUp']) doJump();
  state.y += state.vy * dt;
  state.vy -= 22 * dt;
  if (state.y < 0) { state.y = 0; state.vy = 0; }

  if (state.slide > 0) state.slide = Math.max(0, state.slide - dt * 2.0);
  runner.position.set(state.x, state.y - state.slide * 0.42, -state.s);
  runner.rotation.z = (tx - state.x) * 0.12;
  legL.rotation.x = Math.sin(state.phase) * 0.9;
  legR.rotation.x = -Math.sin(state.phase) * 0.9;
  armL.rotation.x = -Math.sin(state.phase) * 0.75;
  armR.rotation.x = Math.sin(state.phase) * 0.75;
  torso.position.y = 1.18 + Math.abs(Math.sin(state.phase * 2)) * 0.03;

  // camera: chase with a little look-around
  const back = 7.2, up = 3.3;
  const cy = camYaw;
  const cx = state.x + Math.sin(cy) * back;
  const cz = -state.s + Math.cos(cy) * back;
  if (firstFrame) { camera.position.set(cx, up + camPitch * 4, cz); firstFrame = false; }
  else camera.position.lerp(new THREE.Vector3(cx, up + state.y * 0.5 + camPitch * 4, cz), Math.min(1, dt * 6));
  camera.lookAt(state.x * 0.6, framing().aim + state.y * 0.4, -state.s + framing().look);

  const az = (HOUR - 6) / 12 * Math.PI;
  const elev = Math.max(0.06, Math.sin(az));
  fill.position.set(state.x - Math.cos(az) * 90, 70, -state.s + Math.sin(az) * 60);
  fill.target.position.set(state.x, 0, -state.s - 20);
  fill.target.updateMatrixWorld();
  fill.intensity = 0.16 + TOD.hemi * 0.42;
  sun.position.set(state.x + Math.cos(az) * 120, elev * 130, -state.s - Math.sin(az) * 70);
  sun.target.position.set(state.x, 0, -state.s - 45);
  sun.target.updateMatrixWorld();

  if (TOD.lamp > 0.02) {
    const near = lampPositions
      .map((p, i) => [Math.abs(-p[1] - state.s), i])
      .sort((a, b) => a[0] - b[0])
      .slice(0, 3);
    near.forEach((n, k) => {
      const p = lampPositions[n[1]];
      movingLamps[k].position.set(p[0] * 0.82, 6.1, p[1]);
      movingLamps[k].intensity = TOD.lamp * 22;
    });
  } else {
    movingLamps.forEach(l => l.intensity = 0);
  }
  headlight.intensity = TOD.lamp * 55;

  for (const puff of steamPuffs) {
    const u = puff.userData;
    u.t += dt * 0.32;
    if (u.t > 1) u.t -= 1;
    puff.position.y = 1.95 + u.t * 2.2;
    puff.position.x = u.base + Math.sin(u.t * 7 + u.t * 3) * 0.18;
    puff.scale.setScalar(0.5 + u.t * 2.4);
    puff.material.opacity = 0.30 * Math.sin(u.t * Math.PI);
  }

  if (hudTick++ % 6 === 0) {
    document.getElementById('km').textContent = (state.s / 1000).toFixed(2);
    const st = nearestStation(state.s);
    document.getElementById('st-dv').textContent = st[1];
    document.getElementById('st-en').textContent = st[2];
    const hh = Math.floor(HOUR), mm = Math.round((HOUR - hh) * 60);
    document.getElementById('clk').textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  postMat.uniforms.time.value += 0.016;
  renderer.setRenderTarget(sceneTarget);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCamera);
  requestAnimationFrame(animate);
}
animate();
