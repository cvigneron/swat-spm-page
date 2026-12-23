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
    { coat: '#a8322f', legs: '#2f343b', skin: '#d9a577', hair: '#4a321f', bag: 'case', luggage: '#2b323a' }
  ];

  /* An arm, shaded a little so it reads against the coat. */
  function arm(side, look, d, hx, hy, held) {
    return '<g class="arm ' + side + '">' + path(d, look.coat, 10) + path(d, '#000', 10, 'opacity=".2"') + circle(hx, hy, 5.5, look.skin) + (held || '') + '</g>';
  }

  /* Drawn facing right in a box 190 tall, feet at 186. pose: walk, stand, reach or leash. */
  function body(look, pose) {
    var walk = pose === 'walk' || pose === 'leash', s = '', bag = look.bag;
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
      s += arm('b', look, 'M60 52L60 96', 60, 100);
    }
    s += walk ? stride('b') + stride('a') : leg('a', 'M55 106L52 181', 52) + leg('b', 'M65 106L68 181', 68);
    s += '<path d="M49 47Q60 41 71 47L76 112H44Z" fill="' + look.coat + '" stroke="' + look.coat + '" stroke-width="6" stroke-linejoin="round"/>';
    s += circle(60, 27, 13, look.skin) + '<path d="M47 33C42 8 76 7 74 22C66 18 60 18 55 22C54 29 52 33 47 33Z" fill="' + look.hair + '"/>' + circle(68, 27, 1.7, '#2b211a');
    if (look.hat === 'chef') s += rect(48, 6, 24, 12, '#fff') + circle(52, 7, 7, '#fff') + circle(60, 3, 8, '#fff') + circle(69, 7, 7, '#fff');
    if (look.apron) s += rect(50, 70, 21, 44, look.apron, 'rx="3"');
    if (pose === 'reach') s += arm('', look, 'M62 54L74 78L92 74', 96, 73);
    else if (pose === 'leash') s += arm('', look, 'M61 54L70 80L68 98', 68, 101);
    else if (bag === 'phone') s += arm('', look, 'M62 54L69 82L83 66', 85, 64, rect(83, 50, 8, 15, '#1c2128', 'rx="2"'));
    else s += arm('a', look, 'M60 53L59 77L64 97', 64, 101, bag === 'shop' ? path('M58 108q6-12 12 0', '#3b4148', 2) + rect(53, 106, 23, 25, look.luggage, 'rx="2"') : '');
    /* The whole figure dips as each heel lands. */
    return walk ? '<g class="bounce">' + s + '</g>' : s;
  }

  /* A dog trotting ahead on a lead, to the right of its person. */
  function dog() {
    var coat = '#a8713d', s = path('M68 101Q130 128 199 148', '#22262c', 2.4);
    [[158, 'a'], [167, 'b'], [190, 'b'], [199, 'a']].forEach(function (l) {
      s += '<g class="dleg ' + l[1] + '" style="transform-origin:' + l[0] + 'px 163px">' + path('M' + l[0] + ' 163L' + l[0] + ' 183', coat, 7) + '</g>';
    });
    s += '<g class="tail">' + path('M154 150Q139 143 140 127', coat, 6) + '</g>';
    s += rect(150, 141, 55, 26, coat, 'rx="13"') + circle(207, 136, 13, coat) + rect(212, 136, 18, 11, coat, 'rx="5"') +
      circle(229, 140, 3, '#1c2128') + circle(212, 132, 2, '#1c2128') + path('M200 126Q190 135 196 150', '#6b4224', 8) + path('M197 147L206 153', '#c8102e', 4);
    return s;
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
    var width = host.clientWidth, dir = o.dir || 1, wide = o.dog ? 240 : 120;
    var a = actor(host, body(o.look, o.dog ? 'leash' : 'walk') + (o.dog ? dog() : ''), o.tall, wide, 'walk moving' + (dir < 0 ? ' flip' : ''));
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
