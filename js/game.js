/* Local Rush — engine: projection, world, player, render loop, UI. */
(function () {
  'use strict';
  var T = LR.TUNE, U = LR.U, Art = LRArt, A = LRAudio, LINES = LR.LINES,
    CHARS = LR.CHARACTERS, PAL = LR.PALETTES;

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d', { alpha: false });
  var W = 0, H = 0, DPR = 1, focal = 600, horizonY = 0, camY = 3;

  var state = 'title';
  var lineId = 'central', charId = 'aarav';
  var best = {}, totalTix = 0;
  var skyFar = null, skyNear = null;

  var cam = { x: 0, shake: 0 };
  var world = { dist: 0, speed: 0, t: 0, stationIdx: 0, nextStation: 0, nextSpawn: 0, nextScenery: 0, hard: 0 };
  var player = { lane: 1, x: 0, y: 0, vy: 0, slide: 0, phase: 0, lean: 0, air: 0, dead: 0, boost: 0, magnet: 0, invuln: 0 };
  var ents = [], props = [], parts = [], tix = 0;
  var runStart = 0;

  /* ---------- storage ---------- */
  function load() {
    try {
      best = JSON.parse(localStorage.getItem('lr.best') || '{}') || {};
      totalTix = parseInt(localStorage.getItem('lr.tix') || '0', 10) || 0;
      lineId = localStorage.getItem('lr.line') || 'central';
      charId = localStorage.getItem('lr.char') || 'aarav';
    } catch (e) { best = {}; }
    if (!LINES[lineId]) lineId = 'central';
    if (!CHARS.some(function (c) { return c.id === charId; })) charId = 'aarav';
    A.load();
  }
  function save() {
    try {
      localStorage.setItem('lr.best', JSON.stringify(best));
      localStorage.setItem('lr.tix', String(totalTix));
      localStorage.setItem('lr.line', lineId);
      localStorage.setItem('lr.char', charId);
    } catch (e) {}
  }

  /* ---------- canvas ---------- */
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    // keep a portrait play area so the perspective reads the same everywhere
    var pw = Math.min(vw, vh * 0.62);
    var cssW = Math.floor(pw), cssH = Math.floor(vh);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
    canvas.style.left = Math.floor((vw - cssW) / 2) + 'px';
    canvas.style.top = '0px';
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = cssW; H = cssH;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    focal = W * 0.95;
    horizonY = H * 0.40;
    // camera height so the runner's feet land at 63% of the screen
    camY = (H * 0.63 - horizonY) * T.playerZ / focal;
    buildSkylines();
  }

  function buildSkylines() {
    var p = PAL[lineId];
    skyFar = Art.makeSkyline(p, 11, { color: p.far, min: 30, range: 150 });
    skyNear = Art.makeSkyline(p, 29, { color: p.near, min: 20, range: 95, windows: false });
  }

  /* ---------- projection ---------- */
  function proj(wx, wy, wz) {
    var z = Math.max(wz, 0.35);
    var s = focal / z;
    return { x: W * 0.5 + (wx - cam.x) * s, y: horizonY + (camY - wy) * s, s: s, z: z };
  }

  /* ---------- world setup ---------- */
  function reset() {
    ents.length = 0; props.length = 0; parts.length = 0;
    world.dist = 0; world.speed = T.startSpeed; world.t = 0;
    world.stationIdx = 0; world.nextStation = T.stationEvery * 0.55;
    world.nextSpawn = 26; world.nextScenery = 0; world.hard = 0;
    player.lane = 1; player.x = 0; player.y = 0; player.vy = 0; player.slide = 0;
    player.phase = 0; player.lean = 0; player.air = 0; player.dead = 0;
    player.boost = 0; player.magnet = 0; player.invuln = 0;
    cam.x = 0; cam.shake = 0; tix = 0;
    runStart = performance.now();
    for (var i = 0; i < 30; i++) addScenery(6 + i * 3.6);
  }

  var laneW = T.laneX;
  function laneX(i) { return (i - 1) * laneW; }

  function addScenery(z) {
    var line = LINES[lineId];
    // regular catenary mast, alternating sides
    var mastSide = (Math.round(z / 11) % 2) ? 1 : -1;
    props.push({ kind: 'wire', side: mastSide, z: z, x: mastSide * 3.95, seed: z, scale: 1 });
    // one or two random far props
    var n = Math.random() < 0.55 ? 2 : 1;
    for (var i = 0; i < n; i++) {
      var side = Math.random() < 0.5 ? -1 : 1;
      var kind = U.pick(line.scenery);
      var dist = 6.5 + Math.random() * 9;
      props.push({
        kind: kind, side: side, z: z + Math.random() * 4,
        x: side * dist, seed: Math.random() * 999,
        scale: 0.9 + Math.random() * 0.7
      });
    }
    if (Math.random() < 0.22) {
      props.push({ kind: Math.random() < 0.5 ? 'lamp' : 'signal', side: Math.random() < 0.5 ? -1 : 1,
        z: z + Math.random() * 5, x: 4.3 * (Math.random() < 0.5 ? -1 : 1), seed: z * 1.7, scale: 1 });
    }
    if (Math.random() < 0.08) {
      props.push({ kind: 'hoarding', side: Math.random() < 0.5 ? -1 : 1, z: z + 2,
        x: 7.5 * (Math.random() < 0.5 ? -1 : 1), seed: z * 2.3, scale: 1 });
    }
    if (Math.random() < 0.25) {
      props.push({ kind: 'km', side: 1, z: z, x: 4.15, seed: z * 3.1, scale: 1 });
    }
  }

  /* ---------- spawning ---------- */
  function spawnPattern() {
    var hard = U.clamp((world.speed - T.startSpeed) / (T.maxSpeed - T.startSpeed), 0, 1);
    var free = [0, 1, 2];
    var r = Math.random();
    var z = 92;

    if (r < 0.34) {
      // one barrier
      var l = (Math.random() * 3) | 0;
      addObstacle('barrier', l, z);
      free.splice(free.indexOf(l), 1);
    } else if (r < 0.50) {
      // two barriers, one lane clear
      shuffle(free);
      addObstacle('barrier', free[0], z);
      addObstacle('barrier', free[1], z + U.rand(-1, 1));
      free = [free[2]];
    } else if (r < 0.64) {
      // overhead banner across all tracks — slide
      ents.push({ type: 'obstacle', kind: 'overhead', lane: 1, span: true, z: z, len: 1.1, w: 8.6, h: 1.15, base: 1.55 });
      // keep a gap before and after so a slide is always possible
      world.nextSpawn += 6;
    } else if (r < 0.80) {
      // parked rake
      shuffle(free);
      addObstacle('train', free[0], z + 14);
      free.splice(0, 1);
      world.nextSpawn += 26; // keep the next row clear of the rake
    } else if (r < 0.90) {
      // cow on the track
      var cl = (Math.random() * 3) | 0;
      addObstacle('cow', cl, z);
      free.splice(free.indexOf(cl), 1);
    } else {
      // oncoming local
      var ol = (Math.random() * 3) | 0;
      var e = addObstacle('train', ol, z + 30);
      e.vz = -(world.speed * 0.75 + 12);
      e.oncoming = true;
      A.horn();
      free.splice(free.indexOf(ol), 1);
    }

    // tickets in a lane that stays clear
    if (free.length && Math.random() < 0.85) {
      var tl = U.pick(free);
      var n = 4 + ((Math.random() * 4) | 0);
      var startZ = z + U.rand(-4, 2);
      var arc = Math.random() < 0.3;
      for (var i = 0; i < n; i++) {
        ents.push({
          type: 'ticket', lane: tl, x: laneX(tl), y: arc ? 0.7 + Math.sin(i / (n - 1) * Math.PI) * 1.5 : 1.0,
          z: startZ + i * 2.2, spin: Math.random() * 6.28, taken: false
        });
      }
    }

    // occasional power-up
    if (free.length && Math.random() < 0.14) {
      var pl = U.pick(free);
      ents.push({
        type: 'power', kind: Math.random() < 0.5 ? 'magnet' : 'boost',
        lane: pl, x: laneX(pl), y: 1.15, z: z + U.rand(6, 16), spin: 0
      });
    }

    var gap = 15 + Math.random() * 9 - hard * 3;
    world.nextSpawn = world.dist + Math.max(11, gap);
  }

  function addObstacle(kind, lane, z) {
    var e = { type: 'obstacle', kind: kind, lane: lane, x: laneX(lane), z: z, hit: false };
    if (kind === 'barrier') { e.len = 1.0; e.w = 2.0; e.h = 1.15; }
    if (kind === 'train') { e.len = 30; e.w = 2.35; e.h = 3.55; }
    if (kind === 'cow') { e.len = 2.2; e.w = 1.5; e.h = 1.35; }
    ents.push(e);
    return e;
  }

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0;
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------- update ---------- */
  function update(dt) {
    world.t += dt;
    if (state === 'play') {
      var target = Math.min(T.maxSpeed, T.startSpeed + world.dist * 0.0026);
      if (player.boost > 0) target *= 1.30;
      world.speed += (target - world.speed) * Math.min(1, dt * 1.6);
    } else if (state === 'dying') {
      world.speed *= Math.pow(0.02, dt);
    }
    var move = world.speed * dt;
    world.dist += move;

    // runner animation + motion
    player.phase += dt * (6 + world.speed * 0.34);
    var tx = laneX(player.lane);
    player.x += (tx - player.x) * Math.min(1, dt * T.laneLerp);
    player.lean += (U.clamp((tx - player.x) * 0.32, -1, 1) - player.lean) * Math.min(1, dt * 9);

    if (player.y > 0 || player.vy !== 0) {
      player.y += player.vy * dt;
      player.vy -= T.gravity * dt;
      if (player.y <= 0) {
        player.y = 0; player.vy = 0;
        A.land();
        burst(player.x, 0.05, T.playerZ, 7, 'rgba(210,190,160,0.75)');
      }
    }
    if (player.slide > 0) {
      player.slide -= dt;
      if (player.slide < 0) player.slide = 0;
    }
    if (player.boost > 0) player.boost -= dt;
    if (player.magnet > 0) player.magnet -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (window.__god) player.invuln = 99;
    if (player.dead) player.dead += dt;

    // camera follow + shake
    cam.x += (player.x * 0.30 - cam.x) * Math.min(1, dt * 4.5);
    cam.shake *= Math.pow(0.0015, dt);

    // world scroll
    for (var i = ents.length - 1; i >= 0; i--) {
      var e = ents[i];
      e.z -= move + (e.vz || 0) * dt;
      if (e.type === 'ticket') e.spin += dt * 4.5;
      if (e.type === 'power') e.spin += dt * 2.2;
      if (e.z < -6 || (e.z + (e.len || 0) < -4)) { ents.splice(i, 1); continue; }
    }
    for (var j = props.length - 1; j >= 0; j--) {
      props[j].z -= move;
      if (props[j].z < 1) props.splice(j, 1);
    }
    for (var k = parts.length - 1; k >= 0; k--) {
      var p = parts[k];
      p.life -= dt;
      p.z -= move * (p.drag || 1);
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy -= 9 * dt;
      if (p.life <= 0 || p.z < 0.5) parts.splice(k, 1);
    }

    // spawning
    if (state === 'play' || state === 'title') {
      while (world.dist > world.nextSpawn) spawnPattern();
      while (world.dist > world.nextScenery) { addScenery(96); world.nextScenery = world.dist + 3.6; }
      if (state === 'play' && world.dist > world.nextStation) {
        var line = LINES[lineId];
        var st = line.stations[world.stationIdx % line.stations.length];
        ents.push({ type: 'station', z: 96, len: 30, name: st, idx: world.stationIdx });
        world.nextStation += T.stationEvery;
        world.stationIdx++;
        showToast(st[0], st[1]);
        A.station();
      }
    }

    // pickups + collisions
    var pz = T.playerZ;
    var pTop = player.y + (player.slide > 0 ? T.playerSlideH : T.playerH);
    for (var m = ents.length - 1; m >= 0; m--) {
      var o = ents[m];
      if (o.type === 'ticket') {
        var near = Math.abs(o.z - pz) < 1.6 && Math.abs(o.x - player.x) < 1.0 &&
          Math.abs(o.y - (player.y + 0.95)) < 1.5;
        if (!near && player.magnet > 0 && o.z > pz - 1 && o.z < pz + 20 && Math.abs(o.x - player.x) < 5.2) {
          o.x += (player.x - o.x) * Math.min(1, dt * 6);
          o.y += (player.y + 0.95 - o.y) * Math.min(1, dt * 6);
          o.z += (pz - o.z) * Math.min(1, dt * 5);
        }
        if (near) {
          ents.splice(m, 1);
          tix += 1;
          A.coin(tix);
          burst(o.x, o.y, o.z, 4, 'rgba(255,214,140,0.9)');
        }
      } else if (o.type === 'power') {
        if (Math.abs(o.z - pz) < 1.8 && Math.abs(o.x - player.x) < 1.2) {
          ents.splice(m, 1);
          if (o.kind === 'magnet') { player.magnet = 8; A.power(); }
          else { player.boost = 6; player.invuln = 6.4; A.power(); }
          flashPower(o.kind);
        }
      } else if (o.type === 'obstacle' && state === 'play' && !o.hit) {
        var ol = o.span ? [0, 1, 2] : [o.lane];
        if (ol.indexOf(player.lane) < 0) continue;
        var zHit = (o.z < pz + 0.55) && (o.z + (o.len || 0) > pz - 0.55);
        if (!zHit) continue;
        var hit = false;
        if (o.kind === 'train') hit = true;
        else if (o.kind === 'overhead') hit = pTop > o.base;
        else hit = player.y < o.h;
        if (hit) { o.hit = true; crash(o); }
      }
    }
    if (state === 'dying') {
      player.dead += 0;
      if (player.dead > 0.85) endRun();
    }
  }

  function crash(o) {
    if (player.invuln > 0 || state !== 'play') return;
    state = 'dying';
    player.dead = 0.001;
    cam.shake = 1;
    A.crash();
    burst(player.x, 1.0, T.playerZ, 26, 'rgba(255,190,110,0.95)');
    burst(player.x, 0.4, T.playerZ, 16, 'rgba(230,230,230,0.7)');
    document.getElementById('hud').style.opacity = '0';
  }

  function burst(x, y, z, n, color) {
    for (var i = 0; i < n; i++) {
      parts.push({
        x: x + U.rand(-0.3, 0.3), y: y + U.rand(-0.15, 0.35), z: z + U.rand(-0.4, 0.4),
        vx: U.rand(-2.4, 2.4), vy: U.rand(1.2, 5.2), life: U.rand(0.3, 0.8),
        max: 0.8, color: color, size: U.rand(0.05, 0.13)
      });
    }
  }

  /* ---------- input ---------- */
  function jump() {
    if (state !== 'play' || player.y > 0.02) return;
    player.vy = T.jumpV; player.y = 0.01; player.slide = 0;
    A.jump();
  }
  function slide() {
    if (state !== 'play' || player.slide > 0) return;
    if (player.y > 0) { player.vy = -T.jumpV * 1.4; }
    player.slide = T.slideTime;
    A.slide();
    burst(player.x, 0.1, T.playerZ, 8, 'rgba(220,205,180,0.6)');
  }
  function move(dir) {
    if (state !== 'play') return;
    var nl = U.clamp(player.lane + dir, 0, 2);
    if (nl !== player.lane) { player.lane = nl; A.ui(); }
  }

  var tStart = null;
  function onDown(x, y) { tStart = { x: x, y: y, t: performance.now() }; }
  function onUp(x, y) {
    if (!tStart) return;
    var dx = x - tStart.x, dy = y - tStart.y;
    var ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 26 && ay < 26) { jump(); tStart = null; return; }
    if (ax > ay) move(dx > 0 ? 1 : -1);
    else if (dy < 0) jump();
    else slide();
    tStart = null;
  }

  canvas.addEventListener('touchstart', function (e) {
    A.init();
    var t = e.changedTouches[0]; onDown(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0]; onUp(t.clientX, t.clientY);
    e.preventDefault();
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { move(-1); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { move(1); e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') { jump(); e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { slide(); e.preventDefault(); }
    else if (k === 'p' || k === 'P' || k === 'Escape') { state === 'play' ? doPause() : (state === 'pause' ? doResume() : null); }
  });

  /* ---------- render ---------- */
  function tile(img, baseY, hgt, offset, alpha) {
    var sc = hgt / img.height, w = img.width * sc;
    var off = ((offset % w) + w) % w;
    ctx.globalAlpha = alpha;
    for (var x = -off; x < W; x += w) ctx.drawImage(img, x, baseY - hgt, w, hgt);
    ctx.globalAlpha = 1;
  }

  function drawSkyline() {
    var p = PAL[lineId];
    tile(skyFar, horizonY + 3, H * 0.215, world.dist * 0.55 + cam.x * 2.5, 0.95);
    ctx.fillStyle = p.fog;
    ctx.fillRect(0, horizonY - H * 0.02, W, H * 0.16);
    tile(skyNear, horizonY + 4, H * 0.125, world.dist * 1.5 + cam.x * 4.5, 0.92);
    var g = ctx.createLinearGradient(0, horizonY - 6, 0, horizonY + H * 0.09);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, p.fog);
    ctx.fillStyle = g;
    ctx.fillRect(0, horizonY - 6, W, H * 0.09);
  }

  function drawGround() {
    var p = PAL[lineId];
    var g = ctx.createLinearGradient(0, horizonY, 0, H);
    g.addColorStop(0, p.ground[0]);
    g.addColorStop(1, p.ground[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // warm bounce from the low sun
    var sunX = W * 0.63;
    var rg = ctx.createRadialGradient(sunX, horizonY, 8, sunX, horizonY, H * 0.62);
    rg.addColorStop(0, 'rgba(255,170,92,0.26)');
    rg.addColorStop(0.5, 'rgba(255,150,80,0.08)');
    rg.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // ballast bed
    var a = proj(-4.3, 0, 0.9), b = proj(4.3, 0, 0.9), c = proj(4.3, 0, 96), d = proj(-4.3, 0, 96);
    ctx.fillStyle = p.ballast;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.fill();

    // loose stones: deterministic speckle that scales with perspective
    ctx.save();
    for (var sz = 1.4; sz < 34; sz += 0.55) {
      var row = proj(0, 0, sz);
      var fade = U.clamp(1 - sz / 34, 0.06, 1);
      ctx.globalAlpha = 0.5 * fade;
      for (var k = 0; k < 9; k++) {
        var hx = U.hash(sz * 13.7 + k * 3.1) * 8.2 - 4.1;
        var q = proj(hx, 0.02, sz + U.hash(sz + k) * 0.4);
        var rr = Math.max(0.5, 0.055 * q.s);
        ctx.fillStyle = U.hash(k + sz * 2.3) > 0.5 ? '#5a5044' : '#332d26';
        ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, 6.2832); ctx.fill();
      }
    }
    ctx.restore();

    // sleepers
    var z = 1.1;
    for (; z < 72; z += 0.82) {
      var fade2 = U.clamp(1 - z / 72, 0.04, 1);
      var n = proj(-4.15, 0.05, z), m = proj(4.15, 0.05, z);
      var n2 = proj(-4.15, 0.05, z + 0.3), m2 = proj(4.15, 0.05, z + 0.3);
      ctx.globalAlpha = 0.62 * fade2;
      ctx.fillStyle = '#514938';
      ctx.beginPath();
      ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.lineTo(m2.x, m2.y); ctx.lineTo(n2.x, n2.y);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.22 * fade2;
      ctx.fillStyle = '#7d7157';
      ctx.beginPath();
      ctx.moveTo(n2.x, n2.y); ctx.lineTo(m2.x, m2.y); ctx.lineTo(m2.x, m2.y + Math.max(0.6, 0.03 * m2.s)); ctx.lineTo(n2.x, n2.y + Math.max(0.6, 0.03 * n2.s));
      ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // rails: dark web + bright head
    for (var lane = 0; lane < 3; lane++) {
      for (var side = -1; side <= 1; side += 2) {
        var rx = laneX(lane) + side * 0.56;
        var n1 = proj(rx - 0.075, 0.11, 0.9), n2 = proj(rx + 0.075, 0.11, 0.9);
        var f1 = proj(rx - 0.075, 0.11, 92), f2 = proj(rx + 0.075, 0.11, 92);
        ctx.fillStyle = '#2b2620';
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y + 1); ctx.lineTo(n2.x, n2.y + 1);
        ctx.lineTo(f2.x, f2.y + 1); ctx.lineTo(f1.x, f1.y + 1);
        ctx.closePath(); ctx.fill();
        var rgr = ctx.createLinearGradient(n1.x, n1.y, f1.x, f1.y);
        rgr.addColorStop(0, '#eef4f7');
        rgr.addColorStop(0.35, '#b9c3ca');
        rgr.addColorStop(1, 'rgba(150,160,168,0.18)');
        ctx.fillStyle = rgr;
        ctx.beginPath();
        ctx.moveTo(n1.x, n1.y); ctx.lineTo(n2.x, n2.y);
        ctx.lineTo(f2.x, f2.y); ctx.lineTo(f1.x, f1.y);
        ctx.closePath(); ctx.fill();
      }
    }

    // darker cess between the three tracks, so the lanes read
    for (var gx = -1; gx <= 1; gx += 2) {
      var cA = proj(gx * 1.27 - 0.28, 0.01, 0.9), cB = proj(gx * 1.27 + 0.28, 0.01, 0.9);
      var cC = proj(gx * 1.27 + 0.28, 0.01, 70), cD = proj(gx * 1.27 - 0.28, 0.01, 70);
      var cg = ctx.createLinearGradient(cA.x, cA.y, cD.x, cD.y);
      cg.addColorStop(0, 'rgba(10,9,8,0.55)');
      cg.addColorStop(1, 'rgba(10,9,8,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(cA.x, cA.y); ctx.lineTo(cB.x, cB.y); ctx.lineTo(cC.x, cC.y); ctx.lineTo(cD.x, cD.y);
      ctx.closePath(); ctx.fill();
    }

    // monsoon puddles with a warm sky reflection
    var scroll = world.dist % 67.5;
    for (var pi = 0; pi < 9; pi++) {
      var pzz = 3.5 + pi * 7.5 + U.hash(pi * 3.3) * 4 - scroll;
      if (pzz < 4) pzz += 67.5;
      var pxx = (U.hash(pi * 7.7) - 0.5) * 6.4;
      var c0 = proj(pxx, 0.015, pzz);
      if (c0.z < 4) continue;
      var rx = (0.55 + U.hash(pi * 2.1) * 0.9) * c0.s;
      var ry = rx * 0.30;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#2a2620';
      ctx.beginPath(); ctx.ellipse(c0.x, c0.y, rx, ry, 0, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 0.5;
      var pgr = ctx.createLinearGradient(c0.x, c0.y - ry, c0.x, c0.y + ry);
      pgr.addColorStop(0, 'rgba(255,180,110,0.55)');
      pgr.addColorStop(1, 'rgba(255,180,110,0)');
      ctx.fillStyle = pgr;
      ctx.beginPath(); ctx.ellipse(c0.x, c0.y - ry * 0.2, rx * 0.8, ry * 0.55, 0, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    // litter
    for (var li = 0; li < 14; li++) {
      var lz = 3 + li * 4.3 + U.hash(li * 5.1) * 3 - (world.dist % 60.2);
      if (lz < 3) lz += 60.2;
      var lx = (U.hash(li * 9.3) - 0.5) * 7.4;
      var lq = proj(lx, 0.04, lz);
      if (lq.z < 1.5 || lq.s < 2) continue;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = li % 3 === 0 ? '#d8d2c0' : '#6d6455';
      ctx.fillRect(lq.x, lq.y, Math.max(1, 0.05 * lq.s), Math.max(1, 0.03 * lq.s));
    }
    ctx.globalAlpha = 1;

    // low boundary walls either side of the six-foot
    for (var sd = -1; sd <= 1; sd += 2) {
      var wNear = proj(sd * 4.55, 0.62, 0.9), wNearB = proj(sd * 4.55, 0, 0.9);
      var wFar = proj(sd * 4.55, 0.62, 96), wFarB = proj(sd * 4.55, 0, 96);
      ctx.fillStyle = '#1a2028';
      ctx.beginPath();
      ctx.moveTo(wNear.x, wNear.y); ctx.lineTo(wFar.x, wFar.y);
      ctx.lineTo(wFarB.x, wFarB.y); ctx.lineTo(wNearB.x, wNearB.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,130,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(wNear.x, wNear.y); ctx.lineTo(wFar.x, wFar.y); ctx.stroke();
    }
  }

  function drawBox(cx, w, h, z1, z2, colFront, colSide, colTop, detail) {
    z1 = Math.max(z1, 0.6); z2 = Math.max(z2, z1 + 0.1);
    var l = cx - w / 2, r = cx + w / 2;
    var tl = proj(l, h, z1), tr = proj(r, h, z1);
    var fl = proj(l, h, z2), fr = proj(r, h, z2);
    var bl = proj(l, 0, z1), br = proj(r, 0, z1);
    var fbl = proj(l, 0, z2), fbr = proj(r, 0, z2);
    var sideVisible = cx > cam.x ? -1 : 1;

    // side
    ctx.fillStyle = colSide;
    ctx.beginPath();
    if (sideVisible < 0) {
      ctx.moveTo(tl.x, tl.y); ctx.lineTo(fl.x, fl.y); ctx.lineTo(fbl.x, fbl.y); ctx.lineTo(bl.x, bl.y);
    } else {
      ctx.moveTo(tr.x, tr.y); ctx.lineTo(fr.x, fr.y); ctx.lineTo(fbr.x, fbr.y); ctx.lineTo(br.x, br.y);
    }
    ctx.closePath(); ctx.fill();

    // top
    ctx.fillStyle = colTop;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(fr.x, fr.y); ctx.lineTo(fl.x, fl.y);
    ctx.closePath(); ctx.fill();

    // near face
    ctx.fillStyle = colFront;
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y); ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y);
    ctx.closePath(); ctx.fill();

    if (detail) detail({ tl: tl, tr: tr, bl: bl, br: br, s: tl.s, z1: z1 });
  }

  function drawObstacle(o) {
    var z1 = o.z, z2 = o.z + (o.len || 1);
    if (o.kind === 'barrier') {
      drawBox(o.x, o.w, o.h, z1, z2, '#b8452f', '#8e3323', '#d2a24a', function (f) {
        if (f.s < 3) return;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(f.tl.x, f.tl.y); ctx.lineTo(f.tr.x, f.tr.y);
        ctx.lineTo(f.br.x, f.br.y); ctx.lineTo(f.bl.x, f.bl.y); ctx.closePath();
        ctx.clip();
        var n = 6, wq = (f.tr.x - f.tl.x) / n;
        for (var i = 0; i < n; i++) {
          ctx.fillStyle = i % 2 ? '#f0e2c0' : '#b8452f';
          ctx.fillRect(f.tl.x + i * wq, f.tl.y, wq + 0.6, f.br.y - f.tl.y);
        }
        ctx.restore();
      });
    } else if (o.kind === 'overhead') {
      if (z1 < 3.4) return;
      var fade = U.clamp((z1 - 3.4) / 9, 0, 1);
      ctx.save();
      ctx.globalAlpha = fade;
      // support posts
      for (var ps = -1; ps <= 1; ps += 2) {
        var pb = proj(ps * 4.25, 0, z1), pt = proj(ps * 4.25, o.base + o.h, z1);
        ctx.fillStyle = '#2a2f36';
        ctx.fillRect(pb.x - Math.max(1, 0.08 * pb.s), pt.y, Math.max(2, 0.16 * pb.s), pb.y - pt.y);
      }
      drawBox(0, o.w, o.h, z1, z2, '#8d2b2b', '#6f2020', '#a83a2f', function (f) {
        if (f.s < 3) return;
        var hpx = f.br.y - f.tl.y;
        ctx.fillStyle = '#f3e2b6';
        ctx.fillRect(f.tl.x, f.tl.y + hpx * 0.22, f.tr.x - f.tl.x, hpx * 0.56);
        ctx.fillStyle = '#8d2b2b';
        var fs = Math.max(7, f.s * 0.22);
        ctx.font = '700 ' + fs + 'px "Noto Sans Devanagari", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ध्यान द्या · CAUTION', (f.tl.x + f.tr.x) / 2, f.tl.y + hpx * 0.66);
      });
      ctx.restore();
    } else if (o.kind === 'train') {
      drawTrain(o);
    } else if (o.kind === 'cow') {
      var s = proj(o.x, 0, z1).s;
      if (s < 2) return;
      var base = proj(o.x, 0, z1);
      ctx.save();
      ctx.translate(base.x, base.y);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath(); ctx.ellipse(0, 0, 0.85 * s, 0.2 * s, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#d8d2c6';
      ctx.beginPath(); ctx.ellipse(0, -0.72 * s, 0.62 * s, 0.36 * s, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#a89a86';
      ctx.beginPath(); ctx.ellipse(0.3 * s, -0.8 * s, 0.28 * s, 0.22 * s, 0.3, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#cfc7b8'; ctx.lineWidth = 0.09 * s;
      ctx.beginPath(); ctx.moveTo(-0.35 * s, -0.5 * s); ctx.lineTo(-0.35 * s, -0.02 * s);
      ctx.moveTo(0.3 * s, -0.5 * s); ctx.lineTo(0.3 * s, -0.02 * s); ctx.stroke();
      ctx.fillStyle = '#c9bfae';
      ctx.beginPath(); ctx.ellipse(-0.55 * s, -1.0 * s, 0.2 * s, 0.16 * s, -0.4, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#e6e0d2'; ctx.lineWidth = 0.05 * s;
      ctx.beginPath(); ctx.moveTo(-0.62 * s, -1.12 * s); ctx.lineTo(-0.72 * s, -1.32 * s); ctx.stroke();
      ctx.restore();
    }
  }

  function drawTrain(o) {
    var z1 = Math.max(o.z, 0.65), z2 = Math.max(o.z + o.len, z1 + 0.6);
    var w = o.w, h = o.h;
    var bodyFront = o.oncoming ? '#7d3040' : '#6e2b3f';
    var bodySide = o.oncoming ? '#4d1c27' : '#42182a';
    var bodyTop = '#8f5163';

    drawBox(o.x, w, h, z1, z2, bodyFront, bodySide, bodyTop, function (f) {
      var wpx = f.tr.x - f.tl.x, hpx = f.br.y - f.tl.y;
      if (wpx < 6) return;
      // yellow band
      ctx.fillStyle = '#e9c76d';
      ctx.fillRect(f.tl.x, f.tl.y + hpx * 0.63, wpx, hpx * 0.085);
      // cab windows
      ctx.fillStyle = '#0f1b24';
      ctx.fillRect(f.tl.x + wpx * 0.09, f.tl.y + hpx * 0.16, wpx * 0.34, hpx * 0.30);
      ctx.fillRect(f.tl.x + wpx * 0.57, f.tl.y + hpx * 0.16, wpx * 0.34, hpx * 0.30);
      // destination board
      ctx.fillStyle = '#f3ead4';
      ctx.fillRect(f.tl.x + wpx * 0.30, f.tl.y + hpx * 0.50, wpx * 0.40, hpx * 0.085);
      if (wpx > 40) {
        ctx.fillStyle = '#7a2f3f';
        ctx.font = '700 ' + Math.max(4, hpx * 0.062) + 'px "Baloo 2", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CSMT', f.tl.x + wpx * 0.5, f.tl.y + hpx * 0.567);
      }
      // headlights
      var ly = f.tl.y + hpx * 0.80;
      ctx.fillStyle = o.oncoming ? '#fff6cf' : '#d8cfae';
      ctx.beginPath(); ctx.arc(f.tl.x + wpx * 0.17, ly, Math.max(1.2, wpx * 0.035), 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(f.tl.x + wpx * 0.83, ly, Math.max(1.2, wpx * 0.035), 0, 6.2832); ctx.fill();
      if (o.oncoming && wpx > 14) {
        var gl = ctx.createRadialGradient(f.tl.x + wpx * 0.5, ly, 1, f.tl.x + wpx * 0.5, ly, wpx * 1.1);
        gl.addColorStop(0, 'rgba(255,238,180,0.30)');
        gl.addColorStop(1, 'rgba(255,238,180,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(f.tl.x - wpx, f.tl.y - hpx * 0.2, wpx * 3, hpx * 1.6);
      }
      // coupler + skirt
      ctx.fillStyle = '#241a1e';
      ctx.fillRect(f.tl.x + wpx * 0.42, f.br.y - hpx * 0.10, wpx * 0.16, hpx * 0.10);
    });

    // side windows, receding
    var sideSign = o.x > cam.x ? -1 : 1;
    var edge = o.x + sideSign * w / 2;
    for (var zz = z1 + 1.4; zz < z2 - 1.2; zz += 2.6) {
      var a = proj(edge, h * 0.74, zz), b = proj(edge, h * 0.52, zz);
      var c = proj(edge, h * 0.52, zz + 1.7), d = proj(edge, h * 0.74, zz + 1.7);
      if (a.z < 1.2 || a.s < 3) continue;
      ctx.fillStyle = 'rgba(255,206,140,0.75)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
      ctx.closePath(); ctx.fill();
      // door every third bay
      if ((zz | 0) % 3 === 0) {
        var da = proj(edge, h * 0.80, zz + 2.0), db = proj(edge, h * 0.06, zz + 2.0);
        var dc = proj(edge, h * 0.06, zz + 2.5), dd = proj(edge, h * 0.80, zz + 2.5);
        ctx.fillStyle = 'rgba(20,26,32,0.7)';
        ctx.beginPath();
        ctx.moveTo(da.x, da.y); ctx.lineTo(db.x, db.y); ctx.lineTo(dc.x, dc.y); ctx.lineTo(dd.x, dd.y);
        ctx.closePath(); ctx.fill();
      }
    }
    // roof gear
    var rz = z1 + 6;
    if (rz < z2) {
      var rp = proj(o.x, h, rz), rp2 = proj(o.x, h + 0.45, rz);
      if (rp.s > 4) {
        ctx.strokeStyle = '#2c3038';
        ctx.lineWidth = Math.max(1, rp.s * 0.02);
        ctx.beginPath();
        ctx.moveTo(rp.x - 0.5 * rp.s, rp.y);
        ctx.lineTo(rp.x, rp2.y);
        ctx.lineTo(rp.x + 0.5 * rp.s, rp.y);
        ctx.stroke();
      }
    }
  }

  function drawStation(st) {
    var z1 = st.z, z2 = st.z + st.len;
    if (z2 < 1.2) return;

    // platforms
    for (var side = -1; side <= 1; side += 2) {
      var cx = side * 5.15;
      drawBox(cx, 3.5, 0.95, z1, z2, '#57564d', '#3f3e38', '#6b6a5e', function (f) {
        var hpx = f.br.y - f.tl.y, wpx = f.tr.x - f.tl.x;
        if (wpx < 2) return;
        // platform edge warning line
        ctx.fillStyle = '#e3d9b6';
        ctx.fillRect(f.tl.x, f.tl.y, wpx, Math.max(1, hpx * 0.09));
        ctx.fillStyle = 'rgba(20,24,28,0.35)';
        ctx.fillRect(f.tl.x, f.tl.y + hpx * 0.09, wpx, Math.max(0.5, hpx * 0.04));
      });

      // roof + pillars
      for (var zz = z1 + 1.5; zz < z2; zz += 5.5) {
        var b = proj(cx + side * 1.35, 0.95, zz);
        var tp = proj(cx + side * 1.35, 3.45, zz);
        if (b.z < 1.3 || b.z > 88) continue;
        ctx.fillStyle = '#31353d';
        ctx.fillRect(b.x - Math.max(1, 0.07 * b.s), tp.y, Math.max(2, 0.14 * b.s), b.y - tp.y);
        // lamp glow under the roof
        ctx.fillStyle = 'rgba(255,214,150,0.85)';
        ctx.beginPath();
        ctx.arc(b.x, tp.y + 0.18 * b.s, Math.max(1.4, 0.10 * b.s), 0, 6.2832);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,200,130,0.10)';
        ctx.beginPath();
        ctx.arc(b.x, tp.y + 0.3 * b.s, Math.max(6, 0.9 * b.s), 0, 6.2832);
        ctx.fill();
      }
      var rz2 = Math.min(z2, z1 + 26);
      var r1 = proj(cx - 1.9, 3.5, z1), r2 = proj(cx + 1.9, 3.5, z1);
      var r3 = proj(cx + 1.9, 3.5, rz2), r4 = proj(cx - 1.9, 3.5, rz2);
      if (r1.z > 1.2) {
        ctx.fillStyle = '#3d424b';
        ctx.beginPath();
        ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,190,130,0.10)';
        ctx.fill();
      }
      // crowd on the platform
      for (var i = 0; i < 9; i++) {
        var cz = st.z + 2 + i * 3.2 + U.hash(i + st.idx * 7) * 2;
        var cxp = side * (3.9 + U.hash(i * 5 + st.idx) * 1.8);
        var pp = proj(cxp, 0.95, cz);
        if (pp.z < 2.5 || pp.s < 4) continue;
        var hh = (0.82 + U.hash(i * 3 + st.idx) * 0.34) * pp.s;
        ctx.fillStyle = 'rgba(13,17,22,0.9)';
        ctx.beginPath(); ctx.arc(pp.x, pp.y - hh, hh * 0.15, 0, 6.2832); ctx.fill();
        ctx.fillRect(pp.x - hh * 0.13, pp.y - hh * 0.86, hh * 0.26, hh * 0.86);
        ctx.fillRect(pp.x - hh * 0.19, pp.y - hh * 0.02, hh * 0.38, hh * 0.05);
      }
    }

    // foot-overbridge gantry with the station name
    var bz = st.z + st.len * 0.42;
    var s0 = proj(0, 0, bz).s;
    if (bz > 1.4 && s0 > 1.2) {
      // legs
      for (var ls = -1; ls <= 1; ls += 2) {
        var lb = proj(ls * 4.9, 0.95, bz), lt = proj(ls * 4.9, 4.2, bz);
        if (lt.z > 1.3) {
          ctx.fillStyle = '#2b3037';
          ctx.fillRect(lb.x - Math.max(1, 0.09 * lb.s), lt.y, Math.max(2, 0.18 * lb.s), lb.y - lt.y);
        }
      }
      var deckA = proj(-5.6, 3.5, bz), deckB = proj(5.6, 4.9, bz);
      var bw = deckB.x - deckA.x, bh = deckA.y - deckB.y;
      if (bw > 8) {
        ctx.fillStyle = '#2f353d';
        ctx.fillRect(deckA.x, deckB.y, bw, bh);
        // sign panel
        var px = deckA.x + bw * 0.16, py = deckB.y + bh * 0.10;
        var pw = bw * 0.68, ph = bh * 0.72;
        ctx.fillStyle = '#0f2c46';
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = '#e8c46a';
        ctx.lineWidth = Math.max(1, ph * 0.05);
        ctx.strokeRect(px, py, pw, ph);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f7f3e6';
        ctx.font = '700 ' + Math.max(5, ph * 0.34) + 'px "Noto Sans Devanagari", sans-serif';
        ctx.fillText(st.name[0], px + pw / 2, py + ph * 0.42);
        ctx.fillStyle = '#bcd6e6';
        ctx.font = '700 ' + Math.max(4, ph * 0.19) + 'px "Baloo 2", sans-serif';
        ctx.fillText(st.name[1], px + pw / 2, py + ph * 0.72);
        ctx.fillStyle = '#8d2b2b';
        ctx.fillRect(px, py + ph * 0.86, pw, ph * 0.14);
      }
    }
  }

  function drawPlayer() {
    var ch = getChar();
    var g = proj(player.x, 0, T.playerZ);
    var s = g.s;
    // shadow
    ctx.globalAlpha = 0.34 / (1 + player.y * 1.6);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, 0.40 * s, 0.12 * s, 0, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (player.boost > 0) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#ffce78';
      ctx.lineWidth = Math.max(2, s * 0.05);
      for (var i = 0; i < 5; i++) {
        var yy = g.y - (0.4 + i * 0.32) * s + Math.sin(world.t * 12 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(g.x - (0.5 + i * 0.06) * s, yy);
        ctx.lineTo(g.x - (1.1 + i * 0.1) * s, yy);
        ctx.stroke();
      }
      ctx.restore();
    }

    var crouch = 0;
    if (player.slide > 0) {
      crouch = U.clamp(Math.min((T.slideTime - player.slide) * 9, player.slide * 9), 0, 1);
    }
    Art.runner(ctx, g.x, g.y, s * 1.22, {
      phase: player.phase, lean: player.lean, air: player.y, crouch: crouch
    }, ch);
  }

  function drawParts() {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var q = proj(p.x, p.y, p.z);
      if (q.z < 1) continue;
      ctx.globalAlpha = U.clamp(p.life / p.max, 0, 1) * 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(q.x, q.y, Math.max(0.8, p.size * q.s), 0, 6.2832);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawForeground() {
    var p = PAL[lineId];
    // warm tint
    ctx.fillStyle = p.tint;
    ctx.fillRect(0, 0, W, H);
    // speed streaks at the edges
    if (state === 'play' && world.speed > 26) {
      var k = U.clamp((world.speed - 26) / 16, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.14 * k;
      ctx.strokeStyle = '#ffe9c2';
      ctx.lineWidth = 1.4;
      for (var i = 0; i < 14; i++) {
        var y = ((world.t * 900 * (0.6 + U.hash(i) * 0.9) + i * 61) % (H + 120)) - 60;
        var side = i % 2 ? 1 : -1;
        var x = W / 2 + side * (W * 0.33 + U.hash(i + 5) * W * 0.14);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 34 + k * 40); ctx.stroke();
      }
      ctx.restore();
    }
    // vignette
    var vg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.22, W / 2, H * 0.55, H * 0.82);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(3,8,13,0.62)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  }

  function render() {
    var p = PAL[lineId];
    ctx.save();
    if (cam.shake > 0.02) {
      ctx.translate((Math.random() - 0.5) * 14 * cam.shake, (Math.random() - 0.5) * 12 * cam.shake);
    }
    Art.drawSky(ctx, W, H, p, horizonY * 0.80, world.t);
    drawSkyline();
    drawGround();

    var list = [];
    for (var i = 0; i < props.length; i++) list.push(props[i]);
    for (var j = 0; j < ents.length; j++) list.push(ents[j]);
    list.sort(function (a, b) { return b.z - a.z; });

    for (var k = 0; k < list.length; k++) {
      var e = list[k];
      if (e.z > 96 || e.z < -4) continue;
      if (e.type === 'station') { drawStation(e); continue; }
      if (e.kind === 'sea' || e.kind === 'creek') continue;
      if (e.type === 'obstacle') { drawObstacle(e); continue; }
      if (e.type === 'ticket') {
        var q = proj(e.x, e.y, e.z);
        if (q.s > 1.2) Art.ticket(ctx, q.x, q.y, Math.max(4, 0.30 * q.s), e.spin);
        continue;
      }
      if (e.type === 'power') {
        var pq = proj(e.x, e.y + Math.sin(world.t * 3) * 0.12, e.z);
        if (pq.s > 1.2) {
          ctx.save();
          ctx.translate(pq.x, pq.y);
          ctx.rotate(e.spin);
          var r = Math.max(5, 0.24 * pq.s);
          ctx.fillStyle = e.kind === 'magnet' ? '#5fa8d3' : '#e8a33c';
          ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill();
          ctx.fillStyle = 'rgba(12,20,28,0.85)';
          ctx.font = '700 ' + (r * 1.2) + 'px "Baloo 2", sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(e.kind === 'magnet' ? 'M' : '»', 0, r * 0.06);
          ctx.restore();
        }
        continue;
      }
      // scenery props (drawn flat, at their projected base)
      var pb = proj(e.x, 0, e.z);
      if (pb.s < 1.4) continue;
      if (e.kind === 'sea' || e.kind === 'creek') {
        var s2 = proj(e.x, 0, e.z);
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = e.kind === 'sea' ? '#5d7d8f' : '#4d6a70';
        ctx.fillRect(0, s2.y - 1, W, Math.max(1, 3));
        ctx.restore();
        continue;
      }
      Art.prop(ctx, e.kind, pb.x, pb.y, pb.s * e.scale, p, e.seed, world.t);
    }

    drawPlayer();
    drawParts();
    ctx.restore();
    drawForeground();
  }

  /* ---------- HUD + screens ---------- */
  var el = function (id) { return document.getElementById(id); };
  function getChar() {
    for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === charId) return CHARS[i];
    return CHARS[0];
  }

  var hudFrame = 0;
  function updateHud() {
    if (state !== 'play' && state !== 'dying') return;
    if (hudFrame++ % 4) return;
    el('hud-dist').textContent = (world.dist / 1000).toFixed(2);
    el('hud-tix').textContent = String(tix);
    var line = LINES[lineId];
    var st = line.stations[world.stationIdx % line.stations.length];
    el('hud-next-dv').textContent = st[0];
    el('hud-next-en').textContent = st[1];
    var f = 1 - U.clamp((world.nextStation - world.dist) / T.stationEvery, 0, 1);
    el('route-fill').style.width = (f * 100).toFixed(1) + '%';
  }

  var toastTimer = null;
  function showToast(dv, en) {
    el('toast-dv').textContent = dv;
    el('toast-en').textContent = en;
    el('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el('toast').classList.remove('show'); }, 2100);
  }

  var powerTimer = null;
  function flashPower(kind) {
    var p = el('power');
    el('power-label').textContent = kind === 'magnet' ? 'MAGNET' : 'EXPRESS';
    p.hidden = false;
    clearTimeout(powerTimer);
    powerTimer = setTimeout(function () { p.hidden = true; }, kind === 'magnet' ? 8000 : 6000);
  }

  function lineColor(id) { return id === 'central' ? '#e0a13c' : id === 'western' ? '#8fb4d8' : '#7fc0a8'; }

  function buildTicket() {
    var lp = el('line-picker');
    lp.innerHTML = '';
    Object.keys(LINES).forEach(function (id) {
      var L = LINES[id];
      var b = document.createElement('button');
      b.className = 'line-btn';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', id === lineId ? 'true' : 'false');
      b.innerHTML = '<span class="swatch" style="color:' + lineColor(id) + '"></span>' +
        '<span class="dv">' + L.nameDv + '</span><span class="en">' + L.nameEn + '</span>';
      b.addEventListener('click', function () {
        if (lineId === id) return;
        lineId = id; save(); A.ui();
        buildSkylines(); buildTicket(); updateTicketText(); reset();
      });
      lp.appendChild(b);
    });

    var cp = el('char-picker');
    cp.innerHTML = '';
    CHARS.forEach(function (c) {
      var b = document.createElement('button');
      b.className = 'char-btn';
      b.setAttribute('aria-selected', c.id === charId ? 'true' : 'false');
      var cv = document.createElement('canvas');
      cv.width = 92; cv.height = 116;
      b.appendChild(cv);
      var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = c.name;
      var rl = document.createElement('span'); rl.className = 'rl'; rl.textContent = c.role;
      b.appendChild(nm); b.appendChild(rl);
      b.addEventListener('click', function () {
        charId = c.id; save(); A.ui(); buildTicket();
      });
      cp.appendChild(b);
      var cc = cv.getContext('2d');
      cc.clearRect(0, 0, 92, 116);
      Art.runner(cc, 46, 108, 56, { phase: 1.2, lean: 0, air: 0, crouch: 0 }, c);
    });
    updateTicketText();
  }

  function updateTicketText() {
    var L = LINES[lineId];
    el('t-from-dv').textContent = L.fromDv;
    el('t-from-en').textContent = L.fromEn;
    el('t-to-dv').textContent = L.toDv;
    el('t-to-en').textContent = L.toEn;
    el('t-fare').textContent = L.fare;
    el('t-best').textContent = ((best[lineId] || 0)).toFixed(2) + ' km';
    el('t-tix').textContent = String(totalTix);
  }

  function startGame() {
    A.init();
    reset();
    state = 'play';
    el('screen-title').hidden = true;
    el('screen-over').hidden = true;
    el('screen-pause').hidden = true;
    el('hud').hidden = false;
    el('hud').style.opacity = '1';
    A.ui();
  }

  function endRun() {
    state = 'over';
    var km = world.dist / 1000;
    if (!best[lineId] || km > best[lineId]) best[lineId] = km;
    totalTix += tix;
    save();
    var L = LINES[lineId];
    el('ov-dist').textContent = km.toFixed(2);
    el('ov-tix').textContent = String(tix);
    el('ov-best').textContent = (best[lineId] || 0).toFixed(2);
    var from = L.stations[Math.max(0, world.stationIdx - 1) % L.stations.length];
    var to = L.stations[world.stationIdx % L.stations.length];
    el('ov-station').textContent = from[0] + ' → ' + to[0] + '  ·  ' + from[1] + ' → ' + to[1];
    el('screen-over').hidden = false;
    updateTicketText();
  }

  function doPause() {
    if (state !== 'play') return;
    state = 'pause';
    el('screen-pause').hidden = false;
    el('hud').style.opacity = '0.25';
  }
  function doResume() {
    if (state !== 'pause') return;
    state = 'play';
    el('screen-pause').hidden = true;
    el('hud').style.opacity = '1';
  }
  function goHome() {
    state = 'title';
    el('screen-over').hidden = true;
    el('screen-pause').hidden = true;
    el('hud').hidden = true;
    el('screen-title').hidden = false;
    buildTicket();
    reset();
  }

  el('btn-play').addEventListener('click', startGame);
  el('btn-again').addEventListener('click', startGame);
  el('btn-home').addEventListener('click', goHome);
  el('btn-resume').addEventListener('click', doResume);
  el('btn-quit').addEventListener('click', function () { endRun(); });
  el('btn-pause').addEventListener('click', doPause);
  el('btn-sound').addEventListener('click', function () {
    A.init();
    A.setEnabled(!A.enabled);
    this.classList.toggle('off', !A.enabled);
    this.textContent = A.enabled ? '♪' : '✕';
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state === 'play') doPause();
  });
  window.addEventListener('resize', function () { resize(); });
  window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });

  /* ---------- boot ---------- */
  var lastTs = 0;
  function frame(ts) {
    var dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
    lastTs = ts;
    if (state !== 'pause') update(dt);
    render();
    updateHud();
    A.run(world.speed, state === 'play');
    requestAnimationFrame(frame);
  }

  load();
  resize();
  buildTicket();
  reset();
  el('btn-sound').classList.toggle('off', !A.enabled);
  el('btn-sound').textContent = A.enabled ? '♪' : '✕';
  var warpM = /[?&]warp=(\d+)/.exec(location.search);
  window.__god = /[?&]god/.test(location.search);
  if (/[?&]auto/.test(location.search)) {
    startGame();
    if (warpM) { var steps = parseInt(warpM[1], 10) * 60; for (var wi = 0; wi < steps; wi++) update(1 / 60); }
  }
  requestAnimationFrame(frame);
})();
