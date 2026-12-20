// name, shirt number, rating, pace, passing, shooting, defending (keepers: keeping)
// Every rating here is our own opinion, so change whatever you disagree with.
const PLAYERS = {
  GK: [
    ['Courtois', 1, 90, 42, 70, 15, 90], ['Donnarumma', 25, 89, 45, 66, 15, 89], ['Alisson', 1, 89, 48, 82, 18, 89], ['Raya', 1, 88, 50, 84, 18, 88],
    ['Oblak', 13, 88, 42, 68, 15, 88], ['Maignan', 16, 87, 50, 80, 20, 87], ['Kobel', 1, 86, 46, 74, 15, 86], ['Joan García', 13, 86, 50, 76, 15, 86],
  ],
  DEF: [
    ['Saliba', 2, 90, 84, 80, 42, 91], ['Gabriel', 6, 90, 74, 72, 55, 91], ['Van Dijk', 4, 89, 72, 78, 58, 91], ['Dias', 3, 87, 68, 78, 42, 89],
    ['Bastoni', 95, 88, 76, 86, 45, 87], ['Koundé', 23, 87, 85, 82, 48, 86], ['Hakimi', 2, 90, 94, 86, 76, 82], ['Mendes', 25, 90, 94, 84, 70, 86],
    ['Araújo', 4, 84, 82, 68, 52, 86], ['Cubarsí', 5, 85, 72, 86, 38, 85], ['Konaté', 5, 85, 84, 68, 40, 86], ['Militão', 3, 85, 84, 72, 48, 86],
    ['Cucurella', 24, 85, 78, 80, 52, 84], ['Timber', 12, 86, 82, 80, 56, 86], ['Gvardiol', 24, 87, 82, 82, 64, 86], ['Kim', 3, 84, 78, 74, 38, 86],
    ['Upamecano', 2, 85, 82, 76, 40, 86], ['Dimarco', 32, 86, 82, 89, 76, 76], ['Trent', 12, 86, 78, 93, 72, 74], ['Van de Ven', 37, 85, 95, 72, 52, 85],
  ],
  MID: [
    ['Rodri', 16, 90, 66, 91, 78, 86], ['Bellingham', 5, 90, 82, 87, 87, 78], ['Pedri', 8, 92, 78, 93, 76, 76], ['Vitinha', 17, 92, 80, 93, 80, 74],
    ['Valverde', 8, 89, 89, 86, 84, 82], ['Rice', 41, 90, 80, 88, 80, 87], ['Wirtz', 7, 88, 81, 90, 84, 56], ['Musiala', 42, 89, 86, 87, 85, 58],
    ['De Jong', 21, 87, 82, 91, 70, 78], ['João Neves', 87, 88, 80, 88, 72, 83], ['Kimmich', 6, 88, 70, 92, 74, 80], ['Ødegaard', 8, 87, 76, 91, 80, 60],
    ['Fernandes', 8, 88, 74, 91, 86, 66], ['Caicedo', 25, 88, 78, 84, 66, 89], ['Mac Allister', 10, 86, 72, 88, 80, 78], ['Barella', 23, 86, 80, 87, 76, 78],
    ['Palmer', 10, 88, 80, 89, 88, 48], ['Zubimendi', 36, 86, 70, 88, 68, 84], ['Tchouaméni', 14, 85, 74, 82, 70, 86], ['Szoboszlai', 8, 87, 84, 87, 84, 74],
  ],
  ATT: [
    ['Mbappé', 10, 93, 97, 81, 92, 36], ['Haaland', 9, 92, 89, 68, 94, 45], ['Yamal', 10, 93, 90, 91, 88, 34], ['Dembélé', 10, 92, 93, 87, 89, 40],
    ['Kane', 9, 91, 70, 88, 95, 48], ['Raphinha', 11, 90, 91, 85, 88, 52], ['Vinícius', 7, 90, 95, 82, 85, 32], ['Saka', 7, 89, 87, 86, 86, 56],
    ['Isak', 9, 87, 88, 76, 89, 38], ['Osimhen', 9, 86, 90, 66, 88, 42], ['Lautaro', 10, 88, 82, 78, 90, 50], ['Kvara', 7, 90, 88, 86, 87, 48],
    ['Álvarez', 19, 88, 84, 82, 89, 54], ['Olise', 17, 90, 84, 91, 87, 42], ['Leão', 10, 86, 93, 79, 82, 28], ['Nico', 11, 86, 94, 82, 80, 38],
    ['Gyökeres', 14, 86, 88, 72, 88, 40], ['Doué', 14, 87, 88, 84, 84, 46], ['Rodrygo', 11, 85, 89, 82, 83, 36], ['Ekitike', 22, 86, 88, 78, 86, 36],
  ],
};
const ACADEMY_NAMES = ['Marsh', 'Finch', 'Okoro', 'Lindell', 'Tavares', 'Whitlock', 'Adeyo', 'Moreau', 'Castell', 'Brannigan', 'Sorensen', 'Petrakis', 'Novik', 'Haddad', 'Quill', 'Farrow', 'Ibarra', 'Dunmore', 'Castillo', 'Rahimi', 'Banks', 'Eklund', 'Osei', 'Verga', 'Tanaka', 'Holloway', 'Mbeki', 'Santoro'];
const RIVALS = ['Northgate United', 'Redcliff Rovers', 'Kingsmere City', 'Ironbridge Town', 'Stormhaven', 'Ashwick Athletic'];
const COLOURS = [['Red', '#E14A1F'], ['Blue', '#2350C8'], ['Green', '#1E8A4C'], ['Yellow', '#F4C53B'], ['Purple', '#6B3FA0'], ['Black', '#1B2233'], ['White', '#FFFFFF'], ['Sky', '#5DB7E8']];
const EVENTS = {
  injury: ['Injury', 'A player must come off, or play on with every stat down 20.', 'One player', '#C9281C'],
  knock: ['Minor knock', 'A player misses the next turn.', 'One player', '#B86A00'],
  rain: ['Heavy rain', 'Passing is down 10 for both teams for 3 turns.', 'Both teams', '#17345F'],
  crowd: ['Home crowd', 'Get 1 extra action next turn.', 'One team', '#B8330F'],
  fire: ['On fire', 'A player gets 15 extra on every stat for 3 turns.', 'One player', '#A3260F'],
  var: ['VAR check', 'The next goal from open play is reviewed. It is 50/50 whether it stands.', 'Both teams', '#4B2A9B'],
  penalty: ['Handball', 'One team gets a penalty straight away.', 'One team', '#1B7F45'],
  speech: ['Captain’s speech', 'The losing team gets 2 extra actions next turn.', 'One team', '#0A6446'],
  rumour: ['Transfer rumour', 'A player is distracted. Every stat is down 10 for 3 turns.', 'One player', '#1D5F8C'],
};
