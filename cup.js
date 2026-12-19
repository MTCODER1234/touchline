// Continental Cup: a 36 team league table, then knockouts. You play in Bodø/Glimt's place.
// Table after matchday 6 of the 2026/27 season. Strengths are our own opinion, so change whatever you like.
// name, short code, strength, shirt colour, shorts colour, real wins, draws and losses so far
const CLUBS = [
  ['Real Madrid', 'RMA', 92, '#FFFFFF', '#FFFFFF', 6, 0, 0], ['Barcelona', 'BAR', 91, '#22408F', '#22408F', 5, 0, 1], ['Paris Saint-Germain', 'PSG', 92, '#14295C', '#14295C', 4, 2, 0],
  ['Como', 'COM', 82, '#1D4FA3', '#1D4FA3', 4, 1, 1], ['Real Betis', 'BET', 82, '#1E8A4C', '#FFFFFF', 4, 1, 1], ['Borussia Dortmund', 'BVB', 84, '#F7D117', '#1B2233', 4, 1, 1],
  ['Liverpool', 'LIV', 90, '#C8202F', '#C8202F', 4, 0, 2], ['Sporting CP', 'SPO', 84, '#1E7A46', '#1B2233', 3, 2, 1], ['Arsenal', 'ARS', 91, '#D8232A', '#FFFFFF', 3, 2, 1],
  ['Aston Villa', 'AVL', 85, '#7B1E3A', '#FFFFFF', 3, 1, 2], ['Manchester City', 'MCI', 90, '#6CB4E8', '#FFFFFF', 3, 1, 2], ['Galatasaray', 'GAL', 82, '#E8A317', '#A3202F', 3, 1, 2],
  ['Inter Milan', 'INT', 88, '#1B3FA0', '#1B2233', 3, 0, 3], ['Porto', 'POR', 82, '#2A5CC4', '#2A5CC4', 3, 0, 3], ['Club Brugge', 'BRU', 79, '#1A4FA0', '#1B2233', 3, 0, 3],
  ['Villarreal', 'VIL', 82, '#F5D921', '#F5D921', 3, 0, 3], ['Fenerbahçe', 'FEN', 80, '#1B2F6B', '#FFFFFF', 2, 3, 1], ['Bayern Munich', 'BAY', 91, '#D11D2E', '#D11D2E', 2, 2, 2],
  ['Atlético Madrid', 'ATM', 87, '#C9252C', '#22408F', 2, 2, 2], ['Manchester United', 'MUN', 86, '#D21F26', '#FFFFFF', 2, 2, 2], ['Shakhtar Donetsk', 'SHA', 76, '#F08A1D', '#1B2233', 2, 1, 3],
  ['LASK', 'LAS', 71, '#1B2233', '#1B2233', 2, 1, 3], ['VfB Stuttgart', 'VFB', 81, '#FFFFFF', '#FFFFFF', 2, 1, 3], ['Viking', 'VIK', 70, '#17356B', '#FFFFFF', 2, 1, 3],
  ['Napoli', 'NAP', 86, '#3AA0DC', '#FFFFFF', 2, 1, 3], ['RB Leipzig', 'RBL', 82, '#FFFFFF', '#D21F26', 2, 1, 3], ['Lille', 'LIL', 80, '#D3202E', '#17356B', 2, 1, 3],
  ['You', 'YOU', 80, '#FFFFFF', '#FFFFFF', 2, 1, 3], ['Roma', 'ROM', 84, '#8E1F2F', '#FFFFFF', 1, 3, 2], ['Lens', 'LEN', 78, '#E9B824', '#1B2233', 2, 0, 4],
  ['PSV Eindhoven', 'PSV', 80, '#E1262D', '#FFFFFF', 1, 2, 3], ['Slavia Prague', 'SLA', 75, '#D6232B', '#FFFFFF', 1, 1, 4], ['AEK Athens', 'AEK', 74, '#F2C318', '#1B2233', 1, 1, 4],
  ['Feyenoord', 'FEY', 78, '#D9232E', '#1B2233', 1, 0, 5], ['Sabah', 'SAB', 66, '#2C7FC0', '#FFFFFF', 1, 0, 5], ['Slovan Bratislava', 'SLO', 67, '#4AA3DF', '#4AA3DF', 0, 0, 6],
];
const club = (code) => CLUBS.findIndex((c) => c[1] === code), YOU = club('YOU'), GAMES = 8;
const fixtures = (text) => text.split(' ').map((g) => g.split('-').map(club));
// The real fixtures. Matchdays 1 to 5 use your slot's real opponents, with the other games drawn at random
const REAL = {
  6: fixtures('VIK-FEY VIL-SAB AEK-GAL ROM-SPO AVL-PSG BAR-MCI BAY-SLA MUN-RBL NAP-BRU BET-COM SLO-SHA ARS-RMA BVB-INT LAS-FEN LIV-POR PSV-ATM LEN-YOU VFB-LIL'),
  7: fixtures('YOU-ATM GAL-FEY AEK-ROM AVL-BVB INT-LIV POR-SLA LIL-SLO RMA-LAS VFB-BRU FEN-VIL SAB-NAP COM-PSG MUN-BAY RBL-SHA LEN-MCI BET-ARS SPO-BAR VIK-PSV'),
  8: fixtures('ARS-SAB ROM-LIL ATM-FEN BVB-AEK BRU-YOU BAY-BET BAR-COM SHA-RMA FEY-RBL LAS-POR LIV-LEN MCI-SPO PSG-GAL PSV-VFB SLA-AVL NAP-VIK VIL-MUN SLO-INT'),
};
const EARLY = [['BAY', 'YOU'], ['YOU', 'BVB'], ['NAP', 'YOU'], ['YOU', 'LIL'], ['YOU', 'LAS']].map((g) => g.map(club));
const ROUNDS = ['Playoff round', 'Round of 16', 'Quarter final', 'Semi final', 'Final'];
const CUP_SAVE = 'touchline-cup';
const loadCup = () => { try { return JSON.parse(localStorage.getItem(CUP_SAVE)); } catch { return null; } };

/* ---------- the competition ---------- */
function newCup(now) {
  return {
    now, day: now ? 7 : 1, results: {}, ko: null, out: null, champion: null,
    rows: CLUBS.map(([, , , , , w, d, l], i) => ({ i, w: now ? w : 0, d: now ? d : 0, l: now ? l : 0, gf: 0, ga: 0 })),
    days: [...EARLY.map(drawDay([])), REAL[6], REAL[7], REAL[8]],
  };
}
// Pairs up everyone else for a matchday, avoiding games that have already been used
function drawDay(used) {
  const key = (a, b) => Math.min(a, b) + '-' + Math.max(a, b);
  for (const d of [6, 7, 8]) REAL[d].forEach(([a, b]) => used.push(key(a, b)));
  return (mine) => {
    let best = null;
    for (let n = 0; n < 300 && !best?.ok; n++) {
      const left = shuffle(CLUBS.map((_, i) => i).filter((i) => !mine.includes(i))), games = [];
      for (let k = 0; k < left.length; k += 2) games.push([left[k], left[k + 1]]);
      best = { games, ok: games.every(([a, b]) => !used.includes(key(a, b))) };
    }
    best.games.forEach(([a, b]) => used.push(key(a, b)));
    return [mine, ...best.games];
  };
}
const points = (r) => r.w * 3 + r.d;
const table = (cup) => [...cup.rows].sort((a, b) => points(b) - points(a) || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || a.i - b.i);
const place = (cup) => table(cup).findIndex((r) => r.i === YOU) + 1;
function record(cup, [a, b], [x, y]) {
  const A = cup.rows[a], B = cup.rows[b];
  A.gf += x; A.ga += y; B.gf += y; B.ga += x;
  if (x > y) { A.w++; B.l++; } else if (x < y) { B.w++; A.l++; } else { A.d++; B.d++; }
}
function quickScore(a, b) {
  const gap = (CLUBS[a][2] + 2 - CLUBS[b][2]) / 14, goals = (mean) => { let n = 0, p = Math.random(); const stop = Math.exp(-mean); while (p > stop && n < 7) { p *= Math.random(); n++; } return n; };
  return [goals(1.45 * Math.exp(gap * 0.75)), goals(1.3 * Math.exp(-gap * 0.75))];
}
function quickTie(a, b) { const s = quickScore(a, b); return { a, b, s, win: s[0] === s[1] ? (Math.random() < 0.5 ? a : b) : s[0] > s[1] ? a : b, pens: s[0] === s[1] }; }
function nextGame(cup) {
  if (cup.out || cup.champion !== null) return null;
  const tie = cup.ko ? cup.ko.ties.find((k) => k.a === YOU || k.b === YOU) : null;
  const [a, b] = cup.ko ? (tie ? [tie.a, tie.b] : [null, null]) : cup.days[cup.day - 1].find((g) => g.includes(YOU));
  return a === null ? null : { home: a === YOU, foe: a === YOU ? b : a, name: cup.ko ? ROUNDS[cup.ko.round] : `Matchday ${cup.day}` };
}
// mine is your score, theirs is the other side's, won settles knockout ties that went to penalties
function finishRound(cup, mine, theirs, won) {
  if (!cup.ko) {
    const day = cup.days[cup.day - 1];
    cup.results[cup.day] = day.map(([a, b]) => { const s = a === YOU ? [mine, theirs] : b === YOU ? [theirs, mine] : quickScore(a, b); record(cup, [a, b], s); return [a, b, ...s]; });
    if (++cup.day > GAMES) startKnockouts(cup);
    return;
  }
  cup.ko.ties.forEach((k, n) => {
    if (k.a === YOU || k.b === YOU) Object.assign(k, { s: k.a === YOU ? [mine, theirs] : [theirs, mine], win: won ? YOU : k.a === YOU ? k.b : k.a, pens: mine === theirs });
    else if (k.win === undefined) cup.ko.ties[n] = quickTie(k.a, k.b);
  });
  if (!won) { cup.out = `Out in the ${ROUNDS[cup.ko.round].toLowerCase()}`; while (cup.champion === null) nextRound(cup, true); } else nextRound(cup);
}
function startKnockouts(cup) {
  const t = table(cup).map((r) => r.i), at = t.indexOf(YOU) + 1;
  cup.seeds = t;
  cup.ko = { round: 0, ties: [9, 10, 11, 12, 13, 14, 15, 16].map((n) => ({ a: t[n - 1], b: t[32 - n] })) };
  if (at > 24) cup.out = `Finished ${ordinal(at)}. The top 24 go through`;
  if (at <= 8 || at > 24) { cup.ko.ties = cup.ko.ties.map((k) => quickTie(k.a, k.b)); nextRound(cup, at > 24); while (cup.out && cup.champion === null) nextRound(cup, true); }
}
function nextRound(cup, simulate) {
  const { round, ties } = cup.ko;
  (cup.past ||= []).push({ round, ties });
  if (round === 4) { cup.champion = ties[0].win; return; }
  let next;
  if (round === 0) next = [1, 8, 5, 4, 3, 6, 7, 2].map((seed) => ({ a: cup.seeds[seed - 1], b: ties[8 - seed].win }));
  else next = ties.reduce((out, k, n) => (n % 2 ? out[out.length - 1].b = k.win : out.push({ a: k.win }), out), []);
  cup.ko = { round: round + 1, ties: simulate ? next.map((k) => quickTie(k.a, k.b)) : next };
}
const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

/* ---------- opponents ---------- */
const farApart = (a, b) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 130; };
const token = (c1) => ({ shape: 'Round', pattern: 'Plain', icon: 'Ball', c1, c2: '#FFFFFF' });
function clubTeam(i, kit) {
  const [name, , strength, c1, c3] = CLUBS[i], main = [c1, '#FFFFFF', '#1B2233'].find((c) => farApart(c, kit.c1));
  const used = G.teams[0].squad.map((p) => p.name), base = strength - 7, pool = shuffle(ACADEMY_NAMES.concat(CLUB_NAMES).filter((n) => !used.includes(n)));
  const off = { GK: [-40, -12, -60, -60], DEF: [-5, -6, -34, 1], MID: [-5, 1, -5, -9], ATT: [1, -6, 1, -42] };
  const squad = ['GK', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'ATT', 'ATT', 'ATT', 'DEF', 'MID', 'ATT'].map((pos, n) => {
    const r = clamp(base + rnd(9) - 4 - (n > 10 ? 5 : 0), 45, 94), s = off[pos].map((d) => clamp(r + d + rnd(7) - 3, 20, 97));
    return makePlayer(pos, [pool[n], pos === 'GK' ? 1 : n + 1, r, ...s]);
  });
  return { name, bot: true, badge: token(c1), kit: { design: 'Plain', c1: main, c2: '#FFFFFF', c3: main === c1 ? c3 : main }, squad, money: 0, formation: '4 3 3', line: [] };
}
const CLUB_NAMES = ['Berg', 'Duarte', 'Keller', 'Novak', 'Lund', 'Ferro', 'Adler', 'Costa', 'Petrov', 'Baptiste', 'Weiss', 'Ortega', 'Janssen', 'Marino', 'Dahl', 'Kovac', 'Rossi', 'Vidal', 'Sato', 'Diallo', 'Moser', 'Brandt', 'Silva', 'Horvat', 'Laurent', 'Okafor', 'Toure', 'Nilsen'];

/* ---------- screens ---------- */
const CUP_ART = (h) => `<svg width="${h}" height="${h}" viewBox="0 0 120 120" aria-hidden="true" style="flex:none"><circle cx="60" cy="60" r="57" fill="#2B2F86" stroke="#FFD23F" stroke-width="4"/><circle cx="60" cy="60" r="27" fill="none" stroke="#3F46B4" stroke-width="54" stroke-dasharray="14.137"/><path d="M36 34H20Q20 60 44 62M84 34H100Q100 60 76 62" fill="none" stroke="#FFD23F" stroke-width="6" stroke-linecap="round"/><path d="M34 26H86Q88 70 60 74Q32 70 34 26Z" fill="#FFD23F" stroke="#8A6400" stroke-width="2.500"/><path d="M42 32H52Q50 56 56 68Q42 60 42 32Z" fill="#FFF0B0"/><path d="M55 72H65V86H55Z" fill="#E0AE12"/><path d="M42 86H78V97H42Z" fill="#FFD23F" stroke="#8A6400" stroke-width="2.500"/></svg>`;
const clubName = (i) => (i === YOU ? esc(G.teams[0].name) : esc(CLUBS[i][0]));
const clubShirt = (i, w) => shirt('', i === YOU ? G.teams[0].kit : { design: 'Plain', c1: CLUBS[i][3], c2: '#fff', c3: '#fff' }, w);
function tableHtml(cup) {
  const rows = table(cup), gd = (r) => { const n = r.gf - r.ga; return n > 0 ? '+' + n : n; };
  const half = (list, from) => `<table class="league"><thead><tr><th></th><th></th><th>P</th><th>W</th><th>D</th><th>L</th>${cup.now ? '' : '<th>GD</th>'}<th>Pts</th></tr></thead><tbody>${list.map((r, n) => { const at = from + n; return `<tr class="${r.i === YOU ? 'you ' : ''}${at <= 8 ? 'top' : at <= 24 ? 'mid' : 'low'}"><td class="at">${at}</td><td class="who"><span>${clubShirt(r.i, 30)}${clubName(r.i)}</span></td><td>${r.w + r.d + r.l}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>${cup.now ? '' : `<td>${gd(r)}</td>`}<td><b>${points(r)}</b></td></tr>`; }).join('')}</tbody></table>`;
  return `<div class="row" style="gap:20px;align-items:flex-start">${half(rows.slice(0, 18), 1)}${half(rows.slice(18), 19)}</div><div class="row" style="gap:24px;font-size:15px;margin-top:12px"><span class="key top">Top 8: round of 16</span><span class="key mid">9 to 24: playoffs</span><span class="key low">25 to 36: out</span></div>`;
}
// Every round side by side. Playoff ties are reversed so each one sits next to the tie it leads to
function bracketHtml(cup) {
  const rounds = [...(cup.past || []), ...(cup.champion === null ? [cup.ko] : [])];
  const side = (i, s, k) => `<div class="${k.win !== undefined && k.win !== i ? 'lost' : ''}">${i === undefined ? '' : clubShirt(i, 24)}<span>${i === undefined ? '' : clubName(i)}</span><b>${s ?? ''}</b></div>`;
  return `<div class="bracket">${ROUNDS.map((name, n) => {
    const r = rounds[n], size = n ? 16 >> n : 8, list = r ? (n ? r.ties : [1, 8, 5, 4, 3, 6, 7, 2].map((seed) => r.ties[8 - seed])) : Array(size).fill({});
    return `<section><h3>${name}</h3><div>${list.map((k) => `<div class="tie ${k.a === YOU || k.b === YOU ? 'you' : ''}">${side(k.a, k.s?.[0], k)}${side(k.b, k.s?.[1], k)}${k.pens ? `<small>${clubName(k.win)} on penalties</small>` : ''}</div>`).join('')}</div></section>`;
  }).join('')}</div>`;
}
const resultsHtml = (cup, d) => `<h2 style="font-size:40px;margin-bottom:16px">Matchday ${d} results</h2><div class="ties" style="grid-template-columns:repeat(3,1fr)">${cup.results[d].map(([a, b, x, y]) => `<div class="tie small ${a === YOU || b === YOU ? 'you' : ''}"><span>${clubName(a)}</span><b class="big">${x} : ${y}</b><span>${clubName(b)}</span></div>`).join('')}</div>`;

async function cupHub() {
  const cup = G.cup;
  G.match = null; G.pens = null; G.fresh = false;
  G.teams[0].squad = G.teams[0].squad.filter((p) => !p.temp);
  let tab = cup.ko ? 'rounds' : 'table';
  for (;;) {
    save();
    const next = nextGame(cup), last = cup.day - 1, won = cup.champion === YOU;
    const tabs = [['table', 'Table'], ...(cup.results[last] ? [['results', 'Last results']] : []), ...(cup.ko ? [['rounds', 'Knockouts']] : [])];
    const foe = next && CLUBS[next.foe], foeKit = next && { design: 'Plain', c1: foe[3], c2: '#fff', c3: foe[4] };
    const v = await ask(`<div class="page cup" style="padding:32px 40px;flex-direction:row;gap:36px;justify-content:flex-start">
      <div class="col" style="width:400px;gap:20px;flex:none"><div class="row" style="gap:16px">${CUP_ART(96)}<h1 style="font-size:56px">Continental<br>Cup</h1></div>
        ${next ? `<div class="sheet col" style="padding:22px;gap:14px;align-items:center;text-align:center"><strong style="font-size:18px">${next.name}${cup.ko ? '' : next.home ? ', home' : ', away'}</strong><div class="row" style="gap:14px;justify-content:center">${fig(130, 10, G.teams[0].kit)}<b class="big" style="font-size:40px">v</b>${fig(130, 9, foeKit)}</div><h2 style="font-size:38px">${esc(foe[0])}</h2><span class="mut">Strength ${foe[2]}${cup.ko ? '' : `, ${ordinal(table(cup).findIndex((r) => r.i === next.foe) + 1)} in the table`}</span></div>
          <button class="play sun" data-v="play">Play match</button>` : `<div class="sheet col" style="padding:26px;align-items:center;text-align:center">${CUP_ART(150)}<h2 style="font-size:44px">${won ? 'You are the champions!' : clubName(cup.champion) + ' win the cup'}</h2><span class="mut">${won ? 'Nobody saw that coming.' : esc(cup.out || '')}</span></div>`}
        <p style="font-size:18px">You are <strong>${ordinal(place(cup))}</strong> with <strong>${points(cup.rows[YOU])} points</strong>.</p>
        <div class="row" style="margin-top:auto"><button class="ghost grow" data-v="menu">Main menu</button><button class="ghost grow" data-v="again">Start again</button></div></div>
      <div class="sheet grow" style="padding:20px 26px;overflow:hidden"><div class="seg" style="margin-bottom:14px">${tabs.map(([k, l]) => `<button data-v="tab:${k}" class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>${tab === 'table' ? tableHtml(cup) : tab === 'results' ? resultsHtml(cup, last) : bracketHtml(cup)}</div></div>`);
    if (v.startsWith('tab:')) tab = v.slice(4);
    if (v === 'menu') return goHome();
    if (v === 'again' && (await askOver('<div class="box"><h2>Start again?</h2><p>This ends your current cup run.</p><div class="row"><button class="gold" data-v="yes">Start again</button><button class="ghost" data-v="no">Keep playing</button></div></div>')) === 'yes') { store(CUP_SAVE, null); return goHome(); }
    if (v === 'play') { G.teams[1] = clubTeam(next.foe, G.teams[0].kit); bestFormation(G.teams[1]); paintTeams(G.teams); G.stage = 'lineup'; return; }
  }
}
async function cupResult() {
  const m = G.match, cup = G.cup, pens = G.pens && G.pens.kicks.map((k) => k.filter(Boolean).length), [x, y] = m.score, won = pens ? pens[0] > pens[1] : x > y, next = nextGame(cup), was = place(cup), knockout = !!cup.ko;
  finishRound(cup, x, y, won);
  G.stage = 'hub'; G.match = null; G.pens = null; save();
  const champ = cup.champion === YOU;
  if (won) cheer();
  const line = champ ? 'You have won the Continental Cup!' : knockout ? (won ? `You are through to the ${ROUNDS[cup.ko.round].toLowerCase()}` : cup.out) : cup.ko ? (cup.out || (place(cup) <= 8 ? `${ordinal(place(cup))}! Straight into the round of 16` : `${ordinal(place(cup))}, so you go into the playoffs`)) : `You were ${ordinal(was)}. Now you are ${ordinal(place(cup))}`;
  const asked = ask(`<div class="page cup" id="party" style="align-items:center;justify-content:center;gap:34px;text-align:center">${champ ? CUP_ART(300) : `<div class="row" style="gap:40px">${fig(220, 10, G.teams[0].kit)}<div class="big" style="font-size:130px">${x} : ${y}</div>${fig(220, 9, G.teams[1].kit)}</div>`}<h1 style="font-size:${champ ? 96 : 76}px">${champ ? 'Champions!' : won ? 'You win!' : x === y && !pens ? 'A point each' : 'Beaten'}</h1><p style="font-size:24px">${pens ? `${pens[0]} : ${pens[1]} on penalties. ` : ''}${esc(line)}</p><p style="font-size:18px">${esc(next.name)} against ${esc(G.teams[1].name)}</p><button class="play sun" style="width:420px" data-v="ok">${champ ? 'Lift the cup' : 'See the table'}</button></div>`);
  if (won) confetti(document.getElementById('party'), [G.teams[0].kit.c1, '#FFD23F', '#fff']);
  await asked;
}
async function cupStart() {
  const saved = loadCup();
  if (saved) { G = saved; G.night = prefs.night; return true; }
  const v = await askOver(`<div class="box"><div class="row" style="gap:20px">${CUP_ART(110)}<h2>Continental Cup</h2></div><p style="max-width:720px;font-size:18px">36 clubs, one table, then knockouts. You take the place of Bodø/Glimt. First you draft a squad, and you keep it for the whole run.</p>
    <div class="row" style="align-items:stretch;gap:20px"><button class="start" data-v="full"><strong class="big">Full season</strong>All 8 league games, starting from zero points.</button><button class="start" data-v="now"><strong class="big">Take over now</strong>The real table after 6 games. You are ${ordinal(YOU + 1)} with 7 points and 2 games to save the season.</button></div><button class="ghost" data-v="back">Back</button></div>`);
  return v === 'back' ? false : v;
}
