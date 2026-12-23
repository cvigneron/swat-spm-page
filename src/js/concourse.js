/* The station between the page's sections: escalators, a bakery and a food stall with their customers,
   and, between those, pieces of Wien Hauptbahnhof itself (the departure hall, the folded roof seen
   from above and the lit entrance). Every scene is drawn to the width it gets, and redrawn when that
   changes. The people come from crowd.js. */
(function () {
  'use strict';
  var C = window.CROWD;
  if (!C) return;
  var n = C.n, rect = C.rect, poly = C.poly, line = C.line, path = C.path, circle = C.circle, words = C.words, L = C.LOOKS;
  var STENCIL = 'style="font-family:var(--stencil)" ', MIDDLE = 'text-anchor="middle" ';

  function art(el, w, h, inner) {
    el.insertAdjacentHTML('beforeend', '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" focusable="false">' + inner + '</svg>');
  }
  /* A small picture of its own that moves as one piece. */
  function mover(el, x, y, w, h, inner, cls) {
    var d = document.createElement('div');
    d.className = 'mover ' + (cls || '');
    d.style.left = n(x) + 'px';
    d.style.top = n(y) + 'px';
    d.innerHTML = '<svg width="' + n(w) + '" height="' + n(h) + '" viewBox="0 0 ' + n(w) + ' ' + n(h) + '" focusable="false">' + inner + '</svg>';
    el.appendChild(d);
    return d;
  }
  function move(d, frames, seconds, offset) {
    if (!C.still && d.animate) d.animate(frames, { duration: seconds * 1000, delay: -(offset || 0) * seconds * 1000, iterations: Infinity });
  }
  function at(x, y) { return 'translate(' + n(x) + 'px,' + n(y) + 'px)'; }

  /* ---------- Clocks and the board, on the reader's own time ---------- */
  var seconds = 0;
  /* A hand is its own small layer, pointing at twelve until the time is set. */
  function hands(el, cx, cy, cr, colour, thin) {
    [['hour', 0.52, 4], ['minute', 0.72, 3], ['second', 0.82, thin || 0]].forEach(function (h) {
      if (!h[2] || (h[0] === 'second' && C.still)) return;
      var ink = h[0] === 'second' ? '#c8102e' : colour;
      mover(el, cx - cr, cy - cr, cr * 2, cr * 2, line(cr, cr + cr * 0.12, cr, cr * (1 - h[1]), ink, h[2]) + circle(cr, cr, h[2], ink), 'hand ' + h[0]);
    });
  }
  function clockText(date) { return date.getHours() + ':' + ('0' + date.getMinutes()).slice(-2); }
  function tick() {
    var now = new Date();
    if (C.playing()) seconds = now.getSeconds();
    var turn = { hour: (now.getHours() % 12 + now.getMinutes() / 60) * 30, minute: (now.getMinutes() + seconds / 60) * 6, second: seconds * 6 };
    Array.prototype.forEach.call(document.querySelectorAll('.interlude .hand'), function (d) {
      var part = d.classList.contains('hour') ? 'hour' : d.classList.contains('minute') ? 'minute' : 'second';
      d.style.transform = 'rotate(' + n(turn[part]) + 'deg)';
    });
    /* The example departures always sit a little way ahead of the clock. */
    Array.prototype.forEach.call(document.querySelectorAll('.interlude .dep'), function (t) {
      var text = clockText(new Date(now.getTime() + t.getAttribute('data-ahead') * 60000));
      if (t.textContent !== text) t.textContent = text;
    });
  }

  /* ---------- Pieces of the building ---------- */
  function wall(w, h) {
    var s = rect(0, 0, w, h, '#d5d8d9');
    for (var x = 0; x < w; x += 92) s += line(x, 0, x, h, '#c3c8ca', 2);
    for (var y = 62; y < h; y += 62) s += line(0, y, w, y, '#c3c8ca', 1.5);
    return s;
  }
  /* The folded ceiling, as over the platforms. */
  function ceiling(w, depth) {
    var span = Math.max(210, Math.min(360, w / 3.4)), s = '', edge = [];
    for (var i = -1; i * span < w + span; i++) {
      var a = i * span, mid = a + span * 0.55, b = a + span;
      s += poly([[a, 0], [b, 0], [mid, depth * 1.25]], '#b6bbc0') + poly([[a, 0], [mid, depth * 1.25], [a, depth * 0.62]], '#9da3aa') +
        poly([[b, 0], [b, depth * 0.62], [mid, depth * 1.25]], '#a9aeb4');
      s += rect(a + span * 0.3, depth * 0.34, 14, 4, '#f7f5ea', 'rx="2"') + rect(a + span * 0.7, depth * 0.42, 14, 4, '#f7f5ea', 'rx="2"');
      edge.push([a, depth * 0.62], [mid, depth * 1.25]);
    }
    return s + path('M' + edge.map(function (p) { return n(p[0]) + ' ' + n(p[1]); }).join('L'), '#f1f0ea', 6);
  }
  /* Dark stone floor with the ribbed strip that guides a white cane. */
  function floor(w, h, y) {
    var s = rect(0, y, w, h - y, '#8f8b83') + rect(0, y, w, 3, '#6f6b64');
    for (var x = 20; x < w; x += 74) s += line(x, y + 4, x - 16, h, '#7f7b73', 1.5);
    var t = y + (h - y) * 0.55;
    s += rect(0, t, w, 9, '#c9c5ba');
    for (var k = 3; k < 9; k += 3) s += line(0, t + k, w, t + k, '#a39f94', 1.2);
    return s;
  }
  function pillar(x, top, bottom, wide) {
    var foot = wide * 0.55, lean = wide * 0.42;
    return poly([[x, top], [x + wide, top], [x + lean + foot, bottom], [x + lean, bottom]], '#e7e4dc') +
      poly([[x + wide * 0.64, top], [x + wide, top], [x + lean + foot, bottom], [x + lean + foot * 0.62, bottom]], '#cbc7bd');
  }
  function blue(x, y, w, title, sub, from) {
    var h = w * 0.23;
    return line(x + 12, from, x + 12, y, '#4a5159', 2) + line(x + w - 12, from, x + w - 12, y, '#4a5159', 2) + rect(x, y, w, h, '#2233b4', 'rx="2"') +
      words(x + w / 2, y + h * 0.48, w * 0.098, title, '#fff', MIDDLE) + words(x + w / 2, y + h * 0.82, w * 0.066, sub, '#c9d0ff', MIDDLE);
  }
  function steam(el, x, y, count) {
    for (var i = 0; i < count; i++) {
      var d = mover(el, x + (i % 2) * 8 - 8, y - 16, 16, 16, circle(8, 8, 6, '#fff'), 'steam');
      d.style.animationDelay = n(-i * 3 / count) + 's';
    }
  }
  /* People passing in front of everything else. */
  function passers(el, list, floorY, tall, small) {
    list.slice(0, small ? 2 : list.length).forEach(function (o) {
      C.walker(el, { look: L[o[0]], dir: o[1], phase: o[2], pace: o[3], floor: floorY, tall: tall });
    });
  }

  /* ---------- Escalators ---------- */
  /* Someone's whole trip: on from one side of the screen, over to the escalator, carried up or
     down it standing still, then on foot again until they leave the other side. */
  function journey(el, look, tall, stops, phase) {
    var pace = 0.55, r = C.traveller(el, { look: look, tall: tall, pace: pace });
    var spot = function (p) { return at(p[0] - r.w / 2, p[1] - r.k * 186); };
    var legs = [0, 1, 2].map(function (i) {
      var far = Math.hypot(stops[i + 1][0] - stops[i][0], stops[i + 1][1] - stops[i][1]);
      return far / (tall * (i === 1 ? 0.32 : pace));
    });
    var seconds = legs[0] + legs[1] + legs[2], on = legs[0] / seconds, off = (legs[0] + legs[1]) / seconds;
    if (C.still || !r.el.animate) {
      var mid = [(stops[1][0] + stops[2][0]) / 2, (stops[1][1] + stops[2][1]) / 2];
      r.el.style.transform = spot([mid[0] + (phase - 0.5) * (stops[2][0] - stops[1][0]), mid[1] + (phase - 0.5) * (stops[2][1] - stops[1][1])]);
      r.walking.style.opacity = 0;
      r.standing.style.opacity = 1;
      return;
    }
    move(r.el, [{ transform: spot(stops[0]), offset: 0 }, { transform: spot(stops[1]), offset: on },
      { transform: spot(stops[2]), offset: off }, { transform: spot(stops[3]), offset: 1 }], seconds, phase);
    function turns(walking) {
      var a = walking ? 1 : 0, b = 1 - a;
      return [{ opacity: a, offset: 0 }, { opacity: a, offset: on }, { opacity: b, offset: on },
        { opacity: b, offset: off }, { opacity: a, offset: off }, { opacity: a, offset: 1 }];
    }
    move(r.walking, turns(true), seconds, phase);
    move(r.standing, turns(false), seconds, phase);
  }

  function escalators(el, w, h) {
    var small = w < 700, low = h - 30, up = Math.round(h * 0.47), rise = low - up, run = rise * 1.73;
    var tall = h * 0.25, rail = tall * 0.56, i;
    var reach = small ? Math.min(run, w * 0.34) : run;
    var first = small ? w * 0.03 : Math.max(w * 0.14, w * 0.36 - reach);
    var second = small ? w * 0.63 : Math.min(w * 0.86 - reach, w * 0.64);
    /* [bottom x, top x] of the one going up and the one coming down. */
    var pair = [[first, first + reach], [second + reach, second]];
    var s = wall(w, h);
    s += pillar(w * (small ? 0.46 : 0.06), 20, low, small ? 24 : 46) + pillar(w * 0.9, 20, low, small ? 24 : 46) + ceiling(w, small ? 26 : 38);
    if (!small) s += blue(w / 2 - 86, up - tall - 52, 172, 'Gleise 1–12', 'Platforms ↑', 40);
    art(el, w, h, s);
    passers(el, [[1, 1, 0.1, 0.55], [6, -1, 0.55, 0.62], [3, 1, 0.7, 0.5]], up, tall, small);

    /* The upper floor's glass rail. Behind each escalator it goes under the riders; everywhere else
       it is drawn after them, so people walking upstairs are behind the glass. */
    function glass(from, to) {
      if (to <= from) return '';
      var g = rect(from, up - rail, to - from, rail, '#3f9c86', 'opacity=".24"');
      for (var x = 10; x < w; x += 46) if (x >= from && x <= to) g += line(x, up - rail, x, up, '#2f6f63', 1.5);
      return g + rect(from, up - rail - 1.5, to - from, 3, '#38424a');
    }
    var spans = [[first, first + reach], [second, second + reach]];
    s = glass(spans[0][0], spans[0][1]) + glass(spans[1][0], spans[1][1]);
    s += rect(0, up, w, 10, '#ded9cc') + rect(0, up + 10, w, 6, '#5c6269') + floor(w, h, low);
    pair.forEach(function (e) {
      var a = e[0], b = e[1], d = b > a ? 1 : -1;
      s += poly([[a - 26 * d, low], [a, low - 4], [b, up - 4], [b + 26 * d, up - 4], [b + 26 * d, up + 18], [b + 4 * d, up + 30], [a + 44 * d, low]], '#99a0a7', 'stroke="#4a5159" stroke-width="2"');
    });
    art(el, w, h, s);

    /* Both escalators carry people left to right: up the first, down the second. */
    var edge = tall * 0.6;
    [0, 1].forEach(function (side) {
      var a = pair[side][0], b = pair[side][1];
      var stops = side === 0
        ? [[-edge, low + 1], [a, low - 2], [b, up - 2], [w + edge, up + 1]]
        : [[-edge, up + 1], [b, up - 2], [a, low - 2], [w + edge, low + 1]];
      var count = small ? 2 : 3;
      for (var k = 0; k < count; k++) journey(el, L[[0, 5, 2, 9, 7, 8][side * 3 + k]], tall, stops, k / count + side / 7);
    });

    var front = glass(0, spans[0][0]) + glass(spans[0][1], spans[1][0]) + glass(spans[1][1], w);
    pair.forEach(function (e) {
      var a = e[0], b = e[1], d = b > a ? 1 : -1;
      front += poly([[a, low - 6], [b, up - 6], [b, up - rail], [a, low - rail]], '#3f9c86', 'opacity=".26"');
      front += line(a, low - 2, b, up - 2, '#c9ced3', 8) + line(a, low + 3, b, up + 3, '#4a5159', 3);
      front += path('M' + n(a - 20 * d) + ' ' + n(low - rail * 0.45) + 'Q' + n(a - 18 * d) + ' ' + n(low - rail) + ' ' + n(a) + ' ' + n(low - rail) +
        'L' + n(b) + ' ' + n(up - rail) + 'L' + n(b + 24 * d) + ' ' + n(up - rail), '#1c2128', 7);
      front += rect(a - 9, low - rail * 0.45, 18, rail * 0.45, '#7d848c', 'rx="3"');
    });
    art(el, w, h, front);
    passers(el, [[4, -1, 0.2, 0.6], [7, 1, 0.62, 0.7]], h - 6, tall * 1.08, small);
    C.walker(el, { family: 0, dir: 1, phase: 0.4, pace: 0.42, floor: h - 4, tall: tall * 1.14 });
  }

  /* ---------- The bakery and the coffee cart ---------- */
  function loaf(x, y, r) {
    return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(r) + '" ry="' + n(r * 0.55) + '" fill="#b9772f"/>' +
      path('M' + n(x - r * 0.45) + ' ' + n(y - r * 0.2) + 'l' + n(r * 0.2) + ' ' + n(r * 0.3) + 'M' + n(x) + ' ' + n(y - r * 0.3) + 'l' + n(r * 0.2) + ' ' + n(r * 0.3), '#f0cf8f', r * 0.13);
  }
  function pretzel(x, y, r, colour) {
    var k = function (dx, dy) { return n(x + dx * r) + ' ' + n(y + dy * r); };
    return path('M' + k(0.45, 0.6) + 'C' + k(-0.2, 0.1) + ' ' + k(-1.25, 0.2) + ' ' + k(-1, -0.4) + 'C' + k(-0.75, -1) + ' ' + k(-0.05, -0.7) + ' ' + k(0, -0.15) +
      'C' + k(0.05, -0.7) + ' ' + k(0.75, -1) + ' ' + k(1, -0.4) + 'C' + k(1.25, 0.2) + ' ' + k(0.2, 0.1) + ' ' + k(-0.45, 0.6), colour || '#9a5b22', r * 0.3);
  }
  function awning(x, y, w, tall, colour) {
    var s = '', count = Math.max(4, Math.round(w / (tall * 1.1))), sw = w / count;
    for (var i = 0; i < count; i++) {
      var fill = i % 2 ? '#f4f1e8' : colour;
      s += rect(x + i * sw, y, sw + 0.5, tall, fill) + circle(x + i * sw + sw / 2, y + tall, sw / 2, fill);
    }
    return s;
  }

  function bakery(el, w, h) {
    var small = w < 700, yf = h - 28, tall = h * 0.4, i;
    var sw = small ? w * 0.56 : Math.min(400, w * 0.34), sx = small ? 8 : w * 0.12, top = yf - tall * 1.66, counter = yf - tall * 0.56;
    var s = wall(w, h) + ceiling(w, small ? 20 : 32) + floor(w, h, yf - 3);
    if (!small) s += pillar(w * 0.52, 16, yf - 3, 40) + blue(w * 0.82, h * 0.28, 148, 'Ausgang', 'Exit  →', 24);
    s += rect(sx, top, sw, yf - top, '#22262c', 'rx="4"') + rect(sx + 8, top + tall * 0.34, sw - 16, yf - top - tall * 0.34, '#f3dcae');
    s += words(sx + sw / 2, top + tall * 0.25, tall * 0.23, 'BÄCKEREI', '#f4f1e8', STENCIL + MIDDLE + 'letter-spacing="2"');
    [0.66, 0.86].forEach(function (level) {
      var y = top + tall * level;
      s += rect(sx + 14, y, sw - 28, 4, '#7a4b2a');
      for (i = sx + 30; i < sx + sw - 24; i += 27) s += loaf(i, y - 6, 11);
    });
    s += awning(sx - 6, top + tall * 0.34, sw + 12, tall * 0.11, '#c8102e');
    art(el, w, h, s);

    var baker = C.stand(el, { look: { coat: '#f4f1e8', legs: '#2f343b', skin: '#d9a577', hair: '#3a2a1c', hat: 'chef' }, x: sx + sw * 0.5, floor: yf - tall * 0.08, tall: tall, pose: 'reach' });

    s = rect(sx, counter, sw, yf - counter, '#7a4b2a');
    for (i = sx + 12; i < sx + sw; i += 14) s += line(i, counter + 8, i, yf - 6, '#693f22', 3);
    s += rect(sx - 5, counter - 4, sw + 10, 8, '#e7e4dc', 'rx="2"');
    var glass = sw * 0.4;
    s += rect(sx + 8, counter - tall * 0.24, glass, tall * 0.22, '#cfe6ea', 'opacity=".75" stroke="#38424a" stroke-width="2"');
    for (i = 0; i < 3; i++) {
      var gx = sx + 8 + glass * (i + 0.5) / 3;
      s += i === 1 ? pretzel(gx, counter - tall * 0.11, tall * 0.075) : loaf(gx, counter - tall * 0.08, glass / 8);
    }
    s += words(sx + sw / 2, counter + (yf - counter) * 0.56, tall * 0.11, 'Brot · Gebäck · Kaffee', '#f4f1e8', MIDDLE);
    art(el, w, h, s);

    /* Buying: the paper bag crosses the counter. */
    var buyerX = sx + sw * 0.5 + tall * (small ? 0.5 : 0.62);
    var buyer = C.stand(el, { look: L[5], x: buyerX, floor: yf + 4, tall: tall, pose: 'reach', flip: true, idle: false });
    var handY = yf - tall * 0.62, from = sx + sw * 0.5 + 36 * baker.k, to = buyerX - 36 * buyer.k;
    var bag = mover(el, 0, 0, tall * 0.16, tall * 0.2, rect(0, tall * 0.04, tall * 0.16, tall * 0.16, '#d8b47e', 'rx="2"') + loaf(tall * 0.08, tall * 0.04, tall * 0.07), '');
    var here = at(from - tall * 0.08, handY - tall * 0.14), there = at(to - tall * 0.08, handY - tall * 0.1);
    bag.style.transform = there;
    move(bag, [{ transform: here, opacity: 1, offset: 0 }, { transform: here, opacity: 1, offset: 0.25 }, { transform: there, opacity: 1, offset: 0.45 },
      { transform: there, opacity: 1, offset: 0.9 }, { transform: there, opacity: 0, offset: 0.95 }, { transform: here, opacity: 0, offset: 1 }], 6);

    /* The queue. */
    (small ? [[1, 0.42]] : [[1, 0.5], [8, 0.95]]).forEach(function (q) {
      C.stand(el, { look: L[q[0]], x: sx + sw + tall * (q[1] - 0.2), floor: yf + 4, tall: tall, flip: true });
    });

    /* The coffee cart. */
    var cx = small ? w - 44 : w * 0.68, cw = small ? 70 : 124, ct = yf - tall * 0.58;
    if (!small) {
      C.stand(el, { look: { coat: '#2b323a', legs: '#2f343b', skin: '#b57c55', hair: '#1c1712', apron: '#2b6c77' }, x: cx + cw * 0.12, floor: yf - 4, tall: tall, flip: true });
    }
    s = line(cx + cw * 0.34, ct, cx + cw * 0.34, yf - tall * 1.34, '#38424a', 4);
    s += path('M' + n(cx - cw * 0.3) + ' ' + n(yf - tall * 1.28) + 'Q' + n(cx + cw * 0.34) + ' ' + n(yf - tall * 1.75) + ' ' + n(cx + cw * 0.98) + ' ' + n(yf - tall * 1.28) + 'Z', '#2b6c77', 3, 'style="fill:#2b6c77"');
    s += rect(cx - cw / 2, ct, cw, yf - ct - 9, '#2b6c77', 'rx="5"') + rect(cx - cw / 2 - 4, ct - 4, cw + 8, 7, '#e7e4dc', 'rx="2"');
    s += words(cx, ct + (yf - ct) * 0.46, small ? 13 : 20, 'KAFFEE', '#f4f1e8', STENCIL + MIDDLE);
    s += circle(cx - cw * 0.3, yf - 7, 8, '#22262c') + circle(cx + cw * 0.3, yf - 7, 8, '#22262c');
    s += rect(cx - cw * 0.34, ct - tall * 0.24, cw * 0.3, tall * 0.21, '#aeb4ba', 'rx="3"') + rect(cx - cw * 0.28, ct - tall * 0.13, cw * 0.18, 4, '#38424a');
    for (i = 0; i < 2; i++) s += rect(cx + cw * (0.08 + i * 0.15), ct - 15, 10, 12, '#f4f1e8', 'rx="2"');
    art(el, w, h, s);
    steam(el, cx - cw * 0.18, ct - tall * 0.22, 3);
    if (!small) C.stand(el, { look: L[7], x: cx - cw / 2 - tall * 0.2, floor: yf + 4, tall: tall });

    passers(el, [[9, 1, 0.12, 0.52], [3, -1, 0.66, 0.6], [2, 1, 0.55, 0.45]], h - 4, tall * 1.04, small);
    C.walker(el, { look: L[11], dog: 'dalmatian', dir: -1, phase: 0.42, pace: 0.58, floor: h - 2, tall: tall * 1.06 });
  }

  /* ---------- The sausage stand and the pretzel cart ---------- */
  function food(el, w, h) {
    var small = w < 700, yf = h - 28, tall = h * 0.4, i;
    var kw = small ? w * 0.5 : Math.min(300, w * 0.26), kx = small ? w * 0.04 : w * 0.56, top = yf - tall * 1.55, ledge = yf - tall * 0.6;
    var s = wall(w, h) + ceiling(w, small ? 20 : 32) + floor(w, h, yf - 3);
    if (!small) s += pillar(w * 0.04, 16, yf - 3, 40) + pillar(w * 0.9, 16, yf - 3, 40);
    s += rect(kx, top, kw, yf - top, '#1d6b45', 'rx="8"') + rect(kx + 12, top + tall * 0.42, kw - 24, ledge - top - tall * 0.42, '#f3dcae');
    s += path('M' + n(kx - 14) + ' ' + n(top + tall * 0.1) + 'Q' + n(kx + kw / 2) + ' ' + n(top - tall * 0.28) + ' ' + n(kx + kw + 14) + ' ' + n(top + tall * 0.1) + 'Z', '#14452c', 3, 'style="fill:#14452c"');
    s += rect(kx + kw * 0.14, top + tall * 0.09, kw * 0.72, tall * 0.28, '#f4f1e8', 'rx="4"') + words(kx + kw / 2, top + tall * 0.31, tall * 0.22, 'WÜRSTEL', '#c8102e', STENCIL + MIDDLE);
    /* Sausages hanging in the window. */
    for (i = kx + 26; i < kx + kw * 0.4; i += 13) s += line(i, top + tall * 0.42, i, top + tall * 0.5, '#38424a', 1.5) + path('M' + n(i) + ' ' + n(top + tall * 0.51) + 'q6 ' + n(tall * 0.08) + ' 0 ' + n(tall * 0.17), '#a4461f', 6);
    art(el, w, h, s);
    C.stand(el, { look: { coat: '#f4f1e8', legs: '#2f343b', skin: '#e3b792', hair: '#9a9a96', apron: '#c8102e' }, x: kx + kw * 0.64, floor: yf - tall * 0.1, tall: tall, flip: true });
    s = rect(kx, ledge, kw, yf - ledge, '#1d6b45') + rect(kx - 6, ledge - 4, kw + 12, 8, '#e7e4dc', 'rx="2"');
    s += words(kx + kw / 2, ledge + (yf - ledge) * 0.45, tall * 0.11, 'Käsekrainer · Bratwurst', '#f4f1e8', MIDDLE) +
      words(kx + kw / 2, ledge + (yf - ledge) * 0.76, tall * 0.095, 'mit Senf &amp; Semmel', '#cfe6d8', MIDDLE);
    s += rect(kx + 18, ledge - 12, kw * 0.28, 8, '#38424a', 'rx="2"');
    for (i = 0; i < 4; i++) s += line(kx + 24 + i * kw * 0.06, ledge - 14, kx + 30 + i * kw * 0.06, ledge - 14, '#a4461f', 5);
    art(el, w, h, s);
    steam(el, kx + 18 + kw * 0.14, ledge - 14, 3);
    C.stand(el, { look: L[4], x: kx + kw - tall * 0.05, floor: yf + 4, tall: tall, pose: 'reach', flip: true });
    if (!small) C.stand(el, { look: L[6], x: kx + kw + tall * 0.34, floor: yf + 4, tall: tall, flip: true });

    /* A standing table, the usual place to eat one. */
    if (!small) {
      var tx = kx - tall * 0.95, th = yf - tall * 0.64;
      C.stand(el, { look: L[8], x: tx - tall * 0.34, floor: yf + 2, tall: tall, pose: 'reach' });
      C.stand(el, { look: L[1], x: tx + tall * 0.34, floor: yf + 2, tall: tall, pose: 'reach', flip: true });
      s = rect(tx - 3, th, 6, yf - th, '#59606a') + rect(tx - 16, yf - 3, 32, 5, '#59606a', 'rx="2"') + rect(tx - tall * 0.24, th - 5, tall * 0.48, 7, '#e7e4dc', 'rx="3"');
      s += rect(tx - tall * 0.16, th - 10, tall * 0.12, 5, '#d8b47e', 'rx="2"') + rect(tx + tall * 0.06, th - 17, 8, 12, '#c8102e', 'rx="2"');
      art(el, w, h, s);
    }

    /* The pretzel cart. */
    var bx = small ? w - 42 : w * 0.23, bw = small ? 72 : 150, bt = yf - tall * 0.56;
    if (!small) C.stand(el, { look: { coat: '#c58b2b', legs: '#2f343b', skin: '#d9a577', hair: '#6b4a2a', apron: '#f4f1e8' }, x: bx - bw * 0.22, floor: yf - 4, tall: tall });
    s = line(bx + bw * 0.42, bt, bx + bw * 0.42, yf - tall * 1.3, '#7a4b2a', 5) + line(bx - bw * 0.46, bt, bx - bw * 0.46, yf - tall * 1.3, '#7a4b2a', 5);
    s += awning(bx - bw / 2 - 6, yf - tall * 1.4, bw + 12, tall * 0.11, '#c58b2b');
    s += line(bx - bw * 0.46, yf - tall * 1.25, bx + bw * 0.42, yf - tall * 1.25, '#7a4b2a', 3);
    for (i = 0; i < (small ? 2 : 4); i++) s += pretzel(bx - bw * 0.28 + i * bw * (small ? 0.5 : 0.19), yf - tall * 1.18, tall * 0.075);
    s += rect(bx - bw / 2, bt, bw, yf - bt - 9, '#7a4b2a', 'rx="4"') + rect(bx - bw / 2 - 4, bt - 4, bw + 8, 7, '#e7e4dc', 'rx="2"');
    s += words(bx, bt + (yf - bt) * 0.46, small ? 14 : 22, 'BREZEL', '#f4f1e8', STENCIL + MIDDLE);
    s += circle(bx - bw * 0.3, yf - 8, 9, '#22262c') + circle(bx + bw * 0.3, yf - 8, 9, '#22262c');
    for (i = 0; i < 3; i++) s += pretzel(bx - bw * 0.05 + i * tall * 0.16, bt - 10, tall * 0.07);
    art(el, w, h, s);
    if (!small) C.stand(el, { look: L[2], x: bx + bw / 2 + tall * 0.22, floor: yf + 4, tall: tall, flip: true });

    passers(el, [[0, -1, 0.3, 0.55], [7, 1, 0.8, 0.66], [5, -1, 0.82, 0.5]], h - 4, tall * 1.04, small);
    C.walker(el, { family: 1, dir: 1, phase: 0.46, pace: 0.4, floor: h - 2, tall: tall * 1.06 });
  }

  /* ---------- The departure hall ---------- */
  function hall(el, w, h) {
    var small = w < 700, yf = h - 34, tall = h * 0.31, i;
    var s = wall(w, h), x;
    /* A glass wall onto the city. */
    for (x = 0; x < w; x += 34) {
      var tower = 40 + ((x * 7) % 90);
      s += rect(x, yf - tower, 32, tower, x % 68 ? '#aeb8bf' : '#c2c7c6');
      for (i = yf - tower + 7; i < yf - 6; i += 11) s += line(x + 5, i, x + 27, i, '#8f9ca5', 2.5);
    }
    for (x = 0; x < w; x += 58) s += line(x, 40, x, yf, '#6f7880', 2);
    s += rect(0, 0, w, 40, '#2b3036');
    for (x = 24; x < w; x += 58) s += rect(x, 27, 18, 5, '#fdf6d8', 'rx="2"');
    s += floor(w, h, yf);

    var bw = small ? Math.min(330, w - 20) : Math.min(520, w * 0.44), bx = (w - bw) / 2, by = small ? 44 : 46, row = small ? 16 : 22, size = small ? 10 : 14;
    s += line(bx + 30, 36, bx + 30, by, '#596068', 3) + line(bx + bw - 30, 36, bx + bw - 30, by, '#596068', 3);
    s += rect(bx, by, bw, row * 5 + 10, '#14171c', 'rx="4" stroke="#596068" stroke-width="3"') + rect(bx, by, bw, row + 4, '#2233b4', 'rx="3"');
    s += words(bx + 12, by + row * 0.78, size * 1.05, 'Abfahrt · Departures', '#fff');
    s += words(bx + bw - 12, by + row * 0.76, size * 0.8, bw < size * 27 ? 'Beispiel' : 'Beispiel · example', '#c9d0ff', 'class="board-state" text-anchor="end"');
    /* Example trains, which departures.js swaps for real ones when it can get them. */
    s += '<g class="board-rows" data-x="' + n(bx) + '" data-y="' + by + '" data-w="' + n(bw) + '" data-row="' + row + '" data-size="' + size + '">';
    [[4, 'Salzburg Hbf', '8'], [11, 'Praha hl.n.', '10'], [23, 'Budapest-Keleti', '9'], [36, 'Graz Hbf', '7']].forEach(function (r, k) {
      var y = by + row * (k + 1.85) + 2;
      s += words(bx + 12, y, size, '', '#ffd400', 'class="dep" data-ahead="' + r[0] + '"') + words(bx + size * 6, y, size, r[1], '#f4f1e8') + words(bx + bw - 14, y, size, r[2], '#ffd400', 'text-anchor="end"');
    });
    s += '</g>';

    var clockX = small ? w - 34 : bx - 74, clockY = small ? yf - 32 : by + 46, cr = small ? 18 : 42;
    s += line(clockX, clockY, clockX, small ? yf : 36, '#596068', 4) + circle(clockX, clockY, cr, '#f7f6f0', 'stroke="#22262c" stroke-width="4"');
    for (i = 0; i < 12; i++) {
      var a = i / 12 * 6.2832;
      s += line(clockX + Math.sin(a) * cr * 0.74, clockY - Math.cos(a) * cr * 0.74, clockX + Math.sin(a) * cr * 0.88, clockY - Math.cos(a) * cr * 0.88, '#22262c', i % 3 ? 1.5 : 3);
    }
    /* Ticket machines and the information desk. */
    var mh = tall * (small ? 0.72 : 1.08);
    /* A second machine only where the clock leaves room for it. */
    (small ? [14] : clockX - cr > w * 0.05 + 110 ? [w * 0.05, w * 0.05 + 58] : [w * 0.05]).forEach(function (mx) {
      s += rect(mx, yf - mh, 46, mh, '#b32a2a', 'rx="4"') + rect(mx + 6, yf - mh * 0.88, 34, mh * 0.3, '#9fd3e8', 'rx="2"') +
        rect(mx + 9, yf - mh * 0.48, 28, 5, '#22262c') + words(mx + 23, yf - mh * 0.18, 9.5, 'Tickets', '#fff', MIDDLE);
    });
    if (!small) {
      var dx = w * 0.82;
      s += rect(dx, yf - tall * 0.62, w * 0.12, tall * 0.62, '#7a4b2a', 'rx="3"') + rect(dx - 5, yf - tall * 0.66, w * 0.12 + 10, 7, '#e7e4dc', 'rx="2"');
      s += circle(dx + w * 0.06, yf - tall * 1.55, 19, '#2233b4') + words(dx + w * 0.06, yf - tall * 1.55 + 8, 23, 'i', '#fff', MIDDLE);
    }
    /* A bench. */
    var seat = small ? w * 0.46 : w * 0.67, sw = tall * 1.5;
    s += rect(seat, yf - tall * 0.3, sw, 8, '#7a4b2a', 'rx="3"') + rect(seat + 10, yf - tall * 0.3, 6, tall * 0.3, '#38424a') + rect(seat + sw - 16, yf - tall * 0.3, 6, tall * 0.3, '#38424a');
    /* Someone sitting on it, with a paper. */
    var u = tall / 175, px = seat + sw * 0.4, py = yf - tall * 0.3;
    s += path('M' + n(px) + ' ' + n(py - 3 * u) + 'h' + n(38 * u) + 'v' + n(52 * u), '#2a2f36', 13 * u) +
      line(px, py - 8 * u, px - 4 * u, py - 62 * u, '#4f6b4a', 24 * u) + circle(px - 3 * u, py - 84 * u, 13 * u, '#d9a577') +
      circle(px - 6 * u, py - 90 * u, 11 * u, '#d9d5cc') + rect(px + 14 * u, py - 62 * u, 26 * u, 32 * u, '#f4f1e8', 'stroke="#596068"') +
      path('M' + n(px - 2 * u) + ' ' + n(py - 56 * u) + 'l' + n(18 * u) + ' ' + n(20 * u), '#3c533a', 9 * u);
    art(el, w, h, s);

    hands(el, clockX, clockY, cr, '#22262c', 2);
    passers(el, [[4, 1, 0.14, 0.62], [6, -1, 0.5, 0.56], [1, 1, 0.82, 0.7]], h - 8, tall, small);
    C.walker(el, { look: L[10], dog: 'dachshund', dir: -1, phase: 0.38, pace: 0.42, floor: h - 3, tall: tall * 1.08 });
  }

  /* ---------- Vienna beyond the station ---------- */
  /* Each landmark stands with its feet at `base`, is `tall` high and `s` wide per unit. */
  function filled(d, colour) { return path(d, colour, 1, 'style="fill:' + colour + '"'); }
  function spire(x, foot, half, tip, colour) { return poly([[x - half, foot], [x, tip], [x + half, foot]], colour); }

  function rathaus(x, base, tall, s) {
    var stone = '#b7a184', roof = '#566b64', o = rect(x - 34 * s, base - tall * 0.44, 68 * s, tall * 0.44, stone), i;
    [-31, -18, 18, 31].forEach(function (d) {
      var h = tall * (Math.abs(d) > 20 ? 0.55 : 0.64);
      o += rect(x + (d - 3.5) * s, base - h, 7 * s, h, stone) + spire(x + d * s, base - h, 4.5 * s, base - h - tall * 0.13, roof);
    });
    for (i = -27; i <= 27; i += 9) o += line(x + i * s, base - tall * 0.38, x + i * s, base - tall * 0.22, '#7d6c55', 2.4 * s);
    o += rect(x - 6.5 * s, base - tall * 0.74, 13 * s, tall * 0.74, '#c3ae91') + circle(x, base - tall * 0.63, 3.6 * s, '#f4f1e8') +
      spire(x, base - tall * 0.74, 8 * s, base - tall * 0.96, roof);
    return o + line(x, base - tall * 0.95, x, base - tall, '#3a4048', 1.5) + circle(x, base - tall, 1.8 * s, '#3a4048');
  }

  /* The twin openwork spires of the Votivkirche. */
  function votiv(x, base, tall, s) {
    var stone = '#cdc5b1', edge = '#8b8270';
    var o = rect(x - 13 * s, base - tall * 0.46, 26 * s, tall * 0.46, stone) + spire(x, base - tall * 0.46, 13 * s, base - tall * 0.64, '#66786f') +
      circle(x, base - tall * 0.4, 5.5 * s, '#55636f', 'stroke="' + edge + '" stroke-width="2"');
    [-17, 17].forEach(function (d) {
      var tx = x + d * s;
      o += rect(tx - 5 * s, base - tall * 0.6, 10 * s, tall * 0.6, stone) + spire(tx, base - tall * 0.6, 5.5 * s, base - tall * 0.99, '#b5ac97') +
        line(tx, base - tall * 0.92, tx, base - tall * 0.66, edge, 1.2) + line(tx, base - tall * 0.54, tx, base - tall * 0.42, edge, 2.4 * s) +
        circle(tx, base - tall, 1.6 * s, '#d8b23c');
    });
    return o;
  }

  function karlskirche(x, base, tall, s) {
    var cream = '#f0eadb', green = '#5c9b84', o = '', i;
    o += rect(x - 30 * s, base - tall * 0.42, 60 * s, tall * 0.42, cream) + spire(x, base - tall * 0.42, 17 * s, base - tall * 0.52, '#dad2be') +
      rect(x - 15 * s, base - tall * 0.62, 30 * s, tall * 0.2, cream);
    for (i = -10; i <= 10; i += 6.6) o += line(x + i * s, base - tall * 0.59, x + i * s, base - tall * 0.5, '#8f8974', 2.4 * s);
    o += filled('M' + n(x - 18 * s) + ' ' + n(base - tall * 0.62) + 'C' + n(x - 18 * s) + ' ' + n(base - tall * 0.91) + ' ' + n(x + 18 * s) + ' ' + n(base - tall * 0.91) + ' ' +
      n(x + 18 * s) + ' ' + n(base - tall * 0.62) + 'Z', green);
    o += rect(x - 4 * s, base - tall * 0.91, 8 * s, tall * 0.08, cream) + spire(x, base - tall * 0.91, 5 * s, base - tall, green) + circle(x, base - tall, 1.8 * s, '#d8b23c');
    /* The two carved columns either side. */
    [-39, 39].forEach(function (d) {
      var cx = x + d * s, top = base - tall * 0.8;
      o += rect(cx - 4 * s, top, 8 * s, base - top, cream);
      for (i = top + 8; i < base; i += 8) o += line(cx - 4 * s, i, cx + 4 * s, i - 4, '#aba38d', 1.2);
      o += rect(cx - 6 * s, top - 4, 12 * s, 5, '#cfc7b2') + spire(cx, top - 4, 4 * s, top - 12, green) + circle(cx, top - 13, 1.5 * s, '#d8b23c');
    });
    return o;
  }

  /* St. Stephen's: the steep tiled roof and the tall south tower. */
  function stephansdom(x, base, tall, s) {
    var stone = '#a79d8b', edge = '#6f675a', l = x - 46 * s, r = x + 17 * s, tx = x + 24 * s, o = '', i;
    o += rect(l, base - tall * 0.3, r - l, tall * 0.3, stone) +
      poly([[l, base - tall * 0.3], [l + 14 * s, base - tall * 0.58], [r - 7 * s, base - tall * 0.58], [r + 2 * s, base - tall * 0.3]], '#2e6a50');
    ['#f0c64a', '#f4f1e8', '#20262b'].forEach(function (colour, k) {
      var y = base - tall * (0.35 + k * 0.08), d = '', px, step = 0;
      for (px = l + (6 + k * 3) * s; px <= r - (3 + k * 2) * s; px += 6 * s, step++) d += (step ? 'L' : 'M') + n(px) + ' ' + n(y - (step % 2 ? tall * 0.05 : 0));
      o += path(d, colour, 2.2 * s);
    });
    o += rect(l - 4 * s, base - tall * 0.58, 10 * s, tall * 0.58, stone) + spire(l + s, base - tall * 0.58, 6 * s, base - tall * 0.69, '#5c9b84');
    o += poly([[tx - 11 * s, base], [tx - 8 * s, base - tall * 0.5], [tx + 8 * s, base - tall * 0.5], [tx + 11 * s, base]], stone) +
      spire(tx, base - tall * 0.5, 8 * s, base - tall * 0.98, '#8d8575');
    [-8, 8].forEach(function (d) { o += spire(tx + d * s, base - tall * 0.46, 2.6 * s, base - tall * 0.65, edge); });
    [-4.5, 4.5].forEach(function (d) { o += spire(tx + d * s, base - tall * 0.6, 2 * s, base - tall * 0.74, edge); });
    for (i = 0.56; i < 0.92; i += 0.07) o += line(tx - 8 * s * (0.98 - i) / 0.48, base - tall * i, tx + 8 * s * (0.98 - i) / 0.48, base - tall * i, '#d6cfbf', 1);
    for (i = 0.3; i < 0.46; i += 0.07) o += line(tx, base - tall * i, tx, base - tall * (i + 0.045), edge, 3 * s);
    return o + line(tx, base - tall * 0.98, tx, base - tall, '#d8b23c', 2) + line(tx - 2.5 * s, base - tall * 0.99, tx + 2.5 * s, base - tall * 0.99, '#d8b23c', 1.5);
  }

  /* The Spittelau incinerator as Hundertwasser painted it, golden ball and all. */
  function spittelau(x, base, tall, s) {
    var o = rect(x - 22 * s, base - tall * 0.46, 40 * s, tall * 0.46, '#ece8de'), i, j;
    o += rect(x - 22 * s, base - tall * 0.46, 13 * s, tall * 0.3, '#c8412f') + rect(x + 4 * s, base - tall * 0.34, 14 * s, tall * 0.34, '#e0a82e') +
      rect(x - 9 * s, base - tall * 0.46, 13 * s, tall * 0.14, '#3d6fb0');
    for (i = -18; i <= 12; i += 8) for (j = 0.1; j < 0.42; j += 0.1) o += rect(x + i * s, base - tall * (j + 0.04), 4 * s, tall * 0.045, '#2b3440');
    o += rect(x + 6 * s, base - tall * 0.96, 7 * s, tall * 0.96, '#c3beb2') + circle(x + 9.5 * s, base - tall * 0.72, 10 * s, '#d8b23c') +
      line(x - 0.2 * s, base - tall * 0.72, x + 19.2 * s, base - tall * 0.72, '#3d6fb0', 3 * s);
    return o + rect(x + 4.5 * s, base - tall, 10 * s, tall * 0.045, '#c8412f');
  }

  /* The Danube Tower: a thin shaft, the saucer of its café and the red and white mast. */
  function donauturm(x, base, tall, s) {
    var pale = '#e4e1d8', o = poly([[x - 7 * s, base], [x - 2.6 * s, base - tall * 0.68], [x + 2.6 * s, base - tall * 0.68], [x + 7 * s, base]], pale), i;
    o += rect(x - 13 * s, base - tall * 0.73, 26 * s, tall * 0.055, '#59636d', 'rx="' + n(4 * s) + '"') + rect(x - 10 * s, base - tall * 0.775, 20 * s, tall * 0.05, '#8fa7b6', 'rx="' + n(3 * s) + '"') +
      rect(x - 6 * s, base - tall * 0.815, 12 * s, tall * 0.045, pale, 'rx="2"');
    for (i = 0; i < 5; i++) o += line(x, base - tall * (0.815 + i * 0.037), x, base - tall * (0.852 + i * 0.037), i % 2 ? '#f4f1e8' : '#c8102e', 3 * s);
    return o;
  }

  /* DC Tower, with its one rippled face. */
  function dcTower(x, base, tall, s) {
    var high = tall * 0.93, face = [[x - 12 * s, base]], i, o = rect(x - 12 * s, base - high, 25 * s, high, '#2c3a4c');
    for (i = 0; i < 6; i++) face.push([x - (i % 2 ? 13 : 18) * s, base - high * (i + 0.5) / 6], [x - 12 * s, base - high * (i + 1) / 6]);
    face.push([x - 2 * s, base - high], [x - 2 * s, base]);
    o += poly(face, '#4c6178');
    for (i = base - high + 6; i < base; i += 7) o += line(x - 11 * s, i, x + 12 * s, i, '#9fc0da', 0.8, 'opacity=".45"');
    return o + line(x + 7 * s, base - high, x + 7 * s, base - tall, '#3a4048', 1.5);
  }

  /* The Riesenrad in the Prater: the wheel turns and its red wagons stay level. */
  function riesenrad(el, cx, cy, r) {
    var steel = '#4a525c', gw = r * 0.2, gh = r * 0.15, mid = r + 4, o = '', i, a;
    for (i = 0; i < 30; i++) {
      a = i / 30 * 6.2832;
      var b = (i + 1) / 30 * 6.2832;
      o += line(mid, mid, mid + Math.cos(a) * r, mid + Math.sin(a) * r, steel, i % 2 ? 0.6 : 1.3);
      o += line(mid + Math.cos(a) * r, mid + Math.sin(a) * r, mid + Math.cos(b) * r * 0.9, mid + Math.sin(b) * r * 0.9, steel, 0.8);
    }
    o += circle(mid, mid, r, 'none', 'stroke="' + steel + '" stroke-width="2.6"') + circle(mid, mid, r * 0.9, 'none', 'stroke="' + steel + '" stroke-width="1.6"') +
      circle(mid, mid, r * 0.09, '#c8102e') + circle(mid, mid, r * 0.035, '#f4f1e8');
    var wheel = mover(el, cx - mid, cy - mid, mid * 2, mid * 2, o, '');
    move(wheel, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], 70);
    var wagon = rect(0, gh * 0.18, gw, gh * 0.82, '#b92d27', 'rx="' + n(gh * 0.18) + '"') + rect(gw * 0.06, 0, gw * 0.88, gh * 0.26, '#7d1f1b', 'rx="' + n(gh * 0.12) + '"') +
      rect(gw * 0.1, gh * 0.36, gw * 0.8, gh * 0.3, '#f3e6c4') + line(gw * 0.37, gh * 0.36, gw * 0.37, gh * 0.66, '#b92d27', 1.2) + line(gw * 0.64, gh * 0.36, gw * 0.64, gh * 0.66, '#b92d27', 1.2);
    function hung(angle) { return at(cx + Math.cos(angle) * r - gw / 2, cy + Math.sin(angle) * r - gh * 0.2); }
    for (i = 0; i < 15; i++) {
      var start = i / 15 * 6.2832, frames = [], k;
      for (k = 0; k <= 36; k++) frames.push({ transform: hung(start + k / 36 * 6.2832) });
      var car = mover(el, 0, 0, gw, gh, wagon, '');
      car.style.transform = hung(start);
      move(car, frames, 70);
    }
  }

  /* ---------- The folded roof, from above ---------- */
  function train(length, tall, body, stripe) {
    var s = rect(0, 0, length, tall, body, 'rx="' + n(tall * 0.4) + '"') + rect(0, tall * 0.62, length, tall * 0.16, stripe);
    for (var x = tall; x < length - tall; x += tall * 0.9) s += rect(x, tall * 0.18, tall * 0.62, tall * 0.34, '#1c2733', 'rx="2"');
    return s;
  }
  function roof(el, w, h) {
    var small = w < 700, i, x, ry = h * 0.56, deck = h * 0.79;
    var base = ry - 20, high = base - 7, u = Math.min(high / 150, w / (small ? 480 : 900));
    var s = '<defs><linearGradient id="co-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ec4e2"/><stop offset="1" stop-color="#eaf0f0"/></linearGradient></defs>';
    s += rect(0, 0, w, h, 'url(#co-sky)');
    /* The Vienna Woods on the horizon. */
    s += filled('M0 ' + n(ry) + 'V' + n(ry - high * 0.34) + 'Q' + n(w * 0.14) + ' ' + n(ry - high * 0.56) + ' ' + n(w * 0.3) + ' ' + n(ry - high * 0.3) +
      'T' + n(w * 0.62) + ' ' + n(ry - high * 0.3) + 'T' + n(w) + ' ' + n(ry - high * 0.42) + 'V' + n(ry) + 'Z', '#b3c9c6');
    /* [across, how tall of the sky, drawing]; a phone has room for only a few. */
    (small
      ? [[0.21, 0.96, stephansdom], [0.79, 0.9, dcTower], [0.93, 1, donauturm]]
      : [[0.052, 0.8, rathaus], [0.15, 0.77, votiv], [0.27, 0.68, karlskirche], [0.43, 0.97, stephansdom], [0.745, 0.72, spittelau], [0.848, 1, donauturm], [0.94, 0.9, dcTower]]
    ).forEach(function (m) { s += m[2](w * m[0], base, high * m[1], u); });
    /* The wheel's supports; the wheel itself is drawn next. */
    var wx = w * (small ? 0.54 : 0.61), wr = high * 0.45, wy = base - high + wr + 2;
    [-0.62, -0.34, 0.34, 0.62].forEach(function (d) { s += line(wx, wy, wx + wr * d, ry, '#5a626c', Math.abs(d) > 0.5 ? 3.5 : 2.5); });
    art(el, w, h, s);
    riesenrad(el, wx, wy, wr);

    /* The nearer rooftops, then what's under the station's roof. */
    s = '';
    for (x = 0; x < w; x += 46) {
      var low = 16 + ((x * 13) % 22);
      s += rect(x, ry - low, 44, low, x % 92 ? '#d8d2c4' : '#c9c4b8') + rect(x, ry - low, 44, 5, x % 138 ? '#b4715c' : '#8f9296');
      for (i = 8; i < 40; i += 11) s += rect(x + i, ry - low + 9, 4, 6, '#8e99a2');
    }
    s += rect(0, ry + 6, w, deck - ry - 6, '#3a4048');
    for (x = 30; x < w; x += 96) s += rect(x, ry + 10, 9, deck - ry - 10, '#cfd2d3');
    var th = h * 0.075, long = small ? 240 : 420;
    s += rect(0, ry + 30 + th, w, 3, '#8d949a');
    art(el, w, h, s);

    var far = mover(el, 0, ry + 30, long, th, train(long, th, '#c8102e', '#f4f1e8'), '');
    far.style.transform = at(w * 0.55, 0);
    move(far, [{ transform: at(w, 0) }, { transform: at(-long, 0) }], (w + long) / 55, 0.3);

    /* The roof: rows of folded plates, each with its diamond skylight. */
    s = '';
    var span = small ? 108 : 168;
    [[ry - 14, 0.5, '#b7bec5', '#9aa2aa'], [ry + 6, 0, '#cdd2d6', '#aab1b8']].forEach(function (row) {
      for (x = -span * row[1] - span; x < w + span; x += span) {
        var y = row[0];
        s += poly([[x, y + 8], [x + span * 0.5, y - 17], [x + span, y + 8], [x + span * 0.5, y + 3]], row[2], 'stroke="#7d858d" stroke-width="1"') +
          poly([[x, y + 8], [x + span * 0.5, y + 3], [x + span, y + 8], [x + span * 0.5, y + 24]], row[3], 'stroke="#7d858d" stroke-width="1"') +
          poly([[x + span * 0.34, y - 4], [x + span * 0.5, y - 11], [x + span * 0.66, y - 4], [x + span * 0.5, y + 1]], '#4d5964');
      }
    });
    s += rect(0, deck, w, 11, '#d9d6cd') + rect(0, deck + 11, w, h - deck - 11, '#9aa0a5');
    for (x = 6; x < w; x += 12) s += line(x, deck + 14, x, deck + 25, '#858c92', 3);
    s += rect(0, h - 22, w, 22, '#54595f');
    for (x = 10; x < w; x += 46) s += rect(x, h - 12, 22, 3, '#e7e4dc');
    /* The name in letters fixed straight to the concrete, on a smooth stretch of the viaduct wall. */
    var wallTop = deck + 11, wallTall = h - 22 - wallTop, size = Math.min(wallTall * 0.62, small ? 15 : 22);
    var sign = Math.min(w - 24, size * 17), mid = small ? w / 2 : w * 0.64;
    s += rect(mid - sign / 2, wallTop, sign, wallTall, '#c6c9c9') + rect(mid - sign / 2, wallTop, sign, 2, '#e4e5e1') +
      rect(mid - sign / 2 - 3, wallTop, 3, wallTall, '#7f868c') + rect(mid + sign / 2, wallTop, 3, wallTall, '#7f868c');
    s += words(mid, wallTop + wallTall / 2 + size * 0.36, size, 'WIEN HAUPTBAHNHOF', '#262b31', STENCIL + MIDDLE + 'textLength="' + n(sign * 0.88) + '" lengthAdjust="spacing"');
    art(el, w, h, s);

    var near = mover(el, 0, deck - th + 3, long * 0.8, th, train(long * 0.8, th, '#2233b4', '#ffd400'), '');
    near.style.transform = at(w * 0.08, 0);
    move(near, [{ transform: at(-long * 0.8, 0) }, { transform: at(w, 0) }], (w + long * 0.8) / 70, 0.45);
    [['#ff4d00', 1, 46, 0.2], ['#f4f1e8', -1, 62, 0.7]].forEach(function (c) {
      var car = mover(el, 0, h - 23, 40, 18, rect(2, 6, 36, 9, c[0], 'rx="3"') + rect(10, 1, 19, 8, c[0], 'rx="3"') + rect(13, 3, 13, 5, '#1c2733') + circle(10, 15, 3, '#14171c') + circle(30, 15, 3, '#14171c'), '');
      car.style.transform = at(w * c[3], 0);
      move(car, c[1] > 0 ? [{ transform: at(-40, 0) }, { transform: at(w, 0) }] : [{ transform: at(w, 0) }, { transform: at(-40, 0) }], (w + 40) / c[2], c[3]);
    });
  }

  /* ---------- The front door, in the evening ---------- */
  function entrance(el, w, h) {
    var small = w < 700, yf = h - 30, tall = h * 0.23, i, x, y;
    var s = rect(0, 0, w, h, '#141a26');
    var tw = small ? 54 : w * 0.13;
    s += rect(0, 0, tw, yf, '#1d2533');
    for (y = 10; y < yf; y += 13) for (x = 7; x < tw - 8; x += 15) s += rect(x, y, 9, 5, (x * 7 + y * 3) % 11 < 4 ? '#f3dcae' : '#2b3649');

    /* The glass hall. */
    var gx = small ? 20 : w * 0.1, gw = w - gx - (small ? 8 : w * 0.05), gt = h * 0.2, beam = yf - tall * 1.34;
    s += rect(gx, gt, gw, beam - gt, '#26384f');
    for (x = gx; x < gx + gw; x += 44) for (y = gt + 6; y < beam - 16; y += 30) {
      if ((Math.round(x) * 3 + Math.round(y) * 7) % 13 < 3) s += rect(x + 3, y, 38, 24, '#3d5a7a');
      if ((Math.round(x) * 5 + Math.round(y) * 2) % 17 < 2) s += circle(x + 20, y + 10, 3, '#fdf6d8');
    }
    for (x = gx; x <= gx + gw; x += 44) s += line(x, gt, x, beam, '#7f93a8', 1.4);
    for (y = gt + 30; y < beam; y += 30) s += line(gx, y, gx + gw, y, '#7f93a8', 1);
    /* The clock on the glass: ticks and hands only, as on the real front. */
    var cx = w / 2, cy = (gt + beam) / 2 + 2, cr = Math.min((beam - gt) * 0.4, small ? 34 : 56);
    for (i = 0; i < 12; i++) {
      var a = i / 12 * 6.2832;
      s += line(cx + Math.sin(a) * cr * 0.76, cy - Math.cos(a) * cr * 0.76, cx + Math.sin(a) * cr, cy - Math.cos(a) * cr, '#fff', 4);
    }
    if (!small) {
      s += rect(gx + gw * 0.17, gt, 34, (beam - gt) * 0.66, '#4f9a3a') + words(gx + gw * 0.17 + 17, gt + (beam - gt) * 0.4, 12, 'Servus', '#fff', MIDDLE);
    }

    /* The white canopy reaching out over the doors. */
    s += poly([[gx - 14, h * 0.06], [w, 0], [w, h * 0.16], [gx - 14, h * 0.24]], '#c9cdd1') + poly([[gx - 14, h * 0.24], [w, h * 0.16], [w, h * 0.19], [gx - 14, h * 0.27]], '#f1f0ea');
    for (x = gx + 20; x < w; x += 62) s += circle(x, h * 0.185 - (x - gx) / w * h * 0.05, 3.2, '#fffbe6');

    /* The name over the doors. */
    var size = Math.min(34, gw / 13);
    s += rect(gx, beam, gw, size * 1.25, '#3b4552') + words(cx, beam + size * 0.98, size, 'WIEN HAUPTBAHNHOF', '#fff', STENCIL + MIDDLE);
    var dt = beam + size * 1.25;
    s += rect(gx, dt, gw, yf - dt, '#f0d49a');
    for (x = gx; x <= gx + gw; x += 38) s += line(x, dt, x, yf, '#3b4552', 3);
    for (x = gx + 8; x < gx + gw - 60; x += 190) s += rect(x, dt + 5, 62, 11, '#2233b4', 'rx="2"');
    s += rect(0, yf, w, h - yf, '#b9bcc0') + rect(0, yf, w, 4, '#7f848a');
    for (x = 30; x < w; x += 88) s += line(x, yf + 6, x - 14, h, '#a3a7ac', 1.5);
    /* A lamp post in the forecourt. */
    var lx = w * (small ? 0.9 : 0.86);
    s += circle(lx, h * 0.14, 17, '#fff3c4', 'opacity=".28"') + rect(lx - 3, h * 0.14, 6, yf + 12 - h * 0.14, '#1c2128') + rect(lx - 6, h * 0.1, 12, 18, '#fff3c4', 'rx="4"');
    art(el, w, h, s);
    hands(el, cx, cy, cr, '#fff');

    passers(el, [[2, 1, 0.08, 0.6], [9, -1, 0.3, 0.52]], yf + 6, tall, false);
    if (!small) passers(el, [[7, 1, 0.45, 0.72], [6, -1, 0.62, 0.6], [4, -1, 0.9, 0.5]], yf + 14, tall * 1.06, false);
    C.stand(el, { look: L[5], x: small ? w * 0.2 : w * 0.3, floor: yf + 8, tall: tall });
    C.walker(el, { look: L[8], dir: 1, phase: 0.7, pace: 0.48, floor: h - 3, tall: tall * 1.1 });
    C.walker(el, { look: L[12], dog: 'poodle', dir: -1, phase: 0.5, pace: 0.5, floor: h - 1, tall: tall * 1.18 });
  }

  setInterval(tick, 1000);

  var SCENES = { escalators: escalators, bakery: bakery, food: food, hall: hall, roof: roof, entrance: entrance };

  Array.prototype.forEach.call(document.querySelectorAll('.interlude[data-scene]'), function (el) {
    var draw = SCENES[el.dataset.scene], resume = C.watch(el), drawnW = 0, drawnH = 0;
    if (!draw) return;
    function build() {
      drawnW = el.clientWidth;
      drawnH = el.clientHeight;
      if (!drawnW || !drawnH) return;
      el.textContent = '';
      draw(el, drawnW, drawnH);
      tick();
      resume();
      el.dispatchEvent(new CustomEvent('swat:drawn'));
    }
    build();
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        if (Math.abs(el.clientWidth - drawnW) > 2 || Math.abs(el.clientHeight - drawnH) > 2) build();
      }).observe(el);
    }
  });
})();
