// The rules of the match and the bot. Nothing in this file touches the page.
const COLS = 17, ROWS = 11, TURNS = 20, GOALS = 3, ACTIONS = 5, RUNS = 3, EXTRA = 4; // RUNS is how often a player can move in one turn, EXTRA is the number of turns in extra time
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
// Each row of a formation is [role, how many, column from your goal, optional rows across]
const FORMATIONS = {
  '4 4 2': [['DEF', 4, 2], ['MID', 4, 5], ['ATT', 2, 7]],
  '4 3 3': [['DEF', 4, 2], ['MID', 3, 5], ['ATT', 3, 7]],
  '4 2 3 1': [['DEF', 4, 2], ['MID', 2, 4], ['MID', 3, 6], ['ATT', 1, 7]],
  '4 1 4 1': [['DEF', 4, 2], ['MID', 1, 3], ['MID', 4, 5], ['ATT', 1, 7]],
  '4 5 1': [['DEF', 4, 2], ['MID', 5, 5], ['ATT', 1, 7]],
  '4 3 2 1': [['DEF', 4, 2], ['MID', 3, 4], ['ATT', 2, 6], ['ATT', 1, 7]],
  '4 4 1 1': [['DEF', 4, 2], ['MID', 4, 4], ['ATT', 1, 6], ['ATT', 1, 7, [5]]],
  '4 1 2 1 2': [['DEF', 4, 2], ['MID', 1, 3], ['MID', 2, 4, [2, 8]], ['MID', 1, 6], ['ATT', 2, 7]],
  '3 5 2': [['DEF', 3, 2], ['MID', 5, 5], ['ATT', 2, 7]],
  '3 4 3': [['DEF', 3, 2], ['MID', 4, 5], ['ATT', 3, 7]],
  '3 4 2 1': [['DEF', 3, 2], ['MID', 4, 4], ['ATT', 2, 6], ['ATT', 1, 7]],
  '5 3 2': [['DEF', 5, 2], ['MID', 3, 5], ['ATT', 2, 7]],
  '5 4 1': [['DEF', 5, 2], ['MID', 4, 5], ['ATT', 1, 7]],
  '5 2 3': [['DEF', 5, 2], ['MID', 2, 4], ['ATT', 3, 7]],
};
const SPREAD = { 1: [5], 2: [3, 7], 3: [2, 5, 8], 4: [1, 4, 6, 9], 5: [1, 3, 5, 7, 9] };
function slotsFor(name) {
  const rows = FORMATIONS[name] || FORMATIONS['4 4 2'];
  return [{ role: 'GK', x: 0, y: 5 }, ...rows.flatMap(([role, n, x, ys]) => (ys || SPREAD[n]).map((y) => ({ role, x, y })))];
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
  G.match.owner = taker.id; G.match.mustPass = side; // a kick off starts with a pass
}
// 20 turns each make 90 minutes, and the clock moves with every action
function minute(G) {
  const m = G.match, total = m.total || ACTIONS, used = clamp((total - m.actions) / total, 0, 1);
  const at = m.turn - 1 + (m.side === m.first ? 0 : 0.5) + used * 0.5, full = m.over ? m.length - EXTRA : m.length || TURNS;
  return m.over ? clamp(90 + Math.ceil((at - full) * (30 / EXTRA)), 91, 120) : clamp(Math.ceil(at * (90 / full)), 1, 90);
}
function beginTurn(G) {
  const m = G.match;
  m.actions = m.total = ACTIONS + m.extra[m.side]; m.extra[m.side] = 0;
  onPitch(G, m.side).forEach((p) => { p.runs = 0; p.moved = false; p.tackled = false; });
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
// Every square after the first costs about 6%, so 6 squares is about 70%. Weaker passers lose a little more
function passBase(G, p, d) {
  const loss = 6 + (90 - stat(G, p, 'pass')) / 15;
  let c = d <= 1 ? 100 : 100 - loss * (d - 1);
  if (G.match.rainUntil >= G.match.turn) c -= 10;
  return clamp(c, 5, 100) / 100;
}
// Each opponent standing next to a player makes him harder to find
const marking = (G, to, t) => Math.max(0.6, 1 - 0.1 * onPitch(G, 1 - t).filter((q) => dist(q, to) === 1).length);
function passOdds(G, p, to) {
  return inTheWay(G, p, to, teamOf(G, p)).reduce((c, foe) => c * duel(stat(G, p, 'pass'), stat(G, foe, 'def') - 10), passBase(G, p, dist(p, to)) * marking(G, to, teamOf(G, p)));
}
// A long ball sails over everyone, but it is harder to place and to bring down with opponents close by
const LOB_MIN = 3;
function lobOdds(G, p, to) {
  const t = teamOf(G, p), crowd = onPitch(G, 1 - t).filter((q) => dist(q, to) === 1).length;
  let c = 94 - (7 + (90 - stat(G, p, 'pass')) / 12) * (dist(p, to) - 1) - crowd * 9 + (G.match.corner ? 12 : 0);
  // A corner into the box is 65%. A keeper's long ball is 85% up to halfway, then drops 7% a square, and each marker costs him 5%
  if (G.match.corner && inBox(to, t)) c = 65;
  else if (p.role === 'GK') c = 85 - Math.max(0, t ? 8 - to.x : to.x - 8) * 7 - crowd * 5;
  if (G.match.rainUntil >= G.match.turn) c -= 10;
  return clamp(c, 5, 95) / 100;
}
const inBox = (p, t) => (t ? p.x <= 2 : p.x >= 14) && p.y >= 2 && p.y <= 8; // the box that team t attacks
const isFree = (G, p) => G.match.free === p.id;
const foulOdds = (G, p) => clamp(0.34 - stat(G, p, 'def') * 0.0022, 0.1, 0.3); // how often a missed tackle is a foul
function tackleOdds(G, p, foe) { return duel(stat(G, p, 'def'), (stat(G, foe, 'pace') + stat(G, foe, 'pass')) / 2); }
// Squares from goal: the line counts as 1, the edge of the box is 3
function goalDist(p, t) { const dx = t ? p.x + 1 : COLS - p.x, dy = Math.max(0, Math.abs(p.y - 5) - 1); return Math.max(dx, dy); }
const SHOT = [0, 0.9, 0.7, 0.5, 0.35, 0.2, 0.09, 0.06];
function shotOdds(G, p, t) {
  const keeper = keeperOf(G, 1 - t), d = goalDist(p, t), k = SHOT[Math.min(d, 7)];
  return clamp(k * (1 + (stat(G, p, 'shoot') - stat(G, keeper, 'keep') - 4) * 0.012) * (isFree(G, p) ? 0.8 : 1), 0.02, 0.95);
}
// One run is 2, 3 or 4 squares, depending on pace. The ball slows quick players down by one
function speed(G, p) {
  if (p.role === 'GK') return 2;
  const pace = stat(G, p, 'pace'), range = pace >= 86 ? 4 : pace >= 74 ? 3 : 2;
  return G.match.owner === p.id ? Math.max(2, range - 1) : range;
}
// After his first run, a player with a defender next to him can't run on with the ball
const isHeld = (G, p) => G.match.owner === p.id && p.runs > 0 && onPitch(G, 1 - teamOf(G, p)).some((q) => q.role !== 'GK' && !isOut(G, q) && dist(q, p) === 1);
function reach(G, p) {
  if (p.moved || isOut(G, p) || isHeld(G, p) || G.match.mustPass === teamOf(G, p)) return [];
  const t = teamOf(G, p), seen = new Set([p.x + ',' + p.y]), out = [];
  // A player with the ball has to stop when he runs into a defender
  const stops = G.match.owner === p.id ? onPitch(G, 1 - t).filter((q) => !isOut(G, q) && q.role !== 'GK') : [];
  let edge = [p];
  for (let step = 0; step < speed(G, p); step++) {
    const next = [];
    for (const c of edge) if (!step || !stops.some((q) => dist(q, c) === 1)) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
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
  return o && teamOf(G, o) !== teamOf(G, p) && !p.tackled && !isOut(G, p) && p.role !== 'GK' && dist(p, o) === 1;
}

/* ---------- actions ---------- */
// Match stats, kept for both teams as the game is played
function tally(G, t, k, n = 1) { const m = G.match; if (!m) return; m.st = m.st || [{}, {}]; m.st[t][k] = (m.st[t][k] || 0) + n; }
// Each action counts towards possession for the side that has the ball at that moment
const tick = (G) => { const o = byId(G, G.match.owner); if (o) tally(G, teamOf(G, o), 'own'); };
function doMove(G, p, x, y) { tick(G); if (isFree(G, p)) G.match.free = null; p.x = x; p.y = y; p.runs = (p.runs || 0) + 1; p.moved = p.runs >= RUNS; G.match.actions--; }
function doPass(G, p, to, lob) {
  const m = G.match, t = teamOf(G, p), odds = lob ? lobOdds(G, p, to) : passBase(G, p, dist(p, to)) * marking(G, to, t);
  tick(G); tally(G, t, 'tried');
  m.actions--; m.free = null; m.corner = false; m.mustPass = null;
  for (const foe of lob ? [] : inTheWay(G, p, to, t)) {
    if (Math.random() >= duel(stat(G, p, 'pass'), stat(G, foe, 'def') - 10)) { m.owner = foe.id; tally(G, 1 - t, 'inter'); return { ok: false, text: `${foe.name} cuts out the pass to ${to.name}` }; }
  }
  if (Math.random() < odds) { m.owner = to.id; tally(G, t, 'passes'); return { ok: true, text: `${p.name} ${lob ? 'picks out' : 'finds'} ${to.name}` }; }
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
  const m = G.match, foe = byId(G, m.owner), win = Math.random() < tackleOdds(G, p, foe), t = teamOf(G, p);
  tick(G); tally(G, t, 'tackles');
  m.actions--; p.tackled = true;
  if (win) { m.owner = p.id; tally(G, t, 'won'); }
  else if (Math.random() < foulOdds(G, p)) {
    const pen = inBox(foe, teamOf(G, foe));
    tally(G, t, 'fouls'); if (pen) tally(G, 1 - t, 'pens');
    if (!pen) freeKick(G, foe);
    m.actions = 0;
    return { ok: false, foul: pen ? 'pen' : 'free', foe: foe.id, text: `${p.name} brings down ${foe.name}. ${pen ? 'Penalty!' : 'Free kick'}` };
  }
  return { ok: win, text: win ? `${p.name} wins the ball from ${foe.name}` : `${foe.name} rides the tackle from ${p.name}` };
}
/* ---------- set pieces ---------- */
// The closest empty square to c that passes the test
// A new shape in the middle of a match: each man takes the slot that suits him best.
// With apply, they move into it, up or back with the ball, and the rest of the turn is used up
function reshape(G, t, f, apply = false) {
  const slots = slotsFor(f), free = onPitch(G, t).filter((p) => !isOut(G, p)), plan = [];
  const pick = (s) => { for (const test of [(p) => p.pos === s.role && p.role === s.role, (p) => p.pos === s.role, (p) => p.role === s.role, () => true]) { const i = free.findIndex(test); if (i >= 0) return free.splice(i, 1)[0]; } return null; };
  for (const gk of [true, false]) slots.forEach((s, i) => { if ((s.role === 'GK') === gk) { const p = pick(s); if (p) plan.push({ p, i, s }); } });
  if (!apply) return plan;
  const m = G.match, T = G.teams[t], ball = byId(G, m.owner) || { x: 8 }, rel = (x) => (t ? 16 - x : x), shift = clamp(Math.round((rel(ball.x) - 6) * 0.5), -1, 4);
  T.formation = f;
  for (const { p, i, s } of plan) { p.slot = i; p.role = s.role; T.line[i] = p.id; }
  for (const { p, s } of plan) {
    if (p.id === m.owner || s.role === 'GK') continue;
    const x = clamp(s.x + shift, 1, 14), want = { x: t ? 16 - x : x, y: s.y }, was = { x: p.x, y: p.y };
    p.x = p.y = -9; // off the board for a moment, so his own square counts as free
    Object.assign(p, freeSpot(G, want) || was);
  }
  m.actions = 0;
  return plan;
}
function freeSpot(G, c, ok = () => true) {
  let best = null;
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) if (!at(G, x, y) && ok({ x, y }) && (!best || dist({ x, y }, c) < dist(best, c))) best = { x, y };
  return best;
}
// Everyone on the other side stands two squares off the ball
function freeKick(G, p) {
  const m = G.match;
  tally(G, teamOf(G, p), 'fks');
  onPitch(G, 1 - teamOf(G, p)).filter((q) => q.role !== 'GK' && dist(q, p) < 2).forEach((q) => Object.assign(q, freeSpot(G, q, (c) => dist(c, p) >= 2)));
  m.owner = p.id; m.free = p.id; m.mustPass = teamOf(G, p);
}
// The best passer goes to the flag, the best shooters go in the box and the defenders pick them up
function cornerKick(G, t) {
  tally(G, t, 'corners');
  const m = G.match, flip = (c) => (t ? { x: 16 - c.x, y: c.y } : c), y = Math.random() < 0.5 ? 0 : 10;
  const field = (side, key) => onPitch(G, side).filter((p) => p.role !== 'GK' && !isOut(G, p)).sort((a, b) => stat(G, b, key) - stat(G, a, key));
  const taker = field(t, 'pass')[0], runners = field(t, 'shoot').filter((p) => p !== taker).slice(0, 4), markers = field(1 - t, 'def').slice(0, 5);
  const plan = [[taker, { x: 16, y }], ...runners.map((p, i) => [p, [{ x: 14, y: 4 }, { x: 14, y: 6 }, { x: 15, y: 3 }, { x: 13, y: 5 }][i]]), ...markers.map((p, i) => [p, [{ x: 15, y: 5 }, { x: 15, y: 4 }, { x: 15, y: 7 }, { x: 14, y: 2 }, { x: 13, y: 7 }][i]])].map(([p, c]) => [p, flip(c)]);
  const keeper = keeperOf(G, 1 - t); plan.push([keeper, { x: t ? 0 : 16, y: 5 }]);
  const placed = plan.map(([p]) => p);
  placed.forEach((p) => { p.x = -9; });
  for (const [p, c] of plan) { const there = at(G, c.x, c.y); if (there) { const taken = (q) => plan.some(([, k]) => k.x === q.x && k.y === q.y); Object.assign(there, freeSpot(G, there, (q) => !taken(q))); } Object.assign(p, c); }
  onPitch(G, t).forEach((p) => { p.runs = 0; p.moved = false; });
  m.owner = taker.id; m.actions = m.total = 3; m.corner = true; m.mustPass = t; m.corners = (m.corners || 0) + 1;
}
const penaltyTaker = (G, t) => onPitch(G, t).filter((p) => p.role !== 'GK').sort((a, b) => stat(G, b, 'shoot') - stat(G, a, 'shoot'))[0];

function doSub(G, off, on, free) {
  Object.assign(on, { on: true, x: off.x, y: off.y, role: off.role, slot: off.slot, runs: RUNS, moved: true, tackled: false, starter: false, mods: [], miss: -1 });
  Object.assign(off, { on: false, gone: true });
  const m = G.match, t = teamOf(G, on);
  if (m.owner === off.id) m.owner = on.id;
  if (!free) { m.actions--; m.subs[t]--; }
}
const bench = (G, t) => G.teams[t].squad.filter((p) => !p.on && !p.gone);
// result is goal, saved, corner, wide, post or block. Returns true when the match needs a kick off
function finishShot(G, p, result, blocker, kind) {
  const m = G.match, t = teamOf(G, p);
  tick(G); tally(G, t, 'shots'); tally(G, t, 'xg', kind === 'pen' ? 0.76 : shotOdds(G, p, t));
  if (['goal', 'saved', 'corner'].includes(result)) tally(G, t, 'target');
  if (result === 'saved' || result === 'corner') tally(G, 1 - t, 'saves');
  m.actions = 0; m.free = null; m.corner = false; m.mustPass = null;
  if (result === 'block' && Math.random() < 0.4) result = 'corner';
  if (result === 'corner' && m.side === t && (m.corners || 0) < 2) { cornerKick(G, t); return false; }
  if (result === 'goal') { m.score[t]++; m.scorers.push({ t, name: p.name, turn: m.turn, min: minute(G) }); kickOff(G, 1 - t); return true; }
  m.owner = (result === 'block' && blocker ? blocker : keeperOf(G, 1 - t)).id;
  return false;
}
// A quick match stops at three goals. Champions League games always go the distance
const wonEarly = (m) => !m.open && Math.max(...m.score) >= GOALS;
const isLevel = (m) => m.score[0] + (m.before?.[0] || 0) === m.score[1] + (m.before?.[1] || 0);
// Moves on to the next side. Returns 'event', 'extra', 'end' or 'turn'
function endTurn(G) {
  const m = G.match;
  m.corners = 0; m.corner = false;
  if (m.mustPass === m.side) m.mustPass = null;
  if (m.free && teamOf(G, byId(G, m.free)) === m.side) m.free = null;
  if (wonEarly(m)) return 'end';
  if (m.side === m.first) { m.side = 1 - m.side; beginTurn(G); return 'turn'; }
  let extra = false;
  if (m.turn >= (m.length || TURNS)) {
    // A cup tie that is level after both legs goes to extra time
    if (!m.decides || m.over || !isLevel(m)) return 'end';
    m.over = extra = true; m.length += EXTRA;
  }
  m.turn++; m.side = m.first; beginTurn(G);
  return extra ? 'extra' : (m.turn - 1) % 4 === 0 ? 'event' : 'turn';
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
  if (kind === 'var') { m.varCheck = true; m.active.until = 99; e.text = 'The next goal from open play will be checked.'; }
  if (kind === 'penalty') { e.pen = t; m.active.until = 0; e.text = `Handball in the box! ${name(t)} have a penalty.`; }
  if (kind === 'speech') { if (level) { m.extra[0]++; m.extra[1]++; } else m.extra[behind] += 2; m.active.until = m.turn; e.text = level ? 'It is level, so both teams get 1 extra action.' : `${name(behind)} get 2 extra actions.`; }
  if (kind === 'crowd' || kind === 'speech') { m.actions += m.extra[m.side]; m.total = m.actions; m.extra[m.side] = 0; }
  return e;
}
function injury(G, p, replacement) {
  if (replacement) { doSub(G, p, replacement, true); replacement.moved = false; replacement.runs = 0; return `${replacement.name} comes on for ${p.name}.`; }
  if (p.role === 'GK') { const kid = makeAcademy('GK', all(G).map((q) => q.name)); kid.temp = true; G.teams[teamOf(G, p)].squad.push(kid); doSub(G, p, kid, true); kid.moved = false; kid.runs = 0; return `Academy keeper ${kid.name} comes on for ${p.name}.`; }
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
  const noise = { Easy: 0.5, Medium: 0.09, Hard: 0.01 }[G.level] || 0.09, jitter = () => (Math.random() - 0.5) * noise;
  if (m.actions <= 0) return { t: 'end' };
  const options = [];
  if (m.turn > 12 && m.subs[t] > 0) {
    for (const on of bench(G, t)) for (const off of mine) if (off.starter && off.pos !== 'GK' && on.pos === off.role && on.r >= off.r - 3) options.push({ t: 'sub', p: off, on, v: 0.06 + (on.r - off.r) * 0.01 });
  }
  if (teamOf(G, o) === t) {
    const left = m.actions, stay = worth(G, o, o, t, left > 1);
    if (goalDist(o, t) <= 6) options.push({ t: 'shoot', p: o, v: shotOdds(G, o, t) - (left > 2 && !isFree(G, o) ? 0.1 : 0) + (isFree(G, o) ? 0.08 : 0) + jitter() });
    options.push({ t: 'end', v: worth(G, o, o, t, false) });
    for (const c of reach(G, o)) options.push({ t: 'move', p: o, ...c, v: worth(G, o, c, t, left > 1) * 0.97 + jitter() });
    for (const q of mine) {
      if (q === o) continue;
      const odds = passOdds(G, o, q);
      let best = worth(G, q, q, t, left > 1);
      if (!q.moved && left > 2) best = Math.max(best, ...near(reach(G, { ...q }), q, 5).map((c) => worth(G, q, c, t, true) * 0.95));
      options.push({ t: 'pass', p: o, q, v: odds * best - (1 - odds) * 0.14 + jitter() });
      if (dist(o, q) >= LOB_MIN) { const over = lobOdds(G, o, q); options.push({ t: 'lob', p: o, q, v: over * best - (1 - over) * 0.14 + jitter() }); }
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
    for (const p of mine) if (canTackle(G, p)) options.push({ t: 'tackle', p, v: 0.4 + tackleOdds(G, p, o) - (inBox(o, 1 - t) ? foulOdds(G, p) * (1 - tackleOdds(G, p, o)) : 0) + jitter() });
    // A real shape: one player presses the ball, a few mark the runners nearest goal, the rest hold their places and shift with the ball
    const own = { x: t ? 16 : 0, y: 5 }, dir = t ? -1 : 1, danger = o.role === 'GK' ? null : o, rel = (x) => (t ? 16 - x : x);
    const field = mine.filter((p) => p.role !== 'GK'), free = [...field], jobs = new Map();
    const goalSide = (q) => ({ x: clamp(q.x - dir, 1, 15), y: q.y + (Math.abs(q.y - 5) > 2 ? Math.sign(5 - q.y) : 0) });
    const take = (cell) => { free.sort((a, b) => dist(a, cell) - dist(b, cell)); return free.shift(); };
    // Someone always closes down the ball, the keeper included
    const presser = take(o);
    if (presser) jobs.set(presser.id, { cell: danger ? goalSide(o) : { x: o.x, y: o.y }, press: true });
    if (danger) {
      const threats = onPitch(G, 1 - t).filter((q) => q !== o && q.role !== 'GK' && goalDist(q, 1 - t) <= 9).sort((a, b) => goalDist(a, 1 - t) - goalDist(b, 1 - t)).slice(0, 3);
      for (const q of threats) { const p = take(q); if (p) jobs.set(p.id, { cell: goalSide(q) }); }
    }
    const slots = slotsFor(G.teams[t].formation), shift = danger ? Math.round((rel(danger.x) - 8) * 0.5) : 1;
    for (const p of free) {
      const home = slots[p.slot] || { x: 5, y: 5 }, low = { DEF: 2, MID: 4, ATT: 6 }[p.role] || 3;
      let x = clamp(home.x + shift, low, 14);
      if (danger && p.role === 'DEF') x = Math.max(1, Math.min(x, rel(danger.x) - 1));
      const y = clamp(Math.round(home.y + ((danger ? danger.y : 5) - home.y) * 0.25), 0, 10);
      jobs.set(p.id, { cell: { x: t ? 16 - x : x, y } });
    }
    // Team mates bunched together leave gaps elsewhere
    const crowd = (c, p) => field.filter((q) => q !== p && dist(q, c) <= 1).length;
    for (const p of field) {
      if (p.moved) continue;
      const job = jobs.get(p.id), T = job.cell;
      for (const c of reach(G, p)) {
        let v = (dist(p, T) - dist(c, T)) * 0.08 - 0.012 * dist(p, c) + (crowd(p, p) - crowd(c, p)) * 0.05;
        if (job.press) v += (dist(c, o) === 1 ? 0.3 : 0) - (dist(p, o) === 1 ? 0.3 : 0) + (danger && between(danger, own).some((s) => dist(s, c) === 0) ? 0.1 : 0);
        if (v > 0.05) options.push({ t: 'move', p, ...c, v: v + jitter() });
      }
    }
  }
  // At a restart the ball has to be played, so ending the turn or running is off the table
  const pick = m.mustPass === t ? options.filter((x) => ['pass', 'lob', 'shoot'].includes(x.t)) : options;
  return (pick.length ? pick : options).sort((a, b) => b.v - a.v)[0] || { t: 'end' };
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
