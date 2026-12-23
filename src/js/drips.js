/* Every 5 to 8 seconds the paint low on the train gives up a drip: it runs down the side, swells at
   the bottom edge, pinches off and falls to the floor of the page, where the splats pile up. */
(function () {
  'use strict';
  var floor = document.getElementById('puddle'), air = document.getElementById('air'), toggle = document.getElementById('drip-toggle');
  var car = document.getElementById('car'), trail = document.getElementById('runs'), paint = document.getElementById('paint');
  if (!floor || !air || !car || !trail || !paint || !window.TRAIN) return;

  var SPRAY = [[255, 46, 147, '#ff2e93'], [22, 217, 227, '#16d9e3'], [255, 212, 0, '#ffd400']];
  var BIN = 6, MAX_RUNS = 22;
  var splats = [], heights = [], runs = [], forming = [], drops = [];
  var fg, ag, rg, fw = 0, fh = 0, vw = 0, vh = 0, raf = 0, timer = 0, last = null;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  }
  function fit(canvas, w, h) {
    var d = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    var g = canvas.getContext('2d');
    g.setTransform(d, 0, 0, d, 0, 0);
    return g;
  }
  /* Most paint lands on the floor; some catches the footer above it, this far up. */
  function lift() { return Math.random() < 0.4 ? Math.random() * Math.max(0, fh - 90) : 0; }
  function newSplat(fx, c, up) {
    return { fx: fx, c: c, up: up || 0, r: 13 + Math.random() * 11, seed: 1 + Math.floor(Math.random() * 1e6) };
  }

  /* ---------- The floor ---------- */
  function heightAt(x) { return heights[Math.max(0, Math.min(heights.length - 1, Math.floor(x / BIN)))] || 0; }
  function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }

  function drawSplat(s) {
    /* Kept clear of the edges, so no splash is cut off. */
    var rand = rng(s.seed), r = s.r, x = Math.max(r * 1.7, Math.min(fw - r * 1.7, s.fx * fw)), i, a, k;
    var y = fh - (s.up || heightAt(x)) - r * 0.8;
    fg.fillStyle = fg.strokeStyle = s.c;
    fg.lineCap = 'round';

    /* Runs, dribbling down over whatever is already there. */
    for (i = 0; i < 3; i++) {
      var dx = (rand() - 0.5) * r * 1.8, len = Math.max(0, Math.min(8 + rand() * 34, fh - y - 5));
      fg.lineWidth = 2 + rand() * 3;
      fg.beginPath(); fg.moveTo(x + dx, y); fg.lineTo(x + dx, y + len); fg.stroke();
      dot(fg, x + dx, y + len, fg.lineWidth * 0.8);
    }

    /* The blob: a wobbly, flattened circle. */
    var pts = [];
    for (i = 0; i < 16; i++) {
      a = i / 16 * 6.2832;
      k = 0.75 + rand() * 0.6;
      pts.push([x + Math.cos(a) * r * 1.3 * k, y + Math.sin(a) * r * 0.55 * k]);
    }
    fg.beginPath();
    fg.moveTo((pts[15][0] + pts[0][0]) / 2, (pts[15][1] + pts[0][1]) / 2);
    for (i = 0; i < 16; i++) {
      var p = pts[i], q = pts[(i + 1) % 16];
      fg.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    fg.fill();

    /* Spatter thrown up and out, some of it on thin spokes. */
    for (i = 0; i < 22; i++) {
      a = 3.1416 + rand() * 3.1416;
      k = r * (1 + rand() * 1.9);
      var sx = x + Math.cos(a) * k * 1.25, sy = y + Math.sin(a) * k * 0.9, sr = 0.8 + rand() * rand() * 4.5;
      if (rand() < 0.25) {
        fg.lineWidth = Math.max(1, sr * 0.6);
        fg.beginPath(); fg.moveTo(x, y); fg.lineTo(sx, sy); fg.stroke();
      }
      dot(fg, sx, sy, sr);
    }

    fg.fillStyle = 'rgba(255,255,255,.35)';
    fg.beginPath(); fg.ellipse(x - r * 0.35, y - r * 0.18, r * 0.34, r * 0.1, -0.25, 0, 6.2832); fg.fill();

    /* Raise the pile under this splat. */
    if (s.up) return;
    var reach = r * 1.3, cap = Math.min(fh * 0.4, 48);
    for (i = Math.floor((x - reach) / BIN); i <= Math.ceil((x + reach) / BIN); i++) {
      if (i < 0 || i >= heights.length) continue;
      var d = (i * BIN - x) / reach;
      if (Math.abs(d) < 1) heights[i] = Math.min(cap, heights[i] + r * 0.42 * Math.sqrt(1 - d * d));
    }
  }
  function add(s) { splats.push(s); drawSplat(s); }
  function rebuild() {
    fw = floor.offsetWidth;
    fh = floor.offsetHeight;
    fg = fit(floor, fw, fh);
    heights = [];
    for (var i = 0; i <= Math.ceil(fw / BIN); i++) heights.push(0);
    splats.forEach(drawSplat);
  }

  /* ---------- On the train ---------- */
  /* The lowest edge a drip can hang from at this point along the train, in cm above the rail. */
  function edge(x) {
    if (x >= 775 && x <= 2080) return 34;
    if (x > 690 && x < 775) return 102 - (x - 690) * 0.8;
    if (x > 2080 && x < 2165) return 34 + (x - 2080) * 0.8;
    return 84;
  }
  /* The lowest solid paint in the column at x, or nothing. */
  function paintAt(x) {
    var w = car.offsetWidth, h = car.offsetHeight, m = window.TRAIN.map(w, h);
    var d = paint.width / w, base = m.px(x, 100), top = m.px(x, 230)[1];
    var col = Math.round(base[0] * d), from = Math.max(0, Math.round(top * d)), size = Math.round(base[1] * d) - from;
    if (col < 0 || col >= paint.width || size < 4) return null;
    var px = paint.getContext('2d').getImageData(col, from, 1, size).data;
    for (var i = size - 1; i > 2; i--) {
      if (px[i * 4 + 3] < 120 || px[(i - 2) * 4 + 3] < 90) continue;
      var best = null, gap = Infinity;
      SPRAY.forEach(function (c) {
        var e = Math.pow(px[i * 4] - c[0], 2) + Math.pow(px[i * 4 + 1] - c[1], 2) + Math.pow(px[i * 4 + 2] - c[2], 2);
        if (e < gap) { gap = e; best = c[3]; }
      });
      return { x: x, h: 100 + (base[1] - ((from + i) / d - 3)) / m.k, c: best };
    }
    return null;
  }
  /* Somewhere painted on the part of the train that is on screen. */
  function pick(lo, hi) {
    var w = car.offsetWidth, k = window.TRAIN.map(w, car.offsetHeight).k;
    var from = lo === undefined ? 330 : lo, to = Math.min(hi === undefined ? 2300 : hi, w / k - 30);
    for (var i = 0; i < 40 && to > from; i++) {
      var found = paintAt(from + Math.random() * (to - from));
      if (found) return found;
    }
    return null;
  }
  function keep(run) {
    runs.push(run);
    if (runs.length > MAX_RUNS) runs.shift();
  }
  /* A few runs are already there when the page opens. */
  function seed() {
    var k = window.TRAIN.map(car.offsetWidth, car.offsetHeight).k;
    var right = Math.min(2300, car.offsetWidth / k - 30), n = 6;
    for (var i = 0; i < n; i++) {
      var p = pick(330 + (right - 330) * i / n, 330 + (right - 330) * (i + 1) / n);
      if (p) keep({ x: p.x, h0: p.h, h1: p.h - (p.h - edge(p.x)) * (0.35 + Math.random() * 0.65), w: 4 + Math.random() * 3, c: p.c });
    }
  }
  function drawTrain(ts) {
    var w = car.offsetWidth, h = car.offsetHeight, m = window.TRAIN.map(w, h);
    var d = Math.min(2, window.devicePixelRatio || 1);
    if (trail.width !== Math.round(w * d) || trail.height !== Math.round(h * d)) rg = fit(trail, w, h);
    rg.clearRect(0, 0, w, h);
    function wide(run) { return Math.max(1.8, run.w * m.k); }
    runs.forEach(function (run) {
      var a = m.px(run.x, run.h0);
      window.paintRun(rg, a[0], a[1], m.px(run.x, run.h1)[1], wide(run), run.c);
    });
    forming.forEach(function (f) {
      var t = (ts - f.start) / 1000, a = m.px(f.x, f.h0), low = m.px(f.x, f.h1)[1], wd = wide(f);
      if (t < f.creep) {
        /* It sticks and slips on the way down. */
        var p = t / f.creep, q = p - Math.sin(p * 12.566) * 0.06;
        window.paintRun(rg, a[0], a[1], a[1] + (low - a[1]) * q, wd, f.c, wd * 1.25);
      } else if (t < f.creep + 0.8) {
        /* The bead fills at the edge. */
        var s = (t - f.creep) / 0.8;
        window.paintRun(rg, a[0], a[1], low + s * 3, wd, f.c, wd * (1.25 + s * 0.85));
      } else {
        /* Then its own weight draws it out on a thinning neck. */
        var n = Math.min(1, (t - f.creep - 0.8) / 0.5), drop = low + 3 + n * n * 17;
        window.paintRun(rg, a[0], a[1], low, wd, f.c, wd);
        rg.strokeStyle = rg.fillStyle = f.c;
        rg.lineCap = 'round';
        rg.lineWidth = Math.max(0.6, wd * (1 - n * 0.85));
        rg.beginPath(); rg.moveTo(a[0], low); rg.lineTo(a[0], drop); rg.stroke();
        dot(rg, a[0], drop, wd * 2.1);
      }
    });
  }

  /* ---------- The fall ---------- */
  function sizeAir() {
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    ag = fit(air, vw, vh);
  }
  function under() {
    var nav = document.querySelector('.nav');
    return nav ? nav.getBoundingClientRect().bottom : 0;
  }
  /* y is measured down the page, so a falling drop stays put while the reader scrolls. */
  function fall(x, y, w, c) {
    drops.push({ x: x, y: y, v: 40, r: w * 2.1, c: c, up: lift(), landed: null, shown: false });
  }
  function launch() {
    var p = pick();
    if (!p) return;
    var f = { x: p.x, h0: p.h, h1: edge(p.x), w: 5 + Math.random() * 3, c: p.c, start: null };
    f.creep = Math.max(0.8, Math.min(2.4, (f.h0 - f.h1) / 60));
    var box = car.getBoundingClientRect(), m = window.TRAIN.map(box.width, box.height), at = m.px(f.x, f.h1);
    if (box.top + at[1] > under()) {
      forming.push(f);
    } else {
      /* The train is scrolled out of sight, so the drip arrives from above. */
      keep(f);
      drawTrain(0);
      fall(box.left + at[0], window.scrollY + under() - 14, Math.max(1.8, f.w * m.k), f.c);
    }
    wake();
  }
  function wake() {
    if (!raf) { last = null; raf = requestAnimationFrame(frame); }
  }
  /* A teardrop: round underneath, drawn up to a point that lengthens with speed. */
  function tear(x, y, r, tail, c) {
    ag.fillStyle = c;
    ag.beginPath();
    ag.moveTo(x, y - tail);
    ag.quadraticCurveTo(x + r * 0.25, y - r * 1.3, x + r, y);
    ag.arc(x, y, r, 0, Math.PI);
    ag.quadraticCurveTo(x - r * 0.25, y - r * 1.3, x, y - tail);
    ag.fill();
    ag.fillStyle = 'rgba(255,255,255,.5)';
    dot(ag, x - r * 0.35, y - r * 0.1, r * 0.22);
  }
  function frame(ts) {
    var dt = last === null ? 0.016 : Math.min(0.05, (ts - last) / 1000);
    last = ts;
    ag.clearRect(0, 0, vw, vh);

    forming = forming.filter(function (f) {
      if (f.start === null) f.start = ts;
      if ((ts - f.start) / 1000 < f.creep + 1.3) return true;
      var box = car.getBoundingClientRect(), m = window.TRAIN.map(box.width, box.height), at = m.px(f.x, f.h1);
      keep(f);
      fall(box.left + at[0], window.scrollY + box.top + at[1] + 20, Math.max(1.8, f.w * m.k), f.c);
      return false;
    });
    drawTrain(ts);

    var floorTop = floor.getBoundingClientRect().top + window.scrollY, ceiling = under();
    ag.save();
    ag.beginPath();
    ag.rect(0, ceiling, vw, vh - ceiling);
    ag.clip();
    drops = drops.filter(function (d) {
      var age = 0;
      if (d.landed === null) {
        d.v = Math.min(850, d.v + 900 * dt);
        d.y += d.v * dt;
        var target = floorTop + fh - (d.up || heightAt(d.x / vw * fw)) - 12;
        if (d.y >= target) {
          d.y = target;
          d.landed = ts;
          d.shown = target - window.scrollY <= vh;
          add(newSplat(d.x / vw, d.c, d.up));
        } else if (d.y - window.scrollY > vh + 30) {
          /* Gone off the bottom of the screen: it lands on the floor out of sight. */
          add(newSplat(d.x / vw, d.c, d.up));
          return false;
        } else {
          tear(d.x, d.y - window.scrollY, d.r, d.r * 1.8 + d.v * 0.02, d.c);
          return true;
        }
      } else {
        age = (ts - d.landed) / 1000;
      }
      if (!d.shown || age >= 0.35) return false;
      var k = age / 0.35, y = d.y - window.scrollY;
      ag.globalAlpha = 1 - k;
      ag.fillStyle = d.c;
      for (var i = 0; i < 9; i++) {
        var a = 3.35 + i / 8 * 2.7;
        dot(ag, d.x + Math.cos(a) * (14 + 52 * k), y + Math.sin(a) * (10 + 44 * k) + 46 * k * k, 3.4 * (1 - k * 0.6));
      }
      ag.globalAlpha = 1;
      return true;
    });
    ag.restore();

    raf = forming.length || drops.length ? requestAnimationFrame(frame) : 0;
    if (!raf) ag.clearRect(0, 0, vw, vh);
  }

  /* ---------- On, off, and resize ---------- */
  function tick() {
    if (!document.hidden) launch();
    timer = setTimeout(tick, 5000 + Math.random() * 3000);
  }
  function start(delay) {
    clearTimeout(timer);
    timer = setTimeout(tick, delay);
  }
  function clearFalling() {
    cancelAnimationFrame(raf);
    raf = 0;
    forming = [];
    drops = [];
    ag.clearRect(0, 0, vw, vh);
    drawTrain(0);
  }
  function stop() {
    clearTimeout(timer);
    clearFalling();
  }
  function label(on) {
    toggle.textContent = on ? 'Stop the motion' : 'Start the motion';
  }

  sizeAir();
  rebuild();
  seed();
  drawTrain(0);
  function refit() { if (floor.offsetWidth !== fw || floor.offsetHeight !== fh) rebuild(); }
  window.addEventListener('resize', function () {
    sizeAir();
    drawTrain(0);
    refit();
  });
  /* The footer can grow a line once the fonts arrive. */
  window.addEventListener('load', refit);
  /* Buffing the train takes the runs off with the paint. */
  document.getElementById('buff').addEventListener('click', function () {
    runs = [];
    forming = [];
    drawTrain(0);
  });

  if (still) {
    /* No falling paint: show the floor already splattered. */
    for (var i = 0; i < 24; i++) add(newSplat(Math.random(), SPRAY[i % 3][3], lift()));
    toggle.hidden = true;
    return;
  }
  var on = true;
  try { on = sessionStorage.getItem('swat-drips') !== 'off'; } catch (e) { /* storage off */ }
  label(on);
  /* Wait for the train to finish rolling in. */
  if (on) start(5600);
  toggle.addEventListener('click', function () {
    on = !on;
    label(on);
    if (on) start(300); else stop();
    /* The people, escalators and trains stop with the drips. */
    document.dispatchEvent(new CustomEvent('swat:motion', { detail: on }));
    try { sessionStorage.setItem('swat-drips', on ? 'on' : 'off'); } catch (e) { /* storage off */ }
  });
})();
