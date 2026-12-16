/* "Πιάσε τα δώρα!": move the sleigh, catch gifts and stars, dodge coal. 30-second rounds. */
(function () {
  'use strict';

  var ROUND = 30;
  var BEST_KEY = 'secret-santa-best';
  var EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  function $(id) { return document.getElementById(id); }
  var overlay = $('game');
  var canvas = $('game-canvas');
  var ctx = canvas.getContext('2d');
  var panel = $('g-panel');

  var W = 0, H = 0;
  var state = 'ready';           // ready | playing | over
  var items = [], floats = [], groundSnow = [];
  var player = { x: 0, tx: 0, y: 0, w: 90 };
  var score = 0, timeLeft = ROUND, elapsed = 0, spawnIn = 0, shakeT = 0;
  var raf = 0, last = 0;
  var keys = { left: false, right: false };

  function best() { try { return +localStorage.getItem(BEST_KEY) || 0; } catch (e) { return 0; } }
  function setBest(v) { try { localStorage.setItem(BEST_KEY, String(v)); } catch (e) {} }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = overlay.clientWidth; H = overlay.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    player.w = Math.max(80, Math.min(120, W * 0.2));
    player.y = H - Math.max(80, H * 0.12);
    player.x = player.tx = clamp(player.x || W / 2);
    groundSnow = [];
    for (var i = 0; i < 40; i++) groundSnow.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2, v: 20 + Math.random() * 30 });
  }

  function clamp(x) { return Math.max(player.w / 2, Math.min(W - player.w / 2, x)); }

  function showPanel(title, text, button) {
    $('g-title').textContent = title;
    $('g-text').innerHTML = text;
    $('g-start').textContent = button;
    panel.hidden = false;
  }

  function hud() {
    $('g-score').textContent = score;
    $('g-time').textContent = Math.ceil(Math.max(0, timeLeft));
    $('g-best').textContent = best();
  }

  function open() {
    overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    resize();
    state = 'ready';
    items = []; floats = [];
    score = 0; timeLeft = ROUND;
    hud();
    showPanel('Πιάσε τα δώρα! 🛷',
      'Σύρε το δάχτυλό σου δεξιά κι αριστερά για να κουνήσεις το έλκηθρο.<br>' +
      '🎁 = +1 &nbsp; ⭐ = +3 &nbsp; ⚫ κάρβουνο = −2<br>Έχεις 30 δευτερόλεπτα!',
      '▶️ Ξεκίνα!');
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function close() {
    overlay.hidden = true;
    document.body.style.overflow = '';
    cancelAnimationFrame(raf);
    state = 'ready';
  }

  function start() {
    Sound.unlock();
    items = []; floats = [];
    score = 0; timeLeft = ROUND; elapsed = 0; spawnIn = 0.3;
    player.x = player.tx = W / 2;
    state = 'playing';
    panel.hidden = true;
    hud();
  }

  function end() {
    state = 'over';
    Sound.end();
    var prev = best();
    var record = score > prev;
    if (record) setBest(score);
    hud();
    var msg = score >= 40 ? 'Είσαι το καλύτερο ξωτικό του Άγιου Βασίλη! 🧝'
      : score >= 25 ? 'Τέλεια δουλειά! Ο Άγιος Βασίλης είναι περήφανος! 🎅'
      : score >= 10 ? 'Μπράβο! Πάμε για περισσότερα; 💪'
      : 'Ζέσταμα ήταν αυτό! Ξαναπροσπάθησε! ⛄';
    showPanel(record ? '🏆 Νέο ρεκόρ!' : '⏰ Τέλος χρόνου!',
      'Μάζεψες <b>' + score + '</b> ' + (score === 1 ? 'πόντο' : 'πόντους') + '!<br>' + msg, '🔁 Ξανά!');
    if (record && score > 0) {
      var r = canvas.getBoundingClientRect();
      Effects.burst(r.left + W / 2, r.top + H / 3, 120);
    }
  }

  function spawn() {
    var r = Math.random();
    var type = r < 0.08 ? 'star' : r < 0.32 ? 'coal' : 'gift';
    var k = Math.min(elapsed / ROUND, 1);
    var speed = H * (0.3 + 0.35 * k) * (0.85 + Math.random() * 0.3);
    var size = type === 'star' ? 40 : type === 'coal' ? 36 : 44;
    items.push({
      type: type, x: size + Math.random() * (W - size * 2), y: -size,
      vy: type === 'star' ? speed * 1.25 : speed, size: size,
      rot: (Math.random() - 0.5) * 0.6, vr: (Math.random() - 0.5) * 2,
      gift: ['🎁', '🎁', '🎁', '🧸', '🍭', '🧦'][(Math.random() * 6) | 0]
    });
    spawnIn = 0.75 - 0.42 * k;
  }

  function addFloat(x, y, text, color) { floats.push({ x: x, y: y, text: text, color: color, t: 0 }); }

  function update(dt) {
    elapsed += dt;
    timeLeft -= dt;
    if (timeLeft <= 0) { timeLeft = 0; end(); return; }

    var kbSpeed = W * 1.1;
    if (keys.left) player.tx = clamp(player.tx - kbSpeed * dt);
    if (keys.right) player.tx = clamp(player.tx + kbSpeed * dt);
    player.x += (player.tx - player.x) * Math.min(1, dt * 16);

    spawnIn -= dt;
    if (spawnIn <= 0) spawn();

    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.y += it.vy * dt;
      it.rot += it.vr * dt;
      var hitX = Math.abs(it.x - player.x) < player.w * 0.55;
      var hitY = it.y > player.y - player.w * 0.4 && it.y < player.y + player.w * 0.2;
      if (hitX && hitY) {
        items.splice(i, 1);
        if (it.type === 'gift') { score += 1; Sound.good(); addFloat(it.x, it.y, '+1', '#ffd166'); }
        else if (it.type === 'star') { score += 3; Sound.star(); addFloat(it.x, it.y, '+3 ⭐', '#fff3a3'); }
        else {
          score = Math.max(0, score - 2); Sound.bad(); shakeT = 0.3;
          addFloat(it.x, it.y, '−2', '#ff6b6b');
          if (navigator.vibrate) navigator.vibrate(80);
        }
        hud();
        continue;
      }
      if (it.y > H + it.size) items.splice(i, 1);
    }
    for (var j = floats.length - 1; j >= 0; j--) {
      floats[j].t += dt;
      if (floats[j].t > 0.9) floats.splice(j, 1);
    }
    if (shakeT > 0) shakeT -= dt;
    $('g-time').textContent = Math.ceil(timeLeft);
  }

  function drawEmoji(e, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.font = size + 'px ' + EMOJI_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e, 0, 0);
    ctx.restore();
  }

  function drawCoal(x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#1d1d24';
    ctx.beginPath();
    var n = 9;
    for (var i = 0; i <= n; i++) {
      var a = (i / n) * Math.PI * 2;
      var rr = s * 0.42 * (0.8 + 0.2 * Math.sin(i * 2.7));
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.12, s * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,120,60,.35)';
    ctx.beginPath(); ctx.arc(s * 0.1, s * 0.1, s * 0.06, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function render(dt) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);

    // gentle background snow
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    groundSnow.forEach(function (f) {
      f.y += f.v * dt; if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    });

    // snowy ground
    ctx.fillStyle = '#eef4ff';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, player.y + player.w * 0.32);
    ctx.quadraticCurveTo(W / 2, player.y + player.w * 0.18, W, player.y + player.w * 0.32);
    ctx.lineTo(W, H);
    ctx.fill();

    items.forEach(function (it) {
      if (it.type === 'coal') drawCoal(it.x, it.y, it.size, it.rot);
      else drawEmoji(it.type === 'star' ? '⭐' : it.gift, it.x, it.y, it.size, it.rot);
    });

    // Santa on the sleigh
    var sz = player.w * 0.8;
    drawEmoji('🎅', player.x - sz * 0.12, player.y - sz * 0.42, sz * 0.62);
    drawEmoji('🛷', player.x, player.y, sz);

    floats.forEach(function (f) {
      ctx.globalAlpha = 1 - f.t / 0.9;
      ctx.fillStyle = f.color;
      ctx.font = 'bold 26px Comfortaa, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y - f.t * 60);
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function loop(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (state === 'playing') update(dt);
    render(dt);
    raf = requestAnimationFrame(loop);
  }

  // ---------- Input ----------
  function pointer(e) {
    if (state !== 'playing') return;
    var r = canvas.getBoundingClientRect();
    player.tx = clamp(e.clientX - r.left);
  }
  canvas.addEventListener('pointerdown', pointer);
  canvas.addEventListener('pointermove', pointer);
  window.addEventListener('keydown', function (e) {
    if (overlay.hidden) return;
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
    if (e.key === 'Escape') close();
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
  });
  window.addEventListener('resize', function () { if (!overlay.hidden) resize(); });

  $('g-start').addEventListener('click', start);
  $('g-close').addEventListener('click', close);

  window.Game = { open: open, close: close };
})();
