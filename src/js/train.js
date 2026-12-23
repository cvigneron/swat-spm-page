/* The train, drawn to scale: one unit is one centimetre and heights are measured from the top
   of the rail. A cab car with 92 cm wheels, bogies with a 2.5 m wheelbase set 18.5 m apart, a floor
   about 1.2 m up, a roof at 4.05 m, and the start of the next coach behind it. */
(function () {
  'use strict';
  var train = document.getElementById('car'), track = document.getElementById('track');
  if (!train || !track) return;

  var VIEW = { x: 0, y: -80, w: 3200, h: 560, rail: 450 };
  function Y(h) { return VIEW.rail - h; }
  function rect(x1, x2, low, high, fill, rx, extra) {
    return '<rect x="' + x1 + '" y="' + Y(high) + '" width="' + (x2 - x1) + '" height="' + (high - low) + '" rx="' + (rx || 0) + '" fill="' + fill + '" ' + (extra || '') + '/>';
  }
  /* A path written as SVG commands with (x, height) pairs. */
  function path(d) {
    return d.replace(/(-?\d+),(-?\d+)/g, function (m, x, h) { return x + ',' + Y(+h); });
  }
  function shape(d, fill, extra) { return '<path d="' + path(d) + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function line(d, stroke, width) { return shape(d, 'none', 'stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round" stroke-linejoin="round"'); }
  function circle(x, h, r, fill, extra) { return '<circle cx="' + x + '" cy="' + Y(h) + '" r="' + r + '" fill="' + fill + '" ' + (extra || '') + '/>'; }

  var CAB = 'M150,100 L122,108 C100,140 102,200 128,232 C170,305 232,366 332,389 C400,404 480,405 580,405 L2690,405 L2690,100 Z';
  var NEXT = 'M2752,100 L2752,405 L3400,405 L3400,100 Z';
  var BODY = path(CAB) + path(NEXT);

  /* A dark disc wheel with a bright running rim. */
  function wheel(x) {
    var s = circle(x, 46, 46, '#15171a') + circle(x, 46, 41, 'none', 'stroke="#aab2ba" stroke-width="5"') +
      circle(x, 46, 36, '#2a2f35') + circle(x, 46, 27, 'none', 'stroke="#464d55" stroke-width="6"');
    for (var a = 0; a < 6; a++) s += circle(x + Math.round(Math.cos(a * 1.047) * 19), 46 + Math.round(Math.sin(a * 1.047) * 19), 3, '#6f7780');
    return s + circle(x, 46, 13, '#15171a');
  }
  /* A coil spring, seen from the side. */
  function coil(x, low, high, w) {
    var s = rect(x - w / 2 + 3, x + w / 2 - 3, low, high, '#15171a');
    for (var h = low; h < high - 3; h += 8) s += line('M' + (x - w / 2) + ',' + h + ' L' + (x + w / 2) + ',' + (h + 4), '#8b939c', 4);
    return s + rect(x - w / 2 - 3, x + w / 2 + 3, high - 2, high + 4, '#4d565f', 2) + rect(x - w / 2 - 3, x + w / 2 + 3, low - 4, low + 2, '#4d565f', 2);
  }
  function bogie(c) {
    var s = wheel(c - 125) + wheel(c + 125);
    /* Side frame: high over the axles, dropping low in the middle. */
    s += shape('M' + (c - 185) + ',62 L' + (c - 178) + ',80 L' + (c - 82) + ',80 L' + (c - 55) + ',62 L' + (c + 55) + ',62 L' + (c + 82) + ',80 L' + (c + 178) + ',80 L' + (c + 185) + ',62 L' + (c + 100) + ',58 L' + (c + 62) + ',24 L' + (c - 62) + ',24 L' + (c - 100) + ',58 Z', '#2c3239', 'stroke="#59636d" stroke-width="3" stroke-linejoin="round"');
    s += rect(c - 56, c + 56, 28, 40, '#15171a', 4);
    [-1, 1].forEach(function (side) {
      var axle = c + side * 125;
      /* Axle box, its springs and a vertical damper. */
      s += rect(axle - 24, axle + 24, 30, 64, '#383f47', 7, 'stroke="#59636d" stroke-width="3"');
      s += circle(axle, 46, 12, '#8b939c') + circle(axle, 46, 5, '#2c3239');
      s += coil(axle - side * 40, 50, 76, 22);
      s += line('M' + (axle + side * 34) + ',40 L' + (axle + side * 46) + ',82', '#aab2ba', 7);
      s += rect(axle - 30, axle + 30, 80, 88, '#4d565f', 3);
    });
    s += coil(c - 26, 66, 98, 36) + coil(c + 26, 66, 98, 36);
    s += rect(c - 62, c + 62, 98, 108, '#383f47', 3);
    s += line('M' + (c + 46) + ',92 L' + (c + 196) + ',86', '#aab2ba', 8) + line('M' + (c + 130) + ',89 L' + (c + 194) + ',86', '#565e67', 14);
    return s;
  }
  /* The smooth fairing that hides the equipment between the bogies. */
  function skirt(from, to) {
    var s = shape('M' + from + ',102 L' + to + ',102 L' + (to - 85) + ',34 L' + (from + 85) + ',34 Z', 'url(#silver)');
    s += line('M' + (from + 85) + ',34 L' + (to - 85) + ',34', '#7d868f', 5);
    for (var x = from + 180; x < to - 150; x += 215) s += line('M' + x + ',96 L' + x + ',38', '#9aa3ad', 3);
    return s;
  }

  function entryDoor(x) {
    var s = rect(x - 8, x + 98, 108, 334, '#7d868f', 14);
    s += rect(x, x + 90, 112, 326, 'url(#paintwork)', 10);
    s += rect(x + 17, x + 73, 212, 304, '#121920', 16, 'stroke="#5d666f" stroke-width="5"');
    s += shape('M' + (x + 24) + ',220 L' + (x + 44) + ',296 L' + (x + 58) + ',296 L' + (x + 38) + ',220 Z', '#fff', 'opacity=".12"');
    s += circle(x + 74, 186, 6, '#3fbf6a') + line('M' + (x - 20) + ',135 L' + (x - 20) + ',255', '#5d666f', 6);
    s += rect(x + 2, x + 88, 62, 74, '#3d444c', 3) + rect(x + 10, x + 80, 40, 50, '#3d444c', 3);
    return s;
  }
  function windows(x, count) {
    var W = 160, PITCH = 181, end = x + (count - 1) * PITCH + W;
    var s = rect(x - 18, end + 18, 202, 320, '#171d24', 24);
    for (var i = 0; i < count; i++) {
      var a = x + i * PITCH;
      s += rect(a, a + W, 213, 309, 'url(#glass)', 14, 'stroke="#59636d" stroke-width="3"');
      /* Seat backs seen through the glass. */
      s += rect(a + 24, a + 58, 214, 262, '#0a0e13', 13) + rect(a + 100, a + 134, 214, 262, '#0a0e13', 13);
      s += shape('M' + (a + 30) + ',216 L' + (a + 78) + ',307 L' + (a + 106) + ',307 L' + (a + 58) + ',216 Z', '#fff', 'opacity=".09"');
    }
    return s;
  }
  function livery(from, to) {
    var w = to - from;
    return rect(from, from + w, 372, 410, '#2b323a') + rect(from, to, 368, 372, '#9aa3ad');
  }

  function trainSvg() {
    var s = '<defs>' +
      '<linearGradient id="paintwork" gradientUnits="userSpaceOnUse" x1="0" y1="' + Y(405) + '" x2="0" y2="' + Y(100) + '"><stop offset="0" stop-color="#fdfefe"/><stop offset=".55" stop-color="#eef1f4"/><stop offset="1" stop-color="#b9c1c9"/></linearGradient>' +
      '<linearGradient id="silver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f4f6"/><stop offset=".6" stop-color="#d3d9de"/><stop offset="1" stop-color="#9fa8b1"/></linearGradient>' +
      '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#546779"/><stop offset=".45" stop-color="#1b242e"/><stop offset="1" stop-color="#0d1218"/></linearGradient>' +
      '<clipPath id="bodyclip"><path d="' + BODY + '"/></clipPath></defs>';

    /* Underframe first, so the bodyside overlaps it. */
    /* The plow: slate like the underframe, with a thin edge of the stripe's orange. */
    s += shape('M128,100 L268,100 L282,62 L246,22 L112,22 L140,62 Z', '#3d444c') + line('M122,38 L260,38', '#262c33', 6) + line('M138,56 L270,56', '#262c33', 6);
    s += line('M118,25 L244,25', '#ff4d00', 6);
    s += rect(52, 68, 86, 132, '#1f2328', 6) + rect(66, 126, 101, 117, '#4d565f', 4);
    s += rect(270, 2660, 84, 104, '#2c3239');
    s += skirt(690, 2165);
    /* A hatch, a vent and the small print on the fairing. */
    s += rect(960, 1075, 46, 82, '#c3cad1', 6, 'stroke="#7d868f" stroke-width="3"');
    for (var vx = 1780; vx < 1900; vx += 15) s += rect(vx, vx + 7, 48, 80, '#59636d', 3);
    s += rect(974, 992, 54, 72, '#ff4d00', 2) + rect(1004, 1060, 66, 72, '#59636d') + rect(1004, 1044, 54, 60, '#59636d');
    s += bogie(500) + bogie(2350) + bogie(3110);

    /* Gangway, then the two bodies. */
    s += rect(2690, 2752, 118, 390, '#2b3036', 4);
    for (var gx = 2698; gx < 2750; gx += 12) s += rect(gx, gx + 5, 122, 386, '#14171b');
    s += '<path d="' + BODY + '" fill="url(#paintwork)"/>';

    s += '<g clip-path="url(#bodyclip)">';
    s += livery(440, 2690) + livery(2752, 3400);
    s += rect(0, 3400, 100, 122, '#4d565f');
    s += rect(0, 3400, 132, 141, '#262c33');
    /* The stripe sweeps up towards the cab. */
    s += shape('M3400,152 L620,152 C460,152 330,178 120,214 L120,240 C330,204 460,178 620,178 L3400,178 Z', '#ff4d00');
    /* Black cab mask and windscreen. */
    s += shape('M100,228 C170,305 232,366 332,389 C380,399 420,402 470,402 L428,345 C360,312 310,236 270,214 C210,204 150,214 100,228 Z', '#161a20');
    s += '</g>';
    s += shape('M148,244 C188,308 236,354 314,373 L352,350 C304,322 254,272 232,232 Z', 'url(#glass)');
    s += shape('M178,262 C208,308 240,340 276,358 L294,352 C258,326 226,292 200,254 Z', '#fff', 'opacity=".14"');
    s += line('M236,246 L206,326', '#05070a', 5);

    /* Head and tail lamps. */
    s += rect(112, 150, 176, 196, '#161a20', 9) + circle(123, 186, 7, '#fffbe0') + circle(139, 186, 7, '#fffbe0') +
      circle(128, 186, 22, '#fff6b0', 'opacity=".35"') + rect(122, 144, 160, 169, '#c4302b', 4);

    /* Cab side window and cab door. */
    s += shape('M316,250 L392,250 L408,338 L372,340 C346,322 326,290 316,250 Z', 'url(#glass)', 'stroke="#161a20" stroke-width="8"');
    s += rect(432, 508, 112, 338, 'none', 10, 'stroke="#7d868f" stroke-width="5"');
    s += rect(446, 494, 242, 318, 'url(#glass)', 10) + circle(495, 196, 5, '#3d444c');
    s += line('M420,135 L420,265', '#5d666f', 6) + line('M520,135 L520,265', '#5d666f', 6);
    s += rect(436, 504, 66, 78, '#3d444c', 3) + rect(444, 496, 44, 54, '#3d444c', 3);

    /* Saloon: doors at both ends, a continuous band of windows between. */
    s += entryDoor(600) + windows(775, 8) + entryDoor(2290);
    s += rect(2470, 2580, 236, 302, '#cfd6dc', 14, 'stroke="#59636d" stroke-width="5"');
    s += entryDoor(2805) + windows(2975, 3);
    s += '<text x="722" y="' + Y(245) + '" font-size="40" font-weight="600" fill="#262c33" class="train-type">2</text>';

    /* Destination display on the white strip above the first windows, flush with their left edge. */
    s += '<g class="train-sign">' + rect(757, 999, 332, 356, '#0b0d10', 5) +
      '<text x="878" y="' + Y(337) + '" text-anchor="middle" font-size="20" font-weight="600" letter-spacing="1" fill="#ffb000" class="train-type">EC 101 → WIEN HBF</text></g>';

    /* Roof gear. */
    [[700, 990], [1100, 1330], [1910, 2230], [2420, 2620], [2900, 3150]].forEach(function (b) {
      s += rect(b[0], b[1], 405, 430, '#59636d', 10) + rect(b[0] + 14, b[1] - 14, 420, 424, '#3d444c');
    });
    return s;
  }

  function trackSvg() {
    var s = rect(0, 3400, -30, -12, '#8d887c');
    for (var x = 10; x < 3400; x += 62) s += rect(x, x + 30, -24, -12, '#4b463d', 2);
    var seed = 3;
    for (var i = 0; i < 520; i++) {
      seed = (seed * 16807) % 2147483647;
      var px = seed % 3400;
      seed = (seed * 16807) % 2147483647;
      s += circle(px, -18 - seed % 12, 4 + seed % 3, seed % 2 ? '#6f6a5f' : '#b3ada0');
    }
    return s + rect(0, 3400, -12, 0, '#767d85') + rect(0, 3400, -3, 0, '#e3e7ea');
  }

  /* A small flag held out of the driver's window: the pole, the cloth (drawn by drawFlag, below),
     then the hand round the pole. It has a layer of its own, so waving it never redraws the train. */
  function flagSvg() {
    return line('M368,276 L320,446', '#3d444c', 7) + circle(320, 449, 7, '#ffd400') +
      '<g class="flag" stroke-linejoin="round"><path class="flag-red" fill="#c8102e"/><path class="flag-white" fill="#fff"/><path class="flag-edge" fill="none" stroke="#161a20" stroke-width="2.5"/></g>' +
      rect(357, 379, 280, 300, '#d9a577', 8, 'stroke="#161a20" stroke-width="2.5"');
  }

  function svg(inner) {
    return '<svg viewBox="' + [VIEW.x, VIEW.y, VIEW.w, VIEW.h].join(' ') + '" preserveAspectRatio="xMinYMax slice" aria-hidden="true">' + inner + '</svg>';
  }
  track.innerHTML = svg(trackSvg());
  train.insertAdjacentHTML('afterbegin', svg(trainSvg()));
  train.insertAdjacentHTML('beforeend', svg(flagSvg()).replace('<svg ', '<svg class="flag-layer" '));

  /* The flag, red over white over red for Austria. With wind (1) it streams back and ripples;
     with none (0) it hangs still. */
  var flag = { red: train.querySelector('.flag-red'), white: train.querySelector('.flag-white'), edge: train.querySelector('.flag-edge') };
  function drawFlag(wind, phase) {
    /* A point on the cloth: u runs from the pole to the free end, v from the top to the bottom. */
    function at(u, v) {
      var x = 321 + 17 * v + u * 112 * (0.66 + 0.34 * wind);
      var h = 444 - 60 * v - u * u * 52 * (1 - wind) + u * 12 * wind * Math.sin(u * 7 - phase);
      return x.toFixed(1) + ',' + Y(h).toFixed(1);
    }
    function band(v0, v1) {
      var i, d = 'M' + at(0, v0);
      for (i = 1; i <= 10; i++) d += ' L' + at(i / 10, v0);
      for (i = 10; i >= 0; i--) d += ' L' + at(i / 10, v1);
      return d + ' Z';
    }
    flag.red.setAttribute('d', band(0, 1));
    flag.white.setAttribute('d', band(1 / 3, 2 / 3));
    flag.edge.setAttribute('d', band(0, 1));
  }
  drawFlag(0, 0);

  /* Blow for as long as the train takes to arrive, easing off as it brakes, then die away. */
  var blowing = 0;
  function gust(ms) {
    var began = null, last = null, phase = 0;
    cancelAnimationFrame(blowing);
    drawFlag(1, 0);
    blowing = requestAnimationFrame(function frame(now) {
      if (began === null) began = last = now;
      var t = now - began, wind = t < ms * 0.6 ? 1 : t < ms ? 1 - 0.5 * (t - ms * 0.6) / (ms * 0.4) : 0.5 * Math.exp(-(t - ms) / 700);
      phase += (now - last) / 1000 * 6.2832 * (0.6 + 2.2 * wind);
      last = now;
      if (t > ms + 3200) { drawFlag(0, 0); return; }
      drawFlag(wind, phase);
      blowing = requestAnimationFrame(frame);
    });
  }

  /* A run of wet paint from y0 down to y1: flared where it leaves the paint, thin in the middle,
     ending in a bead. Shared by the spray can and the drips. */
  window.paintRun = function (g, x, y0, y1, w, colour, bead) {
    var r = bead || w * 0.95, len = Math.max(y1 - y0, r * 2.4), end = y0 + len;
    g.fillStyle = colour;
    g.beginPath();
    g.moveTo(x - w * 1.6, y0);
    g.quadraticCurveTo(x - w * 0.45, y0 + w * 0.8, x - w * 0.4, y0 + len * 0.45);
    g.quadraticCurveTo(x - w * 0.34, end - r * 1.7, x - r, end);
    g.arc(x, end, r, Math.PI, 0, true);
    g.quadraticCurveTo(x + w * 0.34, end - r * 1.7, x + w * 0.4, y0 + len * 0.45);
    g.quadraticCurveTo(x + w * 0.45, y0 + w * 0.8, x + w * 1.6, y0);
    g.closePath();
    g.fill();
    /* The shine that makes it look wet. */
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = Math.max(0.6, r * 0.22);
    g.lineCap = 'round';
    g.beginPath();
    g.arc(x, end, r * 0.55, Math.PI * 0.75, Math.PI * 1.15);
    g.stroke();
  };

  /* For the spray can: where the bodywork is, and how centimetres map onto the box. */
  window.TRAIN = {
    gust: gust,
    body: BODY,
    map: function (w, h) {
      var k = Math.max(w / VIEW.w, h / VIEW.h), top = h - VIEW.h * k;
      return { k: k, x: 0, y: top - VIEW.y * k, px: function (x, height) { return [x * k, top + (Y(height) - VIEW.y) * k]; } };
    }
  };
})();
