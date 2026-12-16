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

  // Magic build-up while the gift shakes: a rising, speeding-up music-box arpeggio.
  function magicRise(seconds) {
    var c = out(); if (!c) return;
    var scale = [523.25, 587.33, 659.25, 783.99, 880.00]; // C major pentatonic
    var t = c.currentTime + 0.02, end = t + seconds, gap = 0.16, step = 0;
    while (t < end) {
      var octave = Math.floor(step / scale.length);
      var freq = scale[step % scale.length] * Math.pow(2, Math.min(octave, 1));
      bell(c, freq, t, 0.45, 0.07 + 0.05 * (step / 14));
      t += gap;
      gap = Math.max(0.05, gap * 0.9);
      step++;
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
    shake: function () { magicRise(1.15); },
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
