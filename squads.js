// Champions League squads, fixed for the whole run. Keepers | defenders | midfielders | attackers, each as number, name, rating.
// No rating means he is in players.js already. Squads are from September 2026, ratings are our own opinion.
const SQUADS = {
  RMA: '1 Courtois,13 Lunin 81|3 Militão,4 Huijsen 84,12 Trent,17 Cucurella,16 Konaté,22 Rüdiger 83,24 Dumfries 84|5 Bellingham,8 Valverde,14 Tchouaméni,15 Güler 85,6 Camavinga 83,20 Bernardo 85|10 Mbappé,7 Vinícius,11 Rodrygo,25 Diomande 84,9 Endrick 80',
  BAR: '1 Joan García,13 Szczęsny 81|5 Cubarsí,23 Koundé,3 Balde 84,24 Eric García 84,2 Cancelo 83|8 Pedri,16 Rodri,21 De Jong,20 Olmo 86,7 Fermín 86,6 Gavi 83|10 Yamal,11 Raphinha,17 Gordon 84,14 Adeyemi 82',
  PSG: '39 Safonov 84,30 Chevalier 84|2 Hakimi,25 Mendes,51 Pacho 87,5 Marquinhos 86,6 Zabarnyi 82|17 Vitinha,87 João Neves,8 Fabián 87,33 Zaïre-Emery 86,11 Akliouche 83|10 Dembélé,7 Kvara,14 Doué,9 Ferran 83,22 Godts 81',
  LIV: '1 Alisson,25 Mamardashvili 84|4 Van Dijk,6 Kerkez 82,30 Frimpong 83,33 Araújo,5 Jacquet 81|7 Wirtz,8 Szoboszlai,10 Mac Allister,38 Gravenberch 86,3 Endo 78|9 Isak,22 Ekitike,18 Gakpo 84,29 Barcola 84',
  ARS: '1 Raya,13 Kepa 80|2 Saliba,6 Gabriel,12 Timber,33 Calafiori 85,15 Konsa 84,5 Hincapié 83|41 Rice,8 Ødegaard,36 Zubimendi,10 Eze 86,39 Guimarães 87,23 Merino 84|7 Saka,14 Gyökeres,11 Martinelli 83,20 Madueke 83',
  MCI: '1 Donnarumma,28 Rulli 80|3 Dias,24 Gvardiol,6 Guéhi 86,21 Aït-Nouri 82,27 Nunes 84,45 Khusanov 83|47 Foden 86,10 Cherki 87,17 Enzo 86,5 Anderson 85,33 O’Reilly 84,8 Kovačić 81|9 Haaland,11 Doku 86,42 Semenyo 85,7 Ndiaye 82',
  AVL: '1 Suzuki 82,40 Bizot 78|14 Pau Torres 82,2 Cash 82,22 Maatsen 80,3 Lindelöf 78,4 Harwood-Bellis 78|7 McGinn 82,8 Kamara 84,24 Onana 83,27 Goretzka 82,10 Buendía 82|11 Jackson 82,18 Abraham 80,19 Mbaye 77,47 Alysson 75',
  MUN: '1 Lammens 84,22 Heaton 70|6 Martínez 84,4 De Ligt 84,15 Yoro 82,2 Dalot 82,5 Maguire 82,23 Shaw 81|8 Fernandes,37 Mainoo 84,18 Tielemans 84,20 Baleba 83,7 Mount 80|19 Mbeumo 86,10 Cunha 86,30 Šeško 84,16 Amad 84,9 Rashford 83',
  INT: '1 J. Martínez 80,49 Provedel 80|95 Bastoni,32 Dimarco,25 Akanji 85,31 Bisseck 82,6 Stones 82,30 C. Augusto 82|23 Barella,20 Çalhanoğlu 86,8 Sučić 82,7 Zieliński 82,21 C. Jones 83|10 Lautaro,9 Thuram 86,94 Esposito 82,14 Bonny 79',
  BAY: '1 Neuer 84,40 Urbig 80|2 Upamecano,3 Kim,4 Tah 86,44 Stanišić 83,19 Davies 84,11 Brown 82|6 Kimmich,10 Musiala,45 Pavlović 86,27 Laimer 84,34 Saibari 82|9 Kane,17 Olise,14 Díaz 88,7 Gnabry 84',
  ATM: '13 Oblak,1 Musso 80|17 Hancko 83,21 Romero 86,22 Grimaldo 85,18 Pubill 82,24 Le Normand 82|8 Barrios 85,10 Baena 83,6 Koke 81,14 Llorente 84,23 Hjulmand 84|19 Álvarez,11 Lookman 84,9 Sørloth 83,20 Simeone 83',
  BVB: '1 Kobel,30 Drewes 72|4 Schlotterbeck 86,3 Anton 83,26 Ryerson 82,24 Svensson 82,5 Bensebaini 81|8 Nmecha 84,7 J. Bellingham 79,20 Sabitzer 81,17 Chukwuemeka 79,18 Nwaneri 80|9 Guirassy 86,14 Beier 81,21 Fábio Silva 78,40 Inácio 75',
  NAP: '32 Milinković 82,1 Meret 82|13 Rrahmani 83,4 Buongiorno 84,22 Di Lorenzo 83,31 Beukema 81,17 Olivera 80|8 McTominay 87,11 De Bruyne 85,68 Lobotka 85,99 Anguissa 84,6 Gilmour 80|19 Højlund 84,7 Neres 82,21 Politano 81,70 Lang 80',
  GAL: '1 Çakır 82,19 Güvenç 74|6 Sánchez 82,42 Bardakcı 81,7 Sallai 80,90 Singo 81,4 Jakobs 78|34 Torreira 82,20 Gündoğan 81,8 Sara 82,99 Lemina 79,83 Batrakov 78|45 Osimhen,27 Leão,53 B. Yılmaz 83,10 Sané 82',
  SPO: '1 Rui Silva 80,41 Callai 70|25 G. Inácio 84,6 Debast 82,22 Fresneda 79,72 Quaresma 79,13 Vagiannidis 78|17 Zalazar 80,5 Altimira 79,8 Simões 78,77 Doumbia 77,4 Andersen 76|97 Suárez 84,10 Catamo 81,20 M. Araújo 82,7 Ioannidis 80',
  COM: '1 Butez 81,22 Vigorito 66|4 Ramón 81,2 Kempf 78,28 Smolčić 77,3 Valle 78,99 Chalobah 82|10 Nico Paz 87,5 Perrone 82,7 Da Cunha 82,20 Baturina 81,8 Caqueret 79|9 Douvikas 81,17 Rodríguez 81,11 Diao 80,42 Addai 78',
  BET: '1 Valles 80,13 Conde 78|2 Bellerín 78,3 D. Llorente 79,4 Natan 80,5 Bartra 79,16 V. Gómez 80|22 Isco 84,20 Lo Celso 82,8 Fornals 82,25 Ceballos 81,15 Fidalgo 78|7 Antony 83,9 Cucho 81,10 Ezzalzouli 83,19 Parrott 80',
  ROM: '99 Svilar 86,95 Gollini 74|5 Ndicka 83,23 Mancini 83,22 Hermoso 81,43 Wesley 82,2 Rensch 77|17 Koné 83,4 Cristante 80,7 Pellegrini 81,15 De Roon 79,61 Pisilli 78|21 Dybala 84,18 Soulé 83,14 Malen 83,9 Castro 80',
};
// The other clubs get made up players, pitched at the club's strength
const MADE_UP = ['Berg', 'Duarte', 'Keller', 'Novak', 'Lund', 'Ferro', 'Adler', 'Costa', 'Petrov', 'Baptiste', 'Weiss', 'Ortega', 'Janssen', 'Marino', 'Dahl', 'Kovac', 'Rossi', 'Vidal', 'Sato', 'Diallo', 'Moser', 'Brandt', 'Silva', 'Horvat', 'Laurent', 'Okafor', 'Toure', 'Nilsen', 'Vogel', 'Ricci', 'Demir', 'Sokolov', 'Bakker', 'Lindgren', 'Mendoza', 'Fischer', 'Aydin', 'Popov', 'Krause', 'Salazar', 'Jansson', 'Bianchi', 'Yildiz', 'Dubois', 'Havel', 'Nagy', 'Pereira', 'Haaken'];
const SHAPE_OF = { GK: [-40, -12, -60, 0], DEF: [-5, -6, -34, 1], MID: [-5, 1, -5, -9], ATT: [2, -6, 1, -42] }; // pace, passing, shooting and defending beside the rating
const KNOWN = Object.fromEntries(Object.entries(PLAYERS).flatMap(([pos, rows]) => rows.map((r) => [r[0], { pos, r }])));
function clubPlayer(i, pos, num, name, r) {
  // The name decides the small differences, so a player has the same stats in every run
  let n = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
  const row = r ? [name, num, r, ...SHAPE_OF[pos].map((d) => { n = (n * 57 + 11) % 9973; return clamp(r + d + (n % 9) - 4, 15, 97); })] : [name, num, ...KNOWN[name].r.slice(2)];
  return Object.assign(makePlayer(pos, row), { club: i });
}
function makeSquads() {
  return CLUBS.map(([, code, strength], i) => {
    if (i === YOU) return [];
    if (SQUADS[code]) return SQUADS[code].split('|').flatMap((line, k) => line.split(',').map((s) => { const [, num, name, r] = s.match(/^(\d+) (.+?)(?: (\d+))?$/); return clubPlayer(i, ['GK', 'DEF', 'MID', 'ATT'][k], +num, name, r && +r); }));
    const names = shuffle(MADE_UP);
    return ['GK', 'GK', 'DEF', 'DEF', 'DEF', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'MID', 'ATT', 'ATT', 'ATT', 'ATT'].map((pos, n) => clubPlayer(i, pos, n + 1, names[n], clamp(strength - 3 + rnd(7) - 3 - (n === 1 ? 8 : 0), 60, 86)));
  });
}
