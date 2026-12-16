/* Stars, snowfall and confetti. */
(function () {
  'use strict';

  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fitCanvas(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth, h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }

  // ---------- Stars ----------
  function stars() {
    var sky = document.querySelector('.sky');
    for (var i = 0; i < 70; i++) {
      var s = document.createElement('span');
      s.className = 'star';
      s.style.left = (Math.random() * 100) + '%';
      s.style.top = (Math.random() * 65) + '%';
      var size = Math.random() < 0.15 ? 3 : 2;
      s.style.width = s.style.height = size + 'px';
      s.style.animationDelay = (Math.random() * 3) + 's';
      s.style.animationDuration = (2 + Math.random() * 3) + 's';
      sky.appendChild(s);
    }
  }

  // ---------- Snow ----------
  function snow() {
    var canvas = document.getElementById('snow');
    var v = fitCanvas(canvas);
    var flakes = [];
    var count = reduced ? 30 : Math.min(140, Math.round(v.w * v.h / 6000));
    function flake(top) {
      return {
        x: Math.random() * v.w,
        y: top ? -10 : Math.random() * v.h,
        r: 1 + Math.random() * 2.8,
        vy: 18 + Math.random() * 40,
        phase: Math.random() * Math.PI * 2,
        sway: 10 + Math.random() * 25
      };
    }
    for (var i = 0; i < count; i++) flakes.push(flake(false));
    window.addEventListener('resize', function () { v = fitCanvas(canvas); });

    var last = performance.now();
    function frame(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      v.ctx.clearRect(0, 0, v.w, v.h);
      v.ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt;
        f.phase += dt;
        var x = f.x + Math.sin(f.phase) * f.sway;
        if (f.y > v.h + 10) flakes[i] = flake(true);
        v.ctx.beginPath();
        v.ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
        v.ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Confetti ----------
  var confettiCanvas, cv, bits = [], running = false, rainUntil = 0;
  var COLORS = ['#ffd166', '#e63946', '#2ec4b6', '#ffffff', '#ff8fab', '#80ed99', '#a0c4ff'];

  function bit(x, y, burst) {
    var a = burst ? Math.random() * Math.PI * 2 : Math.PI / 2;
    var speed = burst ? 250 + Math.random() * 550 : 60 + Math.random() * 80;
    return {
      x: x, y: y,
      vx: Math.cos(a) * speed * (burst ? 1 : 0.3),
      vy: burst ? Math.sin(a) * speed - 350 : speed,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 12,
      color: COLORS[(Math.random() * COLORS.length) | 0],
      round: Math.random() < 0.3,
      life: 0
    };
  }

  function ensureConfetti() {
    if (!confettiCanvas) {
      confettiCanvas = document.getElementById('confetti');
      cv = fitCanvas(confettiCanvas);
      window.addEventListener('resize', function () { cv = fitCanvas(confettiCanvas); });
    }
    if (!running) { running = true; last = performance.now(); requestAnimationFrame(step); }
  }

  var last = 0;
  function step(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    var ctx = cv.ctx;
    ctx.clearRect(0, 0, cv.w, cv.h);
    if (now < rainUntil) {
      for (var k = 0; k < 3; k++) bits.push(bit(Math.random() * cv.w, -10, false));
    }
    for (var i = bits.length - 1; i >= 0; i--) {
      var b = bits[i];
      b.life += dt;
      b.vy += 900 * dt * (b.vy > 160 ? 0.05 : 1);
      b.vx *= 0.985;
      b.x += b.vx * dt + Math.sin(b.life * 6) * 0.6;
      b.y += b.vy * dt;
      b.rot += b.vr * dt;
      if (b.y > cv.h + 20) { bits.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.fillStyle = b.color;
      if (b.round) { ctx.beginPath(); ctx.arc(0, 0, b.h / 1.5, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.scale(1, Math.cos(b.life * 8)); ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); }
      ctx.restore();
    }
    if (bits.length || now < rainUntil) requestAnimationFrame(step);
    else { running = false; ctx.clearRect(0, 0, cv.w, cv.h); }
  }

  window.Effects = {
    start: function () { stars(); snow(); },
    burst: function (x, y, n) {
      ensureConfetti();
      var count = reduced ? 40 : (n || 160);
      for (var i = 0; i < count; i++) bits.push(bit(x, y, true));
    },
    rain: function (ms) {
      if (reduced) return;
      rainUntil = performance.now() + ms;
      ensureConfetti();
    }
  };
})();
