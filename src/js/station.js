/* Wien Hauptbahnhof behind the train: the folded roof, the leaning pillars, the blue signs and the
   next platform over, with people waiting and walking on it (crowd.js). That platform sits just above the train's roof, so
   the passengers show over it, much as they do looking across the tracks.
   Drawn in screen pixels to fit whatever size the hero is, and redrawn when that changes. */
(function () {
  'use strict';
  var box = document.getElementById('station'), car = document.getElementById('car');
  if (!box || !car || !window.TRAIN) return;
  var stage = box.parentNode, scene = stage.querySelector('.scene'), drawnW = 0, drawnH = 0;

  function n(v) { return Math.round(v * 10) / 10; }
  function rect(x, y, w, h, fill, extra) {
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + fill + '" ' + (extra || '') + '/>';
  }
  function poly(points, fill, extra) {
    return '<polygon points="' + points.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' ') + '" fill="' + fill + '" ' + (extra || '') + '/>';
  }
  function line(x1, y1, x2, y2, colour, width) {
    return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + colour + '" stroke-width="' + n(width) + '" stroke-linecap="round"/>';
  }
  function circle(x, y, r, fill) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + fill + '"/>'; }
  function words(x, y, size, text, fill, weight) {
    return '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + n(size) + '" font-weight="' + (weight || 700) + '" fill="' + fill + '">' + text + '</text>';
  }
  /* The same scatter on every draw. */
  var seed = 1;
  function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  /* The city seen past the platforms: pale blocks with rows of windows. */
  function city(w, base, tall) {
    var s = '', x = -20, tints = ['#c3c6c6', '#cfc6b0', '#bfc5c9', '#d3d2cc', '#c8bfae'];
    while (x < w) {
      var bw = 60 + rand() * 120, bh = tall * (0.45 + rand() * 0.55), tint = tints[Math.floor(rand() * tints.length)];
      s += rect(x, base - bh, bw, bh, tint);
      for (var y = base - bh + 8; y < base - 8; y += 12) s += line(x + 6, y, x + bw - 6, y, '#99a2a8', 3);
      x += bw + rand() * 26;
    }
    return s;
  }

  /* The roof: pale and dark facets folded against each other, with a white edge and strip lights. */
  function roof(w, depth) {
    var span = Math.max(240, Math.min(420, w / 3.6)), s = '', edge = [];
    for (var i = -1; i * span < w + span; i++) {
      var a = i * span, mid = a + span * 0.55, b = a + span;
      s += poly([[a, 0], [b, 0], [mid, depth * 1.2]], '#b6bbc0');
      s += poly([[a, 0], [mid, depth * 1.2], [a, depth * 0.66]], '#9da3aa');
      s += poly([[b, 0], [b, depth * 0.66], [mid, depth * 1.2]], '#a9aeb4');
      for (var j = 1; j <= 3; j++) {
        var t = j / 4;
        s += rect(a + span * 0.16 + span * 0.62 * t, depth * (0.22 + 0.26 * (j % 2)), 14, 4, '#f7f5ea', 'rx="2"');
      }
      edge.push([a, depth * 0.66], [mid, depth * 1.2]);
    }
    var points = edge.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' ');
    s += '<polyline points="' + points + '" fill="none" stroke="#f1f0ea" stroke-width="7" stroke-linejoin="round"/>';
    s += '<polyline points="' + points + '" fill="none" stroke="#5f666e" stroke-width="1.5" transform="translate(0 5)"/>';
    return s;
  }

  /* A concrete pillar, wide under the roof and leaning in as it comes down. */
  function pillar(x, top, floor, wide) {
    var foot = wide * 0.5, lean = wide * 0.45;
    return poly([[x, top], [x + wide, top], [x + lean + foot, floor], [x + lean, floor]], '#e7e4dc') +
      poly([[x + wide * 0.64, top], [x + wide, top], [x + lean + foot, floor], [x + lean + foot * 0.62, floor]], '#cbc7bd');
  }

  /* The station's blue name board, hung from the roof. */
  function sign(x, y, scale, under) {
    var w = 178 * scale, h = 38 * scale;
    return line(x + 14 * scale, under, x + 14 * scale, y, '#4a5159', 2) + line(x + w - 14 * scale, under, x + w - 14 * scale, y, '#4a5159', 2) +
      rect(x, y, w, h, '#2233b4', 'rx="2"') +
      words(x + 9 * scale, y + 17 * scale, 14.5 * scale, 'Wien Hauptbahnhof', '#fff') +
      words(x + 9 * scale, y + 31 * scale, 9.5 * scale, 'Vienna Central Station', '#c9d0ff', 500);
  }

  /* The arrivals board. The time and train are the ones in the journey planner further down. */
  function board(x, y, scale, floor) {
    var w = 118 * scale, h = 36 * scale;
    return rect(x + w / 2 - 2, y + h, 4, floor - y - h, '#596068') +
      rect(x, y, w, h, '#14171c', 'rx="3" stroke="#596068" stroke-width="2"') +
      words(x + 8 * scale, y + 14 * scale, 10 * scale, 'Ankunft · Arrival', '#aeb6c0', 600) +
      words(x + 8 * scale, y + 29 * scale, 13 * scale, '9:49  EC 101', '#ffd400');
  }

  /* Green glass around the stairwells. */
  function balustrade(x, w, floor, height) {
    var s = rect(x, floor - height, w, height, '#3f9c86', 'opacity=".42"');
    for (var i = x; i <= x + w; i += 26) s += line(i, floor - height, i, floor, '#2f6f63', 1.5);
    return s + line(x, floor - height, x + w, floor - height, '#38424a', 3);
  }

  /* Someone waiting. p is pixels per centimetre at their distance. */
  function person(x, floor, p, who) {
    var tall = 175 * p * (who.size || 1), head = tall * 0.085, hip = floor - tall * 0.44, neck = floor - tall * 0.8, half = tall * 0.12;
    var s = line(x - half * 0.45, hip, x - half * 0.6, floor - 1, who.legs, half * 0.55) +
      line(x + half * 0.45, hip, x + half * 0.6, floor - 1, who.legs, half * 0.55);
    s += poly([[x - half * 0.75, neck], [x + half * 0.75, neck], [x + half, hip + tall * 0.07], [x - half, hip + tall * 0.07]], who.coat, 'stroke="' + who.coat + '" stroke-width="' + n(half * 0.35) + '" stroke-linejoin="round"');
    s += circle(x, neck - head * 1.1, head, who.skin) + circle(x, neck - head * 1.45, head * 0.92, who.hair);
    if (who.bag === 'case') {
      var cx = x + half * 1.9;
      s += line(cx, floor - tall * 0.42, cx, floor - tall * 0.3, '#3b4148', 1.5) + rect(cx - half * 0.55, floor - tall * 0.3, half * 1.1, tall * 0.28, who.luggage, 'rx="2"');
    }
    if (who.bag === 'pack') s += rect(x - half * 1.55, neck + tall * 0.03, half * 0.8, tall * 0.23, who.luggage, 'rx="3"');
    if (who.bag === 'phone') s += line(x + half * 0.8, neck + tall * 0.1, x + half * 1.35, neck + tall * 0.2, who.coat, half * 0.45) + rect(x + half * 1.2, neck + tall * 0.12, half * 0.4, tall * 0.08, '#1c2128');
    return s;
  }
  var PEOPLE = [
    { at: 0.035, coat: '#8d3b3b', legs: '#2f343b', skin: '#d9a577', hair: '#3a2a1c', bag: 'case', luggage: '#2f4858' },
    { waits: true, at: 0.15, coat: '#2f4858', legs: '#232830', skin: '#e3b792', hair: '#6b4a2a', bag: 'phone' },
    { at: 0.172, coat: '#c58b2b', legs: '#3b3f46', skin: '#b57c55', hair: '#1c1712' },
    { at: 0.29, coat: '#4f6b4a', legs: '#2a2f36', skin: '#d9a577', hair: '#9a9a96', bag: 'pack', luggage: '#3a3f46' },
    { waits: true, at: 0.43, coat: '#39404a', legs: '#20242b', skin: '#8d5b3e', hair: '#161310', bag: 'case', luggage: '#8d3b3b' },
    { waits: true, at: 0.452, coat: '#b4533b', legs: '#39404a', skin: '#e3b792', hair: '#b9772f', size: 0.66 },
    { waits: true, at: 0.56, coat: '#6c5a86', legs: '#2f343b', skin: '#e3b792', hair: '#2b211a', bag: 'phone' },
    { at: 0.68, coat: '#2b6c77', legs: '#23272e', skin: '#b57c55', hair: '#1c1712', bag: 'pack', luggage: '#7a4b2a' },
    { at: 0.775, coat: '#57534c', legs: '#2a2f36', skin: '#d9a577', hair: '#d9d5cc', bag: 'case', luggage: '#2b323a' },
    { waits: true, at: 0.93, coat: '#a8322f', legs: '#2f343b', skin: '#d9a577', hair: '#4a321f' }
  ];

  /* Where each walker is when the page opens, which way they head and how briskly. */
  var WALKERS = [
    { look: 0, dir: 1, phase: 0.08, pace: 0.62 },
    { look: 1, dir: -1, phase: 0.3, pace: 0.74 },
    { look: 3, dir: 1, phase: 0.72, pace: 0.55, dog: true },
    { look: 2, dir: -1, phase: 0.62, pace: 0.6 },
    { look: 7, dir: 1, phase: 0.45, pace: 0.82 },
    { look: 8, dir: -1, phase: 0.9, pace: 0.45 },
    { look: 4, dir: 1, phase: 0.26, pace: 0.68 }
  ];
  var C = window.CROWD, resume = C && !box.dataset.still ? C.watch(box) : null;

  function draw() {
    var w = stage.offsetWidth, h = stage.offsetHeight;
    drawnW = w;
    drawnH = h;
    var m = window.TRAIN.map(car.offsetWidth, car.offsetHeight), top = scene.offsetTop;
    function y(cm) { return top + m.px(0, cm)[1]; }
    var floor = y(430) - 4, rail = y(0), p = m.k * 0.64, small = w < 700;
    var depth = small ? 46 : Math.max(60, Math.min(86, w * 0.055)), scale = small ? 0.66 : Math.max(0.8, Math.min(1, w / 1300));
    seed = 11;

    var s = '<defs><linearGradient id="st-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e8ea"/><stop offset="1" stop-color="#c6cacb"/></linearGradient></defs>';
    s += rect(0, 0, w, floor, 'url(#st-sky)');
    s += '<g opacity=".75">' + city(w, floor, Math.min(150, floor * 0.42)) + '</g>';

    /* Pillars stand between the roof and the far platform. */
    var gap = small ? w * 0.68 : Math.max(330, w / 3.3), wide = small ? 26 : 50;
    for (var px = small ? w * 0.1 : w * 0.085; px < w; px += gap) s += pillar(px, depth * 0.55, floor, wide);
    s += roof(w, depth);

    s += balustrade(w * 0.21, w * 0.19, floor, 58 * p) + balustrade(w * 0.6, w * 0.14, floor, 58 * p);

    /* Signs hang just over head height. */
    var signY = floor - 175 * p - 46 * scale - 8;
    /* data-signs lets the preview image move the signs out from behind its bigger headline. */
    var places = box.dataset.signs ? box.dataset.signs.split(',').map(Number) : small ? [0.04] : [0.105, 0.66];
    places.forEach(function (at) { s += sign(w * at, signY, scale, depth); });
    if (!small) s += board(w * (+box.dataset.board || 0.47), signY + 2, scale, floor);

    /* Keep faces clear of the replay ticket. */
    var ticket = document.getElementById('replay'), clear = ticket && !ticket.hidden ? ticket.offsetLeft - 14 : w;
    PEOPLE.forEach(function (who, i) {
      var x = who.at * w;
      /* Those who are not waiting walk instead, except in the still preview image. */
      if (resume && !who.waits) return;
      if ((small && (resume ? who.at > 0.2 : i % 2)) || x > clear) return;
      s += person(x, floor, p, who);
    });

    /* The far platform: its lip, the ribbed wall under it, then the track bed running back to ours. */
    s += rect(0, floor, w, 6, '#ded9cc') + rect(0, floor + 6, w, 4, '#5c6269') + rect(0, floor + 10, w, 24, '#9ea3a8');
    for (var gx = 4; gx < w; gx += 8) s += line(gx, floor + 12, gx, floor + 32, '#828990', 2);
    var bed = floor + 34, deep = rail - bed;
    s += rect(0, bed, w, Math.max(0, h - bed), '#8c8479');
    for (var d = 0; d < w * deep / 260; d++) s += circle(rand() * w, bed + rand() * deep, 1 + rand() * 2.2, rand() < 0.5 ? '#726a5f' : '#a69e91');
    [0.22, 0.55].forEach(function (at, i) {
      var ry = bed + deep * at;
      for (var tx = i * 9; tx < w; tx += 22) s += rect(tx, ry, 11, 7 + i * 2, '#59504a');
      s += line(0, ry - 1, w, ry - 1, '#6d5344', 4) + line(0, ry - 3, w, ry - 3, '#c9bcae', 1.2);
    });

    box.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + s + '</svg>';
    if (!resume) return;
    var platform = document.createElement('div');
    platform.className = 'crowd';
    box.appendChild(platform);
    WALKERS.slice(0, small ? 3 : WALKERS.length).forEach(function (o) {
      C.walker(platform, { look: C.LOOKS[o.look], dir: o.dir, phase: o.phase, pace: o.pace, dog: o.dog, floor: floor + 2, tall: 175 * p });
    });
    resume();
  }

  draw();
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () {
      if (Math.abs(stage.offsetWidth - drawnW) > 2 || Math.abs(stage.offsetHeight - drawnH) > 4) draw();
    }).observe(stage);
  }
})();
