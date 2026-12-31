/* Local Rush — vector art: sky, skyline, track-side props, runner. */
(function (global) {
  'use strict';
  var U = global.LR.U;

  /* ---------------- sky ---------------- */
  function drawSky(ctx, W, H, pal, sunY, t) {
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.66);
    g.addColorStop(0, pal.sky[0]);
    g.addColorStop(0.46, pal.sky[1]);
    g.addColorStop(0.86, pal.sky[2]);
    g.addColorStop(1, mix(pal.sky[2], '#ffd7a0', 0.35));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var sx = W * 0.63, sy = sunY, r = Math.min(W, H) * 0.075;

    // broad warm haze over the horizon
    var hz = ctx.createLinearGradient(0, H * 0.24, 0, H * 0.5);
    hz.addColorStop(0, 'rgba(255,170,100,0)');
    hz.addColorStop(1, 'rgba(255,168,96,0.34)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, H * 0.24, W, H * 0.27);

    // sun halo
    var sg = ctx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r * 6.4);
    sg.addColorStop(0, 'rgba(255,226,176,0.95)');
    sg.addColorStop(0.09, 'rgba(255,198,130,0.62)');
    sg.addColorStop(0.34, 'rgba(240,150,88,0.20)');
    sg.addColorStop(1, 'rgba(240,150,88,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);

    // light shaft down the tracks
    var sh = ctx.createLinearGradient(sx, sy, W * 0.5, H * 0.72);
    sh.addColorStop(0, 'rgba(255,206,150,0.20)');
    sh.addColorStop(1, 'rgba(255,206,150,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.moveTo(sx - r * 0.9, sy); ctx.lineTo(sx + r * 0.9, sy);
    ctx.lineTo(W * 0.86, H * 0.74); ctx.lineTo(W * 0.14, H * 0.74);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,222,0.95)';
    ctx.beginPath(); ctx.arc(sx - r * 0.1, sy - r * 0.12, r * 0.72, 0, 6.2832); ctx.fill();

    // cloud bands
    ctx.save();
    ctx.globalAlpha = 0.16;
    for (var i = 0; i < 6; i++) {
      var cy = H * (0.08 + i * 0.045) + Math.sin(t * 0.05 + i) * 3;
      var cw = W * (0.28 + U.hash(i + 3) * 0.5);
      var cx = ((t * (1.6 + i * 0.5) + U.hash(i) * W * 2) % (W + cw)) - cw * 0.5;
      ctx.fillStyle = i < 3 ? '#0a1520' : '#ffc98f';
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.5, 2.5 + i * 0.9, 0, 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();

    // birds
    ctx.strokeStyle = 'rgba(20,26,34,0.55)';
    ctx.lineWidth = 1.2;
    for (var b = 0; b < 5; b++) {
      var bx = W * (0.2 + U.hash(b * 4.3) * 0.6) + Math.sin(t * 0.4 + b) * 14;
      var by = H * (0.16 + U.hash(b * 7.1) * 0.14);
      var w2 = 3 + U.hash(b) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - w2, by);
      ctx.quadraticCurveTo(bx - w2 * 0.4, by - w2 * 0.6, bx, by);
      ctx.quadraticCurveTo(bx + w2 * 0.4, by - w2 * 0.6, bx + w2, by);
      ctx.stroke();
    }
  }

  /* ---------------- skyline tile ---------------- */
  function makeSkyline(pal, seed, opts) {
    opts = opts || {};
    var w = 1400, h = 300;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    var base = h;
    var color = opts.color || pal.far;
    var n = 0;
    var px = -20;
    while (px < w + 40) {
      var bw = 26 + U.hash(seed + n * 3.1) * 76;
      var bh = (opts.min || 40) + U.hash(seed + n * 7.7) * (opts.range || 170);
      var kind = U.hash(seed + n * 11.3);
      x.fillStyle = color;
      if (kind > 0.86 && opts.chimney !== false) {
        // mill chimney
        x.fillRect(px + bw * 0.35, base - bh * 1.5, bw * 0.16, bh * 1.5);
        x.fillRect(px, base - bh * 0.9, bw, bh * 0.9);
        x.fillRect(px + bw * 0.33, base - bh * 1.62, bw * 0.2, bh * 0.14);
      } else if (kind > 0.7) {
        // slab with stepped top
        x.fillRect(px, base - bh, bw, bh);
        x.fillRect(px + bw * 0.2, base - bh - bh * 0.16, bw * 0.45, bh * 0.16);
        // water tank
        x.fillRect(px + bw * 0.62, base - bh - 12, 8, 12);
        x.beginPath(); x.ellipse(px + bw * 0.62 + 4, base - bh - 15, 7, 5, 0, 0, 6.2832); x.fill();
      } else {
        x.fillRect(px, base - bh, bw, bh);
        if (kind > 0.45) {
          // antenna
          x.fillRect(px + bw * 0.5, base - bh - 16, 1.5, 16);
        }
      }
      // windows
      if (opts.windows !== false) {
        x.fillStyle = 'rgba(255,214,150,0.5)';
        for (var wy = base - bh + 10; wy < base - 8; wy += 11) {
          for (var wx = px + 5; wx < px + bw - 5; wx += 9) {
            if (U.hash(wx * 0.7 + wy * 1.3 + seed) > 0.66) {
              x.fillRect(wx, wy, 2.4, 3.2);
            }
          }
        }
        x.fillStyle = color;
      }
      px += bw + 2 + U.hash(seed + n * 5.5) * 8;
      n++;
    }
    return c;
  }

  /* ---------------- track-side props (screen space) ---------------- */
  function prop(ctx, kind, x, yBase, s, pal, seed, t) {
    var dark = pal.near, mid = pal.far;
    ctx.save();
    ctx.translate(x, yBase);
    switch (kind) {
      case 'block': {
        var w = (1.6 + U.hash(seed) * 1.6) * s, h = (2.4 + U.hash(seed + 1) * 3.4) * s;
        ctx.fillStyle = mix(mid, '#000', 0.18);
        ctx.fillRect(-w / 2, -h, w, h);
        ctx.fillStyle = 'rgba(255,220,170,0.35)';
        for (var yy = -h + 0.35 * s; yy < -0.3 * s; yy += 0.55 * s)
          for (var xx = -w / 2 + 0.25 * s; xx < w / 2 - 0.2 * s; xx += 0.5 * s)
            if (U.hash(xx * 0.3 + yy * 0.7 + seed) > 0.55) ctx.fillRect(xx, yy, 0.22 * s, 0.28 * s);
        break;
      }
      case 'tower': {
        var tw = 2.2 * s, th = (5 + U.hash(seed) * 5) * s;
        ctx.fillStyle = mix(mid, '#000', 0.28);
        ctx.fillRect(-tw / 2, -th, tw, th);
        ctx.fillStyle = 'rgba(255,225,180,0.4)';
        for (var r = -th + 0.4 * s; r < -0.4 * s; r += 0.7 * s)
          ctx.fillRect(-tw / 2 + 0.2 * s, r, tw - 0.4 * s, 0.18 * s);
        break;
      }
      case 'slum': {
        var sw = 2.6 * s;
        ctx.fillStyle = '#3a3730';
        ctx.fillRect(-sw / 2, -1.9 * s, sw, 1.9 * s);
        // blue tarps
        var cols = ['#2f5f7a', '#3c6d86', '#284e64'];
        for (var i = 0; i < 3; i++) {
          ctx.fillStyle = cols[i % 3];
          var tw2 = (0.9 + U.hash(seed + i) * 1.1) * s;
          ctx.fillRect(-sw / 2 + i * (sw / 3), -2.1 * s - U.hash(seed + i * 2) * 0.5 * s, tw2, 0.3 * s);
        }
        ctx.fillStyle = 'rgba(255,200,140,0.28)';
        ctx.fillRect(-sw * 0.3, -1.4 * s, 0.4 * s, 0.4 * s);
        break;
      }
      case 'mill': {
        ctx.fillStyle = mix(mid, '#000', 0.3);
        ctx.fillRect(-1.6 * s, -2.2 * s, 3.2 * s, 2.2 * s);
        ctx.fillRect(0.2 * s, -6.4 * s, 0.62 * s, 6.4 * s);
        ctx.fillStyle = mix(mid, '#000', 0.16);
        ctx.fillRect(0.1 * s, -6.6 * s, 0.82 * s, 0.28 * s);
        // smoke
        ctx.globalAlpha = 0.13;
        ctx.fillStyle = '#b9c6cd';
        for (var k = 0; k < 4; k++) {
          var yy2 = -6.9 * s - k * 0.55 * s - (t * 6 % 30);
          var rad = (0.22 + k * 0.16) * s;
          ctx.beginPath(); ctx.arc(0.5 * s + Math.sin(t * 0.8 + k) * 0.18 * s, yy2, rad, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'tank': {
        ctx.fillStyle = mix(mid, '#000', 0.2);
        ctx.fillRect(-0.06 * s, -3.2 * s, 0.12 * s, 3.2 * s);
        ctx.fillRect(0.9 * s, -3.2 * s, 0.12 * s, 3.2 * s);
        ctx.beginPath(); ctx.ellipse(0.48 * s, -3.5 * s, 0.8 * s, 0.55 * s, 0, 0, 6.2832); ctx.fill();
        break;
      }
      case 'palm': {
        ctx.strokeStyle = mix(mid, '#000', 0.15);
        ctx.lineWidth = 0.11 * s;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(0.22 * s, -2.2 * s, 0.08 * s, -4.3 * s);
        ctx.stroke();
        ctx.strokeStyle = mix(mid, '#000', 0.05);
        for (var f = 0; f < 9; f++) {
          var a = -2.5 + f * 0.42 + Math.sin(t * 0.9 + f) * 0.04;
          var lx = 0.08 * s, ly = -4.3 * s;
          var ex = lx + Math.cos(a) * 1.25 * s, ey = ly + Math.sin(a) * 0.75 * s;
          ctx.lineWidth = 0.10 * s;
          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.quadraticCurveTo(lx + Math.cos(a) * 0.7 * s, ly + Math.sin(a) * 0.55 * s - 0.15 * s, ex, ey);
          ctx.stroke();
        }
        break;
      }
      case 'wire': { // catenary mast
        ctx.fillStyle = mix(dark, '#000', 0.1);
        ctx.fillRect(0, -5.2 * s, 0.16 * s, 5.2 * s);
        ctx.fillRect(-0.9 * s, -5.2 * s, 0.95 * s, 0.13 * s);
        ctx.fillRect(-0.9 * s, -4.35 * s, 0.5 * s, 0.1 * s);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-0.02 * s, -5.05 * s, 0.2 * s, 0.1 * s);
        break;
      }
      case 'refinery': {
        ctx.fillStyle = mix(mid, '#000', 0.24);
        ctx.fillRect(-2.4 * s, -1.6 * s, 4.8 * s, 1.6 * s);
        for (var q = 0; q < 3; q++) {
          var cx2 = (-1.8 + q * 1.6) * s;
          ctx.fillRect(cx2, -4.6 * s, 0.5 * s, 4.6 * s);
          ctx.beginPath(); ctx.ellipse(cx2 + 0.25 * s, -4.6 * s, 0.25 * s, 0.5 * s, 0, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#e8a04a';
        ctx.beginPath(); ctx.arc(2.1 * s, -3.0 * s, 0.2 * s, 0, 6.2832); ctx.fill();
        ctx.globalAlpha = 1;
        break;
      }
      case 'mangrove': {
        ctx.fillStyle = mix(mid, '#0b1a18', 0.35);
        for (var m = 0; m < 6; m++) {
          var mx = (-2 + m * 0.8) * s, mh = (0.5 + U.hash(seed + m) * 0.7) * s;
          ctx.beginPath();
          ctx.ellipse(mx, -mh, 0.6 * s, mh, 0, 0, 6.2832);
          ctx.fill();
        }
        break;
      }
      case 'sea': {
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#7d94a6';
        ctx.fillRect(-9 * s, -0.4 * s, 18 * s, 0.4 * s);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = 'rgba(220,235,245,0.45)';
        ctx.lineWidth = 0.09 * s;
        ctx.beginPath();
        ctx.moveTo(-6 * s, -1.2 * s);
        ctx.quadraticCurveTo(0, -2.6 * s, 6 * s, -1.1 * s);
        ctx.stroke();
        break;
      }
      case 'creek': {
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#5c7b82';
        ctx.fillRect(-9 * s, -0.3 * s, 18 * s, 0.3 * s);
        ctx.globalAlpha = 1;
        break;
      }
      case 'lamp': {
        ctx.fillStyle = '#20262e';
        ctx.fillRect(-0.06 * s, -4.4 * s, 0.12 * s, 4.4 * s);
        ctx.fillRect(-0.06 * s, -4.4 * s, 0.55 * s, 0.1 * s);
        var gl = ctx.createRadialGradient(0.5 * s, -4.28 * s, 1, 0.5 * s, -4.28 * s, 2.6 * s);
        gl.addColorStop(0, 'rgba(255,214,150,0.55)');
        gl.addColorStop(1, 'rgba(255,214,150,0)');
        ctx.fillStyle = gl;
        ctx.beginPath(); ctx.arc(0.5 * s, -4.28 * s, 2.6 * s, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#ffe6b8';
        ctx.beginPath(); ctx.arc(0.5 * s, -4.28 * s, 0.13 * s, 0, 6.2832); ctx.fill();
        break;
      }
      case 'signal': {
        ctx.fillStyle = '#1c2229';
        ctx.fillRect(-0.05 * s, -3.6 * s, 0.1 * s, 3.6 * s);
        ctx.fillStyle = '#242b33';
        ctx.fillRect(-0.18 * s, -4.5 * s, 0.36 * s, 0.95 * s);
        ctx.fillStyle = '#e05a3a';
        ctx.beginPath(); ctx.arc(0, -4.28 * s, 0.1 * s, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(224,90,58,0.35)';
        ctx.beginPath(); ctx.arc(0, -4.28 * s, 0.28 * s, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#2f3a2c';
        ctx.beginPath(); ctx.arc(0, -4.02 * s, 0.1 * s, 0, 6.2832); ctx.fill();
        break;
      }
      case 'km': {
        ctx.fillStyle = '#e8e2d0';
        ctx.fillRect(-0.16 * s, -0.7 * s, 0.32 * s, 0.7 * s);
        ctx.fillStyle = '#8d2b2b';
        ctx.fillRect(-0.16 * s, -0.7 * s, 0.32 * s, 0.16 * s);
        break;
      }
      case 'hoarding': {
        ctx.fillStyle = '#1d242c';
        ctx.fillRect(-1.4 * s, -3.4 * s, 2.8 * s, 1.7 * s);
        ctx.fillStyle = '#e0a13c';
        ctx.fillRect(-1.28 * s, -3.28 * s, 2.56 * s, 1.46 * s);
        ctx.fillStyle = '#1d242c';
        ctx.fillRect(-1.1 * s, -3.05 * s, 1.6 * s, 0.28 * s);
        ctx.fillRect(-1.1 * s, -2.65 * s, 1.2 * s, 0.2 * s);
        ctx.fillRect(-0.1 * s, -1.0 * s, 0.16 * s, 1.0 * s);
        ctx.fillRect(1.0 * s, -1.0 * s, 0.16 * s, 1.0 * s);
        break;
      }
      default: break;
    }
    ctx.restore();
  }

  function mix(a, b, t) {
    var ca = hex(a), cb = hex(b);
    return 'rgb(' + Math.round(ca[0] + (cb[0] - ca[0]) * t) + ',' +
      Math.round(ca[1] + (cb[1] - ca[1]) * t) + ',' +
      Math.round(ca[2] + (cb[2] - ca[2]) * t) + ')';
  }
  function hex(h) {
    if (h[0] !== '#') return [40, 50, 60];
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  /* ---------------- runner (back view) ---------------- */
  function runner(ctx, cx, feetY, s, p, ch) {
    var H = 1.78 * s;
    var air = p.air || 0, crouch = p.crouch || 0, lean = p.lean || 0;
    var ph = p.phase || 0;
    var bob = crouch ? 0 : Math.sin(ph * 2) * 0.014 * H;
    var sway = Math.sin(ph) * 0.012 * H;
    var rim = 'rgba(255,206,150,0.55)';

    ctx.save();
    ctx.translate(cx, feetY - air * s);
    ctx.rotate(lean * 0.20);
    if (crouch > 0.01) {
      ctx.translate(0, crouch * H * 0.32);
      ctx.scale(1 + crouch * 0.12, 1 - crouch * 0.42);
    }
    var y = function (f) { return -f * H + bob; };
    var ol = 'rgba(8,11,16,0.6)';
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    // ---- legs (drawn first, behind torso) ----
    for (var L = 0; L < 2; L++) {
      var sd = L === 0 ? -1 : 1;
      var swing = Math.sin(ph + (L ? Math.PI : 0));
      var lift = Math.max(0, swing);
      var hipX = sd * H * 0.072, hipY = y(0.47);
      var footX = sd * H * 0.075 + sd * lift * H * 0.015;
      var footY = y(0.03) - lift * H * 0.20;
      var kneeX = sd * H * 0.095 + sd * lift * H * 0.02;
      var kneeY = (hipY + footY) / 2 + lift * H * 0.06;
      ctx.strokeStyle = ch.pant;
      ctx.lineWidth = H * 0.092;
      ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(kneeX, kneeY); ctx.stroke();
      ctx.lineWidth = H * 0.078;
      ctx.beginPath(); ctx.moveTo(kneeX, kneeY); ctx.lineTo(footX, footY); ctx.stroke();
      // shoe
      ctx.fillStyle = ch.shoe;
      ctx.beginPath();
      ctx.ellipse(footX, footY + H * 0.008, H * 0.058, H * 0.028, sd * 0.12, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = ol; ctx.lineWidth = Math.max(1, H * 0.009); ctx.stroke();
      // sole line
      ctx.strokeStyle = 'rgba(60,64,70,0.6)'; ctx.lineWidth = Math.max(0.8, H * 0.007);
      ctx.beginPath();
      ctx.moveTo(footX - H * 0.045, footY + H * 0.022);
      ctx.lineTo(footX + H * 0.045, footY + H * 0.022);
      ctx.stroke();
    }

    // ---- torso ----
    var tw = H * 0.30;
    ctx.save();
    ctx.translate(sway, 0);
    var tg = ctx.createLinearGradient(-tw / 2, 0, tw / 2, 0);
    tg.addColorStop(0, ch.shirtShade);
    tg.addColorStop(0.55, ch.shirt);
    tg.addColorStop(1, ch.shirt);
    ctx.fillStyle = tg;
    rounded(ctx, -tw / 2, y(0.79), tw, H * 0.34, H * 0.055);
    ctx.fill();
    ctx.strokeStyle = ol; ctx.lineWidth = Math.max(1, H * 0.009); ctx.stroke();
    // collar
    ctx.fillStyle = ch.shirtShade;
    rounded(ctx, -tw * 0.30, y(0.795), tw * 0.60, H * 0.035, H * 0.02);
    ctx.fill();
    ctx.restore();

    // ---- arms ----
    for (var A2 = 0; A2 < 2; A2++) {
      var as = A2 === 0 ? -1 : 1;
      var sw = Math.sin(ph + (A2 ? Math.PI : 0));
      var shX = as * H * 0.152 + sway, shY = y(0.755);
      var elX = as * H * 0.205 + sway, elY = y(0.615) + sw * H * 0.055;
      var haX = as * H * 0.175 + sway + sw * H * 0.02, haY = y(0.49) + sw * H * 0.105;
      ctx.strokeStyle = ch.shirt;
      ctx.lineWidth = H * 0.070;
      ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(elX, elY); ctx.stroke();
      ctx.strokeStyle = ch.skin;
      ctx.lineWidth = H * 0.056;
      ctx.beginPath(); ctx.moveTo(elX, elY); ctx.lineTo(haX, haY); ctx.stroke();
      ctx.fillStyle = ch.skin;
      ctx.beginPath(); ctx.arc(haX, haY, H * 0.036, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = ol; ctx.lineWidth = Math.max(0.8, H * 0.008); ctx.stroke();
    }

    // ---- backpack ----
    if (ch.bag) {
      var bw = H * 0.195;
      ctx.fillStyle = ch.bag;
      rounded(ctx, -bw / 2, y(0.685), bw, H * 0.235, H * 0.045);
      ctx.fill();
      ctx.strokeStyle = ol; ctx.lineWidth = Math.max(1, H * 0.009); ctx.stroke();
      ctx.fillStyle = ch.bagShade;
      rounded(ctx, -bw / 2, y(0.505), bw, H * 0.055, H * 0.02);
      ctx.fill();
      // flap + buckle
      ctx.fillStyle = ch.bagShade;
      rounded(ctx, -bw * 0.42, y(0.695), bw * 0.84, H * 0.075, H * 0.02);
      ctx.fill();
      ctx.fillStyle = ch.accent;
      ctx.fillRect(-H * 0.016, y(0.635), H * 0.032, H * 0.026);
      // straps over shoulders
      ctx.strokeStyle = ch.bagShade; ctx.lineWidth = H * 0.026;
      ctx.beginPath(); ctx.moveTo(-H * 0.095, y(0.795)); ctx.lineTo(-H * 0.055, y(0.60)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(H * 0.095, y(0.795)); ctx.lineTo(H * 0.055, y(0.60)); ctx.stroke();
    }

    // ---- neck + head ----
    ctx.fillStyle = ch.skinShade;
    ctx.fillRect(-H * 0.042, y(0.795), H * 0.084, H * 0.06);
    var headY = y(0.885), hr = H * 0.105;
    ctx.fillStyle = ch.skin;
    ctx.beginPath(); ctx.arc(0, headY, hr, 0, 6.2832); ctx.fill();
    // ears
    ctx.beginPath(); ctx.arc(-hr * 0.98, headY + hr * 0.14, hr * 0.19, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(hr * 0.98, headY + hr * 0.14, hr * 0.19, 0, 6.2832); ctx.fill();
    // hair
    ctx.fillStyle = ch.hair;
    ctx.beginPath();
    ctx.arc(0, headY - hr * 0.04, hr * 1.04, Math.PI * 1.0, Math.PI * 2.0);
    ctx.lineTo(hr * 0.95, headY + hr * 0.42);
    ctx.quadraticCurveTo(0, headY + hr * 0.72, -hr * 0.95, headY + hr * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(Math.sin(ph * 1.6) * hr * 0.1, headY - hr * 1.0, hr * 0.38, hr * 0.24, 0, 0, 6.2832);
    ctx.fill();
    // hair sheen
    ctx.strokeStyle = 'rgba(255,214,170,0.20)';
    ctx.lineWidth = hr * 0.16;
    ctx.beginPath();
    ctx.arc(-hr * 0.12, headY - hr * 0.16, hr * 0.86, Math.PI * 1.18, Math.PI * 1.62);
    ctx.stroke();
    // jaw / nape skin so the head is not one dark ball
    ctx.fillStyle = ch.skinShade;
    ctx.beginPath();
    ctx.ellipse(0, headY + hr * 0.74, hr * 0.46, hr * 0.26, 0, 0, 6.2832);
    ctx.fill();
    ctx.fillStyle = 'rgba(20,24,30,0.22)';
    ctx.fillRect(-hr * 0.5, headY + hr * 0.80, hr * 1.0, hr * 0.14);

    if (ch.headphones) {
      ctx.strokeStyle = '#1d2027'; ctx.lineWidth = H * 0.022;
      ctx.beginPath(); ctx.arc(0, headY, hr * 1.14, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      ctx.fillStyle = '#1d2027';
      ctx.beginPath(); ctx.arc(-hr * 1.05, headY + hr * 0.12, hr * 0.28, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(hr * 1.05, headY + hr * 0.12, hr * 0.28, 0, 6.2832); ctx.fill();
    }

    // rim light along the sun side
    ctx.strokeStyle = rim;
    ctx.lineWidth = Math.max(1, H * 0.012);
    ctx.beginPath();
    ctx.arc(0, headY, hr * 1.0, -1.15, 0.35);
    ctx.stroke();

    ctx.restore();
  }

  function rounded(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------------- ticket pickup ---------------- */
  function ticket(ctx, x, y, r, spin) {
    var sx = Math.abs(Math.cos(spin));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(Math.max(0.12, sx), 1);
    ctx.rotate(0.06);
    // glow
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(255,206,120,0.35)';
    ctx.beginPath(); ctx.arc(0, 0, r * 1.7, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f6e7c6';
    rounded(ctx, -r * 1.25, -r * 0.8, r * 2.5, r * 1.6, r * 0.22);
    ctx.fill();
    ctx.fillStyle = '#8d2b2b';
    ctx.fillRect(-r * 1.25, -r * 0.8, r * 0.42, r * 1.6);
    ctx.fillStyle = 'rgba(22,32,43,0.55)';
    for (var i = 0; i < 3; i++) ctx.fillRect(-r * 0.6, -r * 0.35 + i * r * 0.35, r * 1.5, r * 0.12);
    ctx.restore();
  }

  global.LRArt = {
    drawSky: drawSky, makeSkyline: makeSkyline, prop: prop, runner: runner,
    ticket: ticket, rounded: rounded, mix: mix
  };
})(window);
