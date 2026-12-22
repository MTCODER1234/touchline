// Champions League mode: a 36 team league phase, then two legged knockouts and a final.
// You play in Bodø/Glimt's place. Strengths are our own opinion, so change whatever you like.
// name, short code, strength, shirt colour, shorts colour
const CLUBS = [
  ['Real Madrid', 'RMA', 92, '#FFFFFF', '#FFFFFF'], ['Barcelona', 'BAR', 91, '#22408F', '#22408F'], ['Paris Saint-Germain', 'PSG', 92, '#14295C', '#14295C'],
  ['Como', 'COM', 82, '#1D4FA3', '#1D4FA3'], ['Real Betis', 'BET', 82, '#1E8A4C', '#FFFFFF'], ['Borussia Dortmund', 'BVB', 84, '#F7D117', '#1B2233'],
  ['Liverpool', 'LIV', 90, '#C8202F', '#C8202F'], ['Sporting CP', 'SPO', 84, '#1E7A46', '#1B2233'], ['Arsenal', 'ARS', 91, '#D8232A', '#FFFFFF'],
  ['Aston Villa', 'AVL', 85, '#7B1E3A', '#FFFFFF'], ['Manchester City', 'MCI', 90, '#6CB4E8', '#FFFFFF'], ['Galatasaray', 'GAL', 82, '#E8A317', '#A3202F'],
  ['Inter Milan', 'INT', 88, '#1B3FA0', '#1B2233'], ['Porto', 'POR', 82, '#2A5CC4', '#2A5CC4'], ['Club Brugge', 'BRU', 79, '#1A4FA0', '#1B2233'],
  ['Villarreal', 'VIL', 82, '#F5D921', '#F5D921'], ['Fenerbahçe', 'FEN', 80, '#1B2F6B', '#FFFFFF'], ['Bayern Munich', 'BAY', 91, '#D11D2E', '#D11D2E'],
  ['Atlético Madrid', 'ATM', 87, '#C9252C', '#22408F'], ['Manchester United', 'MUN', 86, '#D21F26', '#FFFFFF'], ['Shakhtar Donetsk', 'SHA', 76, '#F08A1D', '#1B2233'],
  ['LASK', 'LAS', 71, '#1B2233', '#1B2233'], ['VfB Stuttgart', 'VFB', 81, '#FFFFFF', '#FFFFFF'], ['Viking', 'VIK', 70, '#17356B', '#FFFFFF'],
  ['Napoli', 'NAP', 86, '#3AA0DC', '#FFFFFF'], ['RB Leipzig', 'RBL', 82, '#FFFFFF', '#D21F26'], ['Lille', 'LIL', 80, '#D3202E', '#17356B'],
  ['You', 'YOU', 80, '#FFFFFF', '#FFFFFF'], ['Roma', 'ROM', 84, '#8E1F2F', '#FFFFFF'], ['Lens', 'LEN', 78, '#E9B824', '#1B2233'],
  ['PSV Eindhoven', 'PSV', 80, '#E1262D', '#FFFFFF'], ['Slavia Prague', 'SLA', 75, '#D6232B', '#FFFFFF'], ['AEK Athens', 'AEK', 74, '#F2C318', '#1B2233'],
  ['Feyenoord', 'FEY', 78, '#D9232E', '#1B2233'], ['Sabah', 'SAB', 66, '#2C7FC0', '#FFFFFF'], ['Slovan Bratislava', 'SLO', 67, '#4AA3DF', '#4AA3DF'],
];
const club = (code) => CLUBS.findIndex((c) => c[1] === code), YOU = club('YOU'), GAMES = 8;
// The real 2026/27 fixtures, home side first, with the real scores for the first six matchdays
const SEASON = [
  'AEK-LAS 1-0,BRU-AVL 2-3,BVB-VIL 3-2,POR-MCI 0-2,LIL-BET 2-3,RMA-INT 2-1,BAR-FEY 5-1,VFB-VIK 3-1,LIV-ATM 2-1,PSG-SLO 6-1,SPO-GAL 3-1,NAP-ARS 0-1,FEN-ROM 1-1,PSV-SHA 1-1,COM-RBL 4-1,BAY-YOU 5-0,MUN-SAB 4-0,SLA-LEN 2-3',
  'LEN-SPO 0-2,SAB-SLA 2-0,ARS-LIL 3-0,ATM-MUN 2-0,INT-BRU 3-4,GAL-BAR 1-4,RBL-PSV 1-0,VIK-BAY 3-3,VIL-NAP 3-1,FEY-COM 3-2,LAS-LIV 3-6,ROM-RMA 3-4,AVL-FEN 6-0,SHA-AEK 3-1,YOU-BVB 1-0,MCI-PSG 2-4,BET-POR 3-2,SLO-VFB 0-3',
  'FEN-SLA 2-2,SAB-BVB 1-2,ROM-SLO 4-0,POR-PSV 0-1,LIV-VIL 4-3,MCI-AEK 5-1,PSG-BAR 4-2,NAP-YOU 4-3,VFB-ATM 1-1,COM-MUN 4-1,LIL-GAL 2-4,AVL-VIK 3-1,BRU-LEN 3-0,BAY-ARS 2-2,INT-SHA 1-0,RMA-RBL 4-1,BET-FEY 1-0,SPO-LAS 2-3',
  'SHA-SPO 0-1,GAL-VFB 2-0,ATM-BAY 0-2,BAR-AVL 3-0,FEY-INT 0-3,YOU-LIL 0-0,LAS-SLO 4-0,MUN-ROM 3-2,VIL-PSG 0-6,AEK-RMA 2-3,FEN-LIV 3-2,BVB-BET 2-1,POR-NAP 4-1,PSV-BRU 1-2,RBL-MCI 2-3,LEN-COM 1-9,SLA-ARS 1-2,VIK-SAB 4-1',
  'YOU-LAS 1-0,GAL-AVL 1-0,ARS-BVB 1-1,COM-AEK 1-0,FEY-POR 0-1,MCI-NAP 2-2,RBL-LEN 3-1,RMA-PSV 5-1,SLO-BET 0-2,SAB-BAR 1-4,SLA-VIL 0-1,ATM-VIK 2-0,BRU-LIV 0-3,INT-VFB 2-0,SHA-FEN 0-1,LIL-BAY 2-1,PSG-ROM 2-2,SPO-MUN 2-2',
  'VIK-FEY 3-2,VIL-SAB 4-2,AEK-GAL 3-3,ROM-SPO 0-0,AVL-PSG 1-1,BAR-MCI 2-1,BAY-SLA 3-5,MUN-RBL 1-1,NAP-BRU 2-1,BET-COM 0-0,SLO-SHA 0-3,ARS-RMA 2-4,BVB-INT 2-1,LAS-FEN 2-2,LIV-POR 1-2,PSV-ATM 1-1,LEN-YOU 4-0,VFB-LIL 0-1',
  'YOU-ATM,GAL-FEY,AEK-ROM,AVL-BVB,INT-LIV,POR-SLA,LIL-SLO,RMA-LAS,VFB-BRU,FEN-VIL,SAB-NAP,COM-PSG,MUN-BAY,RBL-SHA,LEN-MCI,BET-ARS,SPO-BAR,VIK-PSV',
  'ARS-SAB,ROM-LIL,ATM-FEN,BVB-AEK,BRU-YOU,BAY-BET,BAR-COM,SHA-RMA,FEY-RBL,LAS-POR,LIV-LEN,MCI-SPO,PSG-GAL,PSV-VFB,SLA-AVL,NAP-VIK,VIL-MUN,SLO-INT',
].map((day) => day.split(',').map((g) => { const [teams, score] = g.split(' '); return [...teams.split('-').map(club), ...(score ? score.split('-').map(Number) : [])]; }));
const ROUNDS = ['Knockout playoffs', 'Round of 16', 'Quarter finals', 'Semi finals', 'Final'];
const CUP_SAVE = 'touchline-cl', CUP_TURNS = 16; // turns in a match, each side
const loadCup = () => { try { return JSON.parse(localStorage.getItem(CUP_SAVE)); } catch { return null; } };

/* ---------- league phase ---------- */
function newCup(now) {
  const cup = { day: 1, results: {}, ko: null, past: [], out: null, champion: null, rows: CLUBS.map((_, i) => ({ i, w: 0, d: 0, l: 0, gf: 0, ga: 0, away: 0, awayWins: 0 })) };
  if (now) while (cup.day <= 6) { const day = SEASON[cup.day - 1]; day.forEach((g) => record(cup, g)); cup.results[cup.day++] = day; }
  return cup;
}
function record(cup, [a, b, x, y]) {
  const A = cup.rows[a], B = cup.rows[b];
  A.gf += x; A.ga += y; B.gf += y; B.ga += x; B.away += y;
  if (x > y) { A.w++; B.l++; } else if (x < y) { B.w++; B.awayWins++; A.l++; } else { A.d++; B.d++; }
}
const points = (r) => r.w * 3 + r.d;
// Level on points: goal difference, goals, away goals, wins, then away wins
const table = (cup) => [...cup.rows].sort((a, b) => points(b) - points(a) || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || b.away - a.away || b.w - a.w || b.awayWins - a.awayWins || a.i - b.i);
const place = (cup) => table(cup).findIndex((r) => r.i === YOU) + 1;
function quickScore(home, away, length = 1, edge = 2) {
  const gap = (CLUBS[home][2] + edge - CLUBS[away][2]) / 14, goals = (mean) => { let n = 0, p = Math.random(); const stop = Math.exp(-mean); while (p > stop && n < 7) { p *= Math.random(); n++; } return n; };
  return [goals(1.45 * Math.exp(gap * 0.75) * length), goals(1.3 * Math.exp(-gap * 0.75) * length)];
}

/* ---------- knockouts ---------- */
// In every tie a is the better seed, who plays the second leg at home. Each leg is stored as [a's goals, b's goals]
const tieOf = (a, b, seat) => ({ a, b, seat, legs: [] });
const total = (k) => k.legs.reduce(([x, y], [p, q]) => [x + p, y + q], [0, 0]);
const isFinal = (cup) => cup.ko.round === 4;
function startKnockouts(cup) {
  const seeds = cup.seeds = table(cup).map((r) => r.i), at = seeds.indexOf(YOU) + 1, seed = (n) => seeds[n - 1];
  // Playoff draw. The four lines lead to seeds 1 and 2, 7 and 8, 3 and 4, then 5 and 6, one tie in each half
  const draw = [[[15, 16], [17, 18]], [[9, 10], [23, 24]], [[13, 14], [19, 20]], [[11, 12], [21, 22]]].map(([high, low]) => { const x = shuffle(high), y = shuffle(low); return [0, 1].map((half) => tieOf(seed(x[half]), seed(y[half]), x[half])); });
  cup.ko = { round: 0, leg: 1, ties: [0, 1].flatMap((half) => draw.map((d) => d[half])) };
  if (at > 24) { cup.out = `You finished ${ordinal(at)}. Only the top 24 go through`; while (cup.champion === null) playLeg(cup); }
  else if (at <= 8) { playLeg(cup); playLeg(cup); }
}
function simulateLeg(cup, k) {
  const last = isFinal(cup) || cup.ko.leg === 2;
  // The final is on neutral ground
  let s = isFinal(cup) ? quickScore(k.a, k.b, 1, 0) : cup.ko.leg === 2 ? quickScore(k.a, k.b) : quickScore(k.b, k.a).reverse();
  k.legs.push(s);
  if (!last) return;
  let [x, y] = total(k);
  if (x === y) { const e = quickScore(k.a, k.b, 1 / 3, isFinal(cup) ? 0 : 2); s[0] += e[0]; s[1] += e[1]; k.extra = true; [x, y] = total(k); }
  if (x === y) k.pens = true;
  k.win = x === y ? pickOne([k.a, k.b]) : x > y ? k.a : k.b;
}
// Plays one leg of every tie. mine holds your result: { score: [you, them], extra, pens, won }
function playLeg(cup, mine) {
  const { ko } = cup, last = isFinal(cup) || ko.leg === 2;
  for (const k of ko.ties) {
    if (mine && (k.a === YOU || k.b === YOU)) {
      const [x, y] = mine.score, first = k.a === YOU;
      k.legs.push(first ? [x, y] : [y, x]);
      if (last) Object.assign(k, { extra: mine.extra, pens: mine.pens, win: mine.won === first ? k.a : k.b });
    } else simulateLeg(cup, k);
  }
  if (!last) { ko.leg = 2; return; }
  cup.past.push({ round: ko.round, ties: ko.ties });
  if (ko.round === 4) { cup.champion = ko.ties[0].win; return; }
  let next;
  if (ko.round === 0) {
    const x = [[1, 2], [7, 8], [3, 4], [5, 6]].map((pair) => shuffle(pair));
    next = [0, 1].flatMap((half) => x.map((pair) => pair[half])).map((n, i) => tieOf(cup.seeds[n - 1], ko.ties[i].win, n));
  } else {
    // Whoever knocks out a seeded team takes over its seeding
    next = [];
    for (let i = 0; i < ko.ties.length; i += 2) { const [p, q] = [ko.ties[i], ko.ties[i + 1]].sort((m, n) => m.seat - n.seat); next.push(tieOf(p.win, q.win, p.seat)); }
  }
  cup.ko = { round: ko.round + 1, leg: 1, ties: next };
}
const myTie = (cup) => cup.ko?.ties.find((k) => k.a === YOU || k.b === YOU);
function nextGame(cup) {
  if (cup.out || cup.champion !== null) return null;
  if (!cup.ko) { const [a, b] = SEASON[cup.day - 1].find((g) => g[0] === YOU || g[1] === YOU); return { home: a === YOU, foe: a === YOU ? b : a, name: `Matchday ${cup.day}`, where: a === YOU ? 'home' : 'away' }; }
  const k = myTie(cup), high = k.a === YOU, foe = high ? k.b : k.a, second = cup.ko.leg === 2;
  if (isFinal(cup)) return { foe, name: 'Final', where: 'neutral ground', decides: true, before: [0, 0] };
  const home = second === high, before = total(k);
  return { home, foe, name: ROUNDS[cup.ko.round], leg: cup.ko.leg, where: `${second ? 'second' : 'first'} leg, ${home ? 'home' : 'away'}`, decides: second, before: high ? before : before.reverse() };
}
function finishRound(cup, mine) {
  if (!cup.ko) {
    const [x, y] = mine.score;
    cup.results[cup.day] = SEASON[cup.day - 1].map(([a, b]) => { const g = [a, b, ...(a === YOU ? [x, y] : b === YOU ? [y, x] : quickScore(a, b))]; record(cup, g); return g; });
    if (++cup.day > GAMES) startKnockouts(cup);
    return;
  }
  const { round } = cup.ko, decided = isFinal(cup) || cup.ko.leg === 2;
  playLeg(cup, mine);
  if (decided && !mine.won) { cup.out = round === 4 ? 'Beaten in the final' : `Out in the ${ROUNDS[round].toLowerCase()}`; while (cup.champion === null) playLeg(cup); }
}
const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

/* ---------- opponents ---------- */
const farApart = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 130; };
// Every club gets a made up crest in its own colours. Emblems are dealt out in order and don't stand for anything
function clubTag(i) {
  const [, , , c1, c3] = CLUBS[i], second = [c3, '#FFFFFF', '#1B2233'].find((c) => Math.abs(lightness(c) - lightness(c1)) > 75) || '#FFFFFF', names = Object.keys(EMBLEMS);
  return { img: `crests/${crestSlug(CLUBS[i][0])}.png`, shape: (i * 2 + 1) % CLUB_SHAPES.length, field: (i + Math.floor(i / 6)) % CLUB_FIELDS.length, emblem: names[(i * 5 + Math.floor(i / 12)) % names.length], c1, c2: second };
}
const clubKit = (i) => ({ design: 'Plain', c1: CLUBS[i][3], c2: '#FFFFFF', c3: CLUBS[i][4] });
// Squads stay the same all season, apart from the players you bought
function squadsOf(cup) {
  if (cup.squads && cup.real) return cup.squads;
  cup.real = true;
  const mine = G.teams[0].squad.map((p) => p.name);
  return (cup.squads = makeSquads().map((list) => list.filter((p) => !mine.includes(p.name))));
}
function clubTeam(i, kit) {
  const [name, , , c1, c3] = CLUBS[i], main = [c1, '#FFFFFF', '#1B2233'].find((c) => farApart(c, kit.c1)), squad = JSON.parse(JSON.stringify(squadsOf(G.cup)[i]));
  // If you bought too many of them, youngsters step up
  for (const [pos, n] of [['GK', 1], ['DEF', 5], ['MID', 4], ['ATT', 4]]) while (squad.filter((p) => p.pos === pos).length < n) squad.push(Object.assign(clubPlayer(i, pos, 30 + squad.length, pickOne(ACADEMY_NAMES.filter((x) => !squad.some((p) => p.name === x))), 70), { temp: true }));
  const team = { name, bot: true, badge: clubTag(i), kit: { design: 'Plain', c1: main, c2: '#FFFFFF', c3: main === c1 ? c3 : main }, squad, money: 0, formation: '4 3 3', line: [] };
  bestFormation(team);
  // The best eleven plus three on the bench
  const spare = squad.filter((p) => !team.line.includes(p.id) && p.pos !== 'GK').sort((a, b) => b.r - a.r), subs = ['DEF', 'MID', 'ATT'].map((pos) => spare.find((p) => p.pos === pos) || null).filter(Boolean);
  team.squad = squad.filter((p) => team.line.includes(p.id) || subs.includes(p));
  return team;
}
// You draft once, before the first game, and every player is bought from one of the other 35 clubs
async function cupDraft() {
  const D = G.draft, T = G.teams[0], squads = squadsOf(G.cup);
  while (D.round < DRAFT.length) {
    const kind = DRAFT[D.round];
    if (!D.cards) {
      const pos = kind === 'WILD' ? await wildcard(0) : kind, pool = shuffle(squads.flat().filter((p) => (kind === 'BENCH' ? p.pos !== 'GK' : p.pos === pos)));
      // Three stars and two cheaper players each round
      Object.assign(D, { pos, cards: shuffle([...pool.filter((p) => p.r >= 84).slice(0, 3), ...pool.filter((p) => p.r < 84 && p.r >= 74).slice(0, 2)]) });
    }
    save();
    const p = await choose(0, D.cards, `Buy ${ROUND[kind === 'WILD' ? D.pos : kind]}`, `Round ${D.round + 1} of ${DRAFT.length}`, 'Buy');
    const got = p || makeAcademy(kind === 'BENCH' ? pickOne(['DEF', 'MID', 'ATT']) : D.pos, T.squad.map((q) => q.name));
    if (p) { T.money -= p.price; squads[p.club] = squads[p.club].filter((q) => q.name !== p.name); }
    T.squad.push(got); D.round++; D.cards = null; save();
  }
  D.decks = null; bestFormation(T); G.stage = 'hub';
}

/* ---------- screens ---------- */
// The trophy: your picture of it when the crests folder has it, otherwise the drawn cup
const CUP_ART = (h) => realCrests ? `<img src="crests/ucl-trophy-light.png" alt="" style="height:${h}px;width:auto;flex:none;align-self:center">` : CUP_ART_DRAWN(h);
const CUP_ART_DRAWN = (h) => `<svg width="${h}" height="${h}" viewBox="0 0 120 120" aria-hidden="true" style="flex:none"><circle cx="60" cy="60" r="57" fill="#2B2F86" stroke="#FFD23F" stroke-width="4"/><circle cx="60" cy="60" r="27" fill="none" stroke="#3F46B4" stroke-width="54" stroke-dasharray="14.137"/><path d="M36 34H20Q20 60 44 62M84 34H100Q100 60 76 62" fill="none" stroke="#FFD23F" stroke-width="6" stroke-linecap="round"/><path d="M34 26H86Q88 70 60 74Q32 70 34 26Z" fill="#FFD23F" stroke="#8A6400" stroke-width="2.500"/><path d="M42 32H52Q50 56 56 68Q42 60 42 32Z" fill="#FFF0B0"/><path d="M55 72H65V86H55Z" fill="#E0AE12"/><path d="M42 86H78V97H42Z" fill="#FFD23F" stroke="#8A6400" stroke-width="2.500"/></svg>`;
const clubName = (i) => (i === YOU ? esc(G.teams[0].name) : esc(CLUBS[i][0]));
// Shorter names for the narrow bracket
const SHORT = { 'Paris Saint-Germain': 'PSG', 'Manchester City': 'Man City', 'Manchester United': 'Man United', 'Borussia Dortmund': 'Dortmund', 'Atlético Madrid': 'Atlético', 'Bayern Munich': 'Bayern', 'Shakhtar Donetsk': 'Shakhtar', 'Slovan Bratislava': 'Slovan', 'PSV Eindhoven': 'PSV', 'Inter Milan': 'Inter', 'Galatasaray': 'Galatasaray', 'VfB Stuttgart': 'Stuttgart', 'Slavia Prague': 'Slavia', 'Aston Villa': 'Aston Villa', 'Club Brugge': 'Brugge' };
const shortName = (i) => (i === YOU ? esc(G.teams[0].name) : esc(SHORT[CLUBS[i][0]] || CLUBS[i][0]));
const mark = (i, h) => crest(i === YOU ? G.teams[0].badge : clubTag(i), h);
const isMine = (k) => k.a === YOU || k.b === YOU;
function tableHtml(cup) {
  const rows = table(cup), gd = (r) => { const n = r.gf - r.ga; return n > 0 ? '+' + n : n; };
  const half = (list, from) => `<table class="league"><thead><tr><th></th><th></th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>${list.map((r, n) => { const at = from + n; return `<tr class="${r.i === YOU ? 'you ' : ''}${at <= 8 ? 'top' : at <= 24 ? 'mid' : 'low'}"><td class="at">${at}</td><td class="who"><span>${mark(r.i, 36)}${clubName(r.i)}</span></td><td>${r.w + r.d + r.l}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${gd(r)}</td><td><b>${points(r)}</b></td></tr>`; }).join('')}</tbody></table>`;
  return `<div class="row keys"><span class="key top">Top 8: round of 16</span><span class="key mid">9 to 24: knockout playoffs</span><span class="key low">25 to 36: out</span></div><div class="tables">${half(rows.slice(0, 18), 1)}${half(rows.slice(18), 19)}</div>`;
}
// Every round side by side: one club per line, the aggregate score on the right, and a small tag for extra time or penalties
function bracketHtml(cup) {
  const rounds = [...cup.past, ...(cup.champion === null ? [cup.ko] : [])];
  const side = (k, n) => {
    const i = [k.a, k.b][n], done = k.win !== undefined, won = done && k.win === i;
    return `<div class="${done && !won ? 'lost' : ''}">${i === undefined ? '' : mark(i, 24)}<span title="${i === undefined ? '' : clubName(i)}">${i === undefined ? 'To be decided' : shortName(i)}</span>${won && (k.pens || k.extra) ? `<em>${k.pens ? 'PEN' : 'AET'}</em>` : ''}<b>${k.legs.length ? total(k)[n] : ''}</b></div>`;
  };
  return `<div class="bracket">${ROUNDS.map((name, n) => {
    const r = rounds[n], list = r ? r.ties : Array(n ? 16 >> n : 8).fill({ legs: [] });
    return `<section class="${n === 4 ? 'last' : ''}"><h3>${name}</h3><div>${n === 4 ? CUP_ART(150) : ''}${list.map((k) => `<div class="tie ${isMine(k) ? 'you' : ''} ${k.a === undefined ? 'tbd' : ''}" ${k.legs.length > 1 ? `title="Legs: ${k.legs.map((l) => l.join('-')).join(', ')}"` : ''}>${side(k, 0)}${side(k, 1)}</div>`).join('')}</div></section>`;
  }).join('')}</div>`;
}
// Each game is a small card with one club per line, so long names never wrap
const tieLine = (a, b, x = '', y = '') => `<div class="tie line ${a === YOU || b === YOU ? 'you' : ''}">${[[a, x, y], [b, y, x]].map(([c, me, them]) => `<div class="${me !== '' && me < them ? 'lost' : ''}">${mark(c, 30)}<span>${clubName(c)}</span><b>${me}</b></div>`).join('')}</div>`;
const fixturesHtml = (d) => `<h2 style="font-size:40px;margin-bottom:16px">Matchday ${d} fixtures</h2><div class="ties">${SEASON[d - 1].map(([a, b]) => tieLine(a, b)).join('')}</div>`;
const resultsHtml = (cup, d) => `<h2 style="font-size:40px;margin-bottom:16px">Matchday ${d} results</h2><div class="ties">${cup.results[d].map(([a, b, x, y]) => tieLine(a, b, x, y)).join('')}</div>`;

// The teams walk out: lights on, badges in
async function walkout() {
  const s = session, next = nextGame(G.cup), show = document.createElement('div');
  show.className = 'walkout'; show.innerHTML = `<i class="beam"></i><i class="beam two"></i>
    ${clLogo(110, 'position:relative')}<p>${esc(next.name)}<small>Champions League${next.where ? ', ' + next.where : ''}</small></p><div class="row sides"><div class="from-left">${mark(YOU, 250)}<h2>${clubName(YOU)}</h2></div><b class="big versus">v</b><div class="from-right">${mark(next.foe, 250)}<h2>${clubName(next.foe)}</h2></div></div>`;
  stage.append(show); cheer(0.5);
  await Promise.race([wait(3000), new Promise((done) => { show.onclick = done; })]);
  if (s === session) show.remove();
}
async function cupHub() {
  const cup = G.cup;
  G.match = null; G.pens = null; G.fresh = false;
  G.teams[0].squad = G.teams[0].squad.filter((p) => !p.temp);
  squadsOf(cup);
  let tab = cup.ko ? 'rounds' : 'table';
  for (;;) {
    save();
    const next = nextGame(cup), last = cup.day - 1, won = cup.champion === YOU;
    const tabs = [['table', 'Table'], ...(!cup.ko ? [['games', 'Fixtures']] : []), ...(cup.results[last] ? [['results', 'Last results']] : []), ...(cup.ko ? [['rounds', 'Knockouts']] : [])];
    const foe = next && CLUBS[next.foe];
    const v = await ask(`<div class="cupback">${ART.stands}</div><div class="page cup hub">
      <div class="col hubside">${realCrests ? '<h1 class="cllogo" style="align-self:stretch;display:flex;justify-content:center"><img src="crests/ucl-logo-white.png" alt="Champions League" style="height:150px;width:auto;display:block"></h1>' : '<h1>Champions<br>League</h1>'}
        ${next ? `<div class="sheet col nextup"><strong style="font-size:18px">${next.name}, ${next.where}</strong><div class="row" style="gap:14px;justify-content:center">${mark(YOU, 104)}<b class="big" style="font-size:40px">v</b>${mark(next.foe, 120)}</div><h2 style="font-size:38px">${esc(foe[0])}</h2><span class="mut">${next.leg === 2 ? `After the first leg: you ${next.before[0]}, them ${next.before[1]}` : `Strength ${foe[2]}${cup.ko ? '' : `, ${ordinal(table(cup).findIndex((r) => r.i === next.foe) + 1)} in the table`}`}</span></div>
          <button class="play sun" data-v="play">Play match</button>` : `<div class="sheet col nextup">${CUP_ART(130)}<h2 style="font-size:40px">${won ? 'You are the champions!' : clubName(cup.champion) + ' are champions'}</h2><span class="mut">${won ? 'Nobody saw that coming.' : esc(cup.out || '')}</span></div>`}
        <p style="font-size:18px">You ${cup.ko ? 'finished' : 'are'} <strong>${ordinal(place(cup))}</strong> with <strong>${points(cup.rows[YOU])} points</strong>.</p>
        <div class="row" style="margin-top:auto"><button class="ghost grow" data-v="menu">Main menu</button><button class="ghost grow" data-v="again">Start again</button></div></div>
      <div class="sheet grow hubmain" data-scroll="hub${tab}"><div class="seg" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button data-v="tab:${k}" class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>${tab === 'table' ? tableHtml(cup) : tab === 'games' ? fixturesHtml(cup.day) : tab === 'results' ? resultsHtml(cup, last) : bracketHtml(cup)}</div></div>`);
    if (v.startsWith('tab:')) tab = v.slice(4);
    if (v === 'menu') return goHome();
    if (v === 'again' && (await askOver('<div class="box"><h2>Start again?</h2><p>This ends your current run.</p><div class="row"><button class="gold" data-v="yes">Start again</button><button class="ghost" data-v="no">Keep playing</button></div></div>')) === 'yes') { store(CUP_SAVE, null); return goHome(); }
    if (v === 'play') { G.teams[1] = clubTeam(next.foe, G.teams[0].kit);  paintTeams(G.teams); G.stage = 'lineup'; return; }
  }
}
// Match settings: shorter games with no goal limit, and extra time when a tie has to be settled
function cupMatch(cup) { const next = nextGame(cup); return { length: CUP_TURNS, open: true, decides: !!next.decides, before: next.before || [0, 0], agg: next.leg === 2 }; }
async function cupResult() {
  const m = G.match, cup = G.cup, pens = G.pens && G.pens.kicks.map((k) => k.filter(Boolean).length), [x, y] = m.score, [p, q] = [x + m.before[0], y + m.before[1]], next = nextGame(cup), was = place(cup), knockout = !!cup.ko;
  const won = pens ? pens[0] > pens[1] : m.decides ? p > q : x > y;
  finishRound(cup, { score: [x, y], extra: !!m.over, pens: !!pens, won });
  G.stage = 'hub'; G.match = null; G.pens = null; save();
  const champ = cup.champion === YOU, at = place(cup), lead = x > y ? 'You take a lead into the second leg' : x < y ? 'You have work to do in the second leg' : 'All level before the second leg';
  if (won) cheer();
  const line = champ ? 'You have won the Champions League!' : knockout ? (!m.decides ? lead : won ? `You are through to the ${ROUNDS[cup.ko.round].toLowerCase()}` : cup.out) : cup.ko ? (cup.out || (at <= 8 ? `${ordinal(at)}! Straight into the round of 16` : `${ordinal(at)}, so you go into the knockout playoffs`)) : `You were ${ordinal(was)}. Now you are ${ordinal(at)}`;
  const head = champ ? 'Champions!' : m.decides ? (won ? 'You are through!' : 'Knocked out') : won ? 'You win!' : x === y ? 'A draw' : 'Beaten';
  const asked = ask(`<div class="cupback">${ART.stands}</div><div class="page cup endcard" id="party">${champ ? CUP_ART(280) : `<div class="row" style="gap:40px;position:relative">${clLogo(140, 'position:absolute;left:50%;bottom:calc(100% + 28px);transform:translateX(-50%)')}${mark(YOU, 190)}<div class="big score">${x} : ${y}</div>${mark(next.foe, 220)}</div>`}${champ ? `<h1>${head}</h1>` : ''}${champ ? `<p style="font-size:24px">${next.leg === 2 ? `${p} : ${q} over the two legs${m.over ? ' after extra time' : ''}. ` : m.over ? 'After extra time. ' : ''}${pens ? `${pens[0]} : ${pens[1]} on penalties. ` : ''}${esc(line)}</p><p style="font-size:18px">${esc(next.name)} against ${esc(G.teams[1].name)}, ${next.where}</p>` : ''}${champ ? '<button class="play sun" style="width:420px" data-v="ok">Lift the cup</button>' : `<button class="play sun nextarrow" data-v="ok" aria-label="${knockout ? 'See the bracket' : 'See the table'}">➜</button>`}</div>`);
  if (won && (m.decides || !knockout)) confetti(document.getElementById('party'), [G.teams[0].kit.c1, '#FFD23F', '#fff']);
  await asked;
}
async function cupStart() {
  const saved = loadCup();
  if (saved) { G = saved; G.night = prefs.night; return true; }
  const v = await askOver(`<div class="box"><h2>Champions League</h2><p style="max-width:720px;font-size:18px">36 clubs play 8 league games each. The top 8 go to the round of 16, and 9th to 24th meet in the playoffs. Ties are over two legs, then one final. You take the place of Bodø/Glimt, and buy your squad from the other clubs once, before the first game.</p>
    <div class="row starts"><button class="start" data-v="full"><strong class="big">Full season</strong>All 8 real fixtures, starting from zero points.</button><button class="start" data-v="now"><strong class="big">Take over now</strong>The real table after 6 games. You are ${ordinal(place(newCup(true)))} with 7 points and 2 games to save the season.</button></div><button class="ghost" data-v="back">Back</button></div>`);
  return v === 'back' ? false : v;
}
