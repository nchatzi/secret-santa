/* The Reveal page: who this link is for → tap the gift → the Recipient. */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  Effects.start();

  var soundBtn = $('sound');
  function paintSound() {
    var m = Sound.isMuted();
    soundBtn.textContent = m ? '🔕' : '🔔';
    soundBtn.classList.toggle('muted', m);
    soundBtn.setAttribute('aria-label', m ? 'Άνοιξε τον ήχο' : 'Κλείσε τον ήχο');
  }
  soundBtn.addEventListener('click', function () { Sound.toggle(); paintSound(); });
  paintSound();

  var data = LinkCode.decode(location.hash);
  if (!data) {
    $('broken').hidden = false;
    return;
  }

  $('giver-nick').textContent = data.giver.nickname;
  $('giver-name').textContent = data.giver.name;
  $('rec-nick').textContent = data.recipient.nickname;
  $('rec-name').textContent = data.recipient.name;
  $('budget').textContent = data.budget;

  var parts = data.date.split('-').map(Number); // YYYY-MM-DD
  var exchange = new Date(parts[0], parts[1] - 1, parts[2]);
  $('date').textContent = parts[2] + '/' + parts[1];

  // ---------- Countdown ----------
  function tick() {
    var now = new Date();
    var ms = exchange - now;
    var label = $('count-label');
    var box = $('countdown');
    if (ms <= 0) {
      var isToday = now.getFullYear() === exchange.getFullYear() &&
        now.getMonth() === exchange.getMonth() && now.getDate() === exchange.getDate();
      box.hidden = true;
      label.textContent = isToday ? '🎉 Σήμερα είναι η μεγάλη μέρα!' : '🎄 Καλή χρονιά σε όλους! 🥂';
      return;
    }
    var s = Math.floor(ms / 1000);
    $('cd-d').textContent = Math.floor(s / 86400);
    $('cd-h').textContent = Math.floor(s / 3600) % 24;
    $('cd-m').textContent = Math.floor(s / 60) % 60;
    $('cd-s').textContent = s % 60;
  }
  tick();
  setInterval(tick, 1000);

  // ---------- Opening the gift ----------
  var intro = $('intro');
  var reveal = $('reveal');
  var gift = $('gift');
  var opening = false;

  intro.hidden = false;

  gift.addEventListener('click', function () {
    if (opening) return;
    opening = true;
    Sound.unlock();
    Sound.shake();
    $('hint').style.visibility = 'hidden';
    gift.classList.add('shaking');
    if (navigator.vibrate) navigator.vibrate([40, 60, 40, 60, 40, 60, 120]);

    setTimeout(function () {
      gift.classList.remove('shaking');
      gift.classList.add('open');
      var r = gift.getBoundingClientRect();
      Effects.burst(r.left + r.width / 2, r.top + r.height * 0.45);
      Sound.jingle();
      setTimeout(showReveal, 650);
    }, 1200);
  });

  function showReveal() {
    intro.hidden = true;
    reveal.hidden = false;
    reveal.classList.remove('reveal-in');
    void reveal.offsetWidth; // restart entrance animations
    reveal.classList.add('reveal-in');
    window.scrollTo(0, 0);
    Effects.burst(window.innerWidth / 2, window.innerHeight * 0.35, 120);
    Effects.rain(3500);
  }

  $('again').addEventListener('click', function () {
    reveal.hidden = true;
    intro.hidden = false;
    gift.classList.remove('open', 'shaking');
    $('hint').style.visibility = '';
    opening = false;
    window.scrollTo(0, 0);
  });

  $('play').addEventListener('click', function () { Game.open(); });
})();
