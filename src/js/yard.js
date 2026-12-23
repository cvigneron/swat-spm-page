/* Spray paint on the train, and the "you are here" stop on the line map. */
(function () {
  'use strict';

  /* ---------- Line map ---------- */
  var stops = Array.prototype.slice.call(document.querySelectorAll('.nav ul a'));
  var queued = false;
  function here() {
    queued = false;
    var mark = window.innerHeight * 0.4, current = null;
    stops.forEach(function (a) {
      if (document.querySelector(a.getAttribute('href')).getBoundingClientRect().top < mark) current = a;
    });
    stops.forEach(function (a) {
      if (a === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(here); }
  }, { passive: true });
  here();

  /* ---------- Spray ---------- */
  var car = document.getElementById('car'), canvas = document.getElementById('paint');
  if (!car || !canvas) return;
  var g = canvas.getContext('2d'), w = 0, h = 0, colour = '#ff2e93', down = false;
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  /* One burst from the can: a dense core with a thinning halo of droplets. */
  function puff(x, y, radius, color, dots) {
    g.fillStyle = color;
    for (var i = 0; i < dots; i++) {
      var a = rnd() * 6.2832, k = Math.pow(rnd(), 0.75) * radius * (rnd() < 0.07 ? 2.1 : 1);
      g.globalAlpha = k < radius * 0.6 ? 0.55 : 0.28;
      g.beginPath();
      g.arc(x + Math.cos(a) * k, y + Math.sin(a) * k, rnd() * 1.7 + 0.35, 0, 6.2832);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  function drip(x, y, len, width, color) {
    window.paintRun(g, x, y, y + len, width, color);
  }
  /* A swoosh along a curve on the bodyside, with the odd run of paint. Points are centimetres along the
     train and above the rail, so the paint stays put on the train at every screen size. */
  function sweep(cm, radius, color, drips) {
    var m = window.TRAIN.map(w, h), P = [];
    for (var i = 0; i < 8; i += 2) P.push.apply(P, m.px(cm[i], cm[i + 1]));
    var r = radius * m.k;
    for (var t = 0; t <= 1; t += 0.012) {
      var u = 1 - t;
      var x = u * u * u * P[0] + 3 * u * u * t * P[2] + 3 * u * t * t * P[4] + t * t * t * P[6];
      var y = u * u * u * P[1] + 3 * u * u * t * P[3] + 3 * u * t * t * P[5] + t * t * t * P[7];
      puff(x, y, r, color, Math.round(r * 7));
      if (drips && rnd() < 0.07) drip(x + rnd() * r - r / 2, y, (30 + rnd() * 90) * m.k, (4 + rnd() * 6) * m.k, color);
    }
  }

  /* Repaints from scratch. This is also "Buff it". */
  function paint() {
    var d = Math.min(2, window.devicePixelRatio || 1);
    w = car.offsetWidth;
    h = car.offsetHeight;
    canvas.width = w * d;
    canvas.height = h * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    seed = 7;
    if (!window.TRAIN) return;
    /* Paint only lands on bodywork. */
    var m = window.TRAIN.map(w, h);
    g.setTransform(d * m.k, 0, 0, d * m.k, d * m.x, d * m.y);
    g.clip(new Path2D(window.TRAIN.body));
    g.setTransform(d, 0, 0, d, 0, 0);
    /* Kept below the windows, the way most of it is on a real car. */
    sweep([330, 125, 520, 200, 680, 90, 900, 160], 28, '#16d9e3', true);
    sweep([800, 130, 1080, 215, 1320, 80, 1700, 170], 36, '#ff2e93', true);
    sweep([1640, 125, 1870, 190, 2040, 90, 2260, 155], 30, '#ffd400', true);
  }

  /* offsetLeft/Top ignore the roll-in transform; the pointer does not, so use the live box. */
  function at(e) {
    var r = car.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    puff(x, y, 15, colour, 110);
    if (rnd() < 0.05) drip(x, y, 14 + rnd() * 40, 2.5, colour);
  }
  /* Mouse and pen drag. Touch only taps, so the page still scrolls under a finger. */
  car.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch') return;
    down = true;
    car.setPointerCapture(e.pointerId);
    at(e);
  });
  car.addEventListener('pointermove', function (e) { if (down) at(e); });
  car.addEventListener('pointerup', function () { down = false; });
  car.addEventListener('pointercancel', function () { down = false; });
  car.addEventListener('click', function (e) {
    if (e.pointerType === 'touch') { for (var i = 0; i < 4; i++) at(e); }
  });

  var cans = document.querySelectorAll('.cans [data-c]');
  Array.prototype.forEach.call(cans, function (b) {
    b.addEventListener('click', function () {
      colour = b.dataset.c;
      Array.prototype.forEach.call(cans, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    });
  });
  document.getElementById('buff').addEventListener('click', paint);

  paint();
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      if (Math.abs(car.offsetWidth - w) > 2 || Math.abs(car.offsetHeight - h) > 4) paint();
    }).observe(car);
  }
})();
