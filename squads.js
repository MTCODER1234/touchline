// Champions League squads, fixed for the whole run. Keepers | defenders | midfielders | attackers, each as number, name, rating.
// No rating means he is in players.js already. Squads are from autumn 2026, ratings are our own opinion.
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
  POR: '99 Diogo Costa 87,14 C. Ramos 74|4 Kiwior 83,5 Bednarek 83,20 A. Costa 80,74 Moura 79,18 N. Pérez 80|8 Froholdt 84,22 Varela 82,10 G. Veiga 81,16 Hwang 79,13 P. Rosario 79|9 Samu 83,11 Pepê 80,7 W. Gomes 79,17 Sainz 79',
  BRU: '1 Sommer 80,29 Jackers 75|4 Ordóñez 81,44 Mechele 79,65 Seys 79,64 Sabbe 78,58 Spileers 76|20 Vanaken 82,10 Vetlesen 79,8 Potts 78,62 Audoor 76,80 Lemaréchal 76|7 Tresoldi 80,9 Forbs 79,67 Diakhon 78,17 Vermant 77',
  VIL: '1 Luiz Júnior 81,25 Gulácsi 80|12 R. Veiga 82,8 Foyth 81,23 Cardona 80,15 Mouriño 80,2 L. Costa 79|10 Moleiro 84,18 P. Gueye 82,14 Comesaña 81,17 Buchanan 81,24 N. Saliba 77|9 Mikautadze 83,22 Ayoze 82,19 Pépé 81,7 G. Moreno 80',
  FEN: '31 Ederson 85,34 Günok 77|37 Škriniar 82,15 Aké 82,3 A. Brown 80,27 Semedo 79,24 Oosterwolde 79|10 Asensio 84,6 Guendouzi 83,91 Kanté 81,5 Yüksek 80,17 Kahveci 76|11 Greenwood 85,9 Lukaku 82,7 Aktürkoğlu 81,45 Nene 80',
  SHA: '31 Riznyk 79,23 Fesyun 69|22 Matviyenko 78,5 Bondar 77,17 Tobias 77,13 P. Henrique 76,4 Marlon 75|6 M. Gomes 79,10 Pedrinho 79,8 Kryskiv 76,14 Isaque 76,27 Ocheretko 74|7 Eguinaldo 78,9 Kauã Elias 78,2 L. Traoré 76,49 Meirelles 75',
  LAS: '1 Jungwirth 71,33 Schützenauer 66|20 Jørgensen 71,2 Bello 71,16 Andrade 71,4 Mbuyamba 70,43 Alemão 69|30 Horvath 73,6 Bogarde 72,18 Schöpf 71,9 Daněk 70,5 Smakaj 68|14 Kalajdžić 74,8 Usor 73,7 Adeniran 72,22 Harakaté 68',
  VFB: '41 Seimen 77,1 Bredlow 76|7 Mittelstädt 82,24 Chabot 81,14 Jaquez 79,22 Assignon 79,29 Jeltsch 78|6 Stiller 84,11 El Khannouss 82,16 Karazor 81,10 Führich 81,21 Prömel 78|26 Undav 84,9 Demirović 82,18 Leweling 82,8 Tomás 79',
  VIK: '1 Østbø 70,12 Jacobsen 64|25 Falchener 71,5 Heggheim 70,27 Daland 70,18 Bjørshol 69,2 Haugen 69|8 Bell 72,26 Kvia-Egeskog 72,7 Askildsen 71,29 Moi 68,16 Bjørdal 67|10 Tripić 73,20 Christiansen 71,22 Botheim 71,14 Berisha 70',
  RBL: '26 Vandevoordt 81,1 Nyland 77|22 Raum 84,23 Lukeba 83,4 Orbán 81,3 Estève 81,17 Baku 80|14 Baumgartner 84,13 Seiwald 82,20 Reitz 81,8 Ouédraogo 81,48 Vermeeren 79|7 Nusa 82,40 Rômulo 82,9 Harder 80,11 Bakayoko 80',
  LIL: '1 Özer 81,16 Bodart 75|4 Alexsandro 82,3 Ngoy 80,15 Perraud 79,22 T. Santos 79,24 Verdonk 77|10 Haraldsson 82,21 B. André 80,6 Bentaleb 79,17 Mukau 79,14 Kjærgaard 78|18 Ueda 81,28 Perrin 79,29 Igamane 79,9 Giroud 78',
  LEN: '40 Risser 81,16 Gorgelin 72|24 Gradit 79,6 Baidoo 78,25 Ganiou 78,2 Aguilar 78,14 Udol 78|10 Thauvin 82,21 Haidara 78,22 Skóraś 77,5 Bulatović 76,38 Mesloub 76|11 Édouard 80,19 Sima 78,29 Ivanović 78,7 Sotoca 75',
  PSV: '32 Kovář 79,1 Olij 77|8 Dest 80,6 Flamingo 79,3 Gasiorowski 79,17 Mauro Júnior 79,4 Obispo 77|22 Schouten 82,20 Til 81,10 Wanner 80,5 Perišić 79,21 Mijnans 78|9 Pepi 81,27 Man 80,7 Van Bommel 79,14 Pléa 77',
  SLA: '35 Markovič 75,1 Kolář 70|4 D. Zima 76,3 Holeš 75,27 Vlček 75,2 Chaloupek 75,39 Jurásek 75|17 Provod 78,23 Sadílek 76,16 Moses 74,10 Šturm 74,22 Diakité 72|25 Chorý 77,13 Chytil 76,26 Schranz 74,18 Ouanda 71',
  AEK: '1 Strakosha 77,91 Brignoli 74|2 Moukoudi 76,44 Relvas 75,12 Rota 75,3 Pilios 74,21 Vida 72|14 Majer 77,18 Marin 76,10 Zubkov 75,8 Gaćinović 74,20 Mantalos 73|9 Jović 77,19 Varga 76,11 Koïta 75,90 Zini 72',
  FEY: '1 Ernst 77,33 Kastenmeier 73|26 Read 80,4 Watanabe 79,15 Bos 78,5 Smal 77,6 St. Juste 76|10 Valente 80,14 Steijn 79,28 Targhalline 78,7 Moder 78,8 Zechiël 76|23 Hadj Moussa 82,17 R. Nelson 77,11 G. Borges 76,19 N. Ferri 76',
  SAB: '92 Pokatilov 68,94 Mirzammadov 60|27 Puchacz 69,80 Zedadka 68,40 Nogueira 66,3 Solvet 66,5 Dashdamirov 64|11 Parris 69,13 Lepinjica 67,10 Isayev 66,21 Simić 66,22 Ould Khaled 65|20 Mickels 70,99 Mbina 67,19 Malouda 66,8 Lachaab 65',
  SLO: '71 Takáč 69,44 Macík 66|6 Wimmer 68,12 Bajrić 68,28 Blackman 68,57 Cruz 67,2 Kozlovský 66|11 Barseghyan 72,5 Ibrahim 69,77 Ihnatenko 68,3 Pokorný 67,8 Gajdoš 66|10 Marcelli 70,99 Šporar 70,9 Kukharevych 68,14 Yirajang 67',
};
const SHAPE_OF = { GK: [-40, -12, -60, 0], DEF: [-5, -6, -34, 1], MID: [-5, 1, -5, -9], ATT: [2, -6, 1, -42] }; // pace, passing, shooting and defending beside the rating
const KNOWN = Object.fromEntries(Object.entries(PLAYERS).flatMap(([pos, rows]) => rows.map((r) => [r[0], { pos, r }])));
function clubPlayer(i, pos, num, name, r) {
  // The name decides the small differences, so a player has the same stats in every run
  let n = [...name].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 7);
  const row = r ? [name, num, r, ...SHAPE_OF[pos].map((d) => { n = (n * 57 + 11) % 9973; return clamp(r + d + (n % 9) - 4, 15, 97); })] : [name, num, ...KNOWN[name].r.slice(2)];
  return Object.assign(makePlayer(pos, row), { club: i });
}
function makeSquads() {
  return CLUBS.map(([, code], i) => {
    if (i === YOU) return [];
    return SQUADS[code].split('|').flatMap((line, k) => line.split(',').map((s) => { const [, num, name, r] = s.match(/^(\d+) (.+?)(?: (\d+))?$/); return clubPlayer(i, ['GK', 'DEF', 'MID', 'ATT'][k], +num, name, r && +r); }));
  });
}
