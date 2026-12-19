// The rules of the match and the bot. Nothing in this file touches the page.
const COLS = 17, ROWS = 11, TURNS = 20, GOALS = 3, ACTIONS = 5;
const rnd = (n) => Math.floor(Math.random() * n);
const pickOne = (list) => list[rnd(list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/* ---------- squads ---------- */
let nextId = 1;
function makePlayer(pos, [name, num, r, pace, pass, shoot, def]) {
  return { id: 'p' + nextId++ + '-' + rnd(1e6), pos, name, num, r, pace, pass, shoot, def, keep: pos === 'GK' ? r : 20, price: priceOf(r) };
}
function priceOf(r) {
  const p = r >= 90 ? 150 + (r - 90) * 12 : r >= 85 ? 90 + (r - 85) * 13 : r >= 78 ? 45 + (r - 78) * 6 : 25;
  return Math.round(p / 5) * 5;
}
function makeAcademy(pos, used = []) {
  const wonder = Math.random() < 0.1, roll = () => (wonder ? 80 + rnd(10) : 40 + rnd(26));
  const name = pickOne(ACADEMY_NAMES.filter((n) => !used.includes(n)));
  const main = roll(), p = makePlayer(pos, [name, 20 + rnd(70), main, roll(), roll(), roll(), roll()]);
  if (pos === 'DEF') p.def = main;
  if (pos === 'ATT') p.shoot = main;
  if (pos === 'MID') p.pass = main;
  return Object.assign(p, { academy: true, wonder, price: 0 });
}

/* ---------- formations ---------- */
const FORMATIONS = { '4 4 2': [4, 4, 2], '4 3 3': [4, 3, 3], '3 5 2': [3, 5, 2], '3 4 3': [3, 4, 3], '5 3 2': [5, 3, 2] };
const SPREAD = { 1: [5], 2: [3, 7], 3: [2, 5, 8], 4: [1, 4, 6, 9], 5: [1, 3, 5, 7, 9] };
function slotsFor(name) {
  const [d, m, a] = FORMATIONS[name], line = (role, n, x) => SPREAD[n].map((y) => ({ role, x, y }));
  return [{ role: 'GK', x: 0, y: 5 }, ...line('DEF', d, 2), ...line('MID', m, 5), ...line('ATT', a, 7)];
}
function autoPick(team) {
  const left = [...team.squad].sort((a, b) => b.r - a.r);
  const take = (test) => { const i = left.findIndex(test); return i < 0 ? null : left.splice(i, 1)[0]; };
  const slots = slotsFor(team.formation);
  team.line = slots.map((s) => take((p) => p.pos === s.role));
  team.line = team.line.map((p, i) => (p || take((q) => (slots[i].role === 'GK') === (q.pos === 'GK')) || take(() => true)).id);
}
function bestFormation(team) {
  let best = null;
  for (const f of Object.keys(FORMATIONS)) {
    team.formation = f; autoPick(team);
    const slots = slotsFor(f), score = team.line.reduce((sum, id, i) => { const p = team.squad.find((q) => q.id === id); return sum + p.r - (p.pos === slots[i].role ? 0 : 15); }, 0);
    if (!best || score > best.score) best = { f, score };
  }
  team.formation = best.f; autoPick(team);
}

/* ---------- setting up ---------- */
const all = (G) => [...G.teams[0].squad, ...G.teams[1].squad];
const byId = (G, id) => all(G).find((p) => p.id === id);
const onPitch = (G, t) => G.teams[t].squad.filter((p) => p.on);
const teamOf = (G, p) => (G.teams[0].squad.includes(p) ? 0 : 1);
const at = (G, x, y) => all(G).find((p) => p.on && p.x === x && p.y === y);
const keeperOf = (G, t) => onPitch(G, t).find((p) => p.role === 'GK');

function startMatch(G) {
  G.teams.forEach((team) => {
    const slots = slotsFor(team.formation);
    team.squad.forEach((p) => { const i = team.line.indexOf(p.id); Object.assign(p, { on: i >= 0, starter: i >= 0, gone: false, role: i >= 0 ? slots[i].role : null, slot: i, mods: [], miss: -1 }); });
  });
  const first = rnd(2);
  G.match = { turn: 1, first, side: first, score: [0, 0], actions: ACTIONS, owner: null, deck: shuffle(Object.keys(EVENTS)), rainUntil: 0, extra: [0, 0], varCheck: false, subs: [3, 3], active: null, scorers: [] };
  kickOff(G, first);
}
function kickOff(G, side) {
  G.teams.forEach((team, t) => {
    const slots = slotsFor(team.formation);
    onPitch(G, t).forEach((p) => { const s = slots[p.slot]; p.x = t ? 16 - s.x : s.x; p.y = s.y; });
  });
  const taker = onPitch(G, side).filter((p) => p.role === 'ATT').sort((a, b) => Math.abs(a.y - 5) - Math.abs(b.y - 5))[0];
  taker.x = 8; taker.y = 5;
  G.match.owner = taker.id;
}
// 20 turns each make 90 minutes, and the clock moves with every action
function minute(G) {
  const m = G.match, total = m.total || ACTIONS, used = clamp((total - m.actions) / total, 0, 1);
  return clamp(Math.ceil((m.turn - 1 + (m.side === m.first ? 0 : 0.5) + used * 0.5) * (90 / TURNS)), 1, 90);
}
function beginTurn(G) {
  const m = G.match;
  m.actions = m.total = ACTIONS + m.extra[m.side]; m.extra[m.side] = 0;
  onPitch(G, m.side).forEach((p) => { p.moved = false; p.tackled = false; });
}

/* ---------- numbers ---------- */
function stat(G, p, key) {
  const m = G.match;
  let v = p[key];
  if (p.role && p.role !== p.pos) v -= 15;
  if (key === 'pace' && p.starter && m.turn > 12) v -= 10;
  p.mods.forEach((mod) => { if (m.turn <= mod.until) v += mod.by; });
  return clamp(v, 1, 110);
}
// Chance that a roll of 1 to 100 plus a beats a roll plus b, ties going to b
function duel(a, b) {
  const g = Math.round(a - b);
  if (g >= 100) return 1;
  if (g <= -99) return 0;
  return g > 0 ? 1 - ((100 - g) * (101 - g)) / 20000 : ((100 + g) * (99 + g)) / 20000;
}
const isOut = (G, p) => p.miss === G.match.turn;
function between(a, b) {
  const n = dist(a, b), cells = [];
  for (let i = 1; i < n; i++) cells.push({ x: Math.round(a.x + ((b.x - a.x) * i) / n), y: Math.round(a.y + ((b.y - a.y) * i) / n) });
  return cells;
}
function inTheWay(G, a, b, t) { return between(a, b).map((c) => at(G, c.x, c.y)).filter((p) => p && teamOf(G, p) !== t); }
// Every square after the first costs about 12%, so 5 squares is about 50%. Weaker passers lose a little more
function passBase(G, p, d) {
  const loss = 12.5 + (90 - stat(G, p, 'pass')) / 8;
  let c = d <= 1 ? 100 : 100 - loss * (d - 1);
  if (G.match.rainUntil >= G.match.turn) c -= 10;
  return clamp(c, 5, 100) / 100;
}
function passOdds(G, p, to) {
  return inTheWay(G, p, to, teamOf(G, p)).reduce((c, foe) => c * duel(stat(G, p, 'pass'), stat(G, foe, 'def') - 10), passBase(G, p, dist(p, to)));
}
function tackleOdds(G, p, foe) { return duel(stat(G, p, 'def'), (stat(G, foe, 'pace') + stat(G, foe, 'pass')) / 2); }
// Squares from goal: the line counts as 1, the edge of the box is 3
function goalDist(p, t) { const dx = t ? p.x + 1 : COLS - p.x, dy = Math.max(0, Math.abs(p.y - 5) - 1); return Math.max(dx, dy); }
const SHOT = [0, 0.9, 0.7, 0.5, 0.35, 0.2, 0.09, 0.06];
function shotOdds(G, p, t) {
  const keeper = keeperOf(G, 1 - t), d = goalDist(p, t), k = SHOT[Math.min(d, 7)];
  return clamp(k * (1 + (stat(G, p, 'shoot') - stat(G, keeper, 'keep') - 4) * 0.012), 0.02, 0.95);
}
function speed(G, p) {
  const base = clamp(Math.round(stat(G, p, 'pace') / 18), 1, 6);
  return p.role === 'GK' ? Math.min(2, base) : G.match.owner === p.id ? Math.min(3, base) : base;
}
function reach(G, p) {
  if (p.moved || isOut(G, p)) return [];
  const t = teamOf(G, p), seen = new Set([p.x + ',' + p.y]), out = [];
  let edge = [p];
  for (let step = 0; step < speed(G, p); step++) {
    const next = [];
    for (const c of edge) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const x = c.x + dx, y = c.y + dy, k = x + ',' + y;
      if (seen.has(k) || x < 0 || y < 0 || x >= COLS || y >= ROWS || at(G, x, y)) continue;
      if (p.role === 'GK' && ((t ? 16 - x : x) > 2 || y < 2 || y > 8)) continue;
      seen.add(k); next.push({ x, y }); out.push({ x, y });
    }
    edge = next;
  }
  return out;
}
function canTackle(G, p) {
  const o = byId(G, G.match.owner);
  return o && teamOf(G, o) !== teamOf(G, p) && o.role !== 'GK' && !p.tackled && !isOut(G, p) && p.role !== 'GK' && dist(p, o) === 1;
}

/* ---------- actions ---------- */
function doMove(G, p, x, y) { p.x = x; p.y = y; p.moved = true; G.match.actions--; }
function doPass(G, p, to) {
  const m = G.match, t = teamOf(G, p);
  m.actions--;
  for (const foe of inTheWay(G, p, to, t)) {
    if (Math.random() >= duel(stat(G, p, 'pass'), stat(G, foe, 'def') - 10)) { m.owner = foe.id; return { ok: false, text: `${foe.name} cuts out the pass to ${to.name}` }; }
  }
  if (Math.random() < passBase(G, p, dist(p, to))) { m.owner = to.id; return { ok: true, text: `${p.name} finds ${to.name}` }; }
  // A bad pass drops near the target and the closest player gets there first
  const spots = [];
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) {
    const c = { x: to.x + dx, y: to.y + dy };
    if (Math.max(Math.abs(dx), Math.abs(dy)) === 2 && c.x >= 0 && c.y >= 0 && c.x < COLS && c.y < ROWS && !at(G, c.x, c.y)) spots.push(c);
  }
  const spot = pickOne(spots) || { x: to.x, y: to.y };
  const near = all(G).filter((q) => q.on && q !== p && !isOut(G, q)).sort((a, b) => dist(a, spot) - dist(b, spot) || (teamOf(G, a) === t) - (teamOf(G, b) === t))[0];
  if (near.role !== 'GK' && dist(near, spot) <= 2 && !at(G, spot.x, spot.y)) { near.x = spot.x; near.y = spot.y; }
  m.owner = near.id;
  return { ok: teamOf(G, near) === t, text: `${p.name} misses ${to.name}. ${near.name} gets to it first` };
}
function doTackle(G, p) {
  const m = G.match, foe = byId(G, m.owner), win = Math.random() < tackleOdds(G, p, foe);
  m.actions--; p.tackled = true;
  if (win) m.owner = p.id;
  return { ok: win, text: win ? `${p.name} wins the ball from ${foe.name}` : `${foe.name} rides the tackle from ${p.name}` };
}
function doSub(G, off, on, free) {
  Object.assign(on, { on: true, x: off.x, y: off.y, role: off.role, slot: off.slot, moved: true, tackled: false, starter: false, mods: [], miss: -1 });
  Object.assign(off, { on: false, gone: true });
  const m = G.match, t = teamOf(G, on);
  if (m.owner === off.id) m.owner = on.id;
  if (!free) { m.actions--; m.subs[t]--; }
}
const bench = (G, t) => G.teams[t].squad.filter((p) => !p.on && !p.gone);
// result is goal, saved, wide, post or block. Returns true when the match needs a kick off
function finishShot(G, p, result, blocker) {
  const m = G.match, t = teamOf(G, p);
  m.actions = 0;
  if (result === 'goal') { m.score[t]++; m.scorers.push({ t, name: p.name, turn: m.turn, min: minute(G) }); kickOff(G, 1 - t); return true; }
  m.owner = (result === 'block' && blocker ? blocker : keeperOf(G, 1 - t)).id;
  return false;
}
// Moves on to the next side. Returns 'event', 'end' or 'turn'
function endTurn(G) {
  const m = G.match;
  if (Math.max(...m.score) >= GOALS) return 'end';
  if (m.side === m.first) { m.side = 1 - m.side; beginTurn(G); return 'turn'; }
  if (m.turn >= TURNS) return 'end';
  m.turn++; m.side = m.first; beginTurn(G);
  return (m.turn - 1) % 4 === 0 ? 'event' : 'turn';
}

/* ---------- event cards ---------- */
function drawEvent(G) {
  const m = G.match, kind = m.deck.pop(), last = m.turn + 2, e = { kind };
  const t = rnd(2), p = pickOne(onPitch(G, t));
  const level = m.score[0] === m.score[1], behind = m.score[0] < m.score[1] ? 0 : 1, name = (i) => G.teams[i].name;
  m.active = { kind, until: last };
  if (kind === 'injury') { Object.assign(e, { player: p.id, text: `${p.name} (${name(t)}) is hurt.` }); m.active.until = m.turn; }
  if (kind === 'knock') { p.miss = m.turn; m.active.until = m.turn; e.text = `${p.name} (${name(t)}) sits out this turn.`; }
  if (kind === 'rain') { m.rainUntil = last; e.text = 'The pitch is soaked. Keep your passes short.'; }
  if (kind === 'crowd') { m.extra[t]++; e.text = `${name(t)} get 1 extra action.`; m.active.until = m.turn; }
  if (kind === 'fire') { p.mods.push({ by: 15, until: last }); e.text = `${p.name} (${name(t)}) is on fire.`; }
  if (kind === 'rumour') { p.mods.push({ by: -10, until: last }); e.text = `${p.name} (${name(t)}) has his mind on other things.`; }
  if (kind === 'var') { m.varCheck = true; m.active.until = 99; e.text = 'The next goal will be checked.'; }
  if (kind === 'speech') { if (level) { m.extra[0]++; m.extra[1]++; } else m.extra[behind] += 2; m.active.until = m.turn; e.text = level ? 'It is level, so both teams get 1 extra action.' : `${name(behind)} get 2 extra actions.`; }
  if (kind === 'crowd' || kind === 'speech') { m.actions += m.extra[m.side]; m.total = m.actions; m.extra[m.side] = 0; }
  return e;
}
function injury(G, p, replacement) {
  if (replacement) { doSub(G, p, replacement, true); replacement.moved = false; return `${replacement.name} comes on for ${p.name}.`; }
  if (p.role === 'GK') { const kid = makeAcademy('GK', all(G).map((q) => q.name)); kid.temp = true; G.teams[teamOf(G, p)].squad.push(kid); doSub(G, p, kid, true); kid.moved = false; return `Academy keeper ${kid.name} comes on for ${p.name}.`; }
  p.mods.push({ by: -20, until: 99 });
  return `${p.name} plays on, but he is struggling.`;
}

/* ---------- the bot in a match ---------- */
// How useful the ball is at a spot: mostly the chance of scoring from there
function worth(G, p, c, t, canShoot) {
  const d = goalDist(c, t), k = SHOT[Math.min(d, 7)] * (1 + (stat(G, p, 'shoot') - 88) * 0.01);
  const foes = onPitch(G, 1 - t).filter((q) => q.role !== 'GK' && dist(q, c) === 1).length;
  return k * (canShoot ? 0.85 : 0.35) + (17 - d) * 0.012 - foes * (canShoot ? 0.015 : 0.05);
}
function botAction(G) {
  const m = G.match, t = m.side, mine = onPitch(G, t).filter((p) => !isOut(G, p)), o = byId(G, m.owner);
  const noise = { Easy: 0.22, Medium: 0.07, Hard: 0.015 }[G.level] || 0.07, jitter = () => (Math.random() - 0.5) * noise;
  if (m.actions <= 0) return { t: 'end' };
  const options = [];
  if (m.turn > 12 && m.subs[t] > 0) {
    for (const on of bench(G, t)) for (const off of mine) if (off.starter && off.pos !== 'GK' && on.pos === off.role && on.r >= off.r - 3) options.push({ t: 'sub', p: off, on, v: 0.06 + (on.r - off.r) * 0.01 });
  }
  if (teamOf(G, o) === t) {
    const left = m.actions, stay = worth(G, o, o, t, left > 1);
    if (goalDist(o, t) <= 6) options.push({ t: 'shoot', p: o, v: shotOdds(G, o, t) - (left > 2 ? 0.1 : 0) + jitter() });
    options.push({ t: 'end', v: worth(G, o, o, t, false) });
    for (const c of reach(G, o)) options.push({ t: 'move', p: o, ...c, v: worth(G, o, c, t, left > 1) * 0.97 + jitter() });
    for (const q of mine) {
      if (q === o) continue;
      const odds = passOdds(G, o, q);
      let best = worth(G, q, q, t, left > 1);
      if (!q.moved && left > 2) best = Math.max(best, ...near(reach(G, { ...q }), q, 3).map((c) => worth(G, q, c, t, true) * 0.95));
      options.push({ t: 'pass', p: o, q, v: odds * best - (1 - odds) * 0.14 + jitter() });
    }
    // Send a runner forward when there are actions to spare
    if (left > 2) for (const q of mine) {
      if (q === o || q.moved || q.role === 'GK' || q.role === 'DEF') continue;
      for (const c of reach(G, q)) {
        if (dist(o, c) > 4) continue;
        const odds = passOdds(G, o, { ...q, ...c }), v = (odds * worth(G, q, c, t, true) - (1 - odds) * 0.14) * 0.96;
        if (v > stay) options.push({ t: 'move', p: q, ...c, v: v + jitter() });
      }
    }
  } else {
    for (const p of mine) if (canTackle(G, p)) options.push({ t: 'tackle', p, v: 0.4 + tackleOdds(G, p, o) + jitter() });
    const own = { x: t ? 16 : 0, y: 5 }, danger = o.role === 'GK' ? null : o;
    for (const p of mine) {
      if (p.moved || p.role === 'GK') continue;
      for (const c of reach(G, p)) {
        let v = -0.02 * dist(p, c);
        if (danger) {
          const d = dist(c, danger), between = Math.abs(c.x - own.x) <= Math.abs(danger.x - own.x);
          v += d === 1 ? 0.3 + (p.tackled ? 0 : stat(G, p, 'def') / 400) : d === 2 ? 0.08 : 0;
          if (between) v += 0.12;
          if (c.y >= 4 && c.y <= 6 && between && d <= 2) v += 0.08;
          if (p.role === 'ATT') v -= 0.15;
          const now = dist(p, danger) === 1;
          if (now) v -= 0.35;
        } else {
          const home = slotsFor(G.teams[t].formation)[p.slot], hx = t ? 16 - home.x : home.x;
          v += (Math.abs(p.x - hx) - Math.abs(c.x - hx) + Math.abs(p.y - home.y) - Math.abs(c.y - home.y)) * 0.05;
        }
        if (v > 0.1) options.push({ t: 'move', p, ...c, v: v + jitter() });
      }
    }
  }
  return options.sort((a, b) => b.v - a.v)[0] || { t: 'end' };
}
const near = (cells, p, n) => cells.filter((c) => dist(c, p) <= n);

/* ---------- the bot in the draft ---------- */
const DRAFT = ['GK', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'ATT', 'ATT', 'WILD', 'WILD', 'BENCH', 'BENCH', 'BENCH'];
function botValue(G, team, p, round) {
  const left = DRAFT.length - round, spare = team.money / left, starter = round < 11;
  return (p.r - 70) * (starter ? 6.2 : 2.2) + Math.min(60, spare * 0.35) + ({ Easy: 45, Medium: 0, Hard: -10 }[G.level] || 0);
}
function botPick(G, team, cards, round) {
  const noise = { Easy: 70, Medium: 22, Hard: 6 }[G.level] || 22, left = DRAFT.length - round;
  const keepBack = (left - 1) * (round < 10 ? 38 : 12);
  const best = cards.filter((c) => c.price <= Math.max(team.money - keepBack, team.money * 0.22))
    .map((c) => ({ c, v: botValue(G, team, c, round) - c.price + 40 + (Math.random() - 0.5) * noise * 2 })).sort((a, b) => b.v - a.v)[0];
  return best && best.v > 0 ? best.c : null;
}
function botLimit(G, team, p, round) {
  const left = DRAFT.length - round, cap = team.money - (left - 1) * 25;
  return Math.min(cap, p.price * (1.08 + Math.random() * 0.35) + ({ Easy: 25, Medium: 5, Hard: -5 }[G.level] || 0));
}
