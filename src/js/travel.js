/* Travel section: Ryžoviště to Vienna, by bus and train or by car. */
(function () {
  'use strict';
  var D = window.ROUTE_DATA;
  var root = document.getElementById('travel');
  if (!D || !root) return;

  var $ = function (id) { return document.getElementById(id); };
  var W = 1000, H = 1110, LON0 = 15.55, LON1 = 18.35, LAT1 = 50.06, LAT0 = 48.02;
  function xy(p) { return [(p[0] - LON0) / (LON1 - LON0) * W, (LAT1 - p[1]) / (LAT1 - LAT0) * H]; }
  function path(pts) {
    return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
  }

  var ICON = {
    bus: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="15" rx="2.5"/><path d="M5 11h14M8 18v2.5M16 18v2.5M8.5 14.5h.01M15.5 14.5h.01"/></svg>',
    train: '<svg viewBox="0 0 24 24"><rect x="6" y="3" width="12" height="14" rx="4"/><path d="M6 10h12M9 13.5h.01M15 13.5h.01M9 17l-2.5 4M15 17l2.5 4"/></svg>',
    car: '<svg viewBox="0 0 24 24"><path d="M3 16v-4l2.5-5.5h13L21 12v4H3zM3 12h18M6.5 16v3M17.5 16v3M7 14h.01M17 14h.01"/></svg>',
    wait: '<svg viewBox="0 0 24 24"><circle cx="13" cy="4.5" r="1.8"/><path d="M12.5 8.5 11 14l3 3 1 5M11 14l-2.5 7M12.5 8.5 16 12l3 1M12 9l-4 2-1 3.5"/></svg>'
  };

  /* start/end are minutes after departure. */
  var MODES = {
    transit: {
      start: 5 * 60 + 38,
      totals: [['Total to Wien Hbf', '4 h 11 min'], ['Changes', '2'], ['Arrive', '9:49']],
      note: 'Timetable for Tuesday, January 12, 2027, from IDOS. Later departures at 6:59 and 7:20 both reach Vienna at 11:49.',
      legs: [
        { at: '5:38', from: 0, to: 75, v: 'bus', path: D.bus, title: 'Bus 921 to Olomouc', sub: 'Ryžoviště, nám. to Olomouc main station, 75 min' },
        { at: '6:53', from: 75, to: 87, v: 'wait', title: 'Change in Olomouc', sub: '12 min, about 4 of them on foot' },
        { at: '7:05', from: 87, to: 99, v: 'train', path: D.r1, title: 'R13 train to Přerov', sub: 'Fast train, 12 min' },
        { at: '7:17', from: 99, to: 124, v: 'wait', title: 'Change in Přerov', sub: '25 min' },
        { at: '7:42', from: 124, to: 251, v: 'train', path: D.r2.concat(D.r3), title: 'EC 101 to Vienna', sub: 'EuroCity via Břeclav, 2 h 7 min' }
      ],
      end: { at: '9:49', title: 'Wien Hauptbahnhof', sub: 'In Vienna for the morning' },
      places: [['ryz', 'Ryžoviště', 't', 'end'], ['olo', 'Olomouc', 'l'], ['pre', 'Přerov', 'r'], ['brno', 'Brno', 'l', 'faint'], ['bre', 'Břeclav', 'r'], ['vie', 'Vienna', 'l far', 'end']]
    },
    car: {
      start: 0,
      totals: [['Driving time', '3 h 20 min'], ['Distance', '252 km'], ['Changes', 'None']],
      note: 'OSRM routing estimate with no traffic, weather or border delays. Allow more in winter and at rush hour.',
      legs: [
        { at: '0:00', from: 0, to: 200, v: 'car', path: D.car, title: 'Drive to Vienna', sub: 'Šternberk, Olomouc, past Brno, then Mikulov (D46, D1, road 52 and A5)' }
      ],
      end: { at: '3:20', title: 'Vienna', sub: 'No timetable to catch' },
      places: [['ryz', 'Ryžoviště', 't', 'end'], ['olo', 'Olomouc', 'r'], ['brno', 'Brno', 'l'], ['mik', 'Mikulov', 'l'], ['vie', 'Vienna', 'l far', 'end']]
    }
  };

  /* Projected geometry and cumulative length per leg. */
  Object.keys(MODES).forEach(function (k) {
    var m = MODES[k], all = [], last;
    m.legs.forEach(function (leg) {
      if (!leg.path) { leg.pts = last ? [last] : []; return; }
      leg.pts = leg.path.map(xy);
      leg.len = [0];
      for (var i = 1; i < leg.pts.length; i++) {
        leg.len.push(leg.len[i - 1] + Math.hypot(leg.pts[i][0] - leg.pts[i - 1][0], leg.pts[i][1] - leg.pts[i - 1][1]));
      }
      last = leg.pts[leg.pts.length - 1];
      all = all.concat(leg.pts);
    });
    m.d = path(all);
    m.total = m.legs[m.legs.length - 1].to;
    /* Waiting is shown faster than riding. */
    m.units = m.legs.reduce(function (s, l) { return s + (l.to - l.from) * (l.v === 'wait' ? 0.4 : 1); }, 0);
    m.seconds = k === 'car' ? 9 : 11;
  });

  D.land && ['pl', 'sk', 'at', 'cz'].forEach(function (c) {
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('class', c);
    p.setAttribute('d', (D.land[c] || []).map(function (r) { return path(r.map(xy)) + 'Z'; }).join(''));
    $('land').appendChild(p);
  });

  var mode = 'transit', unit = 0, playing = false, raf = 0, prev = null, started = false;

  function pct(el, p) {
    el.style.left = (p[0] / W * 100) + '%';
    el.style.top = (p[1] / H * 100) + '%';
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function build() {
    var m = MODES[mode];
    root.setAttribute('data-mode', mode);
    root.querySelectorAll('.switch button').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });

    var labels = $('labels');
    labels.textContent = '';
    [['Czechia', [15.95, 49.55]], ['Austria', [15.95, 48.45]], ['Slovakia', [17.75, 48.6]]].forEach(function (c) {
      var s = el('span', 'country', c[0]);
      pct(s, xy(c[1]));
      labels.appendChild(s);
    });
    m.places.forEach(function (pl) {
      var pin = el('i', 'pin ' + pl[2] + (pl[3] ? ' ' + pl[3] : ''));
      pin.appendChild(el('span', '', pl[1]));
      pct(pin, xy(D.places[pl[0]]));
      labels.appendChild(pin);
    });

    $('plan').setAttribute('d', m.d);
    $('ghost').setAttribute('d', MODES[mode === 'car' ? 'transit' : 'car'].d);

    var totals = $('totals');
    totals.textContent = '';
    m.totals.forEach(function (t) {
      var box = el('div');
      box.appendChild(el('dt', '', t[0]));
      box.appendChild(el('dd', '', t[1]));
      totals.appendChild(box);
    });

    var legs = $('legs');
    legs.textContent = '';
    m.legs.concat([m.end]).forEach(function (leg) {
      var li = el('li', leg.v === 'wait' ? 'wait' : '');
      var body = el('div');
      li.appendChild(el('time', '', leg.at));
      body.appendChild(el('strong', '', leg.title));
      body.appendChild(el('small', '', leg.sub));
      li.appendChild(body);
      legs.appendChild(li);
    });
    $('note').textContent = m.note;
    $('clock-label').textContent = mode === 'car' ? 'Driving' : 'Time';
  }

  /* Animation units back to real minutes. */
  function minuteAt(m, u) {
    for (var i = 0; i < m.legs.length; i++) {
      var l = m.legs[i], w = l.v === 'wait' ? 0.4 : 1, span = (l.to - l.from) * w;
      if (u < span) return { i: i, min: l.from + u / w };
      u -= span;
    }
    return { i: m.legs.length - 1, min: m.total };
  }

  var lastIcon = '';
  function draw() {
    var m = MODES[mode], t = minuteAt(m, unit), leg = m.legs[t.i], done = unit >= m.units;
    var trail = [], pos;

    for (var i = 0; i < t.i; i++) if (m.legs[i].path) trail = trail.concat(m.legs[i].pts);
    if (leg.path) {
      var target = (t.min - leg.from) / (leg.to - leg.from) * leg.len[leg.len.length - 1];
      var j = 1;
      while (j < leg.len.length - 1 && leg.len[j] < target) j++;
      var f = Math.min(1, Math.max(0, (target - leg.len[j - 1]) / ((leg.len[j] - leg.len[j - 1]) || 1)));
      pos = [leg.pts[j - 1][0] + (leg.pts[j][0] - leg.pts[j - 1][0]) * f, leg.pts[j - 1][1] + (leg.pts[j][1] - leg.pts[j - 1][1]) * f];
      trail = trail.concat(leg.pts.slice(0, j), [pos]);
    } else {
      pos = leg.pts[0];
    }
    var sprayed = path(trail);
    $('trail').setAttribute('d', sprayed);
    $('mist').setAttribute('d', sprayed);
    pct($('marker'), pos);
    if (lastIcon !== leg.v) { $('marker').innerHTML = ICON[leg.v]; lastIcon = leg.v; }

    var clock = Math.round(m.start + t.min);
    $('clock').textContent = Math.floor(clock / 60) + ':' + String(clock % 60).padStart(2, '0');

    var items = $('legs').children;
    for (var k = 0; k < items.length; k++) {
      var isEnd = k === m.legs.length;
      items[k].classList.toggle('done', done || k < t.i);
      items[k].classList.toggle('on', done ? isEnd : (unit > 0 && k === t.i));
    }
    var now = done ? 'Arrived: ' + m.end.title + '.' : (unit > 0 ? leg.title + '.' : 'Ready to leave Ryžoviště.');
    if ($('now').textContent !== now) $('now').textContent = now;
    $('play').textContent = playing ? 'Pause' : (done ? 'Replay' : 'Play');
  }

  function frame(ts) {
    var m = MODES[mode];
    if (prev !== null) unit = Math.min(m.units, unit + Math.min(ts - prev, 100) / 1000 * (m.units / m.seconds));
    prev = ts;
    if (unit >= m.units) playing = false;
    draw();
    if (playing) raf = requestAnimationFrame(frame);
  }
  function play() {
    if (unit >= MODES[mode].units) unit = 0;
    playing = true;
    prev = null;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    draw();
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    draw();
  }

  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function select(next) {
    cancelAnimationFrame(raf);
    mode = next;
    playing = false;
    started = true;
    build();
    unit = still ? MODES[mode].units : 0;
    lastIcon = '';
    if (still) draw(); else play();
  }

  root.querySelectorAll('.switch button').forEach(function (b) {
    b.addEventListener('click', function () { select(b.dataset.mode); });
  });
  $('play').addEventListener('click', function () {
    started = true;
    if (playing) pause(); else play();
  });

  build();
  if (still) unit = MODES[mode].units;
  draw();

  if (!still && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        io.disconnect();
        if (!started) { started = true; play(); }
      }
    }, { threshold: 0.4 });
    io.observe($('map'));
  }
})();
