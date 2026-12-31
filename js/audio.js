/* Local Rush — all sound is synthesised at runtime, no audio files. */
(function (global) {
  'use strict';
  var ctx = null, master = null, ambGain = null, ambFilter = null, noiseBuf = null;
  var enabled = true;
  var nextClack = 0;

  function makeNoise() {
    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.9 : 0;
    master.connect(ctx.destination);
    noiseBuf = makeNoise();

    // rolling stock rumble: noise → lowpass, gain follows speed
    var src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass'; ambFilter.frequency.value = 320; ambFilter.Q.value = 0.8;
    ambGain = ctx.createGain(); ambGain.gain.value = 0.0;
    src.connect(ambFilter); ambFilter.connect(ambGain); ambGain.connect(master);
    src.start();
  }

  function env(node, t0, a, d, peak) {
    node.gain.setValueAtTime(0.0001, t0);
    node.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }

  function tone(type, f0, f1, dur, vol, delay) {
    if (!ctx || !enabled) return;
    var t0 = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t0 + dur);
    env(g, t0, 0.008, dur, vol);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noiseHit(dur, vol, freq, q, type, delay) {
    if (!ctx || !enabled) return;
    var t0 = ctx.currentTime + (delay || 0);
    var s = ctx.createBufferSource(); s.buffer = noiseBuf;
    s.playbackRate.value = 1;
    var f = ctx.createBiquadFilter();
    f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    var g = ctx.createGain();
    env(g, t0, 0.004, dur, vol);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }

  var A = {
    init: init,
    get ready() { return !!ctx; },
    setEnabled: function (v) {
      enabled = !!v;
      try { localStorage.setItem('lr.sound', enabled ? '1' : '0'); } catch (e) {}
      if (master) master.gain.setTargetAtTime(enabled ? 0.9 : 0, ctx.currentTime, 0.05);
    },
    get enabled() { return enabled; },
    load: function () {
      try { var v = localStorage.getItem('lr.sound'); if (v !== null) enabled = v === '1'; } catch (e) {}
    },

    /* speed: world units/sec. Called every frame. */
    run: function (speed, active) {
      if (!ctx) return;
      var t = ctx.currentTime;
      var target = active ? 0.055 + Math.min(speed / 40, 1) * 0.075 : 0;
      ambGain.gain.setTargetAtTime(target, t, 0.12);
      ambFilter.frequency.setTargetAtTime(260 + speed * 9, t, 0.2);
      if (!active || !enabled) return;
      // two rail joints per beat, tempo from speed
      var period = 2.9 / Math.max(speed, 6);
      if (t > nextClack - 0.06) {
        if (nextClack < t) nextClack = t + 0.05;
        var tt = nextClack;
        var v = 0.09 + Math.min(speed / 40, 1) * 0.05;
        var s = ctx.createBufferSource(); s.buffer = noiseBuf;
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500 + Math.random() * 500; f.Q.value = 2.4;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.exponentialRampToValueAtTime(v, tt + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.07);
        s.connect(f); f.connect(g); g.connect(master);
        s.start(tt); s.stop(tt + 0.1);
        nextClack += period / 2;
      }
    },

    coin: function (n) {
      if (!ctx || !enabled) return;
      var base = 880 + Math.min(n || 0, 8) * 28;
      tone('triangle', base, base * 1.5, 0.09, 0.16);
      tone('sine', base * 2, base * 2, 0.07, 0.07, 0.03);
    },
    jump: function () { noiseHit(0.16, 0.10, 900, 0.7, 'highpass'); tone('sine', 300, 520, 0.13, 0.06); },
    land: function () { noiseHit(0.10, 0.09, 220, 0.9, 'lowpass'); },
    slide: function () { noiseHit(0.34, 0.10, 2400, 0.6, 'highpass'); },
    crash: function () {
      noiseHit(0.55, 0.42, 180, 0.6, 'lowpass');
      noiseHit(0.30, 0.22, 2600, 0.5, 'bandpass');
      tone('sawtooth', 130, 42, 0.5, 0.20);
      tone('square', 90, 30, 0.6, 0.12, 0.02);
    },
    horn: function () {
      if (!ctx || !enabled) return;
      var t0 = ctx.currentTime;
      [233, 293, 349].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = f;
        lp.type = 'lowpass'; lp.frequency.value = 1300;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.10, t0 + 0.05);
        g.gain.setValueAtTime(0.10, t0 + 0.55);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
        o.connect(lp); lp.connect(g); g.connect(master);
        o.start(t0); o.stop(t0 + 1.0);
      });
    },
    power: function () {
      [523, 659, 784, 1046].forEach(function (f, i) { tone('triangle', f, f, 0.16, 0.13, i * 0.07); });
    },
    station: function () {
      tone('sine', 392, 392, 0.5, 0.09);
      tone('sine', 523, 523, 0.55, 0.08, 0.12);
    },
    ui: function () { tone('sine', 660, 760, 0.06, 0.09); }
  };

  global.LRAudio = A;
})(window);
