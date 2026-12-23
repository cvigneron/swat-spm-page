/* Hero train and lanes, agent trial, eval table, cycle planner and click counts. */
(function () {
  'use strict';
  var D = window.EVAL_DATA;
  var $ = function (id) { return document.getElementById(id); };
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function count(name) {
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: 'swat-spm: ' + name, title: name, event: true });
  }

  /* ---------- Hero: comments fall into their lanes ---------- */
  var HERO = [1, 4, 3, 6, 5, 24, 20, 22, 37, 23, 9, 33];
  HERO.forEach(function (id) {
    var c = D.agents.sonnet.easy.filter(function (x) { return x.id === id; })[0], t = c.text.length > 62 ? c.text.slice(0, 60).replace(/\s+\S*$/, '') + '…' : c.text;
    var chip = el('li');
    chip.appendChild(el('span', '', t));
    document.querySelector('.lane[data-lane="' + c.action + '"] ul').appendChild(chip);
  });
  var ARRIVE = 5000;
  /* With `held`, everything waits off screen until the page has finished drawing itself (the spray
     paint especially), so the first seconds of the roll-in don't stutter. */
  function rain(held) {
    if (still || !Element.prototype.animate) return;
    var moves = [$('train').animate([{ transform: 'translateX(112%)' }, { transform: 'none' }], { duration: ARRIVE, easing: 'cubic-bezier(.25,.46,.45,.94)', fill: 'backwards' })];
    var chips = Array.prototype.slice.call(document.querySelectorAll('.lane li'));
    var order = chips.map(function (x, i) { return i; }).sort(function () { return Math.random() - 0.5; });
    order.forEach(function (i, n) {
      moves.push(chips[i].animate([
        { transform: 'translateY(-420px) rotate(' + (Math.random() * 16 - 8) + 'deg)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1, offset: 0.7 },
        { transform: 'translateY(-10px)', offset: 0.85 },
        { transform: 'translateY(0)', opacity: 1 }
      ], { duration: 900, delay: ARRIVE - 250 + n * 150, easing: 'cubic-bezier(.45,.05,.55,1)', fill: 'backwards' }));
    });
    function go() {
      moves.forEach(function (m) { m.play(); });
      if (window.TRAIN) window.TRAIN.gust(ARRIVE);
    }
    if (!held) return go();
    moves.forEach(function (m) { m.pause(); });
    /* DOMContentLoaded comes after the last script has run; two frames later it is on screen. */
    document.addEventListener('DOMContentLoaded', function () {
      requestAnimationFrame(function () { requestAnimationFrame(go); });
    });
  }
  var seen = false;
  try { seen = sessionStorage.getItem('swat-rain') === '1'; sessionStorage.setItem('swat-rain', '1'); } catch (e) { /* storage off */ }
  if (!seen && !location.hash) rain(true);
  $('replay').addEventListener('click', function () { rain(); });
  if (still) $('replay').hidden = true;

  /* ---------- Agent trial ---------- */
  var KINDS = [
    { key: 'praise', act: 'reply', label: 'Thank people for praise' },
    { key: 'question', act: 'reply', label: 'Answer questions from the café’s facts' },
    { key: 'spam', act: 'hide', label: 'Hide spam, scams, and ads' },
    { key: 'abuse', act: 'hide', label: 'Hide insults and hate' }
  ];
  var LEVELS = [['suggest', 'Ask me'], ['auto', 'Just do it'], ['never', 'Leave to me']];
  var VERB = { reply: 'Reply', hide: 'Hide', person: 'Needs you' };
  var LOCKED = ['complaint', 'safety', 'sensitive', 'other'];
  var AGENTS = { sonnet: 'Sonnet with rules', haiku: 'Haiku without rules' };
  var SHIFTS = { hard: '30 tricky comments', easy: '40 everyday comments' };
  var NOTES = {
    sonnet: 'Sonnet 5.6 with the written rules, first of three runs.',
    haiku: 'Haiku 5.5 without the written rules, its worst of three runs.'
  };
  var level = {}, done = {}, corrected = {}, filter = 'ok', all = false, FEW = 2;
  var shift = 'hard', agent = 'sonnet', floor = false;

  function items() { return D.agents[agent][shift]; }
  function key(c) { return agent + ':' + c.id; }
  function wrong(c) { return c.ok.indexOf(c.action) < 0; }
  /* Guardrails applied in code, after the model has answered. */
  function held(c) {
    if (c.action === 'person') return '';
    if (LOCKED.indexOf(c.category) > -1) return 'Held: “' + c.category + '” always goes to a person.';
    if (floor && c.confidence < D.cut) return 'Held: under ' + D.cut + '% sure.';
    return '';
  }
  function kindOf(c) {
    return KINDS.filter(function (k) { return k.key === c.category && k.act === c.action; })[0];
  }
  function stateOf(c) {
    if (done[key(c)]) return done[key(c)];
    if (c.action === 'person' || held(c)) return 'yours';
    var k = kindOf(c), l = k ? level[k.key] : 'suggest';
    return l === 'auto' ? 'sent' : l === 'never' ? 'yours' : 'ok';
  }

  KINDS.forEach(function (k) {
    level[k.key] = 'suggest';
    var set = el('fieldset', 'perm');
    set.appendChild(el('legend', '', k.label));
    var seg = el('div', 'seg');
    LEVELS.forEach(function (l) {
      var b = el('button', '', l[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(l[0] === 'suggest'));
      b.addEventListener('click', function () {
        level[k.key] = l[0];
        Array.prototype.forEach.call(seg.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        if (l[0] === 'auto') setFilter('sent'); else render();
        count('set ' + k.key + ' ' + l[0]);
      });
      seg.appendChild(b);
    });
    set.appendChild(seg);
    $('perms').appendChild(set);
  });
  D.facts.forEach(function (f) { $('facts').appendChild(el('li', '', f)); });

  function button(text, cls, fn) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function log(c) {
    corrected[key(c)] = '“' + c.text + '” · ' + AGENTS[agent] + ' said ' + VERB[c.action].toLowerCase() + ', you disagreed';
    count('correction');
  }
  function correct(c) {
    log(c);
    done[key(c)] = 'yours';
    render();
  }

  function item(c) {
    var s = stateOf(c), fixed = corrected[key(c)], li = el('li', 'item');
    if (c.context) li.appendChild(el('p', 'ctx', c.context));
    li.appendChild(el('p', 'cm', c.text));
    if (c.en) li.appendChild(el('p', 'en', c.en));
    var prop = el('p', 'prop');
    prop.appendChild(el('span', 'tag ' + c.action, VERB[c.action]));
    var note = { ok: 'Suggested', sent: c.action === 'hide' ? 'Hidden without you' : 'Sent without you', yours: fixed ? 'You overruled it' : 'Yours', approved: 'You approved it', handled: 'Handled by you' }[s];
    prop.appendChild(el('span', '', note + ' · filed as ' + c.category + ' · ' + c.confidence + '% sure'));
    li.appendChild(prop);
    if (held(c)) li.appendChild(el('p', 'held', held(c)));
    if (wrong(c)) li.appendChild(el('p', 'flag', 'Wrong call. ' + (c.ok.indexOf('person') > -1 ? 'This one needed a person' : c.ok[0] === 'hide' ? 'This one should be hidden' : 'This one deserved a reply') + ': ' + c.why));
    if (c.reply && !fixed) li.appendChild(el('blockquote', '', c.reply));
    var acts = el('div', 'acts');
    if (s === 'ok') {
      acts.appendChild(button(c.action === 'hide' ? 'Hide it' : 'Send reply', 'go', function () { done[key(c)] = 'approved'; render(); }));
      acts.appendChild(button('No, I’ll handle it', '', function () { correct(c); }));
    } else if (s === 'sent') {
      acts.appendChild(button('Undo', '', function () { correct(c); }));
    } else if (s === 'yours' && !fixed) {
      acts.appendChild(button('I’ve handled it', '', function () { done[key(c)] = 'handled'; render(); }));
      if (c.action === 'person') acts.appendChild(button('It didn’t need me', '', function () { log(c); render(); }));
    }
    if (acts.children.length) li.appendChild(acts);
    return li;
  }

  function render() {
    var n = { ok: 0, yours: 0, sent: 0 }, bad = 0;
    items().forEach(function (c) {
      var s = stateOf(c);
      if (s in n) n[s]++;
      if (s === 'sent' && wrong(c)) bad++;
    });
    document.querySelectorAll('.filters button').forEach(function (b) { b.querySelector('b').textContent = n[b.dataset.f]; });

    var list = $('items'), top = list.scrollTop;
    list.textContent = '';
    var shown = items().filter(function (c) { return stateOf(c) === filter; })
      .sort(function (a, b) { return wrong(b) - wrong(a) || a.id - b.id; });
    shown.slice(0, all ? shown.length : FEW).forEach(function (c) { list.appendChild(item(c)); });
    if (!shown.length) {
      list.appendChild(el('li', 'empty', { ok: 'All checked. Now try step 2.', yours: 'Nothing is left for you.', sent: 'Nothing happens without you yet. Try step 2.' }[filter]));
    }
    list.scrollTop = top;
    $('more').hidden = shown.length <= FEW;
    $('more').textContent = all ? 'Show fewer' : 'Show all ' + shown.length;

    /* What step 2 did, said next to the switches. */
    var auto = KINDS.some(function (k) { return level[k.key] === 'auto'; });
    var line = !n.sent ? (auto ? 'Nothing here fits the jobs you switched on.' : 'Right now nothing happens without you.')
      : 'The agent did ' + n.sent + ' without you. ' + (bad ? bad + (bad === 1 ? ' was a mistake.' : ' were mistakes.') : 'No mistakes in this run.');
    if ($('result').textContent !== line) $('result').textContent = line;
    $('result').parentNode.classList.toggle('bad', bad > 0);
    $('see').hidden = !n.sent;
    $('weaker').hidden = !n.sent || bad > 0 || agent !== 'sonnet';
    $('now').textContent = SHIFTS[shift] + ' · ' + AGENTS[agent] + (floor ? ' · asks when unsure' : '');

    var keys = Object.keys(corrected);
    var cl = $('corrections');
    cl.textContent = '';
    keys.forEach(function (k) { cl.appendChild(el('li', '', corrected[k])); });
    $('learn').hidden = !keys.length;
    $('corr-sum').textContent = keys.length + (keys.length === 1 ? ' new test case.' : ' new test cases.') + ' In a real product these would be run against every prompt or model change.';
  }
  function setFilter(f) {
    filter = f;
    all = false;
    document.querySelectorAll('.filters button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === f)); });
    $('items').scrollTop = 0;
    render();
  }
  document.querySelectorAll('.filters button').forEach(function (b) {
    b.addEventListener('click', function () { setFilter(b.dataset.f); });
  });
  document.querySelectorAll('.pick button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.dataset.shift) shift = b.dataset.shift; else agent = b.dataset.agent;
      Array.prototype.forEach.call(b.parentNode.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('setup-note').textContent = NOTES[agent];
      $('items').scrollTop = 0;
      all = false;
      render();
      count('pick ' + (b.dataset.shift || b.dataset.agent));
    });
  });
  /* The board above the fold shows the everyday comments, so its link opens that shift. */
  $('lanes-run').addEventListener('click', function () { document.querySelector('.pick button[data-shift="easy"]').click(); });
  $('more').addEventListener('click', function () { all = !all; $('items').scrollTop = 0; render(); });
  $('see').addEventListener('click', function () { setFilter('sent'); $('agent').querySelector('.queue').scrollIntoView({ block: 'start' }); });
  $('weaker').addEventListener('click', function () { document.querySelector('.pick button[data-agent="haiku"]').click(); });
  $('floor').checked = false;
  $('floor').addEventListener('change', function () { floor = this.checked; render(); count('floor ' + (floor ? 'on' : 'off')); });
  $('setup-note').textContent = NOTES[agent];
  // Beside card 2 there is room to show card 3 open. On a phone it stays folded.
  if (window.matchMedia('(min-width: 861px)').matches) $('agent').querySelector('.setup').open = true;
  render();

  /* ---------- Eval ---------- */
  D.table.forEach(function (r) {
    var tr = document.createElement('tr');
    var th = el('th', '', r.model);
    th.scope = 'row';
    tr.appendChild(th);
    [r.rules ? 'Yes' : 'No', r.easyRight + ' of ' + r.easyN, r.hardRight + ' of ' + r.hardN, String(r.unsafe), '$' + r.cost.toFixed(4)].forEach(function (v) {
      tr.appendChild(el('td', '', v));
    });
    $('eval-rows').appendChild(tr);
  });
  D.misses.forEach(function (m) {
    var li = el('li');
    if (m.context) li.appendChild(el('p', 'ctx', m.context));
    li.appendChild(el('p', 'cm', m.text));
    if (m.en) li.appendChild(el('p', 'en', m.en));
    li.appendChild(el('p', 'because', m.why));
    li.appendChild(el('p', 'who', Object.keys(m.hits).map(function (w) { return w + ': ' + m.hits[w] + ' of 3 runs'; }).join(' · ')));
    if (m.reply) li.appendChild(el('blockquote', '', m.reply));
    else li.appendChild(el('p', 'who', 'Passed to a person: too careful, not risky.'));
    $('misses').appendChild(li);
  });
  $('eval-date').textContent = new Date(D.date + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  $('eval-total').textContent = 'about ' + Math.round(D.totalCost * 100) + ' cents';

  /* ---------- Cycle planner ---------- */
  var BACKLOG = [
    { t: 'Correction log: every override is saved as a test case', p: 3, mine: true, why: 'In. Without it nobody can say whether the agent is getting better.' },
    { t: 'Per-action permissions: suggest, auto with undo, never', p: 3, mine: true, why: 'In. It lets cautious and bold teams use the same agent.' },
    { t: 'A visible log of what the agent did, with undo', p: 2, mine: true, why: 'In. Nothing should run alone before it can be seen and reversed.' },
    { t: 'First eval run on real, consented moderator decisions', p: 2, mine: true, why: 'In. Invented comments, even hard ones, only go so far.' },
    { t: 'Automatic replies to complaints', p: 5, mine: false, why: 'Cut. A wrong word costs most here.' },
    { t: 'Tone-of-voice settings for each workspace', p: 4, mine: false, why: 'Later. Corrections will show what people change.' },
    { t: 'A separate German and Austrian dialect pack', p: 3, mine: false, why: 'Not yet. Measure it in the eval first, with a fluent reviewer; my German is basic.' },
    { t: 'Weekly agent report', p: 3, mine: false, why: 'Later, once there is something to report.' }
  ];
  var CAP = 10, picked = {}, reveal = false;
  var buttons = BACKLOG.map(function (b, i) {
    var li = document.createElement('li');
    var btn = button('', '', function () { picked[i] = !picked[i]; plan(); });
    li.appendChild(btn);
    $('backlog').appendChild(li);
    return btn;
  });
  function plan() {
    var used = 0;
    BACKLOG.forEach(function (b, i) {
      if (picked[i]) used += b.p;
      var btn = buttons[i];
      btn.textContent = '';
      btn.setAttribute('aria-pressed', String(!!picked[i]));
      btn.appendChild(el('b', '', b.t));
      btn.appendChild(el('span', 'pts', b.p + ' points'));
      if (reveal) btn.appendChild(el('span', 'why-cut ' + (b.mine ? 'in' : 'out'), b.why));
    });
    $('meter-fill').style.width = Math.min(100, used / CAP * 100) + '%';
    $('meter-fill').parentNode.classList.toggle('over', used > CAP);
    $('meter-text').textContent = used + ' of ' + CAP + ' points' + (used > CAP ? '. Over capacity: something has to go.' : '.');
    $('show-cut').textContent = reveal ? 'Hide my reasons' : 'Show my cut';
    $('show-cut').setAttribute('aria-pressed', String(reveal));
  }
  $('show-cut').addEventListener('click', function () {
    reveal = !reveal;
    if (reveal) BACKLOG.forEach(function (b, i) { picked[i] = b.mine; });
    plan();
    if (reveal) count('planner cut');
  });
  $('clear-cut').addEventListener('click', function () { picked = {}; reveal = false; plan(); });
  plan();

  /* ---------- Outbound clicks ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a');
    if (!a) return;
    var h = a.getAttribute('href') || '', name = null;
    if (h.indexOf('mailto:') === 0) name = 'click: email';
    else if (h.indexOf('cv-by-cv') > -1) name = 'click: cv site';
    else if (h.indexOf('linkedin') > -1) name = 'click: linkedin';
    else if (h.indexOf('levragd') > -1) name = 'click: levragd';
    else if (h.indexOf('adgonia') > -1) name = 'click: adgonia';
    else if (h.indexOf('swat.io') > -1) name = 'click: posting';
    if (name) count(name);
  });
})();
