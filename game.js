// Runs the game from the first screen to the final whistle
let G = null;
const SAVE = 'touchline-v1';
const prefs = { mode: 'solo', level: 'Medium', night: true, teams: null };
try { Object.assign(prefs, JSON.parse(localStorage.getItem(SAVE + '-prefs')) || {}); } catch {}
const store = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const save = () => store(G?.cup ? CUP_SAVE : SAVE, G);
const loadSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch { return null; } };
const setNight = (on) => { stage.className = on ? 'night' : 'day'; };
const hex = (i) => COLOURS[i][1];

const RULES = `<div class="box" style="max-width:1120px"><h2>How to play</h2><div class="rules">
  <div><h3>Draft</h3>Each round shows 5 players. You both pick in secret. Pick the same one and it goes to a bidding war. Mystery players are free, with random stats.</div>
  <div><h3>Your turn</h3>You get 5 actions. Tap a player to see the squares around him that he can reach: 2, 3 or 4 depending on his pace, one fewer for quick players with the ball. He can run up to 3 times a turn. With the ball, once a defender is next to him he has to pass or shoot.</div>
  <div><h3>Passing</h3>6 squares is about 70%. Opponents in the way can cut it out. A long ball goes over them, but is harder to land. Keepers are best at it: 85% up to the halfway line. A corner into the box is 65%. A missed pass goes to whoever is closest.</div>
  <div><h3>Tackling</h3>Stand next to the player with the ball. You both roll 1 to 100 and add your stat, and the higher total wins. A bad miss is a foul.</div>
  <div><h3>Shooting</h3>Hold the ball and shuffle it to shift the keeper, then flick it the other way. Quick flicks are harder to save, and curved ones bend.</div>
  <div><h3>In goal</h3>When the bot shoots, move your gloves to the ball. He may lean the wrong way on purpose.</div>
  <div><h3>Set pieces</h3>Fouled within 6 squares of goal, you can shoot straight away over a wall. Fouled in the box, it is a penalty. A shot tipped behind is a corner, with 3 extra actions.</div>
  <div><h3>Event cards</h3>One card flips after turns 4, 8, 12 and 16.</div>
  <div><h3>Winning</h3>First to 3 goals, or ahead after 20 turns each. If it is level, it goes to penalties. Champions League games last 16 turns each with no goal limit, and a level tie goes to extra time first.</div></div>
  <button class="gold" data-v="ok">Got it</button></div>`;

// Leaves the current game for good: whatever was waiting on it never carries on
function goHome() { startScreen(); return new Promise(() => {}); }

/* ---------- start ---------- */
async function startScreen() {
  session++; G = null; root.classList.remove('cl'); scenery.innerHTML = built = '';
  const kits = [{ c1: '#E14A1F', c2: '#FFFFFF', c3: '#FFFFFF', design: 'Sleeves' }, { c1: '#2350C8', c2: '#5DB7E8', c3: '#FFFFFF', design: 'Plain' }];
  const badges = [{ shape: 'Classic', pattern: 'Stripes', icon: 'Wave', c1: '#E14A1F', c2: '#FFFFFF' }, { shape: 'Hexagon', pattern: 'Halves', icon: 'Bolt', c1: '#2350C8', c2: '#5DB7E8' }];
  for (;;) {
    setNight(prefs.night);
    const cup = loadCup(), old = loadSave(), m = old?.match, seg = (name, list) => `<div class="seg" role="group" aria-label="${name}">${list.map(([v, label, on]) => `<button data-v="${v}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${label}</button>`).join('')}</div>`;
    const looks = [0, 1].map((t) => old?.teams[t].kit || prefs.teams?.[t]?.kit || kits[t]), where = old && (m ? `${esc(old.teams[0].name)} ${m.score[0]} : ${m.score[1]} ${esc(old.teams[1].name)}, ${minute(old)}’` : old.stage === 'draft' ? `Draft, round ${old.draft.round + 1} of ${DRAFT.length}` : 'Pick your lineup');
    paintTeams(looks.map((kit) => ({ kit })));
    const sun = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300L19 19M5 19l1.700-1.700M17.300 6.700L19 5"/></svg>', moon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 14.500A8.500 8.500 0 1 1 9.500 4A7 7 0 0 0 20 14.500Z"/></svg>';
    const logo = (dx, dy, fill, w) => `<text x="${8 + dx}" y="${128 + dy}" text-anchor="start" font-family="Saira Extra Condensed, Arial Narrow, sans-serif" font-weight="800" font-size="150" fill="${fill}" stroke="${w ? '#0B1A3A' : fill}" stroke-width="${w || 16}" stroke-linejoin="round" paint-order="stroke">Top Bins</text>`;
    const asked = ask(`<div class="fp home" style="cursor:default"><div class="world">${standsArt()}${ART.field}</div></div><div class="homefade" aria-hidden="true"></div>
      <div class="hero" style="left:712px;top:500px" aria-hidden="true">${fig(330, 10, looks[0])}</div><div class="hero two" style="left:1062px;top:500px" aria-hidden="true">${fig(330, 9, looks[1])}</div><b class="vs big" aria-hidden="true">VS</b>
      <h1 class="logo" style="left:70px;top:34px" aria-label="Top Bins"><svg width="600" height="150" viewBox="0 0 600 150" aria-hidden="true">${logo(0, 9, '#E5391B', 0)}${logo(0, 0, '#fff', 16)}</svg></h1>
      <p class="tagline" style="left:84px;top:188px">The turn based football board game</p>
      <div class="menu" data-scroll="menu" style="left:84px;top:250px;width:560px;display:flex;flex-direction:column;gap:16px">
        ${old ? `<button class="play sun" data-v="resume">Continue<small>${where}</small></button>` : ''}
        <div class="row" style="gap:14px"><button class="play" style="font-size:38px" data-v="new">${old ? 'New game' : 'Quick match'}</button><button class="play blue" style="font-size:${cup ? 28 : 32}px" data-v="cup">Champions League${cup ? `<small>${cup.cup.champion !== null ? 'Finished' : cup.stage === 'draft' ? 'Drafting' : cup.cup.ko ? ROUNDS[cup.cup.ko.round] : 'Matchday ' + cup.cup.day}</small>` : ''}</button></div>
        <div class="settings">${seg('Players', [['solo', '1 player', prefs.mode === 'solo'], ['duo', '2 players', prefs.mode === 'duo']])}${prefs.mode === 'solo' ? seg('Bot difficulty', ['Easy', 'Medium', 'Hard'].map((l) => ['level:' + l, l, prefs.level === l])) : ''}${seg('Kick off', [['day', sun + 'Day', !prefs.night], ['night', moon + 'Night', prefs.night]])}</div>
        <div class="row links" style="gap:12px"><button class="ghost" data-v="help">How to play</button><div id="install"></div></div></div>`);
    showInstall();
    const v = await asked;
    if (v === 'install') await install();
    if (v === 'solo' || v === 'duo') prefs.mode = v;
    if (v === 'day' || v === 'night') prefs.night = v === 'night';
    if (v.startsWith('level:')) prefs.level = v.slice(6);
    store(SAVE + '-prefs', prefs);
    if (v === 'help') await askOver(RULES);
    if (v === 'resume') { G = old; G.night = prefs.night; return run(); }
    if (v === 'cup') {
      const how = await cupStart();
      if (how === true) return run();
      if (how) { prefs.mode = 'solo'; const teams = await makeTeams(badges, kits); if (teams) { newGame(teams); G.cup = newCup(how === 'now'); return run(); } }
    }
    if (v === 'new') { const teams = await makeTeams(badges, kits); if (teams) { newGame(teams); return run(); } }
  }
}
function newGame(teams) {
  const decks = {};
  for (const pos in PLAYERS) decks[pos] = shuffle(PLAYERS[pos].map((row) => makePlayer(pos, row)));
  G = { stage: 'draft', level: prefs.level, night: prefs.night, duo: prefs.mode === 'duo', teams: teams.map((t) => ({ ...t, money: 1200, squad: [], formation: '4 3 3', line: [] })), draft: { round: 0, decks }, match: null };
}

/* ---------- create a team ---------- */
async function makeTeams(badges, kits) {
  const saved = prefs.teams || [], teams = [];
  for (let t = 0; t < (prefs.mode === 'duo' ? 2 : 1); t++) {
    const look = saved[t] || { name: t ? 'Northgate United' : 'Harbour FC', badge: badges[t], kit: kits[t] };
    if (t && look.kit.c1 === teams[0].kit.c1) look.kit.c1 = hex(COLOURS.findIndex((c) => c[1] !== teams[0].kit.c1));
    const team = await editTeam(look, t, teams[0]);
    if (!team) return null;
    teams.push(team);
  }
  prefs.teams = [...teams, ...saved.slice(teams.length)]; store(SAVE + '-prefs', prefs);
  if (teams.length === 1) {
    const free = shuffle(COLOURS.map((c) => c[1]).filter((c) => c !== teams[0].kit.c1 && !(c === '#5DB7E8' && teams[0].kit.c1 === '#2350C8') && !(c === '#2350C8' && teams[0].kit.c1 === '#5DB7E8')));
    const name = pickOne(RIVALS.filter((n) => n !== teams[0].name));
    teams.push({ name, bot: true, badge: { shape: pickOne(Object.keys(SHAPES)), pattern: pickOne(Object.keys(PATTERNS)), icon: pickOne(Object.keys(ICONS)), c1: free[0], c2: free[1] }, kit: { design: pickOne(Object.keys(DESIGNS)), c1: free[0], c2: free[1], c3: pickOne([free[0], free[1]]) } });
  }
  return teams;
}
async function editTeam(team, t, other) {
  team = JSON.parse(JSON.stringify(team));
  let tab = 'Badge';
  const tile = (key, name, art, on) => `<button class="tile ${on ? 'on' : ''}" data-v="${key}:${name}" aria-label="${name}" aria-pressed="${on}">${art}</button>`;
  const dots = (key, now, ban) => `<div class="tiles">${COLOURS.map(([name, c]) => `<button class="dot ${now === c ? 'on' : ''}" data-v="${key}:${c}" aria-label="${name}" aria-pressed="${now === c}" style="background:${c}" ${c === ban ? 'disabled' : ''}></button>`).join('')}</div>`;
  const part = (label, body) => `<div><span class="lab">${label}</span>${body}</div>`;
  for (;;) {
    const { badge: b, kit: k } = team;
    const badgeTab = part('Shape', `<div class="tiles">${Object.entries(SHAPES).map(([n, d]) => tile('shape', n, `<svg width="36" height="43" viewBox="0 0 100 120"><path d="${d}" fill="#10223F"/></svg>`, b.shape === n)).join('')}</div>`)
      + part('Pattern', `<div class="tiles">${Object.entries(PATTERNS).map(([n, d]) => tile('pattern', n, `<svg width="42" height="42" viewBox="0 0 100 120" preserveAspectRatio="none"><rect width="100" height="120" fill="${b.c1}"/><path d="${d}" fill="${b.c2}"/><rect x="2" y="2" width="96" height="116" fill="none" stroke="#10223F" stroke-width="5"/></svg>`, b.pattern === n)).join('')}</div>`)
      + part('Symbol', `<div class="tiles">${Object.entries(ICONS).map(([n, d]) => tile('icon', n, `<svg width="40" height="40" viewBox="-24 -24 48 48"><path d="${d}" fill="#10223F" fill-rule="evenodd"/></svg>`, b.icon === n)).join('')}</div>`)
      + part('Main colour', dots('b1', b.c1)) + part('Second colour', dots('b2', b.c2));
    const kitTab = part('Shirt design', `<div class="tiles">${Object.keys(DESIGNS).map((n) => tile('design', n, shirt('', { ...k, design: n }, 54), k.design === n)).join('')}</div>`)
      + part('Shirt colour', dots('k1', k.c1, other?.kit.c1)) + part('Design colour', dots('k2', k.c2)) + part('Shorts colour', dots('k3', k.c3));
    const asked = ask(`<div class="grass look ${tab.toLowerCase()}" style="inset:0 820px 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:36px"><div class="row" style="gap:20px">${crest(b, 340)}${fig(240, 10, k)}</div><div class="big" id="shown" style="font-size:72px;max-width:560px;text-align:center;overflow-wrap:anywhere">${esc(team.name)}</div></div>
      <div class="sheet edit" data-scroll="edit" style="inset:0 0 0 620px;border-radius:0;padding:40px 72px;display:flex;flex-direction:column;justify-content:space-between"><h1>${prefs.mode === 'duo' ? `Player ${t + 1}, create your team` : 'Create your team'}</h1>
      <div><label for="team">Team name</label><input id="team" maxlength="18" autocomplete="off" value="${esc(team.name)}"></div>
      <div class="row">${['Badge', 'Kit'].map((n) => `<button class="opt grow ${tab === n ? 'on' : ''}" data-v="tab:${n}" aria-pressed="${tab === n}">${n}</button>`).join('')}</div>
      <div class="parts" style="height:470px;display:flex;flex-direction:column;justify-content:${tab === 'Kit' ? 'flex-start;gap:30px' : 'space-between'}">${tab === 'Kit' ? kitTab : badgeTab}</div>
      <div class="row"><button class="ghost" data-v="back">Back</button><button class="ghost" data-v="random">Surprise me</button><button class="gold grow" data-v="done">${prefs.mode === 'duo' && !t ? 'Next player' : 'Start the draft'}</button></div></div>`);
    const input = document.getElementById('team');
    input.oninput = () => { team.name = input.value; document.getElementById('shown').textContent = input.value; };
    const [key, val] = (await asked).split(':');
    if (key === 'back') return null;
    if (key === 'tab') tab = val;
    if (['shape', 'pattern', 'icon'].includes(key)) b[key] = val;
    if (key === 'b1') b.c1 = val; if (key === 'b2') b.c2 = val;
    if (key === 'design') k.design = val;
    if (key === 'k1') k.c1 = val; if (key === 'k2') k.c2 = val; if (key === 'k3') k.c3 = val;
    if (key === 'random') {
      const [x, y] = shuffle(COLOURS.map((c) => c[1]).filter((c) => c !== other?.kit.c1));
      team.badge = { shape: pickOne(Object.keys(SHAPES)), pattern: pickOne(Object.keys(PATTERNS)), icon: pickOne(Object.keys(ICONS)), c1: x, c2: y };
      team.kit = { design: pickOne(Object.keys(DESIGNS)), c1: x, c2: y, c3: pickOne([x, y]) };
    }
    if (key === 'done') { team.name = team.name.trim() || (t ? 'Away side' : 'Home side'); if (other && team.name === other.name) team.name = 'The others'; return team; }
  }
}

/* ---------- draft ---------- */
const POS = { GK: 'Goalkeeper', DEF: 'Defender', MID: 'Midfielder', ATT: 'Attacker' };
const statList = (p) => (p.pos === 'GK' ? [['Keeping', p.keep], ['Passing', p.pass], ['Pace', p.pace]] : [['Pace', p.pace], ['Passing', p.pass], ['Shooting', p.shoot], ['Defending', p.def]]);
const statHtml = (list) => list.map(([l, v]) => `<span class="stat"><b>${v}</b>${l}</span>`).join('');
const POS_COLOUR = { GK: '#D99A00', DEF: '#2350C8', MID: '#1B7F45', ATT: '#D2330F' };
const plainKit = (pos) => ({ c1: POS_COLOUR[pos], c2: '#fff', c3: '#fff', design: 'Plain' });
function card(p, { v, on, off, kit = plainKit(p.pos) } = {}) {
  const tagName = v ? 'button' : 'div', attrs = v ? `data-v="${v}" aria-pressed="${!!on}" ${off ? 'disabled' : ''}` : '';
  return `<${tagName} class="pcard ${p.pos} ${on ? 'on' : ''}" ${attrs}><span class="top">${POS[p.pos]}<b>${p.r}</b></span><span class="pic" style="align-self:center">${shirt(p.num, G?.cup && p.club !== undefined ? clubKit(p.club) : kit, 150)}${G?.cup && p.club !== undefined ? crest(clubTag(p.club), 62) : ''}</span><span class="name" style="${p.name.length > 10 ? 'font-size:30px' : ''}">${esc(p.name)}</span>${G?.cup && p.club !== undefined ? `<span class="from">${esc(CLUBS[p.club][0])}</span>` : ''}<span class="stats">${statHtml(statList(p))}</span><span class="price">${p.academy ? (p.wonder ? 'Wonderkid!' : 'Academy') : euro(p.price)}</span></${tagName}>`;
}
const mystery = (on) => `<button class="pcard ACA ${on ? 'on' : ''}" data-v="mystery" aria-pressed="${!!on}"><span class="top">Academy<b>?</b></span><span class="grow big" style="align-self:center;display:flex;align-items:center;font-size:170px;color:#5B3191" aria-hidden="true">?</span><span class="name">Mystery</span><span style="padding:4px 18px 12px;font-size:15px" class="mut">Random stats</span><span class="price">Free</span></button>`;
const purse = (t, right) => { const T = G.teams[t], txt = `<div class="purse" style="text-align:${right ? 'right' : 'left'}">${esc(T.name)}<b>${euro(T.money)}</b></div>`; return `<div class="row" style="width:400px;gap:16px;justify-content:${right ? 'flex-end' : 'flex-start'}">${right ? txt + crest(T.badge, 72) : crest(T.badge, 72) + txt}</div>`; };
const ROUND = { GK: 'a goalkeeper', DEF: 'a defender', MID: 'a midfielder', ATT: 'an attacker', WILD: 'a wildcard', BENCH: 'a bench player' };
const quit = '<button class="corner" data-v="menu">Menu</button>';

function draftScreen(t, cards, sel, title, sub, button) {
  const T = G.teams[t], have = [...Array(14)].map((_, i) => (T.squad[i] ? `<div>${fig(58, T.squad[i].num, T.kit, T.squad[i].pos === 'GK')}${esc(T.squad[i].name)}</div>` : `<div>${ghost}</div>`)).join('');
  return `<div class="page draft" data-scroll="draft"><div class="row" style="justify-content:space-between">${purse(0)}<div style="text-align:center"><h1>${title}</h1><p class="mut" style="font-size:17px">${sub}</p></div>${G.cup ? `<div class="row" style="width:400px;justify-content:flex-end;gap:18px">${clLogo(70)}<div class="purse" style="text-align:right">Buying from<b>35 clubs</b></div></div>` : purse(1, true)}</div>
    <div class="row cards" style="justify-content:center;gap:28px">${cards.map((c) => card(c, { v: c.id, on: sel === c.id, off: c.price > T.money })).join('')}${mystery(sel === 'mystery')}</div>
    <div class="row" style="justify-content:center"><button class="ghost" data-v="menu">Save and quit</button><button class="gold" style="min-width:320px" data-v="lock" ${sel ? '' : 'disabled'}>${button(sel)}</button></div>
    <div class="squad" aria-label="${esc(T.name)} squad">${have}</div></div>`;
}
async function choose(t, cards, title, sub, verb) {
  if (G.duo) await handOver(G.teams[t], 'Your pick is secret, so no peeking.');
  let sel = null;
  for (;;) {
    const v = await ask(draftScreen(t, cards, sel, title, sub, (s) => (s ? `${verb} ${s === 'mystery' ? 'a mystery player' : esc(cards.find((c) => c.id === s).name)}` : 'Choose a card')));
    if (v === 'menu') return goHome();
    if (v === 'lock') return cards.find((c) => c.id === sel) || null;
    sel = v;
  }
}
async function draft() {
  const D = G.draft;
  while (D.round < DRAFT.length) {
    const kind = DRAFT[D.round], sub = `Round ${D.round + 1} of ${DRAFT.length}`;
    if (!D.cards) {
      let pos = kind;
      if (kind === 'WILD') pos = await wildcard(D.round % 2 ? 0 : 1);
      const pool = kind === 'BENCH' ? shuffle([...D.decks.DEF, ...D.decks.MID, ...D.decks.ATT]) : shuffle(D.decks[pos]);
      Object.assign(D, { pos, cards: pool.slice(0, 5) });
    }
    save();
    const { cards, pos } = D, title = `Pick ${ROUND[kind === 'WILD' ? pos : kind]}`, picks = [null, null];
    for (const t of [0, 1]) picks[t] = G.teams[t].bot ? botPick(G, G.teams[t], cards, D.round) : await choose(t, cards, title, sub, 'Lock in');
    const got = [null, null], free = () => makeAcademy(kind === 'BENCH' ? pickOne(['DEF', 'MID', 'ATT']) : pos, [...G.teams[0].squad, ...G.teams[1].squad].map((p) => p.name));
    const give = (t, p, price) => { const T = G.teams[t], q = p || free(); if (p) { T.money -= price; D.decks[p.pos] = D.decks[p.pos].filter((c) => c.id !== p.id); } T.squad.push(q); got[t] = { p: q, price: p ? price : 0 }; };
    if (picks[0] && picks[0] === picks[1]) {
      const { winner, price } = await bidding(picks[0], D.round), loser = 1 - winner, rest = cards.filter((c) => c !== picks[0]);
      give(winner, picks[0], price);
      const second = G.teams[loser].bot ? botPick(G, G.teams[loser], rest, D.round) : await choose(loser, rest, 'Pick someone else', `${esc(picks[0].name)} went for ${euro(price)}`, 'Buy');
      give(loser, second, second?.price);
    } else [0, 1].forEach((t) => give(t, picks[t], picks[t]?.price));
    D.round++; D.cards = null; save();
   
    await askOver(`<div class="box"><h2>New signings</h2><div class="row" style="gap:60px;align-items:flex-start">${[0, 1].map((t) => `<div class="col" style="align-items:center"><div class="row">${crest(G.teams[t].badge, 40)}<strong>${esc(G.teams[t].name)}</strong></div>${card(got[t].p, { kit: G.teams[t].kit })}<span>${got[t].p.academy ? (got[t].p.wonder ? 'A wonderkid, for free!' : 'Free from the academy') : 'Paid ' + euro(got[t].price)}</span></div>`).join('')}</div><button class="gold" data-v="ok">${D.round < DRAFT.length ? 'Next round' : G.cup ? 'See the table' : 'Pick your lineup'}</button></div>`);
  }
  G.teams.forEach(bestFormation);
  G.stage = G.cup ? 'hub' : 'lineup';
}
async function wildcard(t) {
  const T = G.teams[t];
  if (T.bot) { const n = (k) => T.squad.filter((p) => p.pos === k).length; const pos = n('DEF') < 4 ? 'DEF' : pickOne(['MID', 'ATT']); await tell('Wildcard round', `<p>${esc(T.name)} choose the ${POS[pos].toLowerCase()} deck.</p>`); return pos; }
  stage.innerHTML = '<div class="page"></div>';
  return askOver(`<div class="box"><h2>Wildcard round</h2><p>${esc(T.name)}, choose which deck to open.</p><div class="row">${['DEF', 'MID', 'ATT'].map((p) => `<button class="gold" data-v="${p}">${POS[p]}s</button>`).join('')}</div></div>`);
}
// Everyone signed so far, with a grey shirt for each place still to fill
function squadBox(t) {
  const T = G.teams[t], plan = { WILD: 'Wildcard', BENCH: 'Bench' };
  const places = DRAFT.map((kind, i) => { const p = T.squad[i]; return `<div class="place">${p ? fig(78, p.num, T.kit, p.pos === 'GK') : ghost.replace('width="60" height="60"', 'width="78" height="78"')}${p ? `<strong>${esc(p.name)}</strong>` : ''}<span class="mut">${p ? `${POS[p.pos]}, ${p.r}` : plan[kind] || POS[kind]}</span></div>`; }).join('');
  return `<div class="box" style="padding:34px 40px"><div class="row">${crest(T.badge, 60)}<h2>${esc(T.name)}</h2></div><p>${T.squad.length} of ${DRAFT.length} signed, ${euro(T.money)} left</p><div class="places">${places}</div><div class="row"><button class="gold" data-v="ok">Back to the bidding</button><button class="ghost" data-v="other">See ${esc(G.teams[1 - t].name)}</button></div></div>`;
}
async function showSquads(t) { while ((await askOver(squadBox(t))) === 'other') t = 1 - t; }

async function bidding(p, round) {
  let bid = p.price, leader = rnd(2), done = null;
  const limits = G.teams.map((T) => (T.bot ? botLimit(G, T, p, round) : 0)), name = (t) => esc(G.teams[t].name);
  const side = (t) => `<div class="col side" style="align-items:center;width:420px"><div class="row">${t ? '' : crest(G.teams[t].badge, 130)}${fig(190, p.num, G.teams[t].kit)}${t ? crest(G.teams[t].badge, 130) : ''}</div><h2 style="font-size:42px;text-align:center">${name(t)}</h2><span class="mut">${euro(G.teams[t].money)} left</span></div>`;
  const view = (status, buttons) => `<div class="page bid"><h1 style="text-align:center;font-size:76px">${clLogo(62, 'vertical-align:-6px;margin-right:20px')}Bidding war</h1><div class="row" style="justify-content:space-between">${side(0)}${card(p)}${side(1)}</div><div style="text-align:center" aria-live="polite"><span style="font-size:18px">${status}</span><div class="big" style="font-size:100px;color:var(--hot)">${euro(bid)}</div></div><div class="row" style="justify-content:center;height:68px">${buttons}</div></div>`;
  while (done === null) {
    const t = 1 - leader, T = G.teams[t], lead = `${name(leader)} lead`;
    if (T.bot) {
      stage.innerHTML = view(`${lead}. ${name(t)} are thinking`, ''); await wait(900);
      const up = bid + (Math.random() < 0.3 ? 10 : 5);
      if (up <= limits[t] && up <= T.money) { bid = up; leader = t; } else done = leader;
    } else {
      const v = await ask(view(`${lead}. ${G.duo ? name(t) + ', your call' : 'Your call'}`, [5, 10, 20].map((n) => `<button class="gold" style="width:160px;min-height:68px;font-size:22px" data-v="${n}" ${bid + n > T.money ? 'disabled' : ''}>+€${n}M</button>`).join('') + '<button class="ghost" style="width:160px;min-height:68px" data-v="0">Drop out</button><button class="opt on" style="width:160px;min-height:68px" data-v="squad">View squad</button>'));
      if (v === 'squad') { await showSquads(t); continue; }
      if (+v) { bid += +v; leader = t; } else done = leader;
    }
  }
  await ask(view(`${name(done)} win it for`, '<button class="gold" style="width:300px;min-height:68px" data-v="ok">Continue</button>'));
  return { winner: done, price: bid };
}

/* ---------- lineup ---------- */
async function lineup() {
  for (const t of [0, 1]) if (!G.teams[t].bot) {
    if (G.duo) await handOver(G.teams[t], 'Time to set your lineup.');
    await pickLineup(G.teams[t]);
  }
  startMatch(G); if (G.cup) Object.assign(G.match, cupMatch(G.cup)); beginTurn(G); G.stage = 'match'; G.fresh = true;
}
// The line-up page: a game plan screen with a Squad tab and a Formations tab on the left, and the chosen player, or the club crest, on the right
const GP_W = 740, GP_H = 480;
// Where a slot sits on the upright pitch, with the team attacking up the screen
const gpSpot = (s, w = GP_W, h = GP_H) => ({ x: Math.round(((s.y + 0.5) / 11) * w), y: Math.round(s.role === 'GK' ? h * 0.87 : h * 0.11 + (1 - (s.x + 0.5) / 8.2) * h * 0.78) });
// Short position names for each slot, worked out from where it stands in the shape
function slotLabel(s, slots) {
  if (s.role === 'GK') return 'GK';
  const line = slots.filter((q) => q.role === s.role && q.x === s.x), n = line.length, wide = s.y <= 1 || s.y >= 9, side = s.y < 5 ? 'L' : 'R';
  if (s.role === 'DEF') return n >= 4 && wide ? side + (n === 5 ? 'WB' : 'B') : 'CB';
  if (s.role === 'MID') return s.x <= 3 ? 'CDM' : s.x >= 6 ? 'CAM' : n >= 4 && wide ? side + 'M' : s.x === 4 && n <= 2 ? 'CDM' : 'CM';
  return s.x <= 6 ? (n >= 2 ? 'CF' : 'CAM') : n === 3 && s.y !== 5 ? side + 'W' : 'ST';
}
const GP_LINES = `<svg width="${GP_W}" height="${GP_H}" viewBox="0 0 ${GP_W} ${GP_H}" style="position:absolute;inset:0" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.2)" stroke-width="2"><rect x="1" y="1" width="${GP_W - 2}" height="${GP_H - 2}" rx="6"/><path d="M${GP_W * 0.21} ${GP_H}V${GP_H * 0.73}H${GP_W * 0.79}V${GP_H}M${GP_W * 0.37} ${GP_H}V${GP_H * 0.89}H${GP_W * 0.63}V${GP_H}"/><path d="M${GP_W * 0.4} ${GP_H * 0.73}A${GP_W * 0.1} ${GP_W * 0.1} 0 0 1 ${GP_W * 0.6} ${GP_H * 0.73}"/><path d="M${GP_W * 0.36} 1A${GP_W * 0.14} ${GP_W * 0.14} 0 0 0 ${GP_W * 0.64} 1"/></g><circle cx="${GP_W / 2}" cy="${GP_H * 0.8}" r="3" fill="rgba(255,255,255,.25)"/></svg>`;
const gpBar = (v) => (v >= 80 ? '#3DDC84' : v >= 65 ? '#FFC93C' : v >= 50 ? '#FF8A3D' : '#FF4D5E');
// A little upright diagram of a shape, for the formation cards
const gpThumb = (k) => `<svg width="150" height="96" viewBox="0 0 150 96" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1.5"><rect x="1" y="1" width="148" height="94" rx="4"/><path d="M38 95V72H112V95M55 1A20 20 0 0 0 95 1"/></g>${slotsFor(k).map((s) => { const c = gpSpot(s, 150, 96); return `<circle cx="${c.x}" cy="${c.y}" r="5" fill="${s.role === 'GK' ? '#FFD23F' : '#fff'}"/>`; }).join('')}</svg>`;
let gpTab = 'squad';
// The whole game plan screen. men lines up with slots; swap says whether tapping two players swaps them
function gpHtml({ T, slots, men, subs, sel, foot, swap }) {
  const who = (id) => men.find((p) => p.id === id) || subs.find((p) => p.id === id);
  const at = (p) => { const i = men.indexOf(p); return i < 0 ? null : slots[i]; };
  const off = (p, s) => s && s.role !== p.pos;
  // A player on the pitch: just his shirt, his rating and his name
  const man = (p, s) => `<button class="gpman${sel === p.id ? ' on' : ''}${off(p, s) ? ' off' : ''}" data-v="p:${p.id}" aria-pressed="${sel === p.id}" aria-label="${esc(p.name)}, ${POS[p.pos]}, rated ${p.r}${off(p, s) ? ', out of position' : ''}">${shirt(p.num, T.kit, 72)}<b>${p.r}</b><span>${esc(p.name)}</span></button>`;
  const pitch = slots.map((s, i) => { const c = gpSpot(s), p = men[i]; if (!p) return ''; return `<div class="gpspot" style="left:${c.x}px;top:${c.y}px">${gpTab === 'squad' ? man(p, s) : `<div class="gpform">${shirt(p.num, T.kit, 52)}<span>${slotLabel(s, slots)}</span></div>`}</div>`; }).join('');
  const subCard = (p) => `<button class="gpsub${sel === p.id ? ' on' : ''}" data-v="p:${p.id}" aria-pressed="${sel === p.id}" aria-label="${esc(p.name)} on the bench, ${POS[p.pos]}, rated ${p.r}"><i style="background:${POS_COLOUR[p.pos]}">${p.pos}</i><b>${p.r}</b>${shirt(p.num, T.kit, 70)}<span>${esc(p.name)}</span></button>`;
  const shape = gpShape(slots);
  const forms = Object.keys(FORMATIONS).map((k) => `<button class="gpcard${k === shape ? ' on' : ''}" data-v="f:${k}" aria-pressed="${k === shape}"><span>${k.replace(/ /g, '-')}</span>${gpThumb(k)}</button>`).join('');
  // The bench or the shapes: under the pitch, or on the right on a phone
  const bottom = (k) => (gpTab === 'squad' ? `<h3>Substitutes</h3><div class="gprow" data-scroll="subs${k}">${subs.map(subCard).join('') || '<p class="gpnone">No one on the bench</p>'}</div>` : `<h3>Formations</h3><div class="gpforms" data-scroll="forms${k}">${forms}</div>`);
  const left = `<div class="gpleft"><div class="gptabs" role="tablist"><button role="tab" data-v="tab:squad" aria-selected="${gpTab === 'squad'}" class="${gpTab === 'squad' ? 'on' : ''}">Squad</button><button role="tab" data-v="tab:form" aria-selected="${gpTab === 'form'}" class="${gpTab === 'form' ? 'on' : ''}">Formations</button><em>${shape.replace(/ /g, '-')}</em></div>
    <div class="gppitch">${GP_LINES}${pitch}</div>${bottom('')}</div>`;
  // The right side: the chosen player, or the club crest when nobody is chosen
  let right;
  const p = sel && who(sel);
  if (p) {
    const s = at(p);
    right = `<div class="gpme"><div class="gptop">${shirt(p.num, T.kit, 150)}<div><div class="gpr">${p.r}</div><div class="gppos">${s ? slotLabel(s, slots) : 'Sub'} <small>${POS[p.pos]}</small></div></div>${clLogo(74, 'margin-left:auto;align-self:flex-start')}</div><h2>${esc(p.name)}</h2>
      ${off(p, s) ? `<p class="gpwarn">Out of position: every stat down 15</p>` : ''}<div class="gpstats">${statList(p).map(([l, v]) => `<div><span>${l}</span><i><u style="width:${v}%;background:${gpBar(v)}"></u></i><b>${v}</b></div>`).join('')}</div>
      ${swap ? `<p class="gphint">${s ? 'Choose another player to swap him with.' : 'Choose a player on the pitch to bring him on for.'} Tap him again to put him back.</p>` : ''}</div>`;
  } else right = `<div class="gpclub">${clLogo(64, 'display:block;margin-bottom:8px')}${crest(T.badge, 250)}<h2>${esc(T.name)}</h2>${gpTab === 'squad' && swap ? '<p>Tap a player to see him, then another to swap them.</p>' : ''}</div>`;
  return `<div class="page gameplan">${left}<div class="gpright">${right}<div class="gpbottom">${bottom('2')}</div>${foot}</div></div>`;
}
// Which formation a set of slots is
const gpShape = (slots) => Object.keys(FORMATIONS).find((k) => JSON.stringify(slotsFor(k)) === JSON.stringify(slots.map(({ role, x, y }) => ({ role, x, y })))) || '';
// Tabs, formation picks and taps on players that just look; returns true when the click was one of those
function gpCommon(v, st) {
  if (v.startsWith('tab:')) { gpTab = v.slice(4); st.sel = null; return true; }
  return false;
}
async function pickLineup(T) {
  const st = { sel: null }; gpTab = 'squad';
  for (;;) {
    const slots = slotsFor(T.formation), men = T.line.map((id) => T.squad.find((p) => p.id === id)), subs = T.squad.filter((p) => !T.line.includes(p.id));
    const v = await ask(gpHtml({ T, slots, men, subs, sel: st.sel, swap: true, foot: '<button class="gold gpgo" data-v="go">Kick off</button>' }));
    if (gpCommon(v, st)) continue;
    if (v.startsWith('f:')) { const nf = v.slice(2); if (nf !== T.formation) { T.formation = nf; autoPick(T); } st.sel = null; continue; }
    const [k, x] = v.split(':');
    if (k === 'go') return;
    if (k === 'p') {
      const sel = st.sel;
      if (!sel || sel === x) { st.sel = sel === x ? null : x; continue; }
      const a = T.line.indexOf(sel), b = T.line.indexOf(x);
      if (a < 0 && b < 0) { st.sel = x; continue; } // two subs: just look at the other one
      if (a >= 0) T.line[a] = x; if (b >= 0) T.line[b] = sel;
      st.sel = null;
    }
  }
}
// Mid match: the same screen over the board. Pick a shape and see where everyone would stand
async function tactics(t) {
  const T = G.teams[t], st = { sel: null }; let f = T.formation; gpTab = 'form';
  const el = document.createElement('div');
  el.className = 'over gpover'; el.setAttribute('role', 'dialog'); stage.append(el);
  // Like the event cards: the backdrop reaches the window's edges and the screen sits in a 1440 by 900 box in its middle
  const fitBox = () => {
    const box = el.querySelector('.gpbox'); if (!box) return;
    if (root.classList.contains('phone')) { el.style.inset = ''; box.style.scale = ''; return; }
    const r = stage.getBoundingClientRect(), k = r.width / stage.offsetWidth || 1;
    Object.assign(el.style, { left: -r.left / k + 'px', right: -(innerWidth - r.right) / k + 'px', top: -r.top / k + 'px', bottom: -(innerHeight - r.bottom) / k + 'px' });
    box.style.scale = Math.min(1, el.clientWidth / 1440, el.clientHeight / 900);
  };
  addEventListener('resize', fitBox);
  try {
    for (;;) {
      const plan = reshape(G, t, f), slots = slotsFor(f), men = slots.map((s, i) => plan.find((x) => x.i === i)?.p);
      const kept = [...el.querySelectorAll('[data-scroll]')].map((n) => [n.dataset.scroll, n.scrollTop]);
      el.innerHTML = `<div class="gpbox">${gpHtml({ T, slots, men, subs: bench(G, t), sel: st.sel, swap: false, foot: `<div class="gpfoot"><button class="ghost" data-v="back">Back</button><button class="gold" data-v="go" ${f === T.formation ? 'disabled' : ''}>Switch to ${f.replace(/ /g, '-')}</button></div><p class="gpnote">Switching uses the rest of your turn</p>` })}</div>`;
      fillCrests(); fitBox(); kept.forEach(([n, y]) => { const q = el.querySelector(`[data-scroll="${n}"]`); if (q) q.scrollTop = y; });
      const v = await clicked(el);
      if (gpCommon(v, st)) continue;
      if (v.startsWith('f:')) { f = v.slice(2); st.sel = null; continue; }
      if (v.startsWith('p:')) { const x = v.slice(2); st.sel = st.sel === x ? null : x; continue; }
      if (v === 'back') return false;
      if (v === 'go') { reshape(G, t, f, true); return true; }
    }
  } finally { removeEventListener('resize', fitBox); el.remove(); }
}

/* ---------- match screen ---------- */
const C = 48, PX = 172, PY = 146;
let ui = { sel: null, mode: null }, note = '';
const me = () => G.match.side, isBot = () => !!G.teams[me()].bot;
function dugout(t) {
  const kit = G.teams[t].kit, w = 330, seats = [0, 1, 2, 3, 4].map((i) => `<rect x="${25 + i * 58}" y="24" width="48" height="34" rx="9" fill="${kit.c1}" opacity=".7"/><rect x="${23 + i * 58}" y="52" width="52" height="10" rx="4" fill="#33435E"/>`).join('');
  return `<div class="dug t${t}" style="left:${t ? PX + 438 : PX + 48}px;top:680px;width:${w}px;height:92px"><svg width="${w}" height="92" viewBox="0 0 ${w} 92" style="position:absolute;inset:0;overflow:visible" aria-hidden="true"><path d="M6 78V26Q6 4 30 4H300Q324 4 324 26V78Z" fill="#DCEBF7"/>${seats}<path d="M6 78V26Q6 4 30 4H300Q324 4 324 26V78" fill="none" stroke="#fff" stroke-width="5"/><rect x="2" y="74" width="326" height="7" rx="3" fill="#9FB3CC"/><path d="M10 14Q14 0 32 0H298Q316 0 320 14" fill="none" stroke="${kit.c1}" stroke-width="6" stroke-linecap="round"/></svg>${bench(G, t).slice(0, 3).map((p, i) => `<button data-b="${p.id}" style="left:${20 + i * 116}px;top:14px" aria-label="${esc(p.name)} on the bench, ${POS[p.pos]}, rated ${p.r}">${seated(p.num, kit)}<span>${esc(p.name)} ${p.r}</span></button>`).join('')}</div>`;
}
// A dark screen that fades away, used when the board comes back after a shot
function dip() {
  const c = document.createElement('div');
  c.className = 'curtain'; document.body.append(c);
  requestAnimationFrame(() => requestAnimationFrame(() => { c.classList.add('go'); setTimeout(() => c.remove(), 500); }));
}
function matchScreen() {
  if (!G.match || G.match.turn <= 1) menuPos = null;
  const back = !!stage.querySelector('#fp'), m = G.match, small = (t) => (G.teams[t].name.length > 12 ? 'style="font-size:24px"' : '');
  stage.innerHTML = `<div class="board">${crest(G.teams[0].badge, 56)}<span class="big" ${small(0)}>${esc(G.teams[0].name)}</span><b class="big" style="background:var(--h1);color:${pale(G.teams[0].kit.c1) ? '#10223F' : '#fff'}">${m.score[0]}</b><time class="big" id="clock"></time><b class="big" style="background:var(--a1);color:${pale(G.teams[1].kit.c1) ? '#10223F' : '#fff'}">${m.score[1]}</b><span class="big" ${small(1)}>${esc(G.teams[1].name)}</span>${crest(G.teams[1].badge, 56)}${[0, 1].map((t) => { const by = {}; m.scorers.filter((s) => s.t === t).forEach((s) => (by[s.name] ||= []).push(`${s.min}’`)); const list = Object.entries(by).map(([n, mins]) => `${esc(n)} ${mins.join(', ')}`).join(' · '); return list ? `<div class="goals g${t}" title="${list}">${list}</div>` : ''; }).join('')}${m.agg || (G.cup && nextGame(G.cup)?.leg === 2) ? `<div class="agg">Aggregate <strong>${m.score[0] + m.before[0]} : ${m.score[1] + m.before[1]}</strong></div>` : ''}</div>
    <div id="pitch" style="left:${PX}px;top:${PY}px;width:816px;height:528px">${ART.pitch}${clLogo(92, 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);opacity:.32;pointer-events:none')}<div id="cells"></div>${all(G).filter((p) => p.on).map((p) => `<button class="piece" data-p="${p.id}" id="${p.id}">${fig(46, p.num, G.teams[teamOf(G, p)].kit, p.role === 'GK')}<span>${esc(p.name)}</span></button>`).join('')}<div id="ball">${ballFile() ? `<img src="${ballFile()}" width="18" height="18" alt="" style="display:block;border-radius:50%;box-shadow:0 1px 2px rgba(0,0,0,.5)">` : ballSvg(18)}</div></div>${dugout(0)}${dugout(1)}${lightsArt()}
    <button class="corner" style="right:auto;left:16px" data-a="menu">Menu</button><div class="aside" id="side"></div>`;
  stage.prepend(...boardNodes()); // the stadium is built once and moved back in, not rebuilt
    stage.querySelector('#pitch').insertAdjacentHTML('beforebegin', standFlags());
  fillCrests(); sync(); fit();
  if (back && !calm.matches) dip();
}
// Fans' flags with the club crests, in the stands round the board: each end for its own club, both along the bottom
// The floodlights sit in the four corners of the stadium, wherever its corners are on this screen
function lightsArt() {
  const E = boardE > 0 ? boardE : 0, L = 116 - 46 * (1 + E / 116), R = 1160 - L;
  return `<svg width="1160" height="900" viewBox="0 0 1160 900" style="position:absolute;inset:0;pointer-events:none;overflow:visible" class="nt" aria-hidden="true"><path d="M${L} 70L760 330L420 640ZM${R} 70L400 330L740 640ZM${L} 830L420 250L780 560ZM${R} 830L740 250L380 560Z" fill="#E6F0FF" opacity=".07"/>${[[L, 70], [L, 830], [R, 70], [R, 830]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="130" fill="url(#gf)"/>`).join('')}</svg>`;
}
// The screen got wider or narrower: swap in a stadium drawn to the new width, with its flags
function refreshStadium() {
  if (!stage.querySelector('#pitch') || stage.querySelector('#fp, .event')) return;
  boardEls?.forEach((el) => el.remove());
  stage.prepend(...boardNodes());
  stage.querySelector('.flags')?.remove(); stage.querySelector('#pitch').insertAdjacentHTML('beforebegin', standFlags()); fillCrests();
}
function standFlags() {
  const E = boardE > 0 ? boardE : 0, grow = 1 + E / 116;
  // A shuffle that is the same every time for this match, so the flags stay put between turns
  let seed = [...(G.teams[0].name + G.teams[1].name)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  let k = 0, out = '';
  const F = (t, x, y, side) => `<div class="sflag ${side}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--c1:${G.teams[t].kit.c1};--c2:${G.teams[t].kit.c2};animation-delay:-${(Math.round(k++ * 3.7) % 30) / 10}s"><svg data-crest="${t}" width="34" height="40" aria-hidden="true"></svg></div>`;
  const P = (t, x, y) => `<div class="pflag" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--c1:${G.teams[t].kit.c1};--c2:${G.teams[t].kit.c2};animation-delay:-${(Math.round(k++ * 2.9) % 16) / 10}s"><i><svg data-crest="${t}" width="14" height="17" aria-hidden="true"></svg></i></div>`;
  // Each stand is cut into cells; a cell holds one flag at most, placed anywhere inside it, so they spread out without ever touching
  const cells = (x0, x1, y0, y1, cw, ch, team, upright, flip) => {
    const cols = Math.max(1, Math.round((x1 - x0) / cw)), rows = Math.max(1, Math.round((y1 - y0) / ch)), w = (x1 - x0) / cols, h = (y1 - y0) / rows;
    for (let i = 0; i < cols; i++) for (let r = 0; r < rows; r++) {
      const roll = rnd(); if (roll < 0.28) continue;
      const big = roll > 0.64, fw = big ? (upright ? 46 : 60) : 36, fh = big ? (upright ? 66 : 52) : 44;
      const x = x0 + i * w + rnd() * Math.max(0, w - fw), y = y0 + r * h + rnd() * Math.max(0, h - fh), t = team(x);
      const px = flip ? 1160 - x - fw : x;
      out += big ? F(t, px, y, upright ? 'v' : '') : P(t, px, y);
    }
  };
  const inner = 116 - 82 * grow + 20; // just inside the long name banner
  cells(inner, 106, 100, 770, 100, 112, () => 0, true, false);
  cells(inner, 106, 100, 770, 100, 112, () => 1, true, true);
  cells(140, 1020, 798, 878, 110, 80, (x) => (x < 580 ? 0 : 1), false, false);
  cells(120, 214, 14, 96, 94, 82, () => 0, false, false); cells(946, 1040, 14, 96, 94, 82, () => 1, false, false);
  const name = (t, cx, rot) => `<div class="sname" style="left:${cx - 280}px;top:${437}px;transform:rotate(${rot}deg);--c1:${G.teams[t].kit.c1};--c2:${G.teams[t].kit.c2}">${esc(G.teams[t].name)}</div>`;
  return `<div class="flags" aria-hidden="true">${name(0, 116 - 82 * grow, -90)}${name(1, 1044 + 82 * grow, 90)}${out}</div>`;
}
const tone = (n) => (n >= 0.65 ? 'g' : n >= 0.35 ? 'y' : 'r');
function sync() {
  const m = G.match, o = byId(G, m.owner), sel = ui.sel && byId(G, ui.sel), t = me();
  for (const p of all(G)) {
    const el = p.on && document.getElementById(p.id);
    if (!el) continue;
    el.style.left = p.x * C + 'px'; el.style.top = p.y * C + 'px'; el.style.zIndex = p.y + 1;
    const mine = teamOf(G, p) === t, spent = isOut(G, p) || (mine && !isBot() && p.moved && p !== o);
    el.className = 'piece' + (p.id === ui.sel ? ' sel' : '') + (spent ? ' spent' : '');
    el.querySelector('.chip')?.remove();
    let odds = null;
    if (sel && !isBot() && m.actions > 0) {
      if (ui.mode === 'pass' && sel === o && mine && p !== sel) odds = passOdds(G, sel, p);
      if (ui.mode === 'lob' && sel === o && mine && p !== sel && dist(p, sel) >= LOB_MIN) odds = lobOdds(G, sel, p);
      if (ui.mode !== 'sub' && p === o && !mine && canTackle(G, sel)) { odds = tackleOdds(G, sel, p); el.classList.add('foe'); }
    }
    if (odds !== null) el.insertAdjacentHTML('beforeend', `<span class="chip ${tone(odds)}">${pct(odds)}</span>`);
    el.setAttribute('aria-label', `${p.name}, ${POS[p.role]}${p === o ? ', has the ball' : ''}${odds !== null ? ', ' + pct(odds) : ''}`);
  }
  document.getElementById('clock').textContent = minute(G) + '’';
  const ball = document.getElementById('ball');
  ball.style.left = o.x * C + 31 + 'px'; ball.style.top = o.y * C + 18 + 'px'; ball.style.zIndex = 20;
  const cells = sel && ui.mode === 'move' && m.actions > 0 && !isBot() ? reach(G, sel) : [];
  document.getElementById('cells').innerHTML = cells.map((c) => `<button class="cell" data-c="${c.x},${c.y}" style="left:${c.x * C}px;top:${c.y * C}px" aria-label="Move to column ${c.x + 1}, row ${c.y + 1}"></button>`).join('');
  const side = document.getElementById('side');
  side.innerHTML = root.classList.contains('phone') ? panel(sel, o) : hud(sel, o);
  if (!root.classList.contains('phone')) placeMenu(sel, cells);
  root.dataset.side = t; root.classList.toggle('subbing', ui.mode === 'sub');
}
function panel(p, o) {
  const m = G.match, n = m.actions, total = Math.max(ACTIONS, n), ev = m.active && m.active.until >= m.turn && (m.active.kind !== 'var' || m.varCheck) ? m.active : null;
  const pips = [...Array(total)].map((_, i) => `<i class="pip ${i < n ? 'on' : ''}"></i>`).join('');
  const evHtml = ev ? `<div class="row" style="border-top:1px solid var(--line);padding-top:14px"><svg width="84" height="62" viewBox="30 0 240 178" style="border:3px solid #fff;border-radius:8px;transform:rotate(-4deg);flex:none" aria-hidden="true">${ART.events[ev.kind]}</svg><span style="line-height:1.3"><strong>${EVENTS[ev.kind][0]}</strong><br><span class="mut" style="font-size:14px">${ev.kind === 'var' ? 'Until the next goal' : ev.until === m.turn ? 'This turn' : `${ev.until - m.turn + 1} turns left`}</span></span></div>` : '';
  let body = '';
  if (isBot()) body = `<h2 style="font-size:40px">${esc(G.teams[me()].name)}</h2><p class="mut">are playing their turn</p>`;
  else if (!p) body = '<h2 style="font-size:40px">Your turn</h2><p class="mut">Select one of your players.</p>';
  else {
    const list = (p.role === 'GK' ? [['Keeping', 'keep'], ['Passing', 'pass'], ['Pace', 'pace']] : [['Pace', 'pace'], ['Passing', 'pass'], ['Shooting', 'shoot'], ['Defending', 'def']]).map(([l, k]) => { const v = stat(G, p, k); return `<span class="stat"><b style="font-size:28px;color:${v > p[k] ? '#1E9E4A' : v < p[k] ? 'var(--hot)' : 'inherit'}">${v}</b>${l}</span>`; }).join('');
    const has = p === o, act = (mode, label, hint, ok) => `<button class="act ${ui.mode === mode ? 'on' : ''}" data-a="${mode}" aria-pressed="${ui.mode === mode}" ${ok && n > 0 ? '' : 'disabled'}>${label}<small>${hint}</small></button>`, out = isOut(G, p);
    body = `<div><div class="row" style="justify-content:space-between"><h2 style="font-size:${p.name.length > 9 ? 32 : 42}px">${esc(p.name)}</h2><b class="big" style="font-size:42px;color:var(--hot)">${p.r}</b></div><span class="mut">${POS[p.role]}${p.role !== p.pos ? ', out of position' : ''}</span></div><div class="row" style="justify-content:space-between;gap:4px">${list}</div>
      <div class="col" style="gap:8px">${out ? '<p>He is out for this turn.</p>' : ''}${act('move', 'Move', m.mustPass === me() ? 'Pass it first' : p.moved ? 'No runs left' : isHeld(G, p) ? 'Marked' : `${speed(G, p)} squares, ${RUNS - (p.runs || 0)} left`, m.mustPass !== me() && !p.moved && !out && !isHeld(G, p))}${has ? act('pass', 'Pass', 'Along the ground', !out) + act('lob', 'Long ball', 'Over the top', !out) + act('shoot', isFree(G, p) ? 'Free kick' : 'Shoot', `${goalDist(p, me())} squares out`, !out && p.role !== 'GK') : act('tackle', 'Tackle', p.tackled ? 'Tried' : '', canTackle(G, p))}${act('sub', 'Sub', `${m.subs[me()]} left`, m.subs[me()] > 0 && bench(G, me()).length && p.role !== 'GK')}</div>`;
    if (ui.mode === 'shoot') body += `<div class="col" style="gap:8px"><div class="row" style="justify-content:space-between"><span><strong>${isFree(G, p) ? 'Over the wall' : 'Shot on goal'}</strong><br><span class="mut">With a good shot</span></span><b class="big" style="font-size:46px;color:var(--hot)">${pct(shotOdds(G, p, me()))}</b></div><button class="gold" data-a="fire">Take the shot</button></div>`;
    if (ui.mode === 'pass') body += '<p class="mut">Choose a teammate.</p>';
    if (ui.mode === 'lob') body += `<p class="mut">Choose a teammate at least ${LOB_MIN} squares away. Opponents next to him make it harder.</p>`;
    if (ui.mode === 'sub') body += `<p class="mut">Choose who comes on from your dugout.</p>`;
  }
  return `<div class="row" style="justify-content:space-between"><span class="row" style="gap:5px" role="img" aria-label="${n} actions left">${pips}</span><span style="white-space:nowrap">Turn ${m.turn} of ${m.length || TURNS}</span></div>${body}<p class="log" aria-live="polite" style="margin-top:auto">${esc(note)}</p>${evHtml}${isBot() ? '' : '<div class="row" style="gap:10px"><button class="ghost" data-a="tactics" style="flex:1;padding:0 12px">Tactics</button><button class="ghost" data-a="end" style="flex:1.5">End turn</button></div>'}`;
}

// The board's controls on computers, laid over the stadium instead of in a side panel
function hud(p, o) {
  const m = G.match, n = m.actions, total = Math.max(ACTIONS, n), ev = m.active && m.active.until >= m.turn && (m.active.kind !== 'var' || m.varCheck) ? m.active : null;
  const pips = [...Array(total)].map((_, i) => `<i class="pip ${i < n ? 'on' : ''}"></i>`).join('');
  const who = isBot() ? `<b>${esc(G.teams[me()].name)}</b> are playing their turn` : !p ? '<b>Your turn.</b> Select one of your players.' : '';
  let menu = '';
  if (p && !isBot()) {
    const list = (p.role === 'GK' ? [['Keeping', 'keep'], ['Passing', 'pass'], ['Pace', 'pace']] : [['Pace', 'pace'], ['Passing', 'pass'], ['Shooting', 'shoot'], ['Defending', 'def']]).map(([l, k]) => { const v = stat(G, p, k); return `<span><b style="color:${v > p[k] ? '#3BD16F' : v < p[k] ? 'var(--hot)' : 'inherit'}">${v}</b>${l}</span>`; }).join('');
    const act = (mode, label, hint, ok) => `<button class="act ${ui.mode === mode ? 'on' : ''}" data-a="${mode}" aria-pressed="${ui.mode === mode}" ${ok && n > 0 ? '' : 'disabled'}>${label}<small>${hint}</small></button>`;
    let extra = '';
    if (ui.mode === 'shoot') extra = `<div class="odds"><span>${isFree(G, p) ? 'Over the wall' : 'Shot on goal'}</span><b>${pct(shotOdds(G, p, me()))}</b></div><button class="gold" data-a="fire">Take the shot</button>`;
    if (ui.mode === 'pass') extra = '<p>Choose a teammate.</p>';
    if (ui.mode === 'lob') extra = `<p>Choose a teammate at least ${LOB_MIN} squares away.</p>`;
    if (ui.mode === 'sub') extra = '<p>Choose who comes on from your dugout.</p>';
    const has = p === o, out = isOut(G, p);
    menu = `<div class="pmenu" id="pmenu"><div class="ph"><b>${esc(p.name)}</b><b class="r">${p.r}</b></div><div class="pr">${POS[p.role]}${p.role !== p.pos ? ', out of position' : ''}</div><div class="ps">${list}</div>
      <div class="pa">${out ? '<p>He is out for this turn.</p>' : ''}${act('move', 'Move', m.mustPass === me() ? 'Pass it first' : p.moved ? 'No runs left' : isHeld(G, p) ? 'Marked' : `${speed(G, p)} squares, ${RUNS - (p.runs || 0)} left`, m.mustPass !== me() && !p.moved && !out && !isHeld(G, p))}${has ? act('pass', 'Pass', 'Along the ground', !out) + act('lob', 'Long ball', 'Over the top', !out) + act('shoot', isFree(G, p) ? 'Free kick' : 'Shoot', `${goalDist(p, me())} squares out`, !out && p.role !== 'GK') : act('tackle', 'Tackle', p.tackled ? 'Tried' : '', canTackle(G, p))}${act('sub', 'Sub', `${m.subs[me()]} left`, m.subs[me()] > 0 && bench(G, me()).length && p.role !== 'GK')}</div>${extra}</div>`;
  }
  const evHtml = ev ? `<div class="hev"><svg width="46" height="34" viewBox="30 0 240 178" aria-hidden="true">${ART.events[ev.kind]}</svg><span><b>${EVENTS[ev.kind][0]}</b> ${ev.kind === 'var' ? 'until the next goal' : ev.until === m.turn ? 'this turn' : `${ev.until - m.turn + 1} turns left`}</span></div>` : '';
  return `${menu}<div class="hudturn"><div class="hrow"><span class="row" style="gap:6px" role="img" aria-label="${n} actions left">${pips}</span><b>${n} ACTION${n === 1 ? '' : 'S'}</b></div><p class="log" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">${esc(note)}</p></div>${isBot() ? '' : '<div class="hudbtns"><button class="ghost" data-a="tactics">Tactics</button><button class="ghost end" data-a="end">End turn</button></div>'}`;
}
// Once you drag the menu somewhere it stays there for the rest of the match; double click its top to let it follow the player again
let menuPos = null;
const clampMenu = (x, y, w, h) => { const ox = parseFloat(stage.style.getPropertyValue('--ox')) || 0, oy = parseFloat(stage.style.getPropertyValue('--oy')) || 0; return [Math.max(-ox + 8, Math.min(stage.offsetWidth - ox - w - 8, x)), Math.max(-oy + 8, Math.min(stage.offsetHeight - oy - h - 8, y))]; };
document.addEventListener('pointerdown', (e) => {
  const grip = e.target.closest('#pmenu .ph'); if (!grip) return;
  const el = grip.parentElement, k = stage.getBoundingClientRect().width / stage.offsetWidth;
  const ox = parseFloat(stage.style.getPropertyValue('--ox')) || 0, oy = parseFloat(stage.style.getPropertyValue('--oy')) || 0;
  const startX = e.clientX, startY = e.clientY, x0 = el.offsetLeft - ox, y0 = el.offsetTop - oy;
  e.preventDefault(); grip.setPointerCapture?.(e.pointerId); el.classList.add('dragging');
  const move = (ev) => { const [x, y] = clampMenu(x0 + (ev.clientX - startX) / k, y0 + (ev.clientY - startY) / k, el.offsetWidth, el.offsetHeight); menuPos = { x, y }; el.style.left = `calc(var(--ox) + ${x}px)`; el.style.top = `calc(var(--oy) + ${y}px)`; };
  const up = () => { el.classList.remove('dragging'); grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up); };
  grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
});
document.addEventListener('dblclick', (e) => { if (e.target.closest('#pmenu .ph')) { menuPos = null; sync(); } });
// Puts the player's menu beside him, wherever it hides the fewest players and the fewest squares he could move to
function placeMenu(p, cells = []) {
  const el = document.getElementById('pmenu'); if (!el || !p) return;
  const w = el.offsetWidth, h = el.offsetHeight, px = PX + p.x * C, py = PY + p.y * C;
  if (menuPos) { const [x, y] = clampMenu(menuPos.x, menuPos.y, w, h); el.style.left = `calc(var(--ox) + ${x}px)`; el.style.top = `calc(var(--oy) + ${y}px)`; el.classList.add('pinned'); return; }
  const boxes = all(G).filter((q) => q.on && q !== p).map((q) => [PX + q.x * C - 6, PY + q.y * C - 22, C + 12, C + 34, teamOf(G, q) === me() ? 4 : 2]);
  cells.forEach((q) => boxes.push([PX + q.x * C, PY + q.y * C, C, C, 1]));
  const hit = (x, y) => boxes.reduce((s, [bx, by, bw, bh, k]) => s + (bx < x + w && bx + bw > x && by < y + h && by + bh > y ? k : 0), 0);
  const tries = [];
  for (let dy = -h + C; dy <= 0; dy += C / 2) { tries.push([px + C + 14, py + dy]); tries.push([px - 14 - w, py + dy]); }
  for (let dx = -w + C; dx <= 0; dx += C / 2) { tries.push([px + dx, py - h - 12]); tries.push([px + dx, py + C + 26]); }
  let best = null;
  for (const [x0, y0] of tries) {
    const x = Math.max(PX - 150, Math.min(PX + 816 + 150 - w, x0)), y = Math.max(PY - 40, Math.min(PY + 528 + 60 - h, y0));
    if (x < px + C && x + w > px && y < py + C && y + h > py) continue; // never on top of the player himself
    const score = hit(x, y) * 1000 + Math.hypot(x + w / 2 - px - C / 2, y + h / 2 - py - C / 2);
    if (!best || score < best[0]) best = [score, x, y];
  }
  if (!best) best = [0, px + C + 14, py - 30];
  el.style.left = `calc(var(--ox) + ${best[1]}px)`; el.style.top = `calc(var(--oy) + ${best[2]}px)`;
}

/* ---------- a player's turn ---------- */
function select(p) {
  const o = byId(G, G.match.owner);
  ui.sel = p.id;
  const restart = G.match.mustPass === teamOf(G, p);
  ui.mode = p === o ? (restart ? 'pass' : p.moved ? null : 'move') : canTackle(G, p) ? 'tackle' : restart ? null : 'move';
}
// The ball leaves the ground on a long ball
function lift() { if (!calm.matches) document.getElementById('ball').animate([{ transform: 'none' }, { transform: 'translateY(-70px) scale(2.1)' }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' }); }
function humanTurn() {
  const m = G.match, t = me(), s = session;
  const first = byId(G, m.owner);
  if (teamOf(G, first) === t) select(first); else ui = { sel: null, mode: null };
  sync();
  return new Promise((done) => {
    const leave = (v) => { stage.onclick = null; document.onkeydown = null; done(v); };
    const after = async (r) => {
      if (r) note = r.text;
      const o = byId(G, m.owner);
      const last = ui.sel && byId(G, ui.sel);
      // After a run the same player stays selected, so he can go again
      if (!r && m.actions > 0 && last?.on && !last.moved) select(last);
      else if (m.actions > 0) { if (teamOf(G, o) === t) select(o); else if (ui.sel && byId(G, ui.sel).on) { const p = byId(G, ui.sel); if (canTackle(G, p)) select(p); else ui.mode = 'move'; } }
      sync(); save();
      if (r?.foul) { await wait(900); return leave({ foul: r }); }
      if (m.actions <= 0) { await wait(700); leave(); }
    };
    document.onkeydown = (e) => { if (e.key === 'Escape' && !stage.querySelector('.over')) { ui = { sel: null, mode: null }; sync(); } };
    stage.onclick = async (e) => {
      if (s !== session || stage.querySelector('.over')) return;
      const el = e.target.closest('[data-a],[data-c],[data-p],[data-b]');
      if (!el || el.disabled) return;
      const { a, c, p: pid, b } = el.dataset, sel = ui.sel && byId(G, ui.sel), o = byId(G, m.owner);
     
      if (a === 'menu') return menu(() => sync(), () => { note = `${G.teams[me()].name} switch to ${G.teams[me()].formation}`; leave(); });
      if (a === 'end') return leave();
      if (a === 'tactics') {
        const keep = stage.onclick; stage.onclick = null;
        const changed = await tactics(me()); stage.onclick = keep;
        if (changed) { note = `${G.teams[me()].name} switch to ${G.teams[me()].formation}`; return leave(); }
        return sync();
      }
      if (m.actions <= 0) return;
      if (a === 'fire') { ui.mode = null; return leave(sel); }
      if (a === 'tackle') { const r = doTackle(G, sel); return after(r); }
      if (a) { ui.mode = a === 'cancel' ? null : a; return sync(); }
      if (c && sel) { const [x, y] = c.split(',').map(Number); doMove(G, sel, x, y); note = ''; return after(); }
      if (b) {
        const on = bench(G, t).find((q) => q.id === b);
        if (!on) return;
        if (ui.mode === 'sub' && sel) { doSub(G, sel, on); note = `${on.name} comes on for ${sel.name}`; ui.sel = on.id; matchScreen(); return after(); }
        note = `${on.name}, ${POS[on.pos].toLowerCase()}, rated ${on.r}. To bring him on, select a player and press Sub.`; return sync();
      }
      if (pid) {
        const p = byId(G, pid);
        if (teamOf(G, p) === t) {
          if (p === sel) { ui = { sel: null, mode: null }; return sync(); }
          if (ui.mode === 'pass' && sel === o && p !== sel) return after(doPass(G, sel, p));
          if (ui.mode === 'lob' && sel === o && p !== sel && dist(p, sel) >= LOB_MIN) { lift(); return after(doPass(G, sel, p, true)); }
          select(p); return sync();
        }
        if (p === o && sel && canTackle(G, sel)) { return after(doTackle(G, sel)); }
        note = `${p.name}, rated ${p.r}. Pace ${stat(G, p, 'pace')}, passing ${stat(G, p, 'pass')}, defending ${stat(G, p, 'def')}.`; sync();
      }
    };
  });
}
// The tactics board: pick a shape and see where everyone would stand
// The half pitch in marker pen, drawn inside a margin so the halfway line and centre circle sit on the board
const BOARD_LINES = (w, h) => {
  const L = w * 0.045, R = w - w * 0.03, T = h * 0.05, B = h - h * 0.05, pw = R - L, ph = B - T, X = (f) => L + f * pw, Y = (f) => T + f * ph;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;inset:0" aria-hidden="true"><g fill="none" stroke="#14171C" stroke-width="3" stroke-linejoin="round"><rect x="${L}" y="${T}" width="${pw}" height="${ph}"/><path d="M${L} ${Y(0.2)}H${X(0.19)}V${Y(0.8)}H${L}M${L} ${Y(0.36)}H${X(0.07)}V${Y(0.64)}H${L}"/><path d="M${X(0.19)} ${Y(0.38)}A${pw * 0.1} ${pw * 0.1} 0 0 1 ${X(0.19)} ${Y(0.62)}"/><path d="M${R} ${Y(0.5) - pw * 0.11}A${pw * 0.11} ${pw * 0.11} 0 0 0 ${R} ${Y(0.5) + pw * 0.11}"/></g><circle cx="${X(0.13)}" cy="${Y(0.5)}" r="4.5" fill="#14171C"/><circle cx="${R}" cy="${Y(0.5)}" r="4.5" fill="#14171C"/>${(() => { const d = w * 0.026, g0 = Y(0.44), g1 = Y(0.56), mesh = [1, 2, 3, 4, 5].map((i) => `M${L - d} ${g0 + ((g1 - g0) * i) / 6}H${L}`).join('') + [1, 2].map((i) => `M${L - (d * i) / 3} ${g0}V${g1}`).join(''); return `<path d="M${L} ${g0}H${L - d}V${g1}H${L}" fill="rgba(20,23,28,.06)" stroke="#14171C" stroke-width="2" stroke-linejoin="round"/><path d="${mesh}" stroke="#14171C" stroke-width="1" opacity=".45"/><path d="M${L} ${g0}V${g1}" stroke="#14171C" stroke-width="6" stroke-linecap="round"/>`; })()}</svg>`;
};
// Where a formation slot sits on a whiteboard of that inner size: the middle of the player's shirt
const boardSpot = (s, w, h) => ({ x: Math.round(w * 0.045 + ((s.x + 0.5) / 8.2) * (w * 0.925)), y: Math.round(h * 0.05 + ((s.y + 0.5) / 11) * (h * 0.9)) });
// The formation buttons, small enough for all of them to fit
// The formation chooser: arrows to step through them, and the middle button opens a grid of little diagrams of every shape
let formsOpen = false;
const formThumb = (k) => `<svg width="92" height="60" viewBox="0 0 92 60" aria-hidden="true"><rect x="1.5" y="1.5" width="89" height="57" rx="4" fill="#EEF1F4" stroke="#14171C" stroke-width="2"/><path d="M90.5 18A12 12 0 0 0 90.5 42" fill="none" stroke="#14171C" stroke-width="1.5"/><path d="M1.5 16H16V44H1.5" fill="none" stroke="#14171C" stroke-width="1.5"/>${slotsFor(k).map((s) => `<circle cx="${(5 + ((s.x + 0.5) / 8.2) * 84).toFixed(1)}" cy="${(3 + ((s.y + 0.5) / 11) * 54).toFixed(1)}" r="4.2" fill="${{ GK: '#F2A51E', DEF: '#10223F', MID: '#2F6BFF', ATT: '#E1261C' }[s.role]}"/>`).join('')}</svg>`;
const formationPicker = (on) => `<div class="formpick"><button class="opt step" data-v="fs:-1" aria-label="Previous formation">‹</button><button class="opt now" data-v="fo" aria-expanded="${formsOpen}">${formThumb(on)}<span><small>Formation</small>${on}</span><b>${formsOpen ? '▴' : '▾'}</b></button><button class="opt step" data-v="fs:1" aria-label="Next formation">›</button>
  ${formsOpen ? `<div class="formgrid">${Object.keys(FORMATIONS).map((k) => `<button class="${on === k ? 'on' : ''}" data-v="f:${k}" aria-pressed="${on === k}">${formThumb(k)}<span>${k}</span></button>`).join('')}</div>` : ''}</div>`;
// Works out the formation after a click on the chooser, or null if the click was something else
function formPick(v, cur) {
  const names = Object.keys(FORMATIONS);
  if (v === 'fo') { formsOpen = !formsOpen; return cur; }
  if (v.startsWith('fs:')) { formsOpen = false; return names[(names.indexOf(cur) + +v.slice(3) + names.length) % names.length]; }
  if (v.startsWith('f:')) { formsOpen = false; return v.slice(2); }
  if (formsOpen) formsOpen = false;
  return null;
}
const CORNERS = '<i class="wbc tl"></i><i class="wbc tr"></i><i class="wbc bl"></i><i class="wbc br"></i>';
async function menu(back, reshaped = null) {
  const keep = stage.onclick; stage.onclick = null;
  const v = await askOver(`<div class="box"><h2>Paused</h2><div class="col" style="width:340px"><button class="gold" data-v="back">Keep playing</button>${reshaped ? '<button class="ghost" data-v="tactics">Tactics</button>' : ''}<button class="ghost" data-v="help">How to play</button><button class="ghost" data-v="night">${G.night ? 'Switch to day' : 'Switch to night'}</button><button class="ghost" data-v="sound">${sound ? 'Turn sound off' : 'Turn sound on'}</button><button class="ghost" data-v="quit">Save and quit</button></div></div>`);
  if (v === 'quit') { save(); return goHome(); }
  if (v === 'tactics' && (await tactics(me()))) { stage.onclick = keep; return reshaped(); }
  if (v === 'help') await askOver(RULES);
  if (v === 'night') { G.night = !G.night; setNight(G.night); }
  if (v === 'sound') setSound(!sound);
  stage.onclick = keep; back();
}

/* ---------- the bot's turn ---------- */
async function botTurn() {
  const m = G.match;
  ui = { sel: null, mode: null }; sync();
  stage.onclick = null; stage.onclick = (e) => { if (e.target.closest('[data-a="menu"]') && !stage.querySelector('.over')) menu(() => { stage.onclick ||= null; }); };
  await wait(700);
  for (let i = 0; i < 40; i++) {
    while (stage.querySelector('.over')) await wait(200);
    const a = botAction(G);
    if (a.t === 'end' || m.actions <= 0) break;
    ui.sel = a.p.id; sync(); await wait(380);
    if (a.t === 'shoot') return a.p;
    if (a.t === 'move') { doMove(G, a.p, a.x, a.y); note = `${a.p.name} moves`; }
    if (a.t === 'lob') { lift(); note = doPass(G, a.p, a.q, true).text; }
    if (a.t === 'pass') { note = doPass(G, a.p, a.q).text; }
    if (a.t === 'tackle') { const r = doTackle(G, a.p); note = r.text; if (r.foul) { sync(); await wait(1100); return { foul: r }; } }
    if (a.t === 'sub') { doSub(G, a.p, a.on); note = `${a.on.name} comes on for ${a.p.name}`; ui.sel = a.on.id; matchScreen(); }
    sync(); await wait(820);
  }
  return null;
}

/* ---------- shots ---------- */
async function playShot(p, t, { pen = false, title } = {}) {
  const T = G.teams[t], K = G.teams[1 - t], keeper = keeperOf(G, 1 - t), d = pen ? 2 : goalDist(p, t), wall = !pen && isFree(G, p);
  if (wall) title = 'Free kick';
  stage.onclick = null; document.onkeydown = null;
  // Where the goal is from his square: sideways squares over squares to go, + is to the right
  const ahead = Math.max(1, t ? p.x + 1 : COLS - p.x), angle = pen ? 0 : (t ? p.y - 5 : 5 - p.y) / ahead;
  const base = { shooter: p, keeper, d, shoot: stat(G, p, 'shoot'), keep: stat(G, keeper, 'keep'), title, angle };
  if (T.bot) {
    const others = [0, 1].flatMap((side) => onPitch(G, side).filter((q) => q !== p && q.role !== 'GK' && !isOut(G, q)).map((q) => ({ num: q.num, kit: G.teams[side].kit, ...boardToPitch(q, t) })));
    return { result: await saveShot({ ...base, kit: K.kit, rivalKit: T.kit, level: G.level, wall, still: pen || wall, spot: pen ? null : boardToPitch(p, t), others, crowd: [G.teams[0].kit, G.teams[1].kit] }) };
  }
  let read = null;
  if (G.duo) {
    await handOver(K, `${esc(p.name)} is about to shoot. Choose where ${esc(keeper.name)} goes, and don’t let on.`);
    read = +(await askOver(`<div class="box"><h2>Which way?</h2><p>From the shooter’s view.</p><div class="row"><button class="gold" data-v="-1">Left</button><button class="gold" data-v="0">Stay in the middle</button><button class="gold" data-v="1">Right</button></div></div>`));
    await handOver(T, `${esc(p.name)} is through. Take the shot.`);
  }
  const foe = pen || wall ? null : onPitch(G, 1 - t).filter((q) => q.role !== 'GK').sort((a, b) => dist(a, p) - dist(b, p))[0];
  const rival = foe && dist(foe, p) <= 4 ? Object.assign(Object.create(foe), { away: dist(foe, p) }) : null;
  // The paper 3D view puts everyone where they stand on the board
  if (rival) rival.at = boardToPitch(foe, t);
  const others = [0, 1].flatMap((side) => onPitch(G, side).filter((q) => q !== p && q !== foe && q.role !== 'GK' && !isOut(G, q)).map((q) => ({ num: q.num, kit: G.teams[side].kit, ...boardToPitch(q, t) })));
  return { result: await takeShot({ ...base, rival, kit: T.kit, rivalKit: K.kit, read, wall, still: pen || wall, spot: pen ? null : boardToPitch(p, t), others, crowd: [G.teams[0].kit, G.teams[1].kit] }), blocker: foe };
}
// The goal goes to the screen: the lines come out, then the verdict. Returns true if it stands
async function varReview(p, t) {
  const stands = Math.random() < 0.5, last = 400, striker = last + (stands ? -34 : 30), el = document.createElement('div');
  const foe = onPitch(G, 1 - t).filter((q) => q.role === 'DEF')[0] || onPitch(G, 1 - t)[0];
  const man = (x, y, q, side, name) => `<div class="man" style="left:${x - 150}px;top:${y}px">${shirt(q.num, G.teams[side].kit, 150)}<span>${esc(name)}</span></div>`;
  el.className = 'var'; el.setAttribute('role', 'status');
  el.innerHTML = `<div class="screen"><div class="replay"><i class="turf"></i>${man(last, 70, foe, 1 - t, foe.name)}${man(striker, 245, p, t, p.name)}<i class="line def" style="left:${last - 9}px"></i><i class="line att" style="left:${striker - 9}px"></i></div>
    <i class="scan"></i><b class="badge">VAR</b><p class="check">Checking for offside</p>
    <div class="verdict ${stands ? 'yes' : 'no'}"><strong>${stands ? 'Goal allowed' : 'Not allowed'}</strong><span>${stands ? `Onside. ${esc(p.name)}’s goal stands` : `${esc(p.name)} was offside`}</span></div></div>`;
  crowdLevel(0.08, 0.4); stage.append(el);
  await wait(3600);
  el.classList.add('done'); crowdLevel(CROWD, 0.5);
  if (stands) { cheer(); confetti(el, [G.teams[t].kit.c1, G.teams[t].kit.c2, '#FFD23F']); }
  await wait(2300); el.remove();
  return stands;
}
async function matchShot(p) {
  const m = G.match, t = me();
  const open = !isFree(G, p);
  let { result, blocker } = await playShot(p, t), ruledOut = false;
  // You can't be offside from a direct free kick, so only goals from open play are checked
  if (result === 'goal' && m.varCheck && open) {
    m.varCheck = false; ruledOut = !(await varReview(p, t));
    if (ruledOut) { result = 'saved'; tally(G, t, 'offsides'); }
  }
  const kick = finishShot(G, p, result, blocker), corner = !kick && m.actions > 0;
  note = { goal: `${p.name} scores!`, saved: `${keeperOf(G, 1 - t).name} saves it`, corner: corner ? 'Corner. Swing it in with a long ball' : `${keeperOf(G, 1 - t).name} tips it away`, wide: `${p.name} misses the target`, post: `${p.name} hits the post`, block: `${p.name} is blocked` }[result];
  if (ruledOut) note = `VAR rules out the goal. ${p.name} was offside`;
  ui = { sel: null, mode: null }; save(); matchScreen();
  if (corner) { note = 'Corner. Swing it in with a long ball'; sync(); await toast('Corner', `${G.teams[t].name} have 3 actions`, 1500); }
  if (kick) await toast(`${m.score[0]}  :  ${m.score[1]}`, `${p.name} scores for ${G.teams[t].name}, ${m.scorers[m.scorers.length - 1].min}’`, 1800);
}

// A penalty in the middle of a match. Returns true if it goes in
async function penalty(t) {
  const m = G.match, p = penaltyTaker(G, t), T = G.teams[t];
  ui = { sel: null, mode: null }; sync();
  await toast('Penalty!', `${p.name} steps up for ${T.name}`, 1700);
  const { result } = await playShot(p, t, { pen: true, title: T.bot ? 'Save the penalty' : 'Penalty' }), scored = result === 'goal';
  finishShot(G, p, scored ? 'goal' : 'saved', null, 'pen');
  note = scored ? `${p.name} scores the penalty` : `${p.name} misses the penalty`;
  matchScreen(); save();
  if (scored) await toast(`${m.score[0]}  :  ${m.score[1]}`, `${p.name} scores for ${T.name}, ${m.scorers[m.scorers.length - 1].min}’`, 1800);
  return scored;
}

// Fouled within six squares of goal: shoot over the wall there and then, or keep the ball and play on. Returns true if it goes in
async function freeKickShot(p, t) {
  const m = G.match, T = G.teams[t], d = goalDist(p, t);
  ui = { sel: null, mode: null }; matchScreen();
  await toast('Free kick', `${p.name}, ${d} squares out`, 1500);
  if (d > 6) return false;
  const shoots = T.bot ? d <= 5 || Math.random() < 0.5 : (await askOver(`<div class="box"><h2>Free kick for ${esc(T.name)}</h2><p>${esc(p.name)} is ${d} squares out and the wall is lining up.</p><div class="row"><button class="gold" data-v="shoot">Shoot, ${pct(shotOdds(G, p, t))}</button><button class="ghost" data-v="play">Play it short</button></div></div>`)) === 'shoot';
  if (!shoots) return false;
  const { result } = await playShot(p, t), scored = finishShot(G, p, result);
  note = { goal: `${p.name} scores the free kick!`, wide: `${p.name} puts the free kick wide`, post: `${p.name} hits the post from the free kick`, block: 'The wall blocks the free kick' }[result] || 'The free kick is saved';
  ui = { sel: null, mode: null }; matchScreen(); save();
  if (scored) await toast(`${m.score[0]}  :  ${m.score[1]}`, `${p.name} scores for ${T.name}, ${m.scorers[m.scorers.length - 1].min}’`, 1800);
  return scored;
}

/* ---------- event cards on screen ---------- */
async function showEvent() {
  const e = drawEvent(G), [title, text, who, colour] = EVENTS[e.kind];
  const p = e.player && byId(G, e.player), t = p ? teamOf(G, p) : 0, subs = p ? bench(G, t) : [];
  const el = document.createElement('div');
  el.className = 'event' + (G.cup ? ' cup' : ''); el.style.cssText = 'inset:0;z-index:20;color:#fff'; stage.onclick = null;
  // The backdrop fills the whole screen and the card scene sits in a 1440 by 900 box in its middle
  el.innerHTML = `${G.cup ? '' : ART.eventbg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}<div class="evbox"><div style="position:absolute;left:0;right:0;top:48px;text-align:center">${clLogo(64, 'display:block;margin:-20px auto 6px')}<h1 style="font-size:68px">Event card</h1></div><div style="position:absolute;left:510px;top:190px;perspective:1600px"><div class="flip"><div>${ART.back}</div><div class="ev"><svg viewBox="0 0 300 190" width="100%" aria-hidden="true">${ART.events[e.kind]}</svg><div><h3 style="color:${colour}">${title}</h3>${text}</div><footer style="background:${colour}"><span>${who}</span>${clLogo(40)}</footer></div></div></div><div class="col" aria-live="polite" style="position:absolute;left:1000px;top:320px;width:380px;gap:18px" id="story"></div></div>`;
  stage.append(el); fillCrests();
  const box = el.querySelector('.evbox'), fitBox = () => {
    // Stretch past the stage so the backdrop reaches every edge of the window
    const r = stage.getBoundingClientRect(), k = r.width / stage.offsetWidth || 1;
    Object.assign(el.style, { left: -r.left / k + 'px', right: -(innerWidth - r.right) / k + 'px', top: -r.top / k + 'px', bottom: -(innerHeight - r.bottom) / k + 'px' });
    box.style.scale = Math.min(1, el.clientWidth / 1440, el.clientHeight / 900); };
  fitBox(); addEventListener('resize', fitBox);
  requestAnimationFrame(fitBox); await wait(700); fitBox(); el.querySelector('.flip').classList.add('up'); await wait(800);
  const story = el.querySelector('#story'), say = (s, buttons) => { story.innerHTML = `<h2 style="font-size:42px;line-height:1.1">${esc(s)}</h2>${buttons}`; story.querySelector('button')?.focus({ preventScroll: true }); return clicked(story); };
  const ok = '<button class="gold" data-v="ok">Back to the match</button>';
  if (e.kind === 'injury') {
    let on = null;
    if (p.role !== 'GK') {
      if (G.teams[t].bot) on = subs.filter((q) => q.pos === p.role).sort((a, b) => b.r - a.r)[0] || null;
      else if (subs.length) { const v = await say(e.text + ' What do you do?', subs.map((q) => `<button class="gold" data-v="${q.id}">Bring on ${esc(q.name)}, ${POS[q.pos].toLowerCase()} ${q.r}</button>`).join('') + '<button class="ghost" data-v="stay">Play on, every stat down 20</button>'); on = subs.find((q) => q.id === v) || null; }
    }
    const was = p.name; await say(`${was === p.name ? e.text + ' ' : ''}${injury(G, p, on)}`, ok);
  } else await say(e.text, ok);
  removeEventListener('resize', fitBox); el.remove();
  if (e.pen !== undefined && (await penalty(e.pen)) && G.match.side === e.pen) {
    // Nobody has played this turn yet, so the side that conceded kicks off and goes first
    G.match.first = G.match.side = 1 - e.pen; beginTurn(G);
  }
  if (e.pen !== undefined && !G.match.actions) beginTurn(G);
  save();
}

/* ---------- playing the match ---------- */
async function match() {
  const m = G.match;
  matchScreen(); buildScenery();
  if (G.fresh && G.cup) { await walkout(); matchScreen(); }
  if (G.fresh) { G.fresh = false; await toast('Kick off', `${G.teams[m.first].name} start with the ball`, 1600); }
  if (G.pendingEvent) { await showEvent(); G.pendingEvent = false; matchScreen(); }
  for (;;) {
    save();
    if (G.duo) await toast(G.teams[me()].name, 'Your turn', 900);
    const shooter = m.actions > 0 ? (isBot() ? await botTurn() : await humanTurn()) : null;
    stage.onclick = null; document.onkeydown = null;
    if (shooter?.foul) {
      const { foul, foe } = shooter.foul, t = teamOf(G, byId(G, foe));
      if (foul === 'pen') {
        // If it goes in, the team that gave it away kicks off with what is left of its turn
        if ((await penalty(t)) && !wonEarly(m)) { m.actions = m.total = 3; onPitch(G, me()).forEach((p) => { p.runs = 0; p.moved = p.tackled = false; }); continue; }
      } else if (await freeKickShot(byId(G, foe), t) && !wonEarly(m)) { m.actions = m.total = 3; onPitch(G, me()).forEach((p) => { p.runs = 0; p.moved = p.tackled = false; }); continue; }
    } else if (shooter) { await matchShot(shooter); if (m.actions > 0) continue; }
    const next = endTurn(G);
    ui = { sel: null, mode: null };
    if (next === 'end') break;
    if (m.turn === (m.length || TURNS) / 2 + 1 && !m.half && !m.over) { m.half = true; matchScreen(); await toast('Half time', `45’     ${m.score[0]} : ${m.score[1]}`, 1800); }
    if (next === 'extra') { matchScreen(); await toast('Extra time', `Level after 90’, so ${EXTRA} more turns each`, 2200); }
    if (next === 'event') { G.pendingEvent = true; save(); await showEvent(); G.pendingEvent = false; matchScreen(); }
  }
 
  const mins = wonEarly(m) ? minute(G) : m.over ? 120 : 90;
  document.getElementById('clock').textContent = mins + '’';
  await toast('Full time', `${mins}’     ${m.score[0]} : ${m.score[1]}`, 2000);
  // League games and first legs can end level
  G.stage = isLevel(m) && (!G.cup || m.decides) ? 'pens' : 'result';
}
async function shootout() {
  buildScenery();
  const P = (G.pens ||= { kicks: [[], []], next: 0 });
  const takers = [0, 1].map((t) => onPitch(G, t).filter((p) => p.role !== 'GK').sort((a, b) => b.shoot - a.shoot));
  const n = (t) => P.kicks[t].filter(Boolean).length, over = () => {
    const [a, b] = P.kicks.map((k) => k.length);
    if (a <= 5 && b <= 5) return n(0) > n(1) + (5 - b) || n(1) > n(0) + (5 - a);
    return a === b && n(0) !== n(1);
  };
  const marks = (t) => `<div class="row" style="width:620px;justify-content:space-between"><span class="row">${crest(G.teams[t].badge, 56)}<strong style="font-size:22px">${esc(G.teams[t].name)}</strong></span><span class="row">${[...Array(Math.max(5, P.kicks[t].length))].map((_, i) => { const k = P.kicks[t][i]; return `<i style="width:30px;height:30px;border-radius:50%;border:3px solid var(--mut);display:flex;align-items:center;justify-content:center;font:800 20px/1 var(--big);color:#fff;background:${k === undefined ? 'transparent' : k ? '#1E9E4A' : '#B4231A'}">${k === undefined ? '' : k ? '✓' : '×'}</i>`; }).join('')}</span></div>`;
  const board = (title, button) => ask(`<div style="inset:0">${ART.eventbg}</div><div class="page clear pensboard" style="align-items:center;justify-content:center;gap:40px;color:#fff"><h1 style="font-size:84px">${title}</h1>${marks(0)}${marks(1)}<button class="gold" style="min-width:320px" data-v="ok">${button}</button></div>`);
  while (!over()) {
    save();
    const t = P.next, p = takers[t][P.kicks[t].length % takers[t].length];
    await board('Penalty shootout', `${esc(p.name)} steps up`);
    const { result } = await playShot(p, t, { pen: true, title: G.teams[t].bot ? 'Save the penalty' : 'Penalty' });
    P.kicks[t].push(result === 'goal'); P.next = 1 - t;
  }
  await board(`${esc(G.teams[n(0) > n(1) ? 0 : 1].name)} win on penalties`, 'Continue');
  G.stage = 'result';
}
// The fade at the bottom of the stats goes once you have scrolled to the end
// A slim slider beside the stats shows where you are in the list
const statBar = (el) => { const bar = el.parentElement?.querySelector('.mbar i'); if (!bar) return; const f = el.clientHeight / el.scrollHeight; bar.parentElement.style.display = f >= 1 ? 'none' : ''; bar.style.height = f * 100 + '%'; bar.style.top = (el.scrollTop / el.scrollHeight) * 100 + '%'; };
document.addEventListener('scroll', (e) => { const el = e.target; if (el.classList?.contains('mstats')) { el.classList.toggle('end', el.scrollTop + el.clientHeight >= el.scrollHeight - 2); statBar(el); } }, true);
new MutationObserver(() => document.querySelectorAll('.mstats').forEach(statBar)).observe(document.body, { childList: true, subtree: true });
// The match stats as rows: home number, what it is, away number, with a bar on the side that did more
function statsTable(m) {
  const s = m.st || [{}, {}], v = (t, k) => s[t][k] || 0, own = v(0, 'own') + v(1, 'own') || 1;
  const rows = [['Possession %', (t) => Math.round((v(t, 'own') / own) * 100)], ['Shots', (t) => v(t, 'shots')], ['Shots on target', (t) => v(t, 'target')], ['Expected goals', (t) => v(t, 'xg').toFixed(1)], ['Passes', (t) => v(t, 'passes')], ['Pass accuracy %', (t) => (v(t, 'tried') ? Math.round((v(t, 'passes') / v(t, 'tried')) * 100) : 0)], ['Tackles', (t) => v(t, 'tackles')], ['Tackles won', (t) => v(t, 'won')], ['Saves', (t) => v(t, 'saves')], ['Fouls committed', (t) => v(t, 'fouls')], ['Offsides', (t) => v(t, 'offsides')], ['Corners', (t) => v(t, 'corners')], ['Free kicks', (t) => v(t, 'fks')], ['Penalty kicks', (t) => v(t, 'pens')]];
  return `<div class="mwrap"><i class="mbar" aria-hidden="true"><i></i></i><div class="mstats" data-scroll="stats">${rows.map(([label, f]) => { const a = f(0), b = f(1), more = +a > +b ? 0 : +b > +a ? 1 : -1; return `<div class="srow"><span class="${more === 0 ? 'lead l' : ''}">${a}</span><b>${label}</b><span class="${more === 1 ? 'lead r' : ''}">${b}</span></div>`; }).join('')}</div></div>`;
}
async function result() {
  const m = G.match, pens = G.pens && G.pens.kicks.map((k) => k.filter(Boolean).length), s = pens || m.score, w = s[0] > s[1] ? 0 : 1, W = G.teams[w];
  store(SAVE, null);
  cheer();
  const goals = (t) => m.scorers.filter((g) => g.t === t).map((g) => `${esc(g.name)} ${g.min ? g.min + '’' : ''}`).join('<br>') || 'No goals';
  let v;
  for (;;) {
  v = await ask(`<div class="cheer" style="inset:0">${ART.eventbg}</div><div class="page clear final" style="align-items:center;color:#fff"><div></div><div class="row" style="gap:40px">${crest(W.badge, 240)}${fig(260, 10, W.kit)}</div><h1 style="font-size:88px;text-align:center">${G.duo ? esc(W.name) + ' win' : W.bot ? `${esc(W.name)} win this time` : 'You win!'}</h1>
    <div class="row" style="gap:60px;align-items:flex-start;font-size:19px"><div style="width:320px;text-align:right">${goals(0)}</div><div class="big" style="font-size:84px;text-align:center">${m.score[0]} : ${m.score[1]}${pens ? `<div style="font:500 18px Saira">${pens[0]} : ${pens[1]} on penalties</div>` : ''}</div><div style="width:320px">${goals(1)}</div></div>
    <div class="row"><button class="ghost" data-v="stats">Match stats</button><button class="gold" data-v="again">Rematch, same squads</button><button class="gold" data-v="draft">New draft</button><button class="ghost" data-v="menu">Main menu</button></div></div>`);
  if (v !== 'stats') break;
  await askOver(`<div class="box statsbox"><h2>Match stats</h2><div class="row" style="justify-content:space-between;width:100%">${crest(G.teams[0].badge, 54)}<b>${esc(G.teams[0].name)}</b><span class="big">${m.score[0]} : ${m.score[1]}</span><b>${esc(G.teams[1].name)}</b>${crest(G.teams[1].badge, 54)}</div>${statsTable(m)}<button class="gold" data-v="ok">Close</button></div>`);
  }
  if (v === 'menu') return startScreen();
  if (v === 'draft') { const looks = G.teams.map(({ name, badge, kit, bot }) => ({ name, badge, kit, bot })); prefs.mode = G.duo ? 'duo' : 'solo'; newGame(looks); return run(); }
  G.pens = null; G.teams.forEach((T) => { T.squad = T.squad.filter((p) => !p.temp); bestFormation(T); });
  G.stage = 'lineup'; return run();
}
async function run() {
  session++;
  const s = session; setNight(G.night); paintTeams(G.teams);
  root.classList.toggle('cl', !!G.cup);
  const steps = { draft: G.cup ? cupDraft : draft, hub: cupHub, lineup, match, pens: shootout };
  if (G.cup) steps.result = cupResult;
  while (s === session && steps[G.stage]) { await steps[G.stage](); save(); }
  if (s === session) await result();
}

startScreen();
