/* The departure hall's board, showing the next trains from Wien Hbf. The reader's browser asks
   Transitous (transitous.org) directly, at most once a minute and only while the board is in view.
   If it can't be reached, the board keeps the example rows concourse.js drew. */
(function () {
  'use strict';
  var C = window.CROWD, hall = document.querySelector('.interlude[data-scene="hall"]');
  var credit = document.getElementById('board-credit');
  if (!C || !hall || !credit || !window.fetch || !('IntersectionObserver' in window)) return;

  var API = 'https://api.transitous.org/api/';
  /* The station's ID carries the timetable year, so it is looked up again if this one stops working. */
  var stop = 'at-Railway-Current-Reference-Data-2026_Pat:49:1349', looked = false;
  var MODES = 'HIGHSPEED_RAIL,LONG_DISTANCE,NIGHT_RAIL,REGIONAL_RAIL';
  var VIENNA = new Intl.DateTimeFormat('de-AT', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Vienna' });
  var trains = [], got = 0, asked = 0, near = false;

  function json(url) {
    var stopper = window.AbortController ? new AbortController() : null;
    if (stopper) setTimeout(function () { stopper.abort(); }, 10000);
    return fetch(url, stopper ? { signal: stopper.signal } : undefined).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  function departures() {
    return json(API + 'v5/stoptimes?stopId=' + encodeURIComponent(stop) + '&n=30&mode=' + MODES).then(function (d) {
      if (!d.stopTimes || !d.stopTimes.length) throw new Error('empty');
      return d.stopTimes;
    });
  }
  function findStop() {
    looked = true;
    return json(API + 'v1/geocode?type=STOP&text=' + encodeURIComponent('Wien Hauptbahnhof')).then(function (list) {
      var hit = list.filter(function (s) { return s.country === 'AT' && /^Wien (Hbf|Hauptbahnhof)/.test(s.name); })[0];
      if (!hit) throw new Error('no station');
      stop = hit.id;
      return departures();
    });
  }

  function tidy(name) { return String(name || '').replace(/Hauptbahnhof/g, 'Hbf').replace(/ Bahnhof\b/g, ''); }
  /* One row for each train: the feeds sometimes list the same one twice. */
  function read(list) {
    var seen = {}, out = [];
    list.forEach(function (s) {
      var p = s.place || {}, due = Date.parse(p.scheduledDeparture || p.departure), to = tidy(s.headsign);
      /* Skips trains that end here: the feeds call that "Wien Hbf" or just "Hbf". */
      if (!due || !to || /^(Wien )?Hbf\b/.test(to)) return;
      var t = { due: due, leaves: Date.parse(p.departure) || due, live: !!s.realTime, cancelled: !!s.cancelled,
        train: String(s.routeShortName || s.displayName || ''), to: to, platform: String(p.track || p.scheduledTrack || '') };
      var key = due + '|' + to, other = seen[key];
      if (!other) { seen[key] = t; out.push(t); return; }
      if (t.platform && !other.platform) other.platform = t.platform;
      if (t.live && !other.live) { other.live = true; other.leaves = t.leaves; }
    });
    return out.sort(function (a, b) { return a.due - b.due; });
  }

  function safe(text) { return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function paint() {
    var rows = hall.querySelector('.board-rows'), state = hall.querySelector('.board-state');
    if (!rows || !state) return;
    var now = Date.now(), next = trains.filter(function (t) { return t.leaves > now - 30000; }).slice(0, 4);
    if (!next.length) {
      if (rows.example !== undefined) { rows.innerHTML = rows.example; state.textContent = rows.note; }
      credit.classList.remove('on');
      return;
    }
    if (rows.example === undefined) { rows.example = rows.innerHTML; rows.note = state.textContent; }
    var x = +rows.dataset.x, y = +rows.dataset.y, w = +rows.dataset.w, row = +rows.dataset.row, size = +rows.dataset.size;
    var roomy = w >= size * 32, trainAt = x + size * 6.4, toAt = x + size * (roomy ? 11.6 : 6.4);
    /* Destinations stop short of the longest platform name, such as 8A-B. */
    var widest = Math.max.apply(null, next.map(function (t) { return (t.platform || '–').length; }));
    var letters = Math.floor((x + w - 22 - size * 0.62 * Math.max(widest, 2) - toAt) / (size * 0.62)), fresh = now - got < 180000, s = '', dotted = false;
    next.forEach(function (t, k) {
      var line = y + row * (k + 1.85) + 2, late = Math.round((t.leaves - t.due) / 60000);
      var to = t.to.length > letters ? t.to.slice(0, letters - 1) + '…' : t.to;
      s += C.words(x + 12, line, size, VIENNA.format(t.due), '#ffd400');
      if (t.cancelled) s += C.words(x + 12 + size * 3.2, line, size * 0.85, '✕', '#ff5a4d');
      else if (fresh && t.live && late > 0) s += C.words(x + 12 + size * 3.1, line, size * 0.85, '+' + late, '#ff8a3d');
      if (roomy) s += C.words(trainAt, line, size, safe(t.train.slice(0, 8)), '#c9d0ff');
      s += C.words(toAt, line, size, safe(to), t.cancelled ? '#8d929b' : '#f4f1e8', t.cancelled ? 'text-decoration="line-through"' : '');
      s += C.words(x + w - 14, line, size, safe(t.platform || '–'), '#ffd400', 'text-anchor="end"');
      /* The dot sits in the margin before the time, clear of every column. */
      if (fresh && t.live && !t.cancelled) { dotted = true; s += C.circle(x + 6, line - size * 0.34, size * 0.22, '#4be37a'); }
    });
    rows.innerHTML = s;
    state.textContent = w >= size * 27 ? 'Wien Hbf · Vienna time' : 'Vienna time';
    credit.classList.add('on');
    /* The line under the board explains the green dot only while there is one to see. */
    credit.classList.toggle('dotted', dotted);
  }

  function load() {
    if (!near || document.hidden || Date.now() - asked < 60000) return;
    asked = Date.now();
    departures().catch(function (e) {
      if (looked) throw e;
      return findStop();
    }).then(function (list) {
      trains = read(list);
      got = Date.now();
      paint();
    }).catch(paint);
  }

  new IntersectionObserver(function (seen) {
    near = seen[0].isIntersecting;
    load();
  }, { rootMargin: '400px 0px' }).observe(hall);
  setInterval(function () { load(); paint(); }, 15000);
  document.addEventListener('visibilitychange', load);
  /* The hall is redrawn when the window changes width. */
  hall.addEventListener('swat:drawn', paint);
})();
