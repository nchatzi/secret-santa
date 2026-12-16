/* Synthesized sounds (no audio files). Starts only after a tap, as browsers require. */
(function () {
  'use strict';

  var MUTE_KEY = 'secret-santa-muted';
  var ctx = null;
  var muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

  function ac() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function out() {
    var c = ac();
    return c && !muted ? c : null;
  }

  // A bell: a few inharmonic partials with exponential decay.
  function bell(c, freq, t, dur, vol) {
    [[1, 1], [2.76, .35], [5.4, .12]].forEach(function (p) {
      var o = c.createOscillator();
      var g = c.createGain();
      o.type = 'sine';
      o.frequency.value = freq * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * p[1], t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  var noiseBuf = null;
  function noise(c) {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  }

  // Sleigh bells: short bursts of high, filtered noise.
  function sleighBells(seconds) {
    var c = out(); if (!c) return;
    var t0 = c.currentTime;
    for (var t = 0; t < seconds; t += 0.09 + Math.random() * 0.05) {
      var s = c.createBufferSource();
      s.buffer = noise(c);
      var f = c.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 6500 + Math.random() * 2500; f.Q.value = 4;
      var g = c.createGain();
      var at = t0 + t;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.5, at + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
      s.connect(f).connect(g).connect(c.destination);
      s.start(at, Math.random() * 0.1, 0.1);
    }
  }

  // "Jingle bells, jingle bells, jingle all the way!" (traditional, public domain)
  function jingle() {
    var c = out(); if (!c) return;
    var E = 659.25, G = 783.99, C = 523.25, D = 587.33;
    var beat = 0.27;
    var notes = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, .5], [E, 4]];
    var t = c.currentTime + 0.05;
    notes.forEach(function (n) {
      bell(c, n[0], t, Math.max(0.5, n[1] * beat * 1.6), 0.18);
      t += n[1] * beat;
    });
    sleighBells(t - c.currentTime);
  }

  function tone(freq, freq2, dur, type, vol) {
    var c = out(); if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    var t = c.currentTime;
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq2, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  window.Sound = {
    unlock: ac,
    shake: function () { sleighBells(1.1); },
    jingle: jingle,
    good: function () { tone(880, 1320, 0.12, 'triangle', 0.25); },
    star: function () { var c = out(); if (c) { var t = c.currentTime; [1047, 1319, 1568].forEach(function (f, i) { bell(c, f, t + i * 0.07, 0.4, 0.15); }); } },
    bad: function () { tone(220, 90, 0.3, 'sawtooth', 0.15); },
    end: function () { var c = out(); if (c) { var t = c.currentTime; [784, 659, 523].forEach(function (f, i) { bell(c, f, t + i * 0.15, 0.6, 0.16); }); } },
    isMuted: function () { return muted; },
    toggle: function () {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
      if (!muted) ac();
      return muted;
    }
  };
})();
