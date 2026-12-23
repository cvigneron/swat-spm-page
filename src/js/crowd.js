/* The people in the station scenes: one drawing, reused standing, walking or riding.
   Each person is a small layer of their own, so moving them only slides a finished picture.
   Everything pauses when its scene is off screen or the reader stops the motion. */
(function () {
  'use strict';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var on = true, hosts = [];
  try { on = sessionStorage.getItem('swat-drips') !== 'off'; } catch (e) { /* storage off */ }

  function n(v) { return Math.round(v * 10) / 10; }
  function rect(x, y, w, h, fill, extra) {
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" fill="' + fill + '" ' + (extra || '') + '/>';
  }
  function poly(points, fill, extra) {
    return '<polygon points="' + points.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' ') + '" fill="' + fill + '" ' + (extra || '') + '/>';
  }
  function line(x1, y1, x2, y2, colour, width, extra) {
    return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + colour + '" stroke-width="' + n(width) + '" stroke-linecap="round" ' + (extra || '') + '/>';
  }
  function path(d, colour, width, extra) {
    return '<path d="' + d + '" fill="none" stroke="' + colour + '" stroke-width="' + n(width) + '" stroke-linecap="round" stroke-linejoin="round" ' + (extra || '') + '/>';
  }
  function circle(x, y, r, fill, extra) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + fill + '" ' + (extra || '') + '/>'; }
  function words(x, y, size, text, fill, extra) {
    return '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + n(size) + '" font-weight="700" fill="' + fill + '" ' + (extra || '') + '>' + text + '</text>';
  }

  var LOOKS = [
    { coat: '#8d3b3b', legs: '#2f343b', skin: '#d9a577', hair: '#3a2a1c', bag: 'case', luggage: '#2f4858' },
    { coat: '#2f4858', legs: '#232830', skin: '#e3b792', hair: '#6b4a2a', bag: 'pack', luggage: '#7a4b2a' },
    { coat: '#c58b2b', legs: '#3b3f46', skin: '#b57c55', hair: '#1c1712', bag: 'shop', luggage: '#f4f1e8' },
    { coat: '#4f6b4a', legs: '#2a2f36', skin: '#d9a577', hair: '#9a9a96' },
    { coat: '#39404a', legs: '#20242b', skin: '#8d5b3e', hair: '#161310', bag: 'case', luggage: '#8d3b3b' },
    { coat: '#b4533b', legs: '#39404a', skin: '#e3b792', hair: '#b9772f', bag: 'phone' },
    { coat: '#6c5a86', legs: '#2f343b', skin: '#e3b792', hair: '#2b211a', bag: 'shop', luggage: '#c8102e' },
    { coat: '#2b6c77', legs: '#23272e', skin: '#b57c55', hair: '#1c1712', bag: 'pack', luggage: '#3a3f46' },
    { coat: '#57534c', legs: '#2a2f36', skin: '#d9a577', hair: '#d9d5cc' },
    { coat: '#a8322f', legs: '#2f343b', skin: '#d9a577', hair: '#4a321f', bag: 'case', luggage: '#2b323a' },
    /* 10 to 12: the other dog walkers. */
    { coat: '#8a6f4d', legs: '#3b3f46', skin: '#e3b792', hair: '#d9d5cc', hat: 'cap' },
    { coat: '#1f7a74', legs: '#2f343b', skin: '#d9a577', hair: '#d3a04a', style: 'long' },
    { coat: '#7b3f8c', legs: '#23272e', skin: '#8d5b3e', hair: '#161310', style: 'bun' }
  ];
  var FAMILIES = [
    { parent: { coat: '#d06a3a', legs: '#2f343b', skin: '#e3b792', hair: '#4a321f', style: 'long' },
      partner: { coat: '#33527a', legs: '#23272e', skin: '#d9a577', hair: '#2b211a' }, colour: '#2b6c77' },
    { parent: { coat: '#3f6d4e', legs: '#39404a', skin: '#8d5b3e', hair: '#161310' },
      partner: { coat: '#c9a227', legs: '#2f343b', skin: '#b57c55', hair: '#1c1712', style: 'bun' },
      child: { coat: '#c8102e', legs: '#33527a', skin: '#b57c55', hair: '#1c1712', bag: 'pack', luggage: '#2233b4' }, colour: '#8d3b3b' }
  ];

  /* An arm, shaded a little so it reads against the coat. */
  function arm(side, look, d, hx, hy, held) {
    return '<g class="arm ' + side + '">' + path(d, look.coat, 10) + path(d, '#000', 10, 'opacity=".2"') + circle(hx, hy, 5.5, look.skin) + (held || '') + '</g>';
  }

  /* Drawn facing right in a box 190 tall, feet at 186. pose: walk, stand, reach, leash or push. */
  function body(look, pose) {
    var push = pose === 'push', walk = push || pose === 'walk' || pose === 'leash', s = '', bag = push ? '' : look.bag;
    var toPram = ['M60 53L72 80L90 97', 90, 97];
    function leg(side, d, foot) { return path(d, look.legs, 12) + path('M' + foot + ' 184h10', '#1c2128', 7); }
    /* A walking leg is a thigh from the hip with the shin and shoe hinged to it at the knee. */
    function stride(side) {
      return '<g class="thigh ' + side + '">' + path('M60 106L60 144', look.legs, 12.5) +
        '<g class="shin ' + side + '">' + path('M60 144L60 181', look.legs, 11) + path('M60 184h10', '#1c2128', 7) + '</g></g>';
    }
    if (bag === 'pack') s += rect(34, 50, 22, 46, look.luggage, 'rx="9"');
    if (bag === 'case' && pose !== 'reach') {
      s += path('M56 52L40 97', look.coat, 10) + circle(39, 99, 5, look.skin) + line(38, 100, 26, 134, '#3b4148', 3) +
        rect(8, 132, 32, 44, look.luggage, 'rx="5"') + circle(14, 181, 4, '#1c2128') + circle(34, 181, 4, '#1c2128');
    } else {
      s += push ? arm('', look, toPram[0], toPram[1], toPram[2]) : arm('b', look, 'M60 52L60 96', 60, 100);
    }
    s += walk ? stride('b') + stride('a') : leg('a', 'M55 106L52 181', 52) + leg('b', 'M65 106L68 181', 68);
    s += '<path d="M49 47Q60 41 71 47L76 112H44Z" fill="' + look.coat + '" stroke="' + look.coat + '" stroke-width="6" stroke-linejoin="round"/>';
    if (look.style === 'long') s += '<path d="M50 20Q41 38 45 58Q54 60 60 52L58 26Z" fill="' + look.hair + '"/>';
    if (look.style === 'bun') s += circle(47, 17, 7.5, look.hair);
    s += circle(60, 27, 13, look.skin) + '<path d="M47 33C42 8 76 7 74 22C66 18 60 18 55 22C54 29 52 33 47 33Z" fill="' + look.hair + '"/>' + circle(68, 27, 1.7, '#2b211a');
    if (look.hat === 'cap') s += '<path d="M46 21Q47 9 61 10Q73 11 75 18L86 21Q86 24 76 23Q60 18 46 23Z" fill="#4d4a44"/>';
    if (look.hat === 'chef') s += rect(48, 6, 24, 12, '#fff') + circle(52, 7, 7, '#fff') + circle(60, 3, 8, '#fff') + circle(69, 7, 7, '#fff');
    if (look.apron) s += rect(50, 70, 21, 44, look.apron, 'rx="3"');
    if (push) s += arm('', look, toPram[0], toPram[1], toPram[2]);
    else if (pose === 'reach') s += arm('', look, 'M62 54L74 78L92 74', 96, 73);
    else if (pose === 'leash') s += arm('', look, 'M61 54L70 80L68 98', 68, 101);
    else if (bag === 'phone') s += arm('', look, 'M62 54L69 82L83 66', 85, 64, rect(83, 50, 8, 15, '#1c2128', 'rx="2"'));
    else s += arm('a', look, 'M60 53L59 77L64 97', 64, 101, bag === 'shop' ? path('M58 108q6-12 12 0', '#3b4148', 2) + rect(53, 106, 23, 25, look.luggage, 'rx="2"') : '');
    /* The whole figure dips as each heel lands. */
    return walk ? '<g class="bounce">' + s + '</g>' : s;
  }

  /* Dogs trotting ahead on a lead, to the right of their person. Feet reach 186 like a person's. */
  /* `on` is anything that rides on the leg, such as a tuft or a spot, so it swings with it. */
  function paw(x, hip, side, colour, width, on) {
    return '<g class="dleg ' + side + '" style="transform-origin:' + x + 'px ' + hip + 'px">' + path('M' + x + ' ' + hip + 'L' + x + ' 183', colour, width) + (on || '') + '</g>';
  }
  function wag(x, y, inner) { return '<g class="tail" style="transform-origin:' + x + 'px ' + y + 'px">' + inner + '</g>'; }
  function legs(xs, hip, colour, width, on) {
    return ['a', 'b', 'b', 'a'].map(function (side, i) { return paw(xs[i], hip, side, colour, width, on && on[i]); }).join('');
  }
  function lead(x, y) { return path('M68 101Q' + n((68 + x) / 2) + ' ' + n((101 + y) / 2 + 16) + ' ' + x + ' ' + y, '#22262c', 2.4); }

  var DOGS = {
    terrier: function () {
      var coat = '#a8713d';
      return lead(199, 148) + legs([158, 167, 190, 199], 163, coat, 7) + wag(154, 150, path('M154 150Q139 143 140 127', coat, 6)) +
        rect(150, 141, 55, 26, coat, 'rx="13"') + circle(207, 136, 13, coat) + rect(212, 136, 18, 11, coat, 'rx="5"') +
        circle(229, 140, 3, '#1c2128') + circle(212, 132, 2, '#1c2128') + path('M200 126Q190 135 196 150', '#6b4224', 8) + path('M197 147L206 153', '#c8102e', 4);
    },
    /* Long, low and black and tan. */
    dachshund: function () {
      var dark = '#3a2418', tan = '#b4672c';
      return lead(202, 158) + legs([146, 156, 195, 204], 171, tan, 7) + wag(140, 159, path('M141 160Q126 156 121 143', dark, 5)) +
        rect(137, 151, 73, 23, dark, 'rx="11.5"') + path('M150 171Q175 176 202 169', tan, 6) + circle(213, 149, 11.5, dark) +
        rect(217, 150, 22, 9, tan, 'rx="4.5"') + circle(238, 153, 2.8, '#14110f') + circle(217, 145, 1.8, '#f4f1e8') +
        path('M208 141Q196 148 202 168', '#7a3f1d', 9) + path('M204 157L212 163', '#2e6f9e', 4);
    },
    dalmatian: function () {
      var white = '#fbfaf5', ink = '#1d1d20';
      var o = lead(200, 135) + legs([156, 165, 191, 200], 148, white, 6.5, ['', circle(165, 163, 1.8, ink), circle(191, 170, 1.8, ink)]) + wag(153, 138, path('M154 138Q136 130 132 108', white, 5) + circle(138, 122, 2.2, ink)) +
        rect(149, 129, 56, 27, white, 'rx="13" stroke="#8a8d92" stroke-width="1"') + path('M197 140L207 122', white, 15) + circle(210, 118, 11.5, white) +
        rect(214, 117, 19, 10, white, 'rx="5"') + circle(232, 121, 3, ink) + circle(213, 115, 1.9, ink) + path('M205 109Q196 114 200 128', ink, 7);
      [[159, 137, 3.6], [170, 148, 2.6], [176, 134, 2.2], [185, 145, 3.8], [196, 136, 2.4], [206, 127, 1.8], [200, 120, 1.4]].forEach(function (d) { o += circle(d[0], d[1], d[2], ink); });
      return o + path('M198 132L209 138', '#c8102e', 4);
    },
    /* A black poodle, clipped the old way. */
    poodle: function () {
      var coat = '#26262b';
      var xs = [158, 166, 191, 199];
      var o = lead(199, 138) + legs(xs, 152, coat, 4.5, xs.map(function (x) { return circle(x, 176, 5.2, coat); }));
      o += wag(154, 141, path('M155 141L143 122', coat, 4) + circle(142, 120, 7.5, coat));
      o += circle(160, 146, 11, coat) + circle(172, 148, 10, coat) + circle(187, 143, 15, coat) + circle(197, 140, 11, coat) + path('M197 138L207 124', coat, 10);
      return o + circle(211, 123, 10, coat) + circle(207, 111, 9, coat) + rect(214, 122, 19, 8, coat, 'rx="4"') + circle(232, 125, 2.6, '#000') +
        circle(214, 120, 1.8, '#f4f1e8') + circle(202, 130, 7.5, '#35353c') + path('M197 133L208 138', '#e0457b', 4);
    }
  };

  /* A pram rolling in front of whoever's hand is at 90, 97 (measured from `x`). */
  function pram(x, colour) {
    var o = path('M' + (x + 90) + ' 97L' + (x + 103) + ' 105L' + (x + 140) + ' 172M' + (x + 140) + ' 139L' + (x + 108) + ' 172', '#4a515a', 4);
    o += '<path d="M' + (x + 100) + ' 115H' + (x + 154) + 'Q' + (x + 152) + ' 144 ' + (x + 128) + ' 144Q' + (x + 104) + ' 144 ' + (x + 100) + ' 115Z" fill="' + colour + '"/>';
    o += circle(x + 132, 109, 7.5, '#e3b792') + circle(x + 134, 107, 1.4, '#2b211a') + path('M' + (x + 104) + ' 116H' + (x + 132), '#f4f1e8', 7);
    o += '<path d="M' + (x + 128) + ' 115Q' + (x + 130) + ' 86 ' + (x + 153) + ' 92Q' + (x + 160) + ' 104 ' + (x + 154) + ' 115Z" fill="' + colour + '"/>' +
      path('M' + (x + 141) + ' 93Q' + (x + 137) + ' 104 ' + (x + 139) + ' 115', '#000', 2, 'opacity=".3"');
    [x + 108, x + 144].forEach(function (cx) {
      o += circle(cx, 175, 10, '#22262c') + '<g class="wheel" style="transform-origin:' + cx + 'px 175px">' + path('M' + (cx - 7) + ' 175h14M' + cx + ' 168v14', '#c9ced3', 2) + '</g>' + circle(cx, 175, 2.6, '#c9ced3');
    });
    return o;
  }
  /* A child, a partner and the one pushing, side by side. `child` is optional. */
  function family(f) {
    var lead = f.child ? 44 : 0, o = '';
    if (f.child) o += '<g transform="translate(22 70.7) scale(0.62)">' + body(f.child, 'walk') + '</g>';
    o += '<g transform="translate(' + lead + ' 0)">' + body(f.partner, 'walk') + '</g>';
    o += '<g transform="translate(' + (lead + 38) + ' 0)">' + body(f.parent, 'push') + '</g>';
    return { inner: o + pram(lead + 38, f.colour), wide: lead + 200 };
  }

  /* One moving or standing thing, `tall` pixels high for a 175 cm adult. */
  function actor(host, inner, tall, wide, cls) {
    var el = document.createElement('div'), h = tall * 190 / 170, w = h * wide / 190;
    el.className = 'actor ' + (cls || '');
    el.style.width = n(w) + 'px';
    el.style.height = n(h) + 'px';
    el.innerHTML = '<svg viewBox="0 0 ' + wide + ' 190" focusable="false">' + inner + '</svg>';
    host.appendChild(el);
    return { el: el, w: w, h: h, k: h / 190 };
  }

  /* One stride of both legs covers about two thirds of a person's height; timed to match the pace. */
  function cycle(pace) { return n(0.68 / pace * 100) / 100 + 's'; }

  /* Someone who both walks and rides: the two drawings sit on top of each other and take turns. */
  function traveller(host, o) {
    var a = actor(host, body(o.look, 'walk'), o.tall, 120, 'walk moving');
    a.el.style.setProperty('--cycle', cycle(o.pace));
    a.el.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 120 190" focusable="false">' + body(o.look, 'stand') + '</svg>');
    a.walking = a.el.firstChild;
    a.standing = a.el.lastChild;
    a.standing.style.opacity = 0;
    return a;
  }

  /* Someone crossing the scene from one side to the other, over and over. */
  function walker(host, o) {
    var width = host.clientWidth, dir = o.dir || 1;
    var who = o.family !== undefined ? family(FAMILIES[o.family])
      : o.dog ? { inner: body(o.look, 'leash') + DOGS[o.dog === true ? 'terrier' : o.dog](), wide: 240 }
      : { inner: body(o.look, 'walk'), wide: 120 };
    var a = actor(host, who.inner, o.tall, who.wide, 'walk moving' + (dir < 0 ? ' flip' : ''));
    var from = dir > 0 ? -a.w : width, to = dir > 0 ? width : -a.w, speed = o.tall * (o.pace || 0.6);
    a.el.style.top = n(o.floor - a.k * 186) + 'px';
    a.el.style.setProperty('--cycle', cycle(o.pace || 0.6));
    if (still || !a.el.animate) {
      a.el.style.transform = 'translateX(' + n((o.phase || 0) * (width - a.w)) + 'px)';
    } else {
      a.el.animate([{ transform: 'translateX(' + n(from) + 'px)' }, { transform: 'translateX(' + n(to) + 'px)' }],
        { duration: (width + a.w) / speed * 1000, delay: -(o.phase || 0) * (width + a.w) / speed * 1000, iterations: Infinity });
    }
    return a;
  }

  /* Someone staying put, centred on x. */
  function stand(host, o) {
    var a = actor(host, body(o.look, o.pose || 'stand'), o.tall, 120, (o.flip ? 'flip ' : '') + (o.idle === false ? '' : 'idle'));
    a.el.style.left = n(o.x - a.w / 2) + 'px';
    a.el.style.top = n(o.floor - a.k * 186) + 'px';
    a.el.style.animationDelay = n(-(o.x % 7) / 3) + 's';
    return a;
  }

  /* ---------- Play and pause ---------- */
  function sync(h) {
    if (!h.el.getAnimations) return;
    var play = on && h.seen && !still;
    h.el.getAnimations({ subtree: true }).forEach(function (a) { if (play) a.play(); else a.pause(); });
  }
  /* Returns a function to call after the scene has been redrawn. */
  function watch(el) {
    var h = { el: el, seen: !('IntersectionObserver' in window) };
    hosts.push(h);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        h.seen = entries[entries.length - 1].isIntersecting;
        sync(h);
      }, { rootMargin: '80px' }).observe(el);
    }
    return function () { sync(h); };
  }
  document.addEventListener('swat:motion', function (e) {
    on = e.detail;
    hosts.forEach(sync);
  });

  window.CROWD = {
    still: still, LOOKS: LOOKS, n: n, rect: rect, poly: poly, line: line, path: path, circle: circle, words: words,
    actor: actor, walker: walker, stand: stand, traveller: traveller, watch: watch,
    playing: function () { return on && !still; }
  };
})();
