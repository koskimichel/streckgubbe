// Malm & Monster (Mines & Monsters), version 3.8 - 2D-monsterfighting med en streckgubbe. Ren canvas, inga beroenden.
// v2.1 nytt: ljud och musik (ljud.js), paus med inställningar, auto-paus, guide på nivå 1.
// v2.2 nytt: visar hur man äter (E-tangent i HUD, tips vid låg hälsa).
// Byggs av src/ med verktyg/bygg.py. Ändra i src/, aldrig direkt i spel.js.
// v3.8 nytt: storyn om den fallande månen. Månskärvor från bossarna, Månkraften och månnivåer i smedjan.
// v3.7.5 nytt: Styrning har flikarna Mus och tangentbord / Handkontroll.
// v3.7.4 nytt: skölden är en vägg framåt (monster studsar även när de inte slår), halvt skydd från sidan och bakifrån, handkontroll.
// v3.7.3 nytt: bågen siktar först framåt (djur också), snyggare laddningsring, gubben snurrar med svärdet.
// v3.7.2 nytt: dyrare koger, sköldknuff på snabbt tryck, snyggare snurrslag och kraftpil, Så gör du för krafterna.
// v3.7.1 nytt: monster efter värld, spring och ork (kraften Uthållighet), egen styrning på datorn.
// v3.7 nytt: krafter med månsten (snurrslag, sköldknuff, kraftpil), handgjorda blockpussel med mur och isblock i Snölandet.
// v3.6 nytt: balans per svårighet (pris och malm), sköld som studsar och yrar monster, lykta av metall, mörkare grottor och nätter.
// v3.5 nytt: kogret har tre steg (färre pilar i början), koden delad i src/.
// v3.4 nytt: tre sparplatser med spara fil och hämta fil, tydligare lin, annat byte från monster.
// v3.3 nytt: lin, damm och fiske, jaktkniv och bytesdjur, portal tillbaka, smedjan med två flikar.
// v3.2 nytt: snällare Lätt (svagare monster, behåll all malm, läkning när det är lugnt, längre skydd efter träff).
// v3.1 nytt: stenhacka krävs för koppar, sköld (parera), pilbåge med pilar och auto-sikte.
// v3.0 nytt: hantverk (trä och fyra malmsorter, hackan styr vad som går att bryta, recept i smedjan), ny skadebalans, skattkammare med runstenar och block.
// v2.4 nytt: mobilanpassning (kamera som följer gubben, större knappar och text, karta i hörnet).
// v2.3 nytt: svårighetsgrader, bossar med andra fas och eget utseende, tydligare djungel, månsten och lykta, synlig rustning.
// Stil: "krita på sommaräng". Kritvit hjälte, målad äng, blåsvarta grottor. Blixtgult är enda starka accenten.
// v2 nytt: förrenderad karta, ljus i grottor, skuggor, animerade figurer, träffkänsla (skak, hit-stop, skadetal), ny HUD.
(function () {
  'use strict';
  var C = CONFIG, TS = C.tile, W = C.cols, H = C.rows, FXC = C.effects || {};
  var WW = W * TS, WH = H * TS;                       // världen i pixlar (960 x 576)
  var LW = WW, LH = WH;                               // vyn (skärmen) i logiska enheter; större på mobil
  var ZW = 1, camX = 0, camY = 0, camSnap = true, PHONE = false, BOX = { s: 1, ox: 0, oy: 0 };   // kamera och menyruta
  var cv = document.getElementById('c'), g = cv.getContext('2d');
  var GRASS = 0, STONE = 1, TREE = 2, CAVE = 3, ORE = 4, SMELT = 5, EXIT = 6, DOOR = 7, FLAX = 8, WATER = 9, BACK = 10;
  var pond = null, prey = [], goalLast = '', goalUntil = 0;   // v3.3: dammen, bytesdjuren, Nästa-rutan
  var SAVE_KEY = 'streckgubbe-save-v1';
  var HAND = '"Segoe Print", "Trebuchet MS", Roboto, sans-serif';   // bara stora rubriker; ingen skrivstilsreserv (Android)
  var TXT = '"Trebuchet MS", "Segoe UI", Roboto, Arial, sans-serif'; // all text som ska läsas snabbt, även av barn
  var UI = '"Segoe UI", Arial, sans-serif';
  var PAL = { chalk: '#fafaf2', bolt: '#ffe14d', gold: '#f0c94a', heart: '#ff4d6a', night: '#1a1c2b', forest: '#1f4f1d' };
  var PWR = { spin: '255,210,80', bash: '160,215,255', parrow: '214,140,255' };   // v3.9: en egen färg per kraft: guld snurr, isblå knuff, lila kraftpil

  // ---------- hjälpmedel ----------
  function mulberry(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function easeOutBack(k) { var c1 = 1.70158, c3 = c1 + 1, m = k - 1; return 1 + c3 * m * m * m + c1 * m * m; }
  function easeOutCubic(k) { return 1 - Math.pow(1 - k, 3); }
  var mapSeed = 1;
  function hash(x, y, k) {                             // stabil slump per ruta, för utseende
    var h = Math.imul(x + 7, 374761393) + Math.imul(y + 13, 668265263) + Math.imul(k + 1, 1274126177) + Math.imul(mapSeed, 1013904223) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function shade(hex, f) {                             // f > 0 ljusare, f < 0 mörkare
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = n >> 8 & 255, b = n & 255;
    if (f > 0) { r += (255 - r) * f; gg += (255 - gg) * f; b += (255 - b) * f; } else { r *= 1 + f; gg *= 1 + f; b *= 1 + f; }
    return 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')';
  }
  function rr(c, x, y, w, h, r) {                      // rundad rektangel
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function fmt(v) { return String(Math.round(v * 10) / 10); }

  // ---------- spelstate ----------
  var P, level, map, isCave, oreHp, mons, items, state, msg = '', msgT = 0, fx = [], kills, quota, time = 0;
  var oreT = {}, treeHp = {}, stoneHp = {}, puzzle = null, pushT = 0;      // v3.0: malmsort per ruta, trädens hälsa, skattkammarens pussel
  var keys = {}, mouse = { x: 0, y: 0, down: false, has: false };
  var trauma = 0, shakeT = 0, hitStop = 0, fade = 0, texts = [];
  // pekskärm: joystick under vänster tumme, knappar för höger tumme
  var touchMode = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches), lastTouch = -9999, deadAt = 0;
  var touch = { joyId: null, jx0: 0, jy0: 0, jx: 0, jy: 0, atkId: null, eId: null, shieldId: null, bowId: null };
  var JOY_R = 56, BTN_ATK = { x: LW - 96, y: LH - 96, r: 56 }, BTN_E = { x: LW - 214, y: LH - 66, r: 42 }, BTN_PAUSE = { x: LW - 30, y: 23, r: 17 }, BTN_DIFF = { x: LW / 2 - 200, y: LH - 44, w: 200, h: 40 }, BTN_BOLT = { x: LW - 96, y: LH - 202, r: 38 }, BTN_SHIELD = { x: LW - 214, y: LH - 168, r: 36 }, BTN_BOW = { x: LW - 214, y: LH - 262, r: 34 }, BTN_NEW = { x: LW / 2, y: LH - 44, w: 170, h: 40 };

  // inställningar som spelaren ändrar i pausmenyn (sparas per enhet)
  var SET_KEY = 'mm-installningar';
  var settings = { music: 0.5, sfx: 0.8, shake: FXC.shake == null ? 1 : FXC.shake, flash: FXC.flash !== false, numbers: FXC.damageNumbers !== false, guide: true, diff: 'latt', slot: 1, keys: null, keysV: 0, song: 'auto', songV: 1 };   // v3.7.1: keys = egna tangenter
  try { var ss = JSON.parse(localStorage.getItem(SET_KEY)); if (ss) Object.keys(settings).forEach(function (k) { if (ss[k] !== undefined) settings[k] = ss[k]; }); if (ss && ss.songV !== 1) { settings.song = 'auto'; settings.songV = 1; } } catch (e) {}   // v3.8: Efter läge blir standard
  function applySettings() {
    FXC.shake = settings.shake; FXC.flash = settings.flash; FXC.damageNumbers = settings.numbers;
    if (window.LJUD) { LJUD.setVolumes(settings.music, settings.sfx); songWanted = null; }   // v3.8: musikstycket väljs i realUpdate (musicWanted)
    try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) {}
  }
  // v3.7.1: egen styrning på datorn. Två tangenter per handling, sparas i inställningarna.
  var KEY_ACTS = [['up', 'Gå upp'], ['down', 'Gå ner'], ['left', 'Gå vänster'], ['right', 'Gå höger'], ['attack', 'Slå'], ['shield', 'Sköld'], ['bow', 'Skjut'], ['run', 'Spring'], ['bolt', 'Blixt'], ['use', 'Smid, ät och fiska']];
  // tre platser per handling: tangent, tangent eller mus, handkontroll (v3.7.4)
  var KEY_DEF = { up: ['w', 'ArrowUp', 'Pad12'], down: ['s', 'ArrowDown', 'Pad13'], left: ['a', 'ArrowLeft', 'Pad14'], right: ['d', 'ArrowRight', 'Pad15'], attack: [' ', 'Mouse0', 'Pad0'], shield: ['Shift', 'Mouse2', 'Pad1'], bow: ['f', '', 'Pad2'], run: ['c', '', 'Pad4'], bolt: ['q', '', 'Pad3'], use: ['e', '', 'Pad5'] };
  var lastInput = 'kb';                                            // kb, pad eller touch: styr vilka knappnamn texterna visar
  function keyBinds() {
    var kb = settings.keys; if (!kb || typeof kb !== 'object') kb = settings.keys = {};
    KEY_ACTS.forEach(function (a) {
      var b = kb[a[0]];
      if (!Array.isArray(b) || b.length < 2) kb[a[0]] = KEY_DEF[a[0]].slice();
      else if (b.length === 2) { var pd = KEY_DEF[a[0]][2]; b.push(KEY_ACTS.some(function (o) { return kb[o[0]] && kb[o[0]].indexOf(pd) >= 0; }) ? '' : pd); }   // v3.7.4: äldre sparade får handkontrollen
    });
    if (settings.keysV !== 2) {                                   // v3.7.2: äldre egna tangenter får musknapparna som förut
      settings.keysV = 2;
      var used = function (k) { return KEY_ACTS.some(function (a) { return kb[a[0]].indexOf(k) >= 0; }); };
      if (!used('Mouse0') && !kb.attack[1]) kb.attack[1] = 'Mouse0';
      if (!used('Mouse2') && !kb.shield[1]) kb.shield[1] = 'Mouse2';
    }
    return kb;
  }
  function held(act) { var b = keyBinds()[act]; return !!((b[0] && keys[b[0]]) || (b[1] && keys[b[1]]) || (b[2] && keys[b[2]])); }
  function isKey(act, k) { var b = keyBinds()[act]; return !!k && (b[0] === k || b[1] === k || b[2] === k); }
  var MOUSE_NAME = { Mouse0: 'vänster musknapp', Mouse1: 'mittenknappen', Mouse2: 'höger musknapp', Mouse3: 'musknapp 4', Mouse4: 'musknapp 5' };
  var PAD_NAME = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Back', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Hem'];
  function padName(k) { return k && k.indexOf('Pad') === 0 ? PAD_NAME[+k.slice(3)] || k : null; }
  function keyName(k) { return !k ? '' : padName(k) ? padName(k) : MOUSE_NAME[k] ? MOUSE_NAME[k] : k === ' ' ? 'mellanslag' : k === 'ArrowUp' ? 'pil upp' : k === 'ArrowDown' ? 'pil ner' : k === 'ArrowLeft' ? 'pil vänster' : k === 'ArrowRight' ? 'pil höger' : k === 'Control' ? 'Ctrl' : k.length === 1 ? k.toUpperCase() : k; }
  function KN(act) { var b = keyBinds()[act]; if (lastInput === 'pad' && b[2]) return 'knappen ' + keyName(b[2]); return keyName(b[0] || b[1]) || 'ingen tangent'; }
  function KN2(act) { var b = keyBinds()[act]; if (lastInput === 'pad' && b[2]) return 'knappen ' + keyName(b[2]); return [b[0], b[1]].filter(function (k) { return !!k; }).map(keyName).join(' eller ') || 'ingen tangent'; }   // båda valen
  function KS(act) { var b = keyBinds()[act], k = lastInput === 'pad' && b[2] ? b[2] : b[0] || b[1]; return !k ? '' : padName(k) ? padName(k) : k.indexOf('Mouse') === 0 ? 'M' + (+k.charAt(5) + 1) : k === ' ' ? 'Spc' : k.indexOf('Arrow') === 0 ? { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[k] : k.length === 1 ? k.toUpperCase() : k.slice(0, 3); }
  var songWanted = null;                                       // v3.8: musik efter läge
  function musicWanted() {
    if (settings.song !== 'auto') return settings.song;
    if (state === 'title' || state === 'forge' || state === 'story') return 'spel';   // lugn musik i menyer och berättelse
    if (state !== 'play') return songWanted || 'klassisk';       // paus, styrning, död, Månkraften: som förut
    return mons.some(function (m) { return m.type === 'boss'; }) ? 'ny' : 'klassisk';   // bossfight: Ny
  }
  function updateMusic() {
    if (!window.LJUD || !LJUD.setSong) return;
    var k = musicWanted(); if (k !== songWanted) { songWanted = k; LJUD.setSong(k); }
  }
  function sfx(n) { if (window.LJUD) LJUD.play(n); }
  function sfxFile(k, fb, rate) { if (window.LJUD && LJUD.playFile && LJUD.playFile(k, rate)) return; sfx(fb); }   // v3.8: ljudfil, annars det skapade ljudet fb
  var guideMoved = 0, eatHintT = 0;                      // eatHintT: sekunder till nästa ät-tips
  var shots = [], arrows = [], ambientT = 0, forgeSel = 0;              // v2.2: nätskott, luftpartiklar, val i smedjan

  // v2.2: fem världar, var femte nivå. Bara utseende, musik och boss skiljer; monstren blir svårare med nivån.
  var BIOMES = [
    { name: 'Ängen', boss: 'Grottkungen', bossColor: '#8a6a4a', ground: ['#3d8c38', '#40913a', '#3a8735', '#43933c'], blade: ['#2f7a2c', '#62b255'],
      flowers: ['#ffffff', '#ffe14d', '#ff9ec7', '#b9a6ff'], tree: 'leaf', stone: ['#a4a8b2', '#5c6069'], rim: '#5d6170', cave: ['#232536', '#262839'], air: null },
    { name: 'Djungeln', boss: 'Djungeljätten', bossColor: '#4f7a2a', ground: ['#2c6b2a', '#2f722c', '#296526', '#33782f'], blade: ['#1d5220', '#4f9a3c'],
      flowers: ['#ff5a3c', '#ffb02e', '#ff7ad1'], tree: 'jungle', stone: ['#7f9a78', '#3e5a3c'], rim: '#4a5e46', cave: ['#1d2a22', '#202e25'], air: 'fireflies' },
    { name: 'Öknen', boss: 'Sandkungen', bossColor: '#c08a3a', ground: ['#e2c07a', '#e6c582', '#dcb872', '#e9ca8a'], blade: ['#c9a25c', '#f2d99c'],
      flowers: null, tree: 'cactus', stone: ['#e0b27a', '#9a6b3a'], rim: '#a07a4a', cave: ['#2e2418', '#33281b'], air: 'sand' },
    { name: 'Snölandet', boss: 'Isjätten', bossColor: '#7fb0e0', ground: ['#e8eef5', '#eef3f8', '#e2e9f1', '#f2f6fa'], blade: ['#c5d3e3', '#ffffff'],
      flowers: null, tree: 'pine', stone: ['#d4e0ee', '#7d8ea6'], rim: '#8a9bb2', cave: ['#1f2a3d', '#223047'], air: 'snow' },
    { name: 'Lavalandet', boss: 'Lavaherren', bossColor: '#d0402a', ground: ['#3b2f2c', '#41332f', '#372b28', '#45362f'], blade: ['#2a1f1c', '#5a4038'],
      flowers: null, tree: 'dead', stone: ['#6d5650', '#2b201d'], rim: '#4a3a36', cave: ['#1d1416', '#21171a'], air: 'embers', cracks: true }
  ];
  BIOMES.forEach(function (b, i) { b.i = i; });
  function lapOf(n) { return Math.floor((n - 1) / 25); }        // varv: 0 = första, 1 = kväll, 2+ = natt
  function growN(n) { var L = C.laps; return n <= L.growFrom ? n : L.growFrom + (n - L.growFrom) * L.growMul; }   // v3.10: nivån som monstrens hälsa och skada räknas på
  function mixOf(n) { return C.crafting.oreMix[lapOf(n) > 0 ? 5 : Math.min(4, Math.floor((n - 1) / 5))]; }   // v3.10: malmblandning (kvällen har egen)
  function biomeOf(n) { return BIOMES[Math.floor((n - 1) / 5) % BIOMES.length]; }
  var biome = BIOMES[0];
  var AIR_RATE = { snow: 0.05, sand: 0.09, embers: 0.12, fireflies: 0.45 };
  BIOMES[1].treeMul = 1.9; BIOMES[1].canopy = true;           // djungeln: tät skog och lövtak
  var CAVE_DARK = [0.62, 0.8, 0.9, 0.95, 0.97];                // grottorna blir mörkare för varje värld (v3.6: mörkare, lyktan behövs)
  var BOSS_KIND = ['golem', 'ape', 'scorpion', 'yeti', 'demon'];
  var MET = [                                                  // v3.0: malmsorter
    { name: 'koppar', c1: '#ffc49a', c2: '#e0763a', c3: '#7a3414' },
    { name: 'järn', c1: '#f4f7fb', c2: '#aeb6c2', c3: '#545c6a' },
    { name: 'guld', c1: '#fff1a8', c2: '#f0c94a', c3: '#a8781f' },
    { name: 'stjärnmalm', c1: '#e6f5ff', c2: '#6ab8ff', c3: '#2a5aa0' },
    { name: 'röd stjärnmalm', c1: '#ffd9d2', c2: '#ff5a4a', c3: '#8a1f1a' }   // v3.10: från kvällen, kräver stjärnhacka
  ];
  var GEAR_MET = ['koppar', 'järn', 'guld', 'stjärnmalm', 'månsilver', 'röd stjärnmalm'];   // v3.10: utrustningens material per nivåsteg (månsilver är ingen malm)
  var PICK_NAME = ['stenhacka', 'kopparhacka', 'järnhacka', 'guldhacka', 'stjärnhacka'];
  var DIFF_ORDER = ['latt', 'medel', 'svar'], DIFF_NAME = { latt: 'Lätt', medel: 'Medel', svar: 'Svår' };
  function DF() { return C.difficulty[settings.diff] || C.difficulty.latt; }
  function cycleDiff(dir) {
    var i = DIFF_ORDER.indexOf(settings.diff); if (i < 0) i = 0;
    settings.diff = DIFF_ORDER[(i + (dir || 1) + 3) % 3]; applySettings(); sfx('click');
  }
  var bossIntro = 0, stormT = 0, BOSS_INTRO_T = 3.4;   // v3.8: längre, bossen säger något

  function newPlayer() {
    return {
      x: 2.5 * TS, y: 2.5 * TS, r: 10, hearts: C.player.startHearts,
      hp: C.player.startHearts * C.player.hpPerHeart,
      str: C.player.startStrength, ore: 0, meat: 1, sword: 0,
      fx: 1, fy: 0, cd: 0, inv: 0, swing: 0, walk: 0, moving: false, pu: 0, spk: 0, armor: 0, pick: 0, lamp: 0, slow: 0, moon: 0, moonEver: false, vx: 0, vy: 0, icy: 0, bolts: 0, wood: 0, stone: 0, iron: 0, gold: 0, star: 0, red: 0, redSeen: false, treasureSeen: false, bossDone: 0, chests: [], minedMap: {}, maxLevel: 1, flax: 0, hide: 0, rod: 0, knife: 0, quiver: 0, arrowHead: 0, spin: 0, bash: 0, parrow: 0, endure: 0, bashT: 0, spinA0: 0, atkBuf: 0, shards: 0, moonPower: 0, seen: [], spinDmg: 0, spinHits: [], spinTiles: [], stamina: null, tired: false, restT: 0, running: false, runSeen: false, tips: {}, spinCd: 0, bashCd: 0, pwrCd: 0, atkHold: 0, spinCharge: 0, bowHold: 0, spinT: 0, backSeen: false, flaxSeen: false, fish: null, portalLock: false, hasPick: false, shield: 0, bow: 0, arrows: 0, blocking: false, shootCd: 0, shotT: 0, blockFlash: 0, calmT: 0
    };
  }
  function maxHp() { return P.hearts * C.player.hpPerHeart; }
  function arrowDamage() { return Math.max(C.bow.headDmg[P.arrowHead || 0] * C.bow.bowMul[P.bow], damage() * C.bow.dmgMul[P.bow]); }
  function maxArrows(q) { var cap = DF().quiverCap || C.bow.quiverCap; return cap[Math.min(q == null ? P.quiver : q, cap.length - 1)]; }   // v3.5: kogret har steg 0-3
  function exitOpen() { return kills >= quota || level < (P.maxLevel || 1); }   // tillbaka på en klarad nivå är portalen öppen
  function treasureLevel(tw) { return tw * 5 + 1 + ((Math.imul(tw + 1, 2654435761) >>> 0) % 4); }
  function oldChests(cd) { var l = []; for (var tw = 0; treasureLevel(tw) <= cd; tw++) l.push(treasureLevel(tw)); return l; }   /* äldre sparningar: kistor till och med den senaste räknas som tagna */
  function metalAmt(t) { return [P.ore, P.iron, P.gold, P.star, P.red][t] || 0; }   // P.ore = koppar (gamla malmen), P.red = röd stjärnmalm (v3.10)
  function addMetal(t, n) { if (t === 0) P.ore += n; else if (t === 1) P.iron += n; else if (t === 2) P.gold += n; else if (t === 4) P.red += n; else P.star += n; }
  function damage() {
    var base = P.sword > 0 ? C.weapon.swordBaseDamage + C.weapon.damagePerSwordLevel * (P.sword - 1) + (C.weapon.highBonus || 0) * Math.max(0, P.sword - C.weapon.maxSwordLevel) : C.weapon.stickDamage;
    return (base + C.weapon.damagePerStrength * (P.str - 1)) * (P.moonPower ? C.moonPower.dmgMul : 1);   // v3.8: Månkraften
  }
  function power() { return P.sword + P.str - 1; }          // styr blixtarnas storlek
  function reach() { return C.player.baseReach + Math.min(power(), 12) * 2; }
  function upgradeCost() {
    return P.sword === 0 ? C.weapon.craftCost : Math.round(C.weapon.upgradeCostBase + C.weapon.upgradeCostStep * P.sword + (C.weapon.upgradeCostSquare || 0) * P.sword * P.sword);
  }
  function say(t) { msg = t; msgT = 3; }

  // träffkänsla (se .claude/skills/game-feel): trauma ger skak, hit-stop fryser spelet kort
  function addTrauma(a) { trauma = Math.min(1, trauma + a); }
  function freeze(s) { if (FXC.hitStop !== false) hitStop = Math.max(hitStop, s); }
  function floatText(x, y, txt, col) {
    if (FXC.damageNumbers === false) return;
    texts.push({ x: x, y: y, txt: txt, col: col, t: 0, life: 0.9, vx: (Math.random() - 0.5) * 30 });
  }
  // Power-up: blixtarna används bara här, som en kort smäll när gubben blir starkare.
  function powerUp() {
    P.pu = 0.6; addTrauma(0.25); sfx('powerup');
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * 6.283 + Math.random() * 0.4;
      bolt(P.x + Math.cos(a) * 8, P.y - 3 + Math.sin(a) * 8, P.x + Math.cos(a) * 52, P.y - 3 + Math.sin(a) * 52, 2);
    }
    fx.push({ k: 'r', x: P.x, y: P.y - 3, t: 0.45, life: 0.45 });
    sparks(P.x, P.y, PAL.bolt, 16);
  }

  function save() {
    try {
      localStorage.setItem(slotKey(slot), JSON.stringify({ diff: settings.diff, savedAt: Date.now(),
        level: level, hearts: P.hearts, str: P.str, ore: P.ore, meat: P.meat, sword: P.sword, armor: P.armor, pick: P.pick, lamp: P.lamp, moon: P.moon, moonEver: P.moonEver, bolts: P.bolts, armorV: 2, bossDone: P.bossDone, chests: P.chests, minedMap: P.minedMap, maxLevel: P.maxLevel, flax: P.flax, hide: P.hide, rod: P.rod, knife: P.knife, quiver: P.quiver, quiverV: 3, spin: P.spin, bash: P.bash, parrow: P.parrow, endure: P.endure, runSeen: P.runSeen, tips: P.tips, arrowHead: P.arrowHead, backSeen: P.backSeen, flaxSeen: P.flaxSeen, hasPick: P.hasPick, shield: P.shield, bow: P.bow, arrows: P.arrows, wood: P.wood, stone: P.stone, iron: P.iron, gold: P.gold, star: P.star, red: P.red, redSeen: P.redSeen, treasureSeen: P.treasureSeen, shards: P.shards, moonPower: P.moonPower, seen: P.seen
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && s.level >= 1) return s;
    } catch (e) {}
    return null;
  }

  // ---------- nivågenerering ----------
  function solid(t) { return t === STONE || t === TREE || t === ORE || t === SMELT || t === DOOR || t === WATER; }

  function reachable(sx, sy, tx, ty) {
    var seen = {}, q = [[sx, sy]]; seen[sx + ',' + sy] = 1;
    while (q.length) {
      var c = q.shift();
      if (c[0] === tx && c[1] === ty) return true;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c[0] + d[0], ny = c[1] + d[1], k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[k]) return;
        if (solid(map[ny][nx])) return;
        seen[k] = 1; q.push([nx, ny]);
      });
    }
    return false;
  }

  // Rutor spelaren kan nå från start. Malm räknas som öppen (den går att hacka bort).
  function openFrom(sx, sy) {
    var open = [], q = [[sx, sy]], y, x;
    for (y = 0; y < H; y++) { open[y] = []; for (x = 0; x < W; x++) open[y][x] = false; }
    open[sy][sx] = true;
    while (q.length) {
      var c = q.pop();
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = c[0] + d[0], ny = c[1] + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || open[ny][nx]) return;
        var t = map[ny][nx];
        if (t === STONE || t === TREE || t === SMELT || t === DOOR || t === WATER) return;
        open[ny][nx] = true; q.push([nx, ny]);
      });
    }
    return open;
  }

  // Nödutväg: hugg upp en väg från start till portalen om slumpen aldrig gav en.
  function carvePath(sx, sy, tx, ty) {
    var x = sx, y = sy;
    function clear() {
      var t = map[y][x];
      if (t === STONE || t === TREE || t === ORE) { map[y][x] = isCave[y][x] ? CAVE : GRASS; delete oreHp[x + ',' + y]; }
    }
    while (x !== tx) { clear(); x += x < tx ? 1 : -1; }
    while (y !== ty) { clear(); y += y < ty ? 1 : -1; }
  }

  function buildLevel(n, attempt) {
    var rnd = mulberry(n * 7919 + attempt * 104729 + 13), L = C.level, oreMul = DF().oreMul || 1;   // v3.6: mindre malm på Medel och Svår
    map = []; isCave = []; oreHp = {}; oreT = {}; treeHp = {}; stoneHp = {}; puzzle = null; pond = null; prey = [];
    var x, y;
    for (y = 0; y < H; y++) { map[y] = []; isCave[y] = []; for (x = 0; x < W; x++) { map[y][x] = GRASS; isCave[y][x] = false; } }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { map[y][x] = STONE; continue; }
      var r = rnd();
      var td = L.treeDensity * (biomeOf(n).treeMul || 1);
      if (r < td) map[y][x] = TREE; else if (r < td + L.stoneDensity) map[y][x] = STONE;
    }
    // grottor
    var caves = [];
    for (var i = 0; i < L.caves; i++) {
      var cw = 5 + Math.floor(rnd() * 4), ch = 4 + Math.floor(rnd() * 3);
      var cx = 8 + Math.floor(rnd() * (W - 8 - cw - 3)), cy = 2 + Math.floor(rnd() * (H - 4 - ch));
      caves.push({ x: cx, y: cy, w: cw, h: ch });
      for (y = cy; y < cy + ch; y++) for (x = cx; x < cx + cw; x++) { map[y][x] = CAVE; isCave[y][x] = true; }
      // malm i grottans kant
      for (x = cx; x < cx + cw; x++) { if (rnd() < 0.45 * oreMul) { map[cy][x] = ORE; } if (rnd() < 0.45 * oreMul) { map[cy + ch - 1][x] = ORE; } }
    }
    // extra malm på marken, intill sten
    var oreWanted = Math.min(L.maxOre || 99, Math.round((L.baseOre + L.orePerLevel * n) * oreMul)), placed = 0, tries = 0;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (map[y][x] === ORE) placed++;
    while (placed < oreWanted && tries++ < 2000) {
      x = 2 + Math.floor(rnd() * (W - 4)); y = 2 + Math.floor(rnd() * (H - 4));
      if (map[y][x] === GRASS && (x > 6 || y > 6)) { map[y][x] = ORE; placed++; }
    }
    // startyta, smältstation, utgång
    for (y = 1; y <= 4; y++) for (x = 1; x <= 5; x++) { map[y][x] = GRASS; isCave[y][x] = false; }
    map[2][4] = SMELT;
    if (n >= 2) map[1][1] = BACK;                                // v3.3: portal tillbaka till förra nivån
    var ex = W - 3, ey = H - 3;
    for (y = ey - 1; y <= ey + 1; y++) for (x = ex - 1; x <= ex + 1; x++) { if (y < H - 1 && x < W - 1) { map[y][x] = GRASS; isCave[y][x] = false; } }
    map[ey][ex] = EXIT;
    var mix = mixOf(n);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (map[y][x] === ORE) {                                   // malmsort efter världens blandning
        oreHp[x + ',' + y] = C.mining.hitsPerOre;
        var rv = rnd(), acc = 0, kk = 3;
        for (var mi = 0; mi < mix.length; mi++) { acc += mix[mi]; if (rv < acc) { kk = mi; break; } }
        oreT[x + ',' + y] = kk;
      } else if (map[y][x] === TREE) treeHp[x + ',' + y] = C.crafting.treeHits;
    }
    if (!reachable(2, 2, ex, ey)) {
      if (attempt < 30) return buildLevel(n, attempt + 1);
      carvePath(2, 3, ex, ey);                          // rad 3 går förbi smältstationen på rad 2
    }
    placePond(n); placeFlax(n);
    var mlist = P && P.minedMap && P.minedMap[n];
    if (mlist) mlist.forEach(function (k) {                        // redan bruten malm, huggna träd, brutna stenar och plockat lin
      var q = k.split(','), mx = +q[0], my = +q[1];
      if (map[my] && (map[my][mx] === ORE || map[my][mx] === TREE || map[my][mx] === STONE || map[my][mx] === FLAX)) { map[my][mx] = isCave[my][mx] ? CAVE : GRASS; delete oreHp[k]; delete treeHp[k]; delete stoneHp[k]; }
    });
    if (P) ensureOre(n);
    var tw = Math.floor((n - 1) / 5), tLvl = treasureLevel(tw);
    if (n === tLvl && !(P && P.chests && P.chests.indexOf(n) >= 0)) placeTreasure(n, rnd, tw);   // inte om kistan redan är tagen                     // en skattkammare per värld
    var open = openFrom(2, 2);

    // monster
    mons = []; items = [];
    var count = Math.min(C.level.maxMonsters, Math.round(L.baseMonsters + L.monstersPerLevel * n));
    if (n % C.boss.every === 0) count = Math.ceil(count / 2);         // bossnivå: färre vanliga monster
    var types = []; Object.keys(C.monsters).forEach(function (k) {
      var m = C.monsters[k]; if (m && m.from && m.from <= n) types.push(k);
    });
    function pickType() {
      var tot = 0; types.forEach(function (k) { tot += C.monsters[k].weight; });
      var v = rnd() * tot; for (var j = 0; j < types.length; j++) { v -= C.monsters[types[j]].weight; if (v <= 0) return types[j]; }
      return types[0];
    }
    function freeSpot(wantCave) {
      for (var t = 0; t < 300; t++) {
        var px = 1 + Math.floor(rnd() * (W - 2)), py = 1 + Math.floor(rnd() * (H - 2));
        if (solid(map[py][px]) || map[py][px] === EXIT || !open[py][px]) continue;
        if (wantCave && !isCave[py][px]) continue;
        if (Math.hypot(px - 2, py - 2) < 8) continue;
        return { x: (px + 0.5) * TS, y: (py + 0.5) * TS };
      }
      return null;
    }
    for (i = 0; i < count; i++) {
      var s = freeSpot(rnd() < 0.65) || freeSpot(false); if (!s) continue;
      var k = pickType(), d = C.monsters[k];
      var gn = growN(n), hp = (d.hpBase + d.hpPerLevel * gn) * DF().mHp;   // v3.10: växer långsammare efter nivå 25
      mons.push({ type: k, x: s.x, y: s.y, r: d.radius, hp: hp, maxHp: hp, dmg: (d.dmgBase + d.dmgPerLevel * gn) * DF().mDmg,
        speed: Math.min(d.maxSpeed, d.speed + d.speedPerLevel * n), cd: 0, kx: 0, ky: 0, hit: 0, pop: 9, ph: rnd() * 6 });
      var eC = Math.min(C.laps.eliteMax, lapOf(n) * C.laps.eliteChancePerLap);
      if (eC > 0 && rnd() < eC) { var em = mons[mons.length - 1]; em.elite = true; em.hp *= C.laps.eliteHp; em.maxHp = em.hp; em.dmg *= C.laps.eliteDmg; }
    }
    if (n % C.boss.every === 0 && !(P && (P.bossDone === n || n < (P.maxLevel || 1)))) {        // boss långt från start (inte om den redan är besegrad), med plats runt sig
      var bs = null;
      for (var bt = 0; bt < 300 && !bs; bt++) {
        var c2 = freeSpot(false);
        if (c2 && Math.hypot(c2.x - 2.5 * TS, c2.y - 2.5 * TS) > 12 * TS && !blockedAt(c2.x, c2.y, C.boss.radius)) bs = c2;
      }
      if (!bs) {                                                       // nödläge: röj en plats mitt till höger
        var fx0 = W - 8, fy0 = Math.floor(H / 2);
        for (var yy = fy0 - 1; yy <= fy0 + 1; yy++) for (var xx = fx0 - 1; xx <= fx0 + 1; xx++) if (map[yy][xx] !== EXIT) { map[yy][xx] = isCave[yy][xx] ? CAVE : GRASS; delete oreHp[xx + ',' + yy]; }
        bs = { x: (fx0 + 0.5) * TS, y: (fy0 + 0.5) * TS };
      }
      var BB = C.boss, bhp = (BB.hpBase + BB.hpPerLevel * growN(n)) * DF().bHp;
      mons.push({ type: 'boss', x: bs.x, y: bs.y, r: BB.radius, hp: bhp, maxHp: bhp, dmg: (BB.dmgBase + BB.dmgPerLevel * growN(n)) * DF().mDmg, speed: BB.speed,
        cd: 0, kx: 0, ky: 0, hit: 0, pop: 9, ph: 0, ai: 'walk', aiT: 2.5, summoned: false, dirx: 1, diry: 0, kind: BOSS_KIND[biomeOf(n).i], phase2: false, chain: 0, hidden: 0 });
    }
    kills = 0; quota = mons.length;
    // föremål: kristaller i grottor, hjärta, kött
    for (i = 0; i < L.crystalsPerLevel; i++) { var c1 = freeSpot(true) || freeSpot(false); if (c1) items.push({ t: 'crystal', x: c1.x, y: c1.y }); }
    if (n % L.heartEveryNLevels === 0) { var h1 = freeSpot(true) || freeSpot(false); if (h1) items.push({ t: 'heart', x: h1.x, y: h1.y }); }
    for (i = 0; i < L.extraMeat; i++) { var m1 = freeSpot(false); if (m1) items.push({ t: 'meat', x: m1.x, y: m1.y }); }
    if (n >= 2 && n % 3 === 0) {                                 // gömd månsten längst in i en grotta
      var mbest = null, mbd = 0;
      for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) if (isCave[y][x] && map[y][x] === CAVE && open[y][x]) { var mdd = Math.hypot(x - 2, y - 2); if (mdd > mbd) { mbd = mdd; mbest = { x: x, y: y }; } }
      if (mbest) items.push({ t: 'moon', x: (mbest.x + 0.5) * TS, y: (mbest.y + 0.5) * TS });
    }
    if (!pond) for (i = 0; i < C.prey.perLevel; i++) { var ps = freeSpot(false); if (ps) prey.push(newPrey(ps.x, ps.y, n)); }   // bytesdjur
    mapSeed = n; mapDirty = true; biome = biomeOf(n);
  }

  // ---------- natur (v3.3): damm, lin och bytesdjur ----------
  function placePond(n) {                                        // en liten damm var tredje nivå, en bit från start och portal
    if (n % C.nature.pondEvery !== 2) return;
    var rp = mulberry(n * 31337 + 7), x, y;
    for (var tries = 0; tries < 80; tries++) {
      var ww = 3 + (rp() < 0.5 ? 1 : 0), wh = 2, x0 = 2 + Math.floor(rp() * (W - ww - 6)), y0 = 2 + Math.floor(rp() * (H - wh - 6));
      var x1 = x0 + ww + 1, y1 = y0 + wh + 1;
      if (Math.hypot(x0 - 2, y0 - 2) < 9 || (x1 >= W - 6 && y1 >= H - 6)) continue;
      var bad = false;
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { var tt = map[y][x]; if (isCave[y][x] || tt === EXIT || tt === SMELT || tt === DOOR || tt === BACK || x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1) bad = true; }
      if (bad) continue;
      var bm = map.map(function (r) { return r.slice(); });
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) map[y][x] = (x > x0 && x < x1 && y > y0 && y < y1) ? WATER : GRASS;
      var op = reachable(2, 2, W - 3, H - 3) ? openFrom(2, 2) : null, shore = [];
      if (op) for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) if (map[y][x] === GRASS && op[y][x]) shore.push({ x: x, y: y });
      if (shore.length < 3) { map = bm; continue; }
      for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { var k = x + ',' + y; delete oreHp[k]; delete treeHp[k]; delete oreT[k]; }
      pond = { x0: x0, y0: y0, ww: ww, wh: wh, fish: C.fishing.fishPerPond };
      for (var f = 0; f < C.nature.flaxByPond && shore.length > 2; f++) { var si = Math.floor(rp() * shore.length), sp = shore.splice(si, 1)[0]; map[sp.y][sp.x] = FLAX; }
      return;
    }
  }
  function ensureOre(n) {                                        // aldrig fastna: saknar du metallen till svärdet eller hackan får nivån sådan malm
    var rows = allRows(), need = [], mix = mixOf(n), minT = 0;
    while (minT < 3 && !mix[minT]) minT++;                       // bara metaller som världen har "lämnat bakom sig", aldrig guld i Ängen
    ['sword', 'pick', 'armor', 'shield', 'bow', 'head', 'lamp'].forEach(function (k) {   // v3.10: all utrustning (lyktan behövde järn efter Snölandet)
      var r = rowByKey(rows, k), c = r && r.cost;
      if (c && c.metal != null && c.metal <= minT && metalAmt(c.metal) < c.n && need.indexOf(c.metal) < 0 && (c.metal <= P.pick || (c.metal === 0 && !P.hasPick))) need.push(c.metal);
    });
    if (!need.length) return;
    var re = mulberry(n * 4241 + 11), ores = [], x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (map[y][x] === ORE) ores.push(x + ',' + y);
    need.forEach(function (t) {
      var have = ores.filter(function (k) { return oreT[k] === t; }).length, others = ores.filter(function (k) { return need.indexOf(oreT[k]) < 0; });
      while (have < C.bow.scarceOre && others.length) { var k = others.splice(Math.floor(re() * others.length), 1)[0]; oreT[k] = t; have++; }
    });
  }
  function placeFlax(n) {                                        // lin växer här och där på gräset
    var rf = mulberry(n * 7717 + 3), want = C.nature.flaxPerLevel, t = 0;
    while (want > 0 && t++ < 400) {
      var x = 2 + Math.floor(rf() * (W - 4)), y = 2 + Math.floor(rf() * (H - 4));
      if (map[y][x] !== GRASS || isCave[y][x] || (x <= 6 && y <= 5)) continue;
      map[y][x] = FLAX; want--;
    }
  }
  var PREY_KIND = ['rabbit', 'rabbit', 'lizard', 'hare', 'salamander'], PREY_NAME = { rabbit: 'kanin', lizard: 'ödla', hare: 'hare', salamander: 'salamander' };
  function newPrey(x, y, n) {
    return { kind: PREY_KIND[biomeOf(n).i], x: x, y: y, r: C.prey.radius, hp: 1, dead: false, moving: false, fx: 1, t: 0, dx: 0, dy: 0, run: 0, rest: 0, hop: 0 };
  }
  function updatePrey(dt) {                                      // djuren går omkring, flyr när du kommer nära och blir trötta efter en stund
    var Cp = C.prey;
    prey.forEach(function (p) {
      if (p.dead) return;
      var d = dist(p, P) || 0.01, vx = 0, vy = 0;
      if (p.rest > 0) { p.rest -= dt; p.moving = false; return; }
      if (d < Cp.fear) {
        p.run += dt;
        if (p.run > Cp.runTime) { p.run = 0; p.rest = Cp.restTime; p.moving = false; return; }
        vx = (p.x - P.x) / d * Cp.speed; vy = (p.y - P.y) / d * Cp.speed;
      } else {
        p.run = Math.max(0, p.run - dt * 0.5); p.t -= dt;
        if (p.t <= 0) { p.t = 1 + Math.random() * 2; var a = Math.random() * 6.283, go = Math.random() < 0.5; p.dx = go ? Math.cos(a) : 0; p.dy = go ? Math.sin(a) : 0; }
        vx = p.dx * Cp.wander; vy = p.dy * Cp.wander;
      }
      p.moving = !!(vx || vy); if (vx) p.fx = vx > 0 ? 1 : -1;
      var ox = p.x, oy = p.y; move(p, vx * dt, vy * dt);
      if (p.moving && p.x === ox && p.y === oy) move(p, -vy * dt, vx * dt);   // fast mot en vägg: glid åt sidan
      if (p.moving) p.hop += dt * 14;
    });
  }
  function dropLoot(m) {                                         // kött, annars ibland metall eller pilar; spindlar tappar lin
    var Dr = C.drops, r = Math.random(), pm = C.items.meatDropChance, dOre = DF().metalDrop != null ? DF().metalDrop : Dr.ore;   // v3.6: metall per svårighet
    if (r < pm) items.push({ t: 'meat', x: m.x, y: m.y });
    else if (r < pm + dOre) items.push({ t: 'ore', k: lootMetal(), x: m.x, y: m.y });
    else if (P.bow && r < pm + dOre + Dr.arrows) items.push({ t: 'arrows', x: m.x, y: m.y });
    if (m.type === 'spider' && Math.random() < Dr.spiderFlax) items.push({ t: 'flax', x: m.x + 12, y: m.y + 4 });
  }
  function lootMetal() {
    var mix = mixOf(level), rv = Math.random(), acc = 0;
    for (var i = 0; i < mix.length; i++) { acc += mix[i]; if (rv < acc) return i; }
    return 3;
  }
  function catchPrey(p) {
    p.dead = true; p.moving = false; sparks(p.x, p.y, '#ffffff', 8); sfxFile('traff', 'hit', 1.3);
    floatText(p.x, p.y - 16, 'fångad!', '#ffe7a8');
    say('Du fångade en ' + PREY_NAME[p.kind] + '! ' + (P.knife ? 'Tryck ' + (touchMode ? 'Flå' : KN('use')) + ' för att flå den.' : 'Gör en jaktkniv i smedjan för att kunna flå den.'));
  }


  // ---------- skattkammare (v3.0) ----------
  // Ett rum (7 x 4 med stenväggar och en dörr) med en plan framför (7 x 5) där pusslet finns. Dörren öppnas när pusslet är löst.
  function placeTreasure(n, rnd, tw) {
    var kind = tw % 2 === 0 ? 'runes' : 'blocks', wi = tw % 5, lap = lapOf(n), deep = kind === 'blocks' ? 9 : 8;   // blockpusslet har en ingång under planen
    for (var tries = 0; tries < 60; tries++) {
      var x0 = 7 + Math.floor(rnd() * (W - 15)), ry = 1 + Math.floor(rnd() * (H - 11)), x, y;
      if (x0 + 6 >= W - 1 || ry + deep >= H - 1) continue;
      if (x0 + 6 >= W - 5 && ry + deep >= H - 5) continue;            // inte vid portalen
      var wet = false; for (y = ry - 1; y <= ry + deep + 1; y++) for (x = x0 - 1; x <= x0 + 7; x++) if (map[y] && map[y][x] === WATER) wet = true;
      if (wet) continue;                                           // inte i dammen
      var bm = map.map(function (r) { return r.slice(); }), bc = isCave.map(function (r) { return r.slice(); });
      for (y = ry; y <= ry + 8; y++) for (x = x0; x <= x0 + 6; x++) {
        var wall = y <= ry + 3 && (x === x0 || x === x0 + 6 || y === ry || y === ry + 3);
        map[y][x] = wall ? STONE : GRASS; isCave[y][x] = false; delete oreHp[x + ',' + y]; delete treeHp[x + ',' + y]; delete oreT[x + ',' + y];
      }
      map[ry + 3][x0 + 3] = DOOR;
      if (kind === 'blocks') {                                   // v3.7: mur runt planen, ingång mitt under, spaken utanför
        for (y = ry + 4; y <= ry + 8; y++) { map[y][x0] = STONE; map[y][x0 + 6] = STONE; }
        for (x = x0; x <= x0 + 6; x++) if (x !== x0 + 3) map[ry + 8][x] = STONE;
        for (x = x0 + 2; x <= x0 + 4; x++) { map[ry + 9][x] = GRASS; isCave[ry + 9][x] = false; delete oreHp[x + ',' + (ry + 9)]; delete treeHp[x + ',' + (ry + 9)]; delete oreT[x + ',' + (ry + 9)]; }
      }
      if (reachable(2, 2, W - 3, H - 3)) {
        var op = openFrom(2, 2);
        var inOk = kind === 'blocks' ? op[ry + 9][x0 + 3] && op[ry + 4][x0 + 3] : op[ry + 4][x0 + 3] && op[ry + 8][x0 + 1] && op[ry + 8][x0 + 5];
        if (inOk) { buildPuzzle(kind, x0, ry, wi, lap, rnd, tw); return; }
      }
      map = bm; isCave = bc;                                     // ångra och prova en annan plats
    }
  }
  function buildPuzzle(kind, x0, ry, wi, lap, rnd, tw) {
    var y0 = ry + 4, i;
    puzzle = { kind: kind, x0: x0, ry: ry, doorX: x0 + 3, doorY: ry + 3, solved: false, found: false, perfect: true, started: false,
      chest: { x: (x0 + 3.5) * TS, y: (ry + 1.5) * TS, taken: false } };
    if (kind === 'runes') {                                      // runstenar i en rad; ordningen visas med ljus och toner
      var nR = Math.min(7, [3, 4, 4, 5, 5][wi] + lap), runes = [], seq = [];
      for (i = 0; i < nR; i++) { var col = nR > 1 ? Math.round(i * 6 / (nR - 1)) : 3; runes.push({ x: (x0 + col + 0.5) * TS, y: (y0 + 2 + 0.5) * TS, lit: 0, bad: 0 }); seq.push(i); }
      for (i = seq.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), tmp = seq[i]; seq[i] = seq[j]; seq[j] = tmp; }
      puzzle.runes = runes; puzzle.seq = seq; puzzle.input = []; puzzle.show = null; puzzle.speed = Math.max(0.45, 0.75 - wi * 0.06);
    } else {                                                     // v3.7: handgjord bana; spaken utanför ingången ställer tillbaka
      var lay = blockLayout(tw), rows = lay.rows;
      puzzle.ice = lay.ice; puzzle.layout = lay.idx; puzzle.plates = []; puzzle.blocks = [];
      puzzle.gate = { tx: x0 + 3, ty: ry + 8 };                    // ingången: block får inte knuffas ut
      for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) {
        var tx = x0 + 1 + c, ty = y0 + r, ch = rows[r].charAt(c);
        if (ch === '#') map[ty][tx] = STONE;
        else if (ch === 'P') puzzle.plates.push({ tx: tx, ty: ty });
        else if (ch === 'B') puzzle.blocks.push({ tx: tx, ty: ty, sx: tx, sy: ty, ox: 0, oy: 0 });
      }
      puzzle.lever = { x: (x0 + 4 + 0.5) * TS, y: (ry + 9 + 0.5) * TS, flip: 0 };
    }
  }
  function blockLayout(tw) {                                     // v3.7: vilken handgjord bana: isbanor i Snölandet, annars svårare för varje gång
    var T = C.treasure, ice = tw % 5 === 3, list = ice ? T.iceMaps : T.blockMaps, idx = 0;
    if (ice) idx = Math.floor(tw / 10);
    else for (var t2 = 1; t2 < tw; t2 += 2) if (t2 % 5 !== 3) idx++;   // antal vanliga blockpussel före detta
    idx = Math.min(idx, list.length - 1);
    return { ice: ice, idx: idx, rows: list[idx] };
  }
  function markMined(x, y) {                                     // minns vad som brutits på nivån (sparas)
    var mk = String(level); (P.minedMap[mk] || (P.minedMap[mk] = [])).push(x + ',' + y);
  }
  function breakableStone(x, y) {                               // kantstenar och skattkammarens väggar går inte att bryta
    if (x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1) return false;
    if (puzzle && x >= puzzle.x0 && x <= puzzle.x0 + 6 && y >= puzzle.ry && y <= puzzle.ry + (puzzle.kind === 'blocks' ? 8 : 3)) return false;   // v3.7: också muren och stenarna i planen
    return true;
  }
  function blockAt(tx, ty) {
    if (!puzzle || !puzzle.blocks) return null;
    for (var i = 0; i < puzzle.blocks.length; i++) { var b = puzzle.blocks[i]; if (b.tx === tx && b.ty === ty) return b; }
    return null;
  }
  function updatePuzzle(dt) {
    var pz = puzzle; if (!pz) return;
    var near = Math.hypot((pz.doorX + 0.5) * TS - P.x, (pz.doorY + 3) * TS - P.y) < 5 * TS;
    if (near && !pz.found) {
      pz.found = true;
      say(pz.kind === 'runes' ? 'En skattkammare! Slå på runstenarna i samma ordning som de lyser.' : pz.ice ? 'Isblock! De glider tills de stöter i något. Spaken vid ingången ställer tillbaka.' : 'En skattkammare! Knuffa blocken till plattorna. Spaken vid ingången ställer tillbaka.');
    }
    if (pz.kind === 'runes') {
      pz.runes.forEach(function (ru) { if (ru.lit > 0) ru.lit -= dt; if (ru.bad > 0) ru.bad -= dt; });
      if (!pz.solved && near && !pz.started) { pz.started = true; pz.show = { active: true, i: -1, t: 0.9 }; }
      var sh = pz.show;
      if (sh && sh.active) {
        sh.t -= dt;
        if (sh.t <= 0) {
          sh.i++;
          if (sh.i < pz.seq.length) { var ri = pz.seq[sh.i]; pz.runes[ri].lit = pz.speed * 0.8; if (window.LJUD) LJUD.note(ri); sh.t = pz.speed; }
          else sh.active = false;
        }
      }
    } else {
      pz.blocks.forEach(function (b) { var v = (pz.ice ? 420 : 220) * dt; b.ox = b.ox > 0 ? Math.max(0, b.ox - v) : Math.min(0, b.ox + v); b.oy = b.oy > 0 ? Math.max(0, b.oy - v) : Math.min(0, b.oy + v); });
      if (pz.lever.flip > 0) pz.lever.flip -= dt;
      if (!pz.solved) pushBlocks(dt);
    }
    if (pz.solved && !pz.chest.taken && Math.hypot(pz.chest.x - P.x, pz.chest.y - P.y) < 22) openChest();
  }
  function pushBlocks(dt) {
    if (!P.moving) { pushT = 0; return; }
    var horiz = Math.abs(P.fx) > Math.abs(P.fy), dx = horiz ? Math.sign(P.fx) : 0, dy = horiz ? 0 : Math.sign(P.fy);
    var t = tileAt(P.x + dx * (P.r + 6), P.y + dy * (P.r + 6)), b = blockAt(t.x, t.y);
    if (!b) { pushT = 0; return; }
    if (puzzle.plates.some(function (pl) { return pl.tx === b.tx && pl.ty === b.ty; })) { pushT = 0; return; }   // block på platta sitter fast
    pushT += dt; if (pushT < 0.16) return; pushT = 0;
    var nx = b.tx + dx, ny = b.ty + dy, steps = 1;
    if (blockStop(nx, ny)) {
      if (msgT <= 0) say('Blocket fastnar. Slå på spaken vid ingången så kommer blocken tillbaka.');
      return;
    }
    if (puzzle.ice) while (!blockStop(nx + dx, ny + dy)) { nx += dx; ny += dy; steps++; }   // isblock glider
    b.tx = nx; b.ty = ny; b.ox = -dx * TS * steps; b.oy = -dy * TS * steps; sfx('push');
    if (puzzle.plates.every(function (pl) { return !!blockAt(pl.tx, pl.ty); })) solvePuzzle();
    else if (puzzle.plates.some(function (pl) { return pl.tx === nx && pl.ty === ny; })) sfx('click');
  }
  function blockStop(nx, ny) {                                   // kan ett block inte gå hit?
    if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1 || solid(map[ny][nx]) || map[ny][nx] === EXIT || blockAt(nx, ny)) return true;
    return !!(puzzle.gate && puzzle.gate.tx === nx && puzzle.gate.ty === ny);
  }
  function puzzleHit(rc) {                                       // slag på runsten eller spak
    var pz = puzzle, targets = pz.kind === 'runes' ? pz.runes.map(function (r, i) { return { x: r.x, y: r.y, i: i }; }) : [{ x: pz.lever.x, y: pz.lever.y, i: -1 }];
    var best = null, bd = rc + 10;
    targets.forEach(function (q) {
      var dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy); if (d > bd) return;
      var dot = d > 0 ? (dx * P.fx + dy * P.fy) / d : 1; if (dot < 0.3 && d > 18) return;
      bd = d; best = q;
    });
    if (!best) return;
    if (pz.kind === 'runes') runeHit(best.i); else resetBlocks();
  }
  function runeHit(i) {
    var pz = puzzle; if (pz.show && pz.show.active) return;     // vänta tills ordningen har visats
    pz.started = true;
    if (pz.seq[pz.input.length] === i) {
      pz.input.push(i); pz.runes[i].lit = 0.45; if (window.LJUD) LJUD.note(i); sparks(pz.runes[i].x, pz.runes[i].y - 4, PAL.bolt, 6);
      if (pz.input.length === pz.seq.length) solvePuzzle();
    } else {
      pz.runes[i].bad = 0.6; pz.input = []; pz.perfect = false; sfx('deny'); say('Fel ordning! Titta igen.');
      pz.show = { active: true, i: -1, t: 1.0 };
      if (settings.diff === 'svar') {                            // på Svår kommer ett monster vid fel
        var d0 = C.monsters.slime, hp0 = (d0.hpBase + d0.hpPerLevel * growN(level)) * DF().mHp, sx = P.x + 50, sy = P.y;
        if (blockedAt(sx, sy, d0.radius)) { sx = P.x; sy = P.y - 40; }
        mons.push({ type: 'slime', x: sx, y: sy, r: d0.radius, hp: hp0, maxHp: hp0, dmg: (d0.dmgBase + d0.dmgPerLevel * level) * DF().mDmg, speed: d0.speed, cd: 1, kx: 0, ky: 0, hit: 0, pop: 0, ph: 0 });
        quota++; sparks(sx, sy, '#c9bfff', 12);
      }
    }
  }
  function resetBlocks() {
    var pz = puzzle; pz.blocks.forEach(function (b) { b.tx = b.sx; b.ty = b.sy; b.ox = 0; b.oy = 0; });
    pz.perfect = false; pz.lever.flip = 0.5; sfx('click'); say('Blocken är tillbaka.');
  }
  function solvePuzzle() {
    var pz = puzzle; pz.solved = true; map[pz.doorY][pz.doorX] = GRASS; mapDirty = true;
    var dx = (pz.doorX + 0.5) * TS, dy = (pz.doorY + 0.5) * TS;
    sparks(dx, dy, PAL.bolt, 24); addTrauma(0.35); sfx('powerup'); fx.push({ k: 'r', x: dx, y: dy, t: 0.6, life: 0.6 });
    say(pz.perfect ? 'Perfekt! Dörren till skattkammaren öppnas.' : 'Dörren till skattkammaren öppnas!');
  }
  function openChest() {
    var pz = puzzle, ch = pz.chest, wi = Math.floor((level - 1) / 5) % 5, tier = lapOf(level) > 0 ? 4 : Math.min(3, wi + 1), n = 4 + wi + (pz.perfect ? 2 : 0);
    ch.taken = true; P.chests.push(level); P.wood += C.treasure.chestWood; addMetal(tier, n); P.moon += C.treasure.moon; P.moonEver = true;
    sfxFile('kista', 'bossdown'); addTrauma(0.4); sparks(ch.x, ch.y, PAL.bolt, 30); fx.push({ k: 'r', x: ch.x, y: ch.y, t: 0.6, life: 0.6 });
    floatText(ch.x, ch.y - 30, '+' + n + ' ' + MET[tier].name, MET[tier].c2);
    floatText(ch.x - 34, ch.y - 12, '+' + C.treasure.chestWood + ' trä', '#d9a46a'); floatText(ch.x + 34, ch.y - 12, '+1 månsten', '#cfe6ff');
    say('Skatten! ' + n + ' ' + MET[tier].name + (pz.perfect ? ' (perfekt-bonus)' : '') + ', ' + C.treasure.chestWood + ' trä och en månsten.'); save();
  }

  function startLevel(n, back) {
    level = n; P.maxLevel = Math.max(P.maxLevel || 1, n); P.fish = null; goalLast = '';
    Object.keys(P.minedMap).forEach(function (k) { if (+k < P.maxLevel - 12) delete P.minedMap[k]; });   // gamla nivåer glöms
    buildLevel(n, 0);
    if (back) { P.x = (W - 3.5) * TS; P.y = (H - 2.5) * TS; P.portalLock = true; } else { P.x = 2.5 * TS; P.y = 3.5 * TS; P.portalLock = false; }
    P.inv = 1; camSnap = true; fx = []; texts = []; fade = 1; shots = []; arrows = []; P.slow = 0;
    state = 'play'; save(); sfx('level');
    if (n >= 2 && settings.guide) { settings.guide = false; applySettings(); }   // guiden behövs bara första gången
    var bossLvl = n % C.boss.every === 0 && P.bossDone !== n && n >= P.maxLevel, firstInWorld = (n - 1) % 5 === 0;
    say(bossLvl ? 'Nivå ' + n + ': ' + biome.boss + ' väntar!' : (firstInWorld ? 'Välkommen till ' + biome.name + (lapOf(n) ? ', varv ' + (lapOf(n) + 1) : '') + '! ' : '') + 'Nivå ' + n + ': besegra ' + quota + ' monster');
    if (n < P.maxLevel) say('Tillbaka på nivå ' + n + '. Malmen har vuxit tillbaka, och portalen framåt är öppen.');
    else if (n >= 2 && !P.backSeen && !bossLvl) { P.backSeen = true; say('Nivå ' + n + ': besegra ' + quota + ' monster. Den blå portalen vid starten tar dig tillbaka till förra nivån.'); save(); }
    if (pond && n >= P.maxLevel && !bossLvl && !P.rod) say('Nivå ' + n + ': det finns en damm här! Med ett fiskespö kan du fiska mat.');
    if (window.LJUD) { LJUD.setBiome(biome.i); if (LJUD.preload && (n % 5 === 4 || n % 5 === 0)) LJUD.preload('ny'); }   // v3.8: bosslåten laddas nivån före
    if (puzzle && !P.treasureSeen) { P.treasureSeen = true; say('En skattkammare finns på den här nivån! Leta efter en stängd dörr.'); save(); }
    if (n >= 3 && !P.runSeen && !bossLvl && n >= P.maxLevel) { P.runSeen = true; say('Tips: ' + (touchMode ? 'dra styrspaken ända ut' : 'håll in ' + KN('run')) + ' för att springa. Mätaren under gubben visar hur länge du orkar.'); save(); }
    if (n >= 6 && P.lamp === 0) { P.lamp = 1; say('Du hittade en lykta! Den lyser upp de mörka grottorna.'); powerUp(); save(); }
    bossIntro = bossLvl ? BOSS_INTRO_T : 0;
    if (!back) storyAtLevel(n, firstInWorld);                 // v3.8: berättelse när man kommer till en ny värld eller ett nytt varv
  }

  function newGame() { P = newPlayer(); settings.guide = true; applySettings(); if (window.LJUD) LJUD.duck(false); startLevel(1); P.seen.push('intro'); showStory(STORY_INTRO); }   // v3.8: introt
  function continueGame(s) {
    if (s.diff && C.difficulty[s.diff]) { settings.diff = s.diff; applySettings(); }   // svårigheten följer sparplatsen
    P = newPlayer(); P.hearts = s.hearts; P.str = s.str; P.ore = s.ore; P.meat = s.meat; P.sword = Math.min(s.sword, C.weapon.maxSwordLevel + 2);   /* v3.8: 16 = Månsvärd, v3.10: 17 = rött stjärnsvärd */ P.armor = s.armor || 0; if (s.armorV !== 2 && P.armor > 0) P.armor = [0, 3, 6, 10, 13, 16][Math.min(5, P.armor)]; /* äldre sparningar: samma skydd i nya skalan */ P.pick = s.pick || 0; P.lamp = s.lamp || 0; P.moon = s.moon || 0; P.moonEver = !!s.moonEver; P.bolts = s.bolts || 0; P.wood = s.wood || 0; P.stone = s.stone || 0; P.bossDone = s.bossDone || 0; P.chests = s.chests || oldChests(s.chestDone || 0); P.minedMap = s.minedMap || {}; if (!s.minedMap && s.mined && s.minedLevel) P.minedMap[s.minedLevel] = s.mined; P.maxLevel = s.maxLevel || s.level; P.flax = s.flax || 0; P.hide = s.hide || 0; P.rod = s.rod || 0; P.knife = s.knife || 0; P.quiver = s.quiverV === 3 ? (s.quiver || 0) : s.quiverV === 2 ? [0, 1, 3, 5][Math.min(3, s.quiver || 0)] : (s.quiver ? 5 : 0);   /* v3.7.2: fem steg (10/20/30 pilar = steg 1/3/5) */ P.spin = s.spin || 0; P.bash = s.bash || 0; P.parrow = s.parrow || 0; P.endure = s.endure || 0; P.runSeen = !!s.runSeen; P.tips = s.tips || {}; ['spin', 'bash', 'parrow'].forEach(function (k) { if (P[k] > 0 && !P.tips[k]) P.tips[k] = 2; });   /* v3.9: krafter man redan har behöver ingen provguide */ P.arrowHead = s.arrowHead || 0; P.backSeen = !!s.backSeen; P.flaxSeen = !!s.flaxSeen; P.hasPick = s.hasPick != null ? !!s.hasPick : true; P.shield = s.shield || 0; P.bow = s.bow || 0; P.arrows = s.arrows || 0; P.iron = s.iron || 0; P.gold = s.gold || 0; P.star = s.star || 0; P.red = s.red || 0; P.redSeen = !!s.redSeen; P.treasureSeen = !!s.treasureSeen; P.hp = maxHp();
    var bossesBeaten = Math.floor((P.maxLevel - 1) / 5) + (P.bossDone === P.maxLevel && P.maxLevel % 5 === 0 ? 1 : 0);   // v3.8: äldre sparningar får skärvor för bossarna de besegrat
    P.shards = s.shards != null ? s.shards : bossesBeaten; P.moonPower = s.moonPower || 0;
    P.seen = s.seen || ['intro'].concat([1, 2, 3, 4].filter(function (w) { return w * 5 + 1 <= P.maxLevel; }).map(function (w) { return 'w' + w; }), P.maxLevel >= 26 ? ['lap1'] : [], P.maxLevel >= 51 ? ['lap2'] : []);
    startLevel(s.level);
    if (P.shards >= C.moonPower.perLap && !P.moonPower && state === 'play') startMoonrise();   // skärvorna fogas ihop direkt (äldre sparning eller avbrutet)
  }

  // ---------- rörelse och kollision ----------
  function blockedAt(px, py, r) {
    var x0 = Math.floor((px - r) / TS), x1 = Math.floor((px + r) / TS), y0 = Math.floor((py - r) / TS), y1 = Math.floor((py + r) / TS);
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) return true;
      if (solid(map[y][x])) return true;
      if (puzzle && puzzle.blocks && blockAt(x, y)) return true;   // tunga block
    }
    return false;
  }
  function move(o, dx, dy) {
    if (!blockedAt(o.x + dx, o.y, o.r)) o.x += dx;
    if (!blockedAt(o.x, o.y + dy, o.r)) o.y += dy;
  }

  // ---------- handlingar ----------
  function tileAt(px, py) { return { x: Math.floor(px / TS), y: Math.floor(py / TS) }; }

  // v3.9: guidning för krafterna. P.tips[k]: 1 = nyss köpt, visa Prova-rutan; 2 = använd. earlyN räknar släpp före hel ring.
  var earlyN = { spin: 0, parrow: 0 }, tipAt = {}, cdHoldT = 0;
  function tipOnce(k, t) { if (time - (tipAt[k] == null ? -99 : tipAt[k]) < 25) return; tipAt[k] = time; say(t); }
  function tipUsed(k, t) { if (P.tips && P.tips[k] === 1) { P.tips[k] = 2; say(t); save(); } }
  function earlyRelease(k) {
    if (++earlyN[k] < 2) return; earlyN[k] = 0;
    tipOnce('early' + k, k === 'spin' ? 'Släppte för tidigt! Håll kvar tills den gula ringen är hel, då snurrar svärdet.' : 'Släppte för tidigt! Håll kvar tills den lila ringen är hel, då blir det en kraftpil.');
  }
  var chargeSnd = {};                                          // v3.8: uppladdningsljud per kraft (spin, bow)
  function chargeSoundStart(k, rate, secs) { if (chargeSnd[k]) return; var h0 = window.LJUD && LJUD.playFile ? LJUD.playFile('uppladdning', rate, secs) : null; if (h0 && h0.src) chargeSnd[k] = h0; }   // secs: slutar exakt när ringen är full
  function chargeSoundStop(k) { if (chargeSnd[k] && window.LJUD && LJUD.stopFile) LJUD.stopFile(chargeSnd[k], 0.08); chargeSnd[k] = null; }
  function chargeSpin(held, dt) {                              // v3.7: håll in Slå för att ladda snurrslaget, släpp för att snurra
    var S = C.powers.spin;
    if (P.spin && held && P.spinCd > 0 && !P.blocking && state === 'play') {   // v3.9: håller in medan snurren laddar om
      cdHoldT += dt; if (cdHoldT > 0.7) { cdHoldT = 0; tipOnce('cd', 'Snurrslaget laddar om. ' + (touchMode ? 'Den gula ringen runt Slå' : 'Den gula ringen nere till vänster') + ' visar när det är redo igen.'); }
    } else if (!held) cdHoldT = 0;
    if (!P.spin || P.blocking || P.spinCd > 0 || state !== 'play') { P.atkHold = 0; P.spinCharge = 0; chargeSoundStop('spin'); return false; }   // v3.7.3: under omladdningen räknas ingen laddning; håller man kvar börjar ringen om från noll
    if (held) {
      P.atkHold += dt;
      if (P.atkHold > S.hold) {
        chargeSoundStart('spin', 2.0, S.charge[P.spin] - (P.atkHold - S.hold));   // ringen växer: tonen stiger och slutar när ringen är hel
        var was = P.spinCharge; P.spinCharge = Math.min(1, (P.atkHold - S.hold) / S.charge[P.spin]);
        if (was < 1 && P.spinCharge >= 1) { fx.push({ k: 'r', x: P.x, y: P.y + 4, t: 0.35, life: 0.35 }); sfx('click'); }   // v3.7.3: redo
        return true;
      }
      return false;
    }
    var fire = P.spinCharge >= 1, early = !fire && P.atkHold > S.hold + 0.08; P.atkHold = 0; P.spinCharge = 0; chargeSoundStop('spin');
    if (fire) earlyN.spin = 0; else if (early) earlyRelease('spin');
    if (fire) doSpin();
    return false;
  }
  function spinAngleAt(st) {                                     // v3.7.3: uppladdning bakåt, sedan ett varv som börjar snabbt och bromsar in
    var S = C.powers.spin, el = S.time + S.windup - Math.max(0, st), back = 0.7;
    if (el < S.windup) return (P.spinA0 || 0) - back * (el / S.windup);
    var k = Math.min(1, (el - S.windup) / S.time), e = 1 - Math.pow(1 - k, 3);
    return (P.spinA0 || 0) - back + e * (Math.PI * 2 * S.turns + back);
  }
  function spinAngle() { return spinAngleAt(P.spinT); }
  function spinPhase() { var S = C.powers.spin, el = S.time + S.windup - Math.max(0, P.spinT); return el < S.windup ? -(el / S.windup) : Math.min(1, (el - S.windup) / S.time); }   // -1..0 uppladdning, 0..1 snurr
  function spinGeo() {                                          // v3.8: snurrens bana är samma ellips som träffen: spetsen på spin.radius
    var R0 = C.powers.spin.radius[Math.max(1, P.spin)];
    return { cx: P.x, cy: P.y - 5, K: C.powers.spin.flat, hand: 10, L: R0 - 10, R: R0 };
  }
  function doSpin() {                                          // v3.8: svärdet snurrar runt gubben; varje monster träffas när klingan passerar det (spinSweep)
    var S = C.powers.spin, L = P.spin;
    tipUsed('spin', 'Snyggt! Snurrslaget träffar alla runt dig. Ringen ' + (touchMode ? 'runt Slå' : 'nere till vänster') + ' fylls igen när det är redo.');
    P.spinCd = S.cooldown[L]; P.spinT = S.time + S.windup; P.spinA0 = Math.atan2(P.fy, P.fx); P.cd = C.player.attackCooldown; sfx('swing'); addTrauma(0.35);
    P.spinDmg = damage() * S.dmgMul[L]; P.spinHits = [];
    var G0 = spinGeo(), tr = Math.ceil((G0.R + 16) / TS), ptx = Math.floor(P.x / TS), pty = Math.floor(G0.cy / TS); P.spinTiles = [];   // rutor som klingan kan nå
    for (var ty = pty - tr; ty <= pty + tr; ty++) for (var tx = ptx - tr; tx <= ptx + tr; tx++) {
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) continue;
      var tt = map[ty][tx]; if (tt !== TREE && tt !== ORE && tt !== FLAX && !(tt === STONE && breakableStone(tx, ty))) continue;
      var tcx = (tx + 0.5) * TS, tcy = (ty + 0.5) * TS;
      if (Math.hypot(tcx - G0.cx, (tcy - G0.cy) / G0.K) <= G0.R + 10) P.spinTiles.push({ x: tx, y: ty, cx: tcx, cy: tcy });
    }
    for (var di = 0; di < 14; di++) { var da = di / 14 * 6.283; fx.push({ k: 'p', x: P.x + Math.cos(da) * 10, y: P.y + 10 + Math.sin(da) * 5, vx: Math.cos(da) * 120, vy: Math.sin(da) * 60 - 20, t: 0.45, life: 0.45, col: biome.i === 3 ? '#ffffff' : '#cdbf9a', s: 2.2 }); }   // damm
  }
  function spinSweep(done) {                                     // körs varje bildruta medan han snurrar; done = sista bildrutan
    var S = C.powers.spin, L = P.spin, rad = S.radius[L], back = 0.7, a0 = (P.spinA0 || 0) - back, G = spinGeo();
    var blade = done ? 99 : spinAngle() - a0;                      // hur långt klingan har gått sedan uppladdningen
    if (blade >= 0) mons.forEach(function (m) {
      if (m.hidden || m.hp <= 0 || P.spinHits.indexOf(m) >= 0) return;
      var dx = m.x - P.x, dy = m.y - P.y, d = Math.hypot(dx, dy);
      if (Math.hypot(m.x - G.cx, (m.y - G.cy) / G.K) > G.R + m.r) return;   // v3.8: samma ellips som svärdet ritas på
      var rel = Math.atan2((m.y - G.cy) / G.K, m.x - G.cx) - a0; rel = ((rel % 6.283) + 6.283) % 6.283;   // monstrets vinkel på snurrens ellips
      if (blade < rel) return;
      P.spinHits.push(m); var n = P.spinHits.length, boss = m.type === 'boss';
      m.hp -= P.spinDmg; m.hit = 0.14; m.pop = 0;
      var kb = C.monsters.knockback * S.push * (boss ? 0.25 : 1);
      if (d > 0) { m.kx = dx / d * kb; m.ky = dy / d * kb; }
      if (!boss) { m.stunT = S.stun[L]; m.cd = Math.max(m.cd, m.stunT); }
      sparks(m.x, m.y, swordLook(Math.max(1, P.sword)).edge, 9); sparks(m.x, m.y, PAL.bolt, 4);
      floatText(m.x, m.y - m.r - 8, fmt(P.spinDmg), '#ffffff');
      sfxFile('traff', 'hit', 1 + Math.min(6, n - 1) * 0.07);    // tonen stiger för varje monster
      freeze(n <= 3 ? 0.03 : 0.015); addTrauma(0.07);
    });
    function passed(x, y) { var r = Math.atan2((y - G.cy) / G.K, x - G.cx) - a0; r = ((r % 6.283) + 6.283) % 6.283; return blade >= r; }
    if (blade >= 0) {
      P.spinTiles = P.spinTiles.filter(function (q) { if (!passed(q.cx, q.cy)) return true; hitTile(q, true); return false; });   // träd, sten, lin, malm
      prey.forEach(function (p) { if (!p.dead && Math.hypot(p.x - G.cx, (p.y - G.cy) / G.K) <= G.R + p.r && passed(p.x, p.y)) catchPrey(p); });
    }
    if (done) {                                                  // avslutning: kraftigare ju fler han träffade
      var hits = P.spinHits.length;
      fx.push({ k: 'r', x: P.x, y: P.y, t: 0.45, life: 0.45 });
      if (hits >= 3) { addTrauma(Math.min(0.6, 0.15 + hits * 0.06)); freeze(0.06); fx.push({ k: 'r', x: P.x, y: P.y + 4, t: 0.6, life: 0.6 }); }
      P.spinHits = [];
    }
  }
  var shieldDownAt = null;                                       // v3.7.2: snabbt tryck på Sköld = knuff
  function shieldPress() { shieldDownAt = performance.now(); }
  function shieldRelease() {
    var quick = shieldDownAt != null && performance.now() - shieldDownAt <= C.powers.bash.tap; shieldDownAt = null;
    if (quick && state === 'play' && P.shield > 0 && P.bash > 0 && P.bashCd <= 0) shieldBash();
  }
  function shieldBash() {                                      // v3.7: alla monster runt gubben kastas bort och blir yra
    var B = C.powers.bash, L = P.bash, rad = B.radius[L], dmg = damage() * B.dmgMul;
    tipUsed('bash', 'Snyggt! Sköldknuffen kastar bort monstren och gör dem yra.');
    P.bashCd = B.cooldown[L]; P.blockFlash = 0.35; P.bashT = 0.3; sfx('block'); sfxFile('traff', 'hit', 0.85); addTrauma(0.6); freeze(0.08);
    for (var di = 0; di < 18; di++) { var da = di / 18 * 6.283; fx.push({ k: 'p', x: P.x + Math.cos(da) * 12, y: P.y + 9 + Math.sin(da) * 6, vx: Math.cos(da) * 190, vy: Math.sin(da) * 95 - 25, t: 0.5, life: 0.5, col: biome.i === 3 ? '#ffffff' : '#cdbf9a', s: 2.6 }); }   // damm
    sparks(P.x + P.fx * 14, P.y - 4 + P.fy * 10, '#bfe8ff', 14);
    mons.forEach(function (m) {
      if (m.hidden) return;
      var dx = m.x - P.x, dy = m.y - P.y, d = Math.hypot(dx, dy) || 1, boss = m.type === 'boss';
      if (d > rad + m.r) return;
      var kb = B.push * (boss ? 0.3 : 1); m.kx = dx / d * kb; m.ky = dy / d * kb;
      if (!boss) { m.stunT = B.stun[L]; m.cd = Math.max(m.cd, m.stunT); }
      m.hp -= dmg; m.hit = 0.12; m.pop = 0; floatText(m.x, m.y - m.r - 8, fmt(dmg), '#e6f5ff');
    });
    fx.push({ k: 'bash', x: P.x, y: P.y, t: 0.45, life: 0.45, R: rad * 1.25 });
    fx.push({ k: 'bash', x: P.x, y: P.y, t: 0.3, life: 0.3, R: rad * 0.7 });
  }
  function stagger(m, t) { if (!(m.stagT > t)) m.stagT = t; m.cd = Math.max(m.cd, t + 0.12); }   // v3.10: monstret vacklar bakåt och kan inte slå en stund
  function attack() {
    if (P.blocking && P.bash > 0 && P.bashCd <= 0 && state === 'play') { shieldBash(); return; }   // slag med skölden uppe = knuff
    if (P.cd > 0 && state === 'play' && !P.blocking) { P.atkBuf = 0.2; return; }   // v3.7.3: kommer ihåg trycket en kort stund
    if (P.cd > 0 || state !== 'play' || P.blocking) return;
    P.atkBuf = 0; P.cd = C.player.attackCooldown; P.swing = 0.18; sfx('swing'); P.fish = null;
    var rc = reach(), hitAny = false, dmg = damage();
    mons.forEach(function (m) {
      if (m.hidden) return;                                    // bossen under sanden går inte att träffa
      var dx = m.x - P.x, dy = m.y - P.y, d = Math.hypot(dx, dy);
      if (d > rc + m.r) return;
      var dot = d > 0 ? (dx * P.fx + dy * P.fy) / d : 1;
      if (dot < 0.2 && d > m.r + 14) return;      // bara framför spelaren (generös båge)
      m.hp -= dmg; m.hit = 0.12; m.pop = 0; hitAny = true;
      var boss = m.type === 'boss', heavy = m.type === 'brute' || m.elite, Mc = C.monsters, kb = boss ? Mc.knockback * 0.25 : Mc.hitPush * (heavy ? Mc.heavy : 1);   // v3.10: riktig knuff
      if (d > 0) { m.kx = dx / d * kb; m.ky = dy / d * kb; }
      if (!boss) stagger(m, Mc.stagger * (heavy ? Mc.heavy : 1));
      sparks(m.x, m.y, PAL.bolt, 6);
      floatText(m.x, m.y - m.r - 8, fmt(dmg), '#ffffff');
    });
    prey.forEach(function (p) {                                 // bytesdjur
      if (p.dead) return; var dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy);
      if (d > rc + p.r) return; var dot = d > 0 ? (dx * P.fx + dy * P.fy) / d : 1;
      if (dot < 0.2 && d > p.r + 14) return; catchPrey(p);
    });
    if (hitAny) { addTrauma(0.32); freeze(0.05); sfxFile('traff', 'hit', 1.05 + Math.random() * 0.12); }   // v3.8: punch i stället för blip
    if (puzzle && !puzzle.solved) puzzleHit(rc);
    // hugg träd och hacka malm framför
    hitTile(tileAt(P.x + P.fx * (P.r + 10), P.y + P.fy * (P.r + 10)), false);
  }

  function hitTile(t, quiet) {                                  // v3.8: ett slag på en ruta (träd, sten, lin, malm); quiet = inga meddelanden (snurren)
    if (t.x >= 0 && t.y >= 0 && t.x < W && t.y < H) {
      var tile = map[t.y][t.x], key = t.x + ',' + t.y, cx2 = (t.x + 0.5) * TS, cy2 = (t.y + 0.5) * TS;
      if (tile === FLAX) {                                     // lin: ett slag räcker
        map[t.y][t.x] = GRASS; mapDirty = true; P.flax += 1; markMined(t.x, t.y);
        sparks(cx2, cy2 - 4, '#7ab0ff', 6); sparks(cx2, cy2, '#5aa64e', 6); sfx('chop'); floatText(cx2, t.y * TS, '+1 lin', '#a8c8ff'); save();
      } else if (tile === TREE) {
        treeHp[key] = (treeHp[key] == null ? C.crafting.treeHits : treeHp[key]) - (1 + Math.floor(P.pick / 2));
        sparks(cx2, cy2 - 6, '#8a5a2b', 6); sparks(cx2, cy2 - 8, '#3f8a38', 4); addTrauma(0.08); sfx('chop');
        if (treeHp[key] <= 0) {
          map[t.y][t.x] = GRASS; delete treeHp[key]; mapDirty = true; P.wood += C.crafting.woodPerTree; markMined(t.x, t.y);
          sparks(cx2, cy2, '#5aa64e', 14); sfx('ore'); floatText(cx2, t.y * TS, '+' + C.crafting.woodPerTree + ' trä', '#d9a46a'); save();
        }
      } else if (tile === STONE && breakableStone(t.x, t.y)) {   // grå sten inne på kartan ger sten
        stoneHp[key] = (stoneHp[key] == null ? C.crafting.stoneHits : stoneHp[key]) - 1;
        sparks(cx2, cy2, '#b4b8c2', 6); addTrauma(0.08); sfx('mine');
        if (stoneHp[key] <= 0) {
          map[t.y][t.x] = isCave[t.y][t.x] ? CAVE : GRASS; delete stoneHp[key]; mapDirty = true; P.stone += 1; markMined(t.x, t.y);
          sparks(cx2, cy2, '#9a9ea6', 14); sfx('ore'); floatText(cx2, t.y * TS, '+1 sten', '#d8dbe0'); save();
        }
      } else if (tile === ORE) {
        var ot = oreT[key] || 0;
        if (!P.hasPick) {                                      // malm kräver en hacka, först en stenhacka
          sparks(cx2, cy2, '#cfd6e0', 5); if (!quiet) sfx('deny');
          if (!quiet && (msgT <= 0 || msg.indexOf('stenhacka') < 0)) say('Du behöver en stenhacka för att bryta ' + MET[ot].name + '. Smid den vid ugnen.');
        } else if (P.pick < ot) {                                     // för hård malm: visar vad man behöver
          sparks(cx2, cy2, '#cfd6e0', 5); if (!quiet) sfx('deny');
          if (!quiet && (msgT <= 0 || msg.indexOf('För hård') < 0)) say('För hård! Du behöver en ' + PICK_NAME[ot] + ' för ' + MET[ot].name + '.');
        } else {
          oreHp[key] -= C.mining.hitsPerOre / Math.max(1, C.mining.hitsPerOre - (P.pick - ot));
          sparks(cx2, cy2, MET[ot].c2, 7); addTrauma(0.1); sfx('mine');
          if (oreHp[key] <= 0.001) {
            map[t.y][t.x] = isCave[t.y][t.x] ? CAVE : GRASS; delete oreHp[key]; mapDirty = true; markMined(t.x, t.y);
            sparks(cx2, cy2, '#9a9ea6', 12);
            var yieldN = C.mining.oreYield + (P.pick - ot >= 2 && DF().bonusYield !== false ? 1 : 0);   /* v3.6: dubbel malm bara på Lätt */ addMetal(ot, yieldN); sfx('ore');
            floatText(cx2, t.y * TS, '+' + yieldN + ' ' + MET[ot].name, MET[ot].c2); save();
          }
        }
      }
    }
  }

  function waterNear() {                                         // närmaste vattenruta intill gubben
    var tx = Math.floor(P.x / TS), ty = Math.floor(P.y / TS), best = null, bd = TS * 1.5;   // även snett intill
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      if (!map[ty + dy] || map[ty + dy][tx + dx] !== WATER) continue;
      var cx = (tx + dx + 0.5) * TS, cy = (ty + dy + 0.5) * TS, d = Math.hypot(cx - P.x, cy - P.y);
      if (d < bd) { bd = d; best = { x: cx, y: cy }; }
    }
    return best;
  }
  function carcassNear() { for (var i = 0; i < prey.length; i++) if (prey[i].dead && dist(prey[i], P) < 30) return prey[i]; return null; }
  function eMode() {
    if (smeltPos && Math.hypot(smeltPos.x - P.x, smeltPos.y - P.y) < TS * 2) return 'forge';
    if (carcassNear()) return 'skin';
    if (P.fish || (P.rod && waterNear())) return 'fish';
    return 'eat';
  }
  function skinPrey(p) {
    if (!P.knife) { sfx('deny'); say('Du behöver en jaktkniv för att flå ' + PREY_NAME[p.kind] + 'n. Gör den i smedjan, under Verktyg.'); return; }
    prey.splice(prey.indexOf(p), 1);
    P.meat = Math.min(C.items.maxMeat, P.meat + C.prey.meat); var gotHide = Math.random() < C.prey.hideChance; if (gotHide) P.hide++;
    sparks(p.x, p.y, '#ffb38a', 10); sfx('chop'); floatText(p.x, p.y - 16, '+1 kött', '#ffb38a'); if (gotHide) floatText(p.x + 22, p.y - 4, '+1 skinn', '#d9a46a');
    say(gotHide ? 'Du fick kött och ett skinn!' : 'Du fick kött!'); save();
  }
  function fishE() {
    var F = C.fishing;
    if (!P.fish) {
      var w = waterNear(); if (!w) return;
      if (pond && pond.fish <= 0) { sfx('deny'); say('Fiskarna här har slutat nappa.'); return; }
      var dx = w.x - P.x, dy = w.y - P.y, l = Math.hypot(dx, dy) || 1; P.fx = dx / l; P.fy = dy / l;
      P.fish = { x: w.x, y: w.y, phase: 'wait', t: F.waitMin + Math.random() * (F.waitMax - F.waitMin) };
      sfx('click'); say('Vänta tills flötet dyker. Tryck då ' + (touchMode ? 'Fiska' : KN('use')) + '!'); return;
    }
    if (P.fish.phase === 'bite') {
      var fx2 = P.fish.x, fy2 = P.fish.y; P.fish = null; if (pond) pond.fish--;
      P.meat = Math.min(C.items.maxMeat, P.meat + 1); sfx('splash'); sparks(fx2, fy2, '#9fd8ff', 14);
      floatText(fx2, fy2 - 16, '+1 fisk', '#9fd8ff'); say('En fisk! Den räknas som mat.'); save();
    } else { P.fish = null; sfx('deny'); say('För tidigt! Fisken simmade iväg.'); }
  }
  function useE() {
    if (state !== 'play') return;
    var mode = eMode();
    if (mode === 'forge') { openForge(); return; }
    if (mode === 'skin') { skinPrey(carcassNear()); return; }
    if (mode === 'fish') { fishE(); return; }
    if (P.meat > 0 && P.hp < maxHp()) {
      P.meat--; P.hp = Math.min(maxHp(), P.hp + C.items.meatHeal); say('Mums! + hälsa'); sparks(P.x, P.y, '#ff7a7a', 8); sfxFile('ata', 'eat');
      floatText(P.x, P.y - 24, '+' + C.items.meatHeal, '#7dff8a'); save();
    } else if (waterNear() && !P.rod) say('Här kan man fiska! Gör ett fiskespö av trä och lin i smedjan.');
    else if (P.meat > 0) say('Full hälsa'); else say('Ingen mat. Stå vid smältstationen för att smida.');
  }

  // ---------- effekter ----------
  function sparks(x, y, col, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = 40 + Math.random() * 140, life = 0.35 + Math.random() * 0.3;
      fx.push({ k: 'p', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: life, life: life, col: col, s: 1.5 + Math.random() * 2.2 });
    }
  }
  function bolt(x1, y1, x2, y2, life) {
    fx.push({ k: 'b', x1: x1, y1: y1, x2: x2, y2: y2, t: 0.15 * life, seed: Math.random() * 1000 });
  }
  function drawBolt(x1, y1, x2, y2, seed, w) {
    var n = 6, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    g.beginPath(); g.moveTo(x1, y1);
    for (var i = 1; i < n; i++) {
      var f = i / n, off = (Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453 % 1) * 14 * (w > 1.5 ? 1.4 : 1);
      g.lineTo(x1 + dx * f + nx * off, y1 + dy * f + ny * off);
    }
    g.lineTo(x2, y2);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,225,77,0.35)'; g.lineWidth = w + 5; g.stroke();
    g.strokeStyle = '#fff6b0'; g.lineWidth = w; g.stroke();
    g.restore();
  }

  // ---------- uppdatering ----------
  function update(dt) {
    time += dt; if (msgT > 0) msgT -= dt;
    if (state !== 'play') return;
    P.cd -= dt; P.inv -= dt; P.swing -= dt; P.shootCd -= dt; P.shotT -= dt; P.blockFlash -= dt;
    P.spinCd -= dt; P.bashCd -= dt; P.pwrCd -= dt; var spinWas = P.spinT; P.spinT -= dt; if (spinWas > 0) spinSweep(P.spinT <= 0);   /* v3.8: träffen följer svärdet */ if (P.bowHold > 0) P.bowHold = P.pwrCd > 0 ? 0.001 : P.bowHold + dt;   // v3.7: krafter (v3.7.3: laddar inte under omladdningen)
    if (P.bashT > 0) P.bashT -= dt;
    if (P.spinT > 0 && Math.random() < dt * 40) {               // v3.7.2: gnistor från svärdsspetsen när han snurrar
      var sa2 = spinAngle(), G3 = spinGeo(); sparks(G3.cx + Math.cos(sa2) * G3.R, G3.cy + Math.sin(sa2) * G3.R * G3.K, swordLook(Math.max(1, P.sword)).edge, 1);
    }
    if (P.bowHold > 0 && P.pwrCd <= 0 && P.arrows > 0) {        // v3.7.2: kraftpilen laddas, ljus dras in mot bågen
      P.shotT = 0.35; var chg = Math.min(1, P.bowHold / C.powers.arrow.charge); if (P.bowHold > 0.15 && chg < 1) chargeSoundStart('bow', 1.8, C.powers.arrow.charge - P.bowHold);   // v3.8: inte vid korta tryck
      if (chg >= 1 && !P.bowFull) { P.bowFull = true; fx.push({ k: 'pwr', x: P.x, y: P.y + 4, t: 0.3, life: 0.3, R: 30 }); sfx('click'); }   // v3.7.3: redo
      if (chg < 1) P.bowFull = false;
      if (Math.random() < dt * (10 + 30 * chg)) { var ia = Math.random() * 6.283, ir = 34 + Math.random() * 14; fx.push({ k: 's', x: P.x + Math.cos(ia) * ir, y: P.y - 4 + Math.sin(ia) * ir, vx: -Math.cos(ia) * ir * 2.4, vy: -Math.sin(ia) * ir * 2.4, t: 0.4, life: 0.4, s: 1.6 + chg, col: chg >= 1 ? '#ffffff' : '#9fe0ff' }); }
    }
    P.blocking = P.shield > 0 && !!(held('shield') || touch.shieldId != null);   // v3.7.2: musknappar finns i keys   // håller skölden uppe
    P.calmT += dt;
    if (DF().regen && P.calmT > 3 && P.hp < maxHp() && !mons.some(function (m) { return !m.hidden && dist(m, P) < 170; })) {   /* Lätt: läker när det är lugnt */
      P.hp = Math.min(maxHp(), P.hp + DF().regen * C.player.hpPerHeart * dt);
      if (Math.random() < dt * 3) sparks(P.x + (Math.random() - 0.5) * 14, P.y - 10, PAL.heart, 1);
    }
    if (P.pu > 0) P.pu -= dt; if (P.slow > 0) P.slow -= dt; if (P.icy > 0) P.icy -= dt; if (bossIntro > 0) bossIntro -= dt;
    // gnistor runt gubben, fler ju starkare han är
    var pw = power();
    if (pw >= 1) {
      P.spk += dt * Math.min(1.2 + pw * 0.9, 12);
      while (P.spk >= 1) {
        P.spk -= 1;
        var sa = Math.random() * 6.283, sr = 8 + Math.random() * (10 + Math.min(pw, 12));
        fx.push({ k: 's', x: P.x + Math.cos(sa) * sr, y: P.y - 4 + Math.sin(sa) * sr * 0.8, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10,
          t: 0.7, life: 0.7, s: 1.6 + Math.random() * Math.min(1 + pw * 0.15, 2.4), col: pw >= 10 ? '#ffffff' : PAL.bolt });
      }
    }
    var ax = 0, ay = 0;
    if (held('left')) ax -= 1; if (held('right')) ax += 1;
    if (held('up')) ay -= 1; if (held('down')) ay += 1;
    if (touch.joyId !== null && Math.hypot(touch.jx, touch.jy) > 0.18) { ax = touch.jx; ay = touch.jy; }
    else if (padStick.x || padStick.y) { ax = padStick.x; ay = padStick.y; }   // v3.7.4: handkontrollens vänstra spak
    P.moving = !!(ax || ay);
    if (padAim) { var pal = Math.hypot(padAim.x, padAim.y); P.fx = padAim.x / pal; P.fy = padAim.y / pal; }   // v3.7.4: höger spak siktar
    var EN = C.powers.endure, maxSt = EN.stamina[P.endure || 0];      // v3.7.1: spring så länge orken räcker
    if (P.stamina == null || P.stamina > maxSt) P.stamina = Math.min(maxSt, P.stamina == null ? maxSt : P.stamina);
    if (P.tired && P.stamina >= maxSt * 0.35) P.tired = false;
    var runWant = P.moving && (held('run') || (touch.joyId !== null && Math.hypot(touch.jx, touch.jy) > 0.92));
    P.running = runWant && !P.tired && P.stamina > 0 && !P.blocking;
    if (P.running) { P.stamina -= dt; P.restT = 0; if (P.stamina <= 0) { P.stamina = 0; P.tired = true; if (!P.tips.tired) { P.tips.tired = 1; say('Orken tog slut! Gå en stund så fylls mätaren under gubben igen.' + (P.endure < C.powers.endure.stamina.length - 1 ? ' Kraften Uthållighet i smedjan ger mer ork.' : '')); } }   /* v3.9: tips första gången */ if (Math.random() < dt * 14) sparks(P.x - P.fx * 8, P.y + 11, biome.i === 3 ? '#ffffff' : '#cdbf9a', 1); }
    else { P.restT = (P.restT || 0) + dt; if (P.restT > EN.delay) P.stamina = Math.min(maxSt, P.stamina + EN.regen[P.endure || 0] * dt); }
    if (ax || ay) {
      var l = Math.hypot(ax, ay), sp = Math.min(1, l * 1.4); ax /= l; ay /= l; P.fx = ax; P.fy = ay;
      var slowK = (P.slow > 0 ? C.spider.slowFactor : 1) * (P.blocking ? C.shield.slow : 1) * (P.running ? EN.speedMul : 1);   // nät och sköld gör en långsam, spring snabbare
      var tvx = ax * C.player.speed * sp * slowK, tvy = ay * C.player.speed * sp * slowK;
      if (P.icy > 0) { var ik = Math.min(1, 1.6 * dt); P.vx += (tvx - P.vx) * ik; P.vy += (tvy - P.vy) * ik; } else { P.vx = tvx; P.vy = tvy; }   // halt på is
      move(P, P.vx * dt, P.vy * dt);
      P.walk += dt * 12 * sp * (P.running ? 1.5 : 1); if (level === 1) guideMoved += C.player.speed * sp * dt;
    } else if (mouse.has && mouse.down) {
      var mwp = toWorld(mouse.x, mouse.y), mdx = mwp.x - P.x, mdy = mwp.y - P.y, ml = Math.hypot(mdx, mdy) || 1; P.fx = mdx / ml; P.fy = mdy / ml;
    }
    if (!P.moving) {                                             // på is glider man vidare en stund
      if (P.icy > 0 && Math.abs(P.vx) + Math.abs(P.vy) > 5) { var fk = 1 - Math.min(1, 1.2 * dt); P.vx *= fk; P.vy *= fk; move(P, P.vx * dt, P.vy * dt); }
      else { P.vx = 0; P.vy = 0; }
    }
    if (window.LJUD) LJUD.setCave(isCave[clamp(Math.floor(P.y / TS), 0, H - 1)][clamp(Math.floor(P.x / TS), 0, W - 1)]);
    if (touch.atkId !== null && !P.moving) aimNearest();
    var atkHeld = !!(held('attack') || touch.atkId !== null);
    chargeSpin(atkHeld, dt);                                    // v3.7.3: ett tryck = ett slag, håller man in laddas snurrslaget
    if (P.atkBuf > 0) { P.atkBuf -= dt; if (P.cd <= 0) { P.atkBuf = 0; attack(); } }   // tryck strax före att förra slaget är klart kommer ihåg

    // monster
    var kDecay = Math.pow(0.85, dt * 60);
    assignAttackers();
    mons.forEach(function (m) {
      m.hit -= dt; m.cd -= dt; m.pop += dt;
      var d = dist(m, P) || 0.01, inCave = isCave[clamp(Math.floor(m.y / TS), 0, H - 1)][clamp(Math.floor(m.x / TS), 0, W - 1)];
      if (m.bounceCd > 0) m.bounceCd -= dt;
      if (P.blocking && P.shield > 0 && !m.hidden && (m.cd > 0 || P.inv > 0) && d < m.r + P.r + 8 && blockedFrom(m.x, m.y) && !(m.bounceCd > 0)) {   // v3.7.4: skölden är en vägg framåt för monster som just inte kan slå (de som kan slår och studsar som förut)
        shieldBounce(m); m.bounceCd = 0.4; P.blockFlash = 0.2; sfx('block'); sparks(P.x + P.fx * 12, P.y - 4 + P.fy * 12, '#ffffff', 6);
      }
      if (m.type === 'boss') { updateBoss(m, dt, d); return; }
      var range = inCave ? C.monsters.caveAggroRange : C.monsters.aggroRange;
      if (m.type === 'spider' && !(m.stunT > 0) && !(m.stagT > 0) && spiderAI(m, dt, d)) return;
      var vx = m.kx, vy = m.ky; m.kx *= kDecay; m.ky *= kDecay;   /* v3.10: lika långt oavsett bildfrekvens */
      if (m.stunT > 0) { m.stunT -= dt; move(m, vx * dt, vy * dt); return; }   // v3.6: yr efter sköldstuds, glider bakåt och anfaller inte
      if (m.stagT > 0) { m.stagT -= dt; move(m, vx * dt, vy * dt); return; }   // v3.10: vacklar efter ett vanligt slag
      if (!m.tok && d < range && d > m.r + P.r + 4) {             // v3.10: väntar på sin tur i en ring runt gubben
        var ringR = 92 + (m.ph % 1) * 34, sp = m.speed, rx = (P.x - m.x) / d, ry = (P.y - m.y) / d, side = m.ph > 3 ? 1 : -1;
        if (d > ringR + 10) { vx += rx * sp * 0.85; vy += ry * sp * 0.85; }
        else if (d < ringR - 10) { vx -= rx * sp * 0.5; vy -= ry * sp * 0.5; }
        vx += -ry * side * sp * 0.3; vy += rx * side * sp * 0.3;
        if (m.type === 'ghost') { m.x = clamp(m.x + vx * dt, TS * 1.5, WW - TS * 1.5); m.y = clamp(m.y + vy * dt, TS * 1.5, WH - TS * 1.5); } else move(m, vx * dt, vy * dt);
        if (d < m.r + P.r + 6 && m.cd <= 0 && P.inv <= 0) { m.cd = C.monsters.attackCooldown; hurtPlayer(m.dmg, m.x, m.y, m); }   // går man in i den slår den ändå
        return;
      }
      if (d < range && d > m.r + P.r + 4) {                        // v3.8: stannar vid gubbens kant, där det fortfarande når att slå
        var s = m.speed * (m.type === 'bat' ? 1 + 0.3 * Math.sin(time * 6 + m.ph) : 1);
        vx += (P.x - m.x) / d * s; vy += (P.y - m.y) / d * s;
      } else if (d >= range) {
        vx += Math.cos(time * 0.7 + m.ph) * 12; vy += Math.sin(time * 0.9 + m.ph) * 12;
      }
      if (m.type === 'ghost') {                              // spöken svävar genom väggar
        m.x = clamp(m.x + vx * dt, TS * 1.5, WW - TS * 1.5); m.y = clamp(m.y + vy * dt, TS * 1.5, WH - TS * 1.5);
      } else {
        var ox = m.x, oy = m.y; move(m, vx * dt, vy * dt);
        if (m.x === ox && m.y === oy && d < range && d > m.r + P.r + 5) {   // fastnat: försök glida runt hinder (inte när det står vid gubben, v3.8)
          move(m, (P.y - m.y) / d * m.speed * dt, -(P.x - m.x) / d * m.speed * dt);
        }
      }
      if (d < m.r + P.r + 6 && m.cd <= 0 && P.inv <= 0) { m.cd = C.monsters.attackCooldown;   /* v3.8: +3, de står en bit ifrån */ hurtPlayer(m.dmg, m.x, m.y, m); }
    });
    separateMonsters();
    if (P.fish) {                                               // fiske: vänta, napp, för sent
      if (P.moving || P.blocking) P.fish = null;
      else { P.fish.t -= dt;
        if (P.fish.t <= 0 && P.fish.phase === 'wait') { P.fish.phase = 'bite'; P.fish.t = C.fishing.biteWindow * (settings.diff === 'latt' ? 1.4 : 1); sfx('bite'); }
        else if (P.fish.t <= 0) { P.fish = null; say('Fisken slapp. Försök igen!'); } }
    }
    updatePrey(dt);
    if (!P.redSeen && lapOf(level) > 0 && state === 'play') {    // v3.10: grabbens idé, kvällsljuset gör stjärnmalmen röd
      P.redSeen = true; say(P.pick >= 4 ? 'Månens kvällsljus har gjort en del stjärnmalm röd!' : 'Månens kvällsljus har gjort en del stjärnmalm röd! Smid en stjärnhacka för att bryta den.'); save();
    }
    if (!P.flaxSeen && level <= 3) {                            // första gången: berätta vad de blå blommorna är
      var ftx = Math.floor(P.x / TS), fty = Math.floor(P.y / TS);
      for (var fy = -2; fy <= 2 && !P.flaxSeen; fy++) for (var fxx = -2; fxx <= 2; fxx++) if (map[fty + fy] && map[fty + fy][ftx + fxx] === FLAX) { P.flaxSeen = true; say('De blå blommorna är lin! Slå på dem för att plocka. Lin blir fiskelina och koger.'); break; }
    }
    // spindelnät i luften
    shots = shots.filter(function (sh) {
      sh.t -= dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      if (sh.t <= 0 || blockedAt(sh.x, sh.y, 2)) { sparks(sh.x, sh.y, '#e8e8f0', 4); return false; }
      if (Math.hypot(sh.x - P.x, sh.y - P.y) < P.r + 5) {
        if (!blockedFrom(sh.x - sh.vx, sh.y - sh.vy)) P.slow = C.spider.slowTime;   // skölden stoppar nätet
        sparks(sh.x, sh.y, '#ffffff', 8); sfx('webhit');
        floatText(P.x, P.y - 40, 'fast i nät!', '#e8e8f0'); hurtPlayer(C.spider.shotDamage, sh.x - sh.vx, sh.y - sh.vy);
        return false;
      }
      return true;
    });
    // pilar i luften
    arrows = arrows.filter(function (a) {
      if (a.trail) { a.trail.push({ x: a.x, y: a.y }); if (a.trail.length > 12) a.trail.shift(); }   // v3.7.2: kraftpilens ljussvans
      var stp = Math.hypot(a.vx, a.vy) * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.left -= stp;
      if (a.left <= 0 || blockedAt(a.x, a.y, 2)) { sparks(a.x, a.y, '#c9a06a', 4); return false; }
      for (var ai = 0; ai < mons.length; ai++) {
        var m = mons[ai]; if (m.hidden || m.hp <= 0) continue;
        if (Math.hypot(m.x - a.x, m.y - a.y) < m.r + (a.power ? 8 : 4)) {
          if (a.hits && a.hits.indexOf(m) >= 0) continue;        // kraftpilen träffar varje monster en gång
          var Mc = C.monsters, boss = m.type === 'boss', heavy = m.type === 'brute' || m.elite, l2 = Math.hypot(a.vx, a.vy) || 1, kb = boss ? Mc.knockback * 0.1 : Mc.hitPush * Mc.arrowPush * (heavy ? Mc.heavy : 1);   // v3.10: pilar knuffar lite
          m.hp -= a.dmg; m.hit = 0.12; m.pop = 0; m.kx = a.vx / l2 * kb; m.ky = a.vy / l2 * kb; if (!boss) stagger(m, Mc.stagger * 0.5);
          sparks(m.x, m.y, PAL.bolt, 5); floatText(m.x, m.y - m.r - 8, fmt(a.dmg), '#ffffff'); sfxFile('traff', 'hit', 1.2);
          if (a.power) { sparks(m.x, m.y, '#ecd2ff', 12); fx.push({ k: 'pwr', x: m.x, y: m.y, t: 0.25, life: 0.25, R: 26 }); freeze(0.04); addTrauma(0.2); }   // v3.7.2: ljusutbrott vid varje träff
          if (a.power && a.pierce > 1) { a.pierce--; a.hits.push(m); continue; }
          return false;
        }
      }
      for (var pi = 0; pi < prey.length; pi++) { var pp = prey[pi]; if (!pp.dead && Math.hypot(pp.x - a.x, pp.y - a.y) < pp.r + 4) { catchPrey(pp); return false; } }
      return true;
    });
    if (state !== 'play') return;                              // spelaren kan ha dött av nätet
    // luft: snö, sand, glöd eller eldflugor beroende på värld
    if (biome.air) { ambientT -= dt; while (ambientT <= 0) { ambientT += AIR_RATE[biome.air]; spawnAir(); } }
    // tips: låg hälsa och kött i fickan
    if (eatHintT > 0) eatHintT -= dt;
    if (P.meat > 0 && P.hp <= maxHp() * 0.5 && eatHintT <= 0 && msgT <= 0) {
      say(touchMode ? 'Lite hälsa! Tryck på köttet för att äta.' : 'Lite hälsa! Tryck ' + KN('use') + ' för att äta kött.'); eatHintT = 25;
    }
    // döda
    mons = mons.filter(function (m) {
      if (m.hp > 0) return true;
      kills++; sparks(m.x, m.y, monColor(m), 18); sparks(m.x, m.y, PAL.bolt, 6);
      if (m.type === 'boss') { bossDefeated(m); return false; }
      addTrauma(0.3); freeze(0.08); sfx('kill');
      dropLoot(m);
      if (m.type === 'ghost' && Math.random() < 0.05) items.push({ t: 'moon', x: m.x, y: m.y });   // sällsynt månsten
      return false;
    });
    // plocka upp
    items = items.filter(function (it) {
      if (Math.hypot(it.x - P.x, it.y - P.y) > 18) return true;
      if (it.t === 'meat') { if (P.meat >= C.items.maxMeat) return true; P.meat++; say('+ köttklubba'); sfxFile('plock', 'meat'); floatText(it.x, it.y - 14, '+1 kött', '#ffb38a'); }
      else if (it.t === 'moon') { P.moon++; say(P.moonEver ? 'Månsten! I smedjan kan du lära dig krafter med den.' : 'En bit av månen! Den surrar varmt i handen. Ta den till smedjan.'); P.moonEver = true; sfxFile('plock', 'heart'); floatText(it.x, it.y - 14, '+1 månsten', '#cfe6ff'); }
      else if (it.t === 'arrows') { if (P.arrows >= maxArrows()) return true; P.arrows = Math.min(maxArrows(), P.arrows + C.drops.arrowsN); sfxFile('plock', 'meat'); floatText(it.x, it.y - 14, '+' + C.drops.arrowsN + ' pilar', '#e1e4ea'); }
      else if (it.t === 'flax') { P.flax++; sfxFile('plock', 'meat'); floatText(it.x, it.y - 14, '+1 lin', '#a8c8ff'); }
      else if (it.t === 'ore') { var okk = it.k || 0; addMetal(okk, 1); sfxFile('plock', 'ore'); floatText(it.x, it.y - 14, '+1 ' + MET[okk].name, MET[okk].c2); }
      else if (it.t === 'heart') {
        if (P.hearts >= C.items.maxHearts) { P.hp = maxHp(); say('Full hälsa! Du har redan max antal hjärtan'); floatText(it.x, it.y - 14, 'full hälsa', PAL.heart); }
        else { P.hearts += C.items.heartMaxHpGain; P.hp += C.player.hpPerHeart * C.items.heartMaxHpGain; say('+ hjärta! Maxhälsan ökade'); floatText(it.x, it.y - 14, '+ hjärta', PAL.heart); }
        sfxFile('plock', 'heart');
      }
      else if (it.t === 'crystal') {
        P.str += C.items.crystalStrengthGain; P.bolts = Math.min(C.boltPower.max, P.bolts + 1);
        say('+ kristall! Blixtkraft ' + P.bolts + ' av ' + C.boltPower.max + (touchMode ? '. Tryck på Blixt.' : '. Tryck Q.'));
        floatText(it.x, it.y - 14, '+ blixt', PAL.bolt); powerUp();
      }
      sparks(it.x, it.y, '#ffffff', 12); save(); return false;
    });
    updatePuzzle(dt);
    // utgång framåt och portalen tillbaka
    var et = tileAt(P.x, P.y), etT = map[et.y] ? map[et.y][et.x] : -1;
    if (P.portalLock && etT !== EXIT && etT !== BACK) P.portalLock = false;
    if (etT === EXIT && !P.portalLock) {
      if (exitOpen()) {
        if (kills >= quota) P.hp = Math.min(maxHp(), P.hp + maxHp() * C.player.levelClearHeal);
        if (level + 1 < P.maxLevel) delete P.minedMap[level + 1];   // tidigare nivå: allt har vuxit tillbaka
        startLevel(level + 1); return;
      } else if (msgT <= 0) say('Portalen är låst: ' + (quota - kills) + ' monster kvar');
    } else if (etT === BACK && !P.portalLock && level >= 2) { delete P.minedMap[level - 1]; startLevel(level - 1, true); return; }
    // effekter
    fx = fx.filter(function (f) {
      f.t -= dt;
      if (f.k === 'p') { var drag = Math.max(0, 1 - 3.5 * dt); f.vx *= drag; f.vy = f.vy * drag + 220 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
      else if (f.k === 's') { f.x += f.vx * dt; f.y += f.vy * dt; }
      else if (f.k === 'a') {
        f.x += (f.vx + (f.wob ? Math.sin(time * 2 + f.life * 7 + f.s * 3) * 12 : 0)) * dt; f.y += f.vy * dt;
        if (f.x < -10 || f.x > WW + 10 || f.y < -10 || f.y > WH + 10) f.t = 0;
      } else if (f.k === 'w') {                              // chockvåg från bossen
        var wr = f.R * (1 - f.t / f.life);
        var pd = Math.hypot(P.x - f.x, P.y - f.y);           // träffar alla som vågen har passerat, inom ringen
        if (!f.hitDone && pd < wr + 16 && pd <= f.R + 10) { f.hitDone = true; hurtPlayer(f.dmg, f.x, f.y); }
      }
      else if (f.k === 'rock') { if (f.t <= 0) { sparks(f.x, f.y, '#9a9ea6', 10); addTrauma(0.15); sfx('hit'); if (Math.hypot(P.x - f.x, P.y - f.y) < 24) hurtPlayer(f.dmg); } }
      else if (f.k === 'ice') { if (Math.hypot(P.x - f.x, P.y - f.y) < f.R) P.icy = 0.3; }
      else if (f.k === 'fire') { if (Math.hypot(P.x - f.x, P.y - f.y) < 13) hurtPlayer(f.dmg); }
      return f.t > 0;
    });
  }

  // saker som går i verklig tid, även under hit-stop
  function realUpdate(dt) {
    trauma = Math.max(0, trauma - 1.3 * dt); shakeT += dt * 30; if (P) updateCamera(dt);
    if (fade > 0) fade = Math.max(0, fade - dt * 2.2);
    if (confirmNew > 0) confirmNew = Math.max(0, confirmNew - dt);
    if (stormT > 0) stormT = Math.max(0, stormT - dt);
    if (guideShowT > 0) guideShowT -= dt;
    updateMusic();
    if (state !== 'play') { chargeSoundStop('spin'); chargeSoundStop('bow'); }   // v3.8: paus, smedja, död: tyst
    if (state === 'story') storyT += dt;                         // v3.8
    if (state === 'moonrise') { var mr0 = moonT; moonT += dt; if (mr0 < 1.6 && moonT >= 1.6) { if (!moonSnd) sfx('level'); addTrauma(0.4); } }
    if (moonDelay > 0 && state === 'play') { moonDelay -= dt; if (moonDelay <= 0) startMoonrise(); }
    texts = texts.filter(function (t) { t.t += dt; t.y -= 32 * dt; t.x += t.vx * dt; return t.t < t.life; });
  }

  // på pekskärm finns ingen mus att sikta med: vänd dig mot närmaste monster inom räckhåll
  function aimNearest() {
    var best = null, bd = reach() * 1.8;
    mons.forEach(function (m) { if (m.hidden) return; var d = dist(m, P); if (d < bd) { bd = d; best = m; } });
    if (best && bd > 0) { P.fx = (best.x - P.x) / bd; P.fy = (best.y - P.y) / bd; }
  }

  // ---------- v2.2: skada, boss, spindel, luft ----------
  function monColor(m) { return m.type === 'boss' ? biome.bossColor : monBase(m); }
  function shieldBounce(m) {                                  // v3.6: den som slår på skölden kastas bakåt och blir yr
    var dx = m.x - P.x, dy = m.y - P.y, l = Math.hypot(dx, dy) || 1, boss = m.type === 'boss', kb = C.shield.bounce * (boss ? 0.3 : 1);
    m.kx = dx / l * kb; m.ky = dy / l * kb;
    if (!boss) { m.stunT = C.shield.stun[P.shield]; m.cd = Math.max(m.cd, m.stunT); }
  }
  function blockedFrom(sx, sy) {                              // kommer skadan framifrån medan skölden är uppe?
    if (!P.blocking || !P.shield || sx == null) return false;
    var dx = sx - P.x, dy = sy - P.y, l = Math.hypot(dx, dy) || 1;
    return (dx * P.fx + dy * P.fy) / l > C.shield.arc;            // v3.6: skyddar en bred båge, inte bara rakt fram
  }
  function hurtPlayer(dmg, sx, sy, src) {                     // rustningen minskar all skada, skölden det som kommer framifrån
    if (P.inv > 0 || P.spinT > 0 || state !== 'play') return false;   // v3.8: inget skadar gubben medan han snurrar
    if (blockedFrom(sx, sy)) {
      if (src) shieldBounce(src);                              // v3.6: monstret studsar tillbaka och blir yrt
      dmg *= 1 - C.shield.block[P.shield]; sfx('block'); P.blockFlash = 0.25;
      sparks(P.x + P.fx * 12, P.y - 4 + P.fy * 12, '#ffffff', 10); floatText(P.x, P.y - 40, 'parerad!', '#e6f5ff');
    } else if (P.blocking && P.shield > 0 && sx != null) {     // v3.7.4: halvt skydd från sidan och bakifrån, ingen studs
      dmg *= 1 - C.shield.block[P.shield] * C.shield.backBlock; sfx('block');
    }
    var d = dmg * (1 - C.upgrades.armor.reducePerLevel * P.armor);
    P.hp -= d; P.inv = C.player.invulnAfterHit * (DF().invMul || 1); P.calmT = 0;
    addTrauma(0.5); sparks(P.x, P.y, '#ff4d4d', 10); sfx('hurt');
    floatText(P.x, P.y - 26, '-' + fmt(d), '#ff6b6b');
    if (P.hp <= 0) die();
    return true;
  }
  function updateBoss(m, dt, d) {
    var B = C.boss, Df = DF(), sp = m.speed * (m.phase2 ? 1.35 : 1);
    if (bossIntro > 0) return;                                    // väntar medan namnet visas
    m.aiT -= dt;
    var kx = m.kx, ky = m.ky; m.kx *= 0.8; m.ky *= 0.8;
    if (m.kind === 'demon' && (m.ai === 'walk' || m.ai === 'charge')) {   // Lavaherren lämnar eld efter sig
      m.fireT = (m.fireT || 0) - dt;
      if (m.fireT <= 0) { m.fireT = m.ai === 'charge' ? 0.08 : 0.35; fx.push({ k: 'fire', x: m.x, y: m.y + m.r * 0.6, t: 3, life: 3, dmg: m.dmg * 0.3 }); }
    }
    if (m.ai === 'walk') {
      var wx = ((P.x - m.x) / d * sp + kx) * dt, wy = ((P.y - m.y) / d * sp + ky) * dt, wx0 = m.x, wy0 = m.y;
      bossSmash(m, wx, wy); move(m, wx, wy);                      // v3.10.1: bossen krossar träd, sten och malm i vägen
      if (m.x === wx0 && m.y === wy0 && d > m.r + P.r + 6) move(m, -(P.y - m.y) / d * sp * dt, (P.x - m.x) / d * sp * dt);   // mot kanten eller vatten: glid åt sidan
      if (m.aiT <= 0 && d < 400) {                                // välj anfall, alltid med varning först
        var opts = ['windCharge', 'windSlam'];
        if (m.phase2) opts.push('windRain');
        if (m.kind === 'scorpion') opts.push('burrow');
        var pick = (d > 220 && m.kind !== 'scorpion') ? 'windCharge' : opts[Math.floor(Math.random() * opts.length)];
        m.ai = pick; m.aiT = { windCharge: 0.75, windSlam: 0.85, windRain: 0.7, burrow: 0.5 }[pick] * Df.wind;
        m.dirx = (P.x - m.x) / d; m.diry = (P.y - m.y) / d;
        m.chain = m.kind === 'ape' ? (m.phase2 ? 3 : 2) : 0;       // Djungeljätten rusar flera gånger
      }
    } else if (m.ai === 'windCharge') {
      m.dirx = (P.x - m.x) / d; m.diry = (P.y - m.y) / d;
      if (m.aiT <= 0) { m.ai = 'charge'; m.aiT = 0.65; sfx('charge'); }
    } else if (m.ai === 'charge') {
      var cs = B.chargeSpeed * (m.phase2 ? 1.15 : 1), ox = m.x, oy = m.y;
      var smashed = bossSmash(m, m.dirx * cs * dt, m.diry * cs * dt); move(m, m.dirx * cs * dt, m.diry * cs * dt);   // v3.10.1: krossar trädet, men rusningen tar slut
      if (Math.random() < 0.5) sparks(m.x, m.y + m.r * 0.8, shade(biome.ground[0], -0.3), 1);
      var stuck = m.x === ox && m.y === oy;
      if (smashed && !stuck) { m.ai = 'stun'; m.aiT = C.boss.smashStun; m.chain = 0; addTrauma(0.3); }   // träd är skydd igen (Djungeljätten blev för svår när den rusade igenom)
      else if (stuck || m.aiT <= 0) {
        if (!stuck && m.chain > 1) { m.chain--; m.ai = 'windCharge'; m.aiT = B.chainWind * Df.wind; }   // v3.10.2: hinner se nästa rusning (var 0,35)
        else { m.ai = 'stun'; m.aiT = stuck ? 1.4 : 0.5; if (stuck) { addTrauma(0.4); sfx('slam'); } }
      }
    } else if (m.ai === 'windSlam') {
      if (m.aiT <= 0) {
        m.ai = 'stun'; m.aiT = 0.7; addTrauma(0.6); sfx('slam');
        fx.push({ k: 'w', x: m.x, y: m.y + 6, t: 0.5, life: 0.5, R: B.slamRadius, hitDone: false, dmg: m.dmg * 0.8 });
        if (m.kind === 'yeti') fx.push({ k: 'ice', x: m.x, y: m.y + 6, t: 5, life: 5, R: B.slamRadius * 0.9 });   // Isjätten fryser marken
      }
    } else if (m.ai === 'windRain') {                             // stenregn: skuggor visar var stenarna landar
      if (m.aiT <= 0) {
        m.ai = 'stun'; m.aiT = 0.9; sfx('summon');
        var nRocks = 5 + (Df.minions - 3);
        for (var ri = 0; ri < nRocks; ri++) {
          var rx = ri === 0 ? P.x : clamp(P.x + (Math.random() - 0.5) * 220, TS * 1.5, WW - TS * 1.5);
          var ry = ri === 0 ? P.y : clamp(P.y + (Math.random() - 0.5) * 160, TS * 1.5, WH - TS * 1.5);
          fx.push({ k: 'rock', x: rx, y: ry, t: 1 + ri * 0.12, life: 1 + ri * 0.12, dmg: m.dmg * 0.6 });
        }
      }
    } else if (m.ai === 'burrow') {                               // Sandkungen gräver ned sig
      if (m.aiT <= 0) { m.ai = 'under'; m.aiT = 1.6; m.hidden = 1; sfx('charge'); }
    } else if (m.ai === 'under') {
      move(m, (P.x - m.x) / d * sp * 2.2 * dt, (P.y - m.y) / d * sp * 2.2 * dt);
      if (Math.random() < 0.6) sparks(m.x, m.y + 6, '#d9b56a', 1);
      if (m.aiT <= 0) { m.ai = 'emerge'; m.aiT = 0.7 * Df.wind; m.ex = P.x; m.ey = P.y; }
    } else if (m.ai === 'emerge') {                               // dyker upp där spelaren stod
      if (m.aiT <= 0) {
        if (!blockedAt(m.ex, m.ey, m.r)) { m.x = m.ex; m.y = m.ey; }
        m.hidden = 0; m.ai = 'stun'; m.aiT = 1; addTrauma(0.6); sfx('slam'); sparks(m.x, m.y, '#e2c07a', 24);
        if (Math.hypot(P.x - m.x, P.y - m.y) < 46) hurtPlayer(m.dmg * 1.2, m.x, m.y);
      }
    } else if (m.aiT <= 0) { m.ai = 'walk'; m.aiT = (Df.gap[0] + Math.random() * (Df.gap[1] - Df.gap[0])) * (m.phase2 ? 0.7 : 1); }
    if (!m.hidden && d < m.r + P.r + 3 && m.cd <= 0) {
      var wasCharge = m.ai === 'charge';
      if (hurtPlayer(wasCharge ? m.dmg * B.chargeHit : m.dmg, m.x, m.y, m)) {
        m.cd = 0.8;
        if (wasCharge) { m.ai = 'stun'; m.aiT = B.hitRest; m.chain = 0; }   // v3.10.2: en rusning som träffar tar slut, inga dubbelträffar
      }
    }
    if (!m.phase2 && m.hp < m.maxHp / 2) {                        // andra fasen: snabbare, stenregn och hjälpare
      m.phase2 = true; say(biome.boss + ' blir rasande och kallar på hjälp!'); sfx('summon'); addTrauma(0.5);
      for (var i = 0; i < Df.minions + lapOf(level); i++) {
        var k = i % 2 ? 'bat' : 'slime', md = C.monsters[k], a = i * 2.1 + 0.5;
        var x = m.x + Math.cos(a) * 44, y = m.y + Math.sin(a) * 44;
        if (blockedAt(x, y, md.radius)) { x = m.x; y = m.y; }
        var hp = (md.hpBase + md.hpPerLevel * growN(level) * 0.6) * Df.mHp;
        mons.push({ type: k, x: x, y: y, r: md.radius, hp: hp, maxHp: hp, dmg: (md.dmgBase + md.dmgPerLevel * growN(level) * 0.6) * Df.mDmg,
          speed: Math.min(md.maxSpeed, md.speed + md.speedPerLevel * level), cd: 0.5, kx: 0, ky: 0, hit: 0, pop: 0, ph: Math.random() * 6 });
        quota++; sparks(x, y, '#c9bfff', 12);
      }
    }
  }
  function bossSmash(m, dx, dy) {                               // v3.10.1: bossen fastnade vid träd (Sandkungen gräver sig förbi, därför var den svårast)
    var l = Math.hypot(dx, dy); if (l < 1e-6 || m.hidden) return;
    var nx = m.x + dx / l * (l + 4), ny = m.y + dy / l * (l + 4), Rr = m.r, hit = 0;
    for (var ty = Math.floor((ny - Rr) / TS); ty <= Math.floor((ny + Rr) / TS); ty++) for (var tx = Math.floor((nx - Rr) / TS); tx <= Math.floor((nx + Rr) / TS); tx++) {
      if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) continue;
      var t = map[ty][tx]; if (!(t === TREE || t === ORE || (t === STONE && breakableStone(tx, ty)))) continue;   /* kantstenar, vatten och skattkammarens väggar håller */
      var qx = clamp(nx, tx * TS, tx * TS + TS), qy = clamp(ny, ty * TS, ty * TS + TS); if (Math.hypot(nx - qx, ny - qy) >= Rr) continue;
      var key = tx + ',' + ty, cx = (tx + 0.5) * TS, cy = (ty + 0.5) * TS;
      if (t === ORE) { var ok2 = oreT[key] || 0; items.push({ t: 'ore', x: cx, y: cy, k: ok2 }); delete oreHp[key]; sparks(cx, cy, MET[ok2].c2, 10); }   /* malmen ramlar ut */
      else if (t === TREE) { delete treeHp[key]; sparks(cx, cy - 6, '#8a5a2b', 10); sparks(cx, cy - 8, '#3f8a38', 12); }
      else { delete stoneHp[key]; sparks(cx, cy, '#9a9ea6', 14); }
      map[ty][tx] = isCave[ty][tx] ? CAVE : GRASS; markMined(tx, ty); mapDirty = true; hit++;
    }
    if (hit) { addTrauma(0.25); sfx('slam'); }
    return hit;
  }
  function assignAttackers() {                                  // v3.10: högst DF().attackers monster anfaller samtidigt, de andra väntar i en ring
    var N = DF().attackers || 6, L = [];
    mons.forEach(function (m) {
      m.tok = true; if (m.type === 'boss' || m.type === 'spider' || m.hidden) return;
      var d = dist(m, P), inCave = isCave[clamp(Math.floor(m.y / TS), 0, H - 1)][clamp(Math.floor(m.x / TS), 0, W - 1)];
      if (d < (inCave ? C.monsters.caveAggroRange : C.monsters.aggroRange)) L.push({ m: m, k: d - (m.hadTok ? 30 : 0) });
    });
    if (L.length <= N) { L.forEach(function (o) { o.m.hadTok = true; }); return; }
    L.sort(function (a, b) { return a.k - b.k; });
    L.forEach(function (o, i) { o.m.tok = i < N; o.m.hadTok = o.m.tok; });
  }
  function separateMonsters() {                                 // v3.8: monstren går inte in i gubben eller i varandra, så att man ser dem
    function nudge(m, dx, dy) { if (m.type === 'ghost') { m.x += dx; m.y += dy; } else move(m, dx, dy); }
    for (var i = 0; i < mons.length; i++) {
      var a = mons[i]; if (a.hidden) continue;
      if (a.type !== 'boss') {
        var dx = a.x - P.x, dy = a.y - P.y, d = Math.hypot(dx, dy), min = a.r + P.r + 3;   // lite luft så att gubben syns
        if (d < min) {
          if (d < 0.01) { dx = -P.fx || 1; dy = -P.fy; d = Math.hypot(dx, dy) || 1; }
          nudge(a, dx / d * (min - d), dy / d * (min - d));
          var d2 = Math.hypot(a.x - P.x, a.y - P.y);
          if (d2 < min - 2) move(P, -dx / d * (min - d2) * 0.5, -dy / d * (min - d2) * 0.5);   // monstret står mot en vägg: gubben glider undan lite
        }
      }
      for (var j = i + 1; j < mons.length; j++) {
        var b = mons[j]; if (b.hidden) continue;
        var ex = b.x - a.x, ey = b.y - a.y, e = Math.hypot(ex, ey), mn = (a.r + b.r) * 0.85;
        if (e >= mn) continue;
        if (e < 0.01) { ex = Math.cos(i + j); ey = Math.sin(i + j); e = 1; }
        var push = (mn - e) * 0.5, ux = ex / e, uy = ey / e;
        if (a.type === 'boss') nudge(b, ux * push * 2, uy * push * 2);
        else if (b.type === 'boss') nudge(a, -ux * push * 2, -uy * push * 2);
        else { nudge(a, -ux * push, -uy * push); nudge(b, ux * push, uy * push); }
      }
    }
  }
  function bossDefeated(m) {
    P.bossDone = level; save();                                   // bossen kommer inte tillbaka vid omladdning
    addTrauma(1); freeze(0.15); sfxFile('boss', 'bossdown');
    sparks(m.x, m.y, PAL.bolt, 30); fx.push({ k: 'r', x: m.x, y: m.y, t: 0.6, life: 0.6 });
    P.shards++; var lapN = Math.min(C.moonPower.perLap, P.shards - (P.shards > C.moonPower.perLap ? C.moonPower.perLap : 0));   // v3.8: månskärva
    fx.push({ k: 'shard', x: m.x, y: m.y - 10, t: 1.6, life: 1.6 }); floatText(m.x, m.y - 30, '+1 månskärva', '#e9f0ff');
    say(P.shards === 2 * C.moonPower.perLap ? 'Tio skärvor. Månen är nästan hel, men något väntar längre fram.' : 'Väktaren föll! Du fick en månskärva (' + lapN + ' av ' + C.moonPower.perLap + ').');
    if (P.shards >= C.moonPower.perLap && !P.moonPower) moonDelay = C.moonPower.delay;   // fem skärvor: Månkraften strax
    function drop(t, x, y) { if (blockedAt(x, y, 4)) { x = m.x; y = m.y; } items.push({ t: t, x: x, y: y }); }
    for (var i = 0; i < C.boss.rewardOre; i++) { var a = i / C.boss.rewardOre * 6.283; drop('ore', m.x + Math.cos(a) * 26, m.y + Math.sin(a) * 26); items[items.length - 1].k = lapOf(level) > 0 ? 3 + (i % 2) : Math.min(3, Math.floor((level - 1) / 5) % 5 + (i % 2)); }   // v3.10: kvällens bossar ger stjärnmalm och röd stjärnmalm
    drop('heart', m.x - 10, m.y); drop('crystal', m.x + 10, m.y); drop('moon', m.x, m.y + 14);
  }
  function spiderAI(m, dt, d) {                               // håller avstånd och skjuter nät
    var S = C.spider; if (d > S.range) return false;
    m.shot = (m.shot == null ? 1 : m.shot) - dt;
    var want = d < 110 ? -1 : d > 170 ? 1 : 0, side = Math.sin(time * 1.3 + m.ph) > 0 ? 1 : -1;
    var ux = (P.x - m.x) / d, uy = (P.y - m.y) / d;
    var vx = (ux * want - uy * side * 0.6) * m.speed + m.kx, vy = (uy * want + ux * side * 0.6) * m.speed + m.ky;
    m.kx *= 0.85; m.ky *= 0.85; move(m, vx * dt, vy * dt);
    if (m.shot <= 0) {
      m.shot = S.shotCooldown * (0.8 + Math.random() * 0.4);
      shots.push({ x: m.x, y: m.y, vx: ux * S.shotSpeed, vy: uy * S.shotSpeed, t: 2 }); sfx('web');
    }
    if (d < m.r + P.r + 3 && m.cd <= 0 && P.inv <= 0) { m.cd = C.monsters.attackCooldown; hurtPlayer(m.dmg, m.x, m.y, m); }
    return true;
  }
  function spawnAir() {
    var a = biome.air, f;
    if (a === 'snow') f = { x: Math.random() * WW, y: -4, vx: (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 25, t: 14, s: 1.2 + Math.random() * 1.6, col: 'rgba(255,255,255,0.9)', wob: 1 };
    else if (a === 'sand') f = { x: -4, y: Math.random() * WH, vx: 70 + Math.random() * 40, vy: (Math.random() - 0.5) * 10, t: 14, s: 1 + Math.random(), col: 'rgba(235,205,150,0.75)' };
    else if (a === 'embers') f = { x: Math.random() * WW, y: WH + 4, vx: (Math.random() - 0.5) * 16, vy: -30 - Math.random() * 30, t: 12, s: 1 + Math.random() * 1.5, col: 'rgba(255,140,40,0.9)', glow: 1, wob: 1 };
    else f = { x: Math.random() * WW, y: 40 + Math.random() * (WH - 60), vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 14, t: 6, s: 1.6, col: 'rgba(210,255,120,0.95)', glow: 1, blink: 1, wob: 1 };
    f.k = 'a'; f.life = f.t; fx.push(f);
  }

  function castStorm() {                                     // blixtkraft: en laddning slår ned blixtar på alla monster
    if (state !== 'play') return;
    if (P.bolts <= 0) { say('Ingen blixtkraft. Hitta kristaller!'); sfx('deny'); return; }
    P.bolts--; save();
    var BP = C.boltPower, dmg = BP.damageBase + BP.damagePerLevel * level, hits = 0;
    mons.forEach(function (m) {
      if (m.hidden) return;
      m.hp -= dmg; m.hit = 0.2; m.pop = 0; hits++;
      bolt(m.x + (Math.random() - 0.5) * 40, -10, m.x, m.y, 3);
      sparks(m.x, m.y, PAL.bolt, 10); floatText(m.x, m.y - m.r - 10, fmt(dmg), PAL.bolt);
    });
    stormT = 0.5; addTrauma(0.8); freeze(0.1); sfx('storm'); P.pu = 0.6;
    say(hits ? 'Blixtstorm! ' + hits + ' träffar' : 'Blixtstorm!');
  }

  function pressBow() {                                       // v3.7: med kraftpil laddar man genom att hålla in
    if (P.parrow > 0 && P.bow > 0 && state === 'play' && P.arrows > 0) { if (!(P.bowHold > 0)) P.bowHold = 0.001; }
    else shoot();
  }
  function releaseBow() {
    if (!(P.bowHold > 0)) return;
    var full = P.bowHold >= C.powers.arrow.charge && P.pwrCd <= 0, early = !full && P.pwrCd <= 0 && P.bowHold > 0.25 && P.arrows > 0; P.bowHold = 0; chargeSoundStop('bow'); shoot(full);
    if (full) earlyN.parrow = 0; else if (early) earlyRelease('parrow');   // v3.9
  }
  function shoot(power) {                                     // pilbåge: först det närmaste framför gubben, annars närmaste monster runt om
    if (state !== 'play' || P.blocking) return;
    if (!P.bow) { say('Du har ingen pilbåge. Gör en i smedjan.'); sfx('deny'); return; }
    if (P.arrows <= 0) { say('Slut på pilar. Gör fler i smedjan av trä och sten.'); sfx('deny'); return; }
    if (P.shootCd > 0) return;
    var B = C.bow, PA = C.powers.arrow, best = null, bd = B.range[P.bow] * (power ? PA.rangeMul : 1);
    var rng = bd, fl = Math.hypot(P.fx, P.fy) || 1;
    function ahead(o) { var ox = o.x - P.x, oy = o.y - P.y, d = Math.hypot(ox, oy) || 1; return (ox * P.fx + oy * P.fy) / (d * fl) >= B.aimCone; }   // v3.7.3: inom ca 45 grader framåt
    mons.forEach(function (m) { if (m.hidden || !ahead(m)) return; var d = dist(m, P); if (d < bd) { bd = d; best = m; } });
    prey.forEach(function (p) { if (p.dead || !ahead(p)) return; var d = dist(p, P); if (d < bd) { bd = d; best = p; } });   // djur framför räknas lika
    if (!best) { bd = rng; mons.forEach(function (m) { if (m.hidden) return; var d = dist(m, P); if (d < bd) { bd = d; best = m; } }); }
    if (!best) { bd = rng; prey.forEach(function (p) { if (p.dead) return; var d = dist(p, P); if (d < bd) { bd = d; best = p; } }); }
    var dx = best ? best.x - P.x : P.fx, dy = best ? best.y - P.y : P.fy, l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l; P.fx = dx; P.fy = dy;
    var ar = { x: P.x + dx * 12, y: P.y - 4 + dy * 12, vx: dx * B.speed, vy: dy * B.speed, left: B.range[P.bow], dmg: arrowDamage(), head: P.arrowHead };
    if (power) {
      ar.power = true; ar.dmg *= PA.dmgMul[P.parrow]; ar.pierce = PA.pierce[P.parrow]; ar.hits = []; ar.left *= PA.rangeMul; ar.vx *= 1.25; ar.vy *= 1.25; ar.trail = [];
      tipUsed('parrow', 'Snyggt! Kraftpilen går igenom flera monster. Ringen ' + (touchMode ? 'runt Skjut' : 'nere till vänster') + ' fylls igen när den är redo.');
      P.pwrCd = PA.cooldown[P.parrow]; addTrauma(0.45); freeze(0.05); sfx('charge');   // v3.7.2: blixt vid bågen och rekyl
      fx.push({ k: 'bash', x: P.x + dx * 14, y: P.y - 4 + dy * 14, t: 0.3, life: 0.3, R: 34 });
      sparks(P.x + dx * 16, P.y - 4 + dy * 16, '#bfe8ff', 12);
      move(P, -dx * 10, -dy * 10);
    }
    arrows.push(ar);
    P.arrows--; P.shootCd = B.cooldown; P.shotT = 0.35; sfx('bow'); save();
  }

  function die() {
    state = 'dead'; deadAt = performance.now();
    var kp = DF().keep; P.ore = Math.floor(P.ore * kp); P.iron = Math.floor(P.iron * kp); P.gold = Math.floor(P.gold * kp); P.star = Math.floor(P.star * kp); P.red = Math.floor(P.red * kp); P.wood = Math.floor(P.wood * kp); P.stone = Math.floor(P.stone * kp); save();
    addTrauma(1); sparks(P.x, P.y, '#ffffff', 26); sfx('death');
  }

  // ---------- skala till fönstret (skarp grafik på alla skärmar) ----------
  var RS = 1, RSW = 1, mapDirty = true, vignette = null;   // RS = vyns upplösning, RSW = världens
  var miniCv = document.createElement('canvas'), mn = miniCv.getContext('2d');   // liten karta i hörnet (mobil)
  var mapCv = document.createElement('canvas'), mg = mapCv.getContext('2d');
  var caveCv = document.createElement('canvas'), cg = caveCv.getContext('2d');
  var lightCv = document.createElement('canvas'), lg = lightCv.getContext('2d');
  var canCv = document.createElement('canvas'), ng = canCv.getContext('2d');   // djungelns lövtak
  var oreTiles = [], smeltPos = null, exitPos = null, backPos = null;

  function resize() {
    var dpr = window.devicePixelRatio || 1, cw = window.innerWidth, ch = window.innerHeight, unit;
    PHONE = Math.min(cw, ch) < 520;                              // mobil: liten skärm
    if (PHONE) {                                                 // vyn fyller skärmen, kameran zoomar in och följer gubben
      LH = 430; LW = Math.max(200, Math.round(LH * cw / ch)); unit = ch / LH;
      ZW = clamp(42 / (TS * unit), 1, 2.2);                      // en ruta blir ungefär 42 skärmpixlar
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    } else {                                                     // dator och platta: hela kartan som förut
      LW = WW; LH = WH; unit = Math.min(cw / LW, ch / LH); if (!(unit > 0)) unit = 1; ZW = 1;
      cv.style.width = Math.floor(LW * unit) + 'px'; cv.style.height = Math.floor(LH * unit) + 'px';
    }
    BOX.s = Math.min(LW / 960, LH / 576); BOX.ox = (LW - 960 * BOX.s) / 2; BOX.oy = (LH - 576 * BOX.s) / 2;
    layoutButtons();
    var rs = clamp(unit * dpr, 1, 3), rsw = clamp(rs * ZW, 1, PHONE ? 2.2 : 3);
    if (Math.abs(rs - RS) > 0.01 || Math.abs(rsw - RSW) > 0.01 || cv.width !== Math.round(LW * rs) || cv.height !== Math.round(LH * rs)) {
      RS = rs; RSW = rsw; cv.width = Math.round(LW * RS); cv.height = Math.round(LH * RS); mapDirty = true; vignette = null;
    }
    camSnap = true;
  }
  function layoutButtons() {                                     // pekknappar sitter i vyns hörn
    BTN_ATK.x = LW - 96; BTN_ATK.y = LH - 96; BTN_E.x = LW - 214; BTN_E.y = LH - 66;
    BTN_PAUSE.x = LW - 30; BTN_BOLT.x = LW - 96; BTN_BOLT.y = LH - 202;
    BTN_SHIELD.x = LW - 214; BTN_SHIELD.y = LH - 168; BTN_BOW.x = LW - 214; BTN_BOW.y = LH - 262;
  }
  // kamera, skärm och värld
  function camTarget() {
    var vw = LW / ZW, vh = LH / ZW;
    var mg2 = PHONE ? 4 * TS : 0;                               // på mobil får kameran gå lite utanför kanten, så att gubben inte hamnar under knapparna
    return { x: vw >= WW ? (WW - vw) / 2 : clamp(P.x - vw / 2, -mg2, WW - vw + mg2), y: vh >= WH ? (WH - vh) / 2 : clamp(P.y - vh / 2, -mg2, WH - vh + mg2) };
  }
  function updateCamera(dt) {
    var t = camTarget();
    if (camSnap) { camX = t.x; camY = t.y; camSnap = false; }
    else { var k = Math.min(1, dt * 7); camX += (t.x - camX) * k; camY += (t.y - camY) * k; }
  }
  function toScreen(x, y) { return { x: (x - camX) * ZW, y: (y - camY) * ZW }; }
  function toWorld(x, y) { return { x: x / ZW + camX, y: y / ZW + camY }; }
  function toBox(q) { return { x: (q.x - BOX.ox) / BOX.s, y: (q.y - BOX.oy) / BOX.s }; }
  function inBox960(fn) {                                        // menyer ritas i sin 960 x 576-ruta, skalad till skärmen
    var lw = LW, lh = LH;
    if (BOX.ox > 0.5 || BOX.oy > 0.5) { g.fillStyle = 'rgba(8,16,10,0.55)'; g.fillRect(0, 0, LW, LH); }
    LW = 960; LH = 576;
    g.save(); g.translate(BOX.ox, BOX.oy); g.scale(BOX.s, BOX.s);
    try { fn(); } finally { g.restore(); LW = lw; LH = lh; }
  }
  function drawMinimap() {                                       // liten karta: portal, monster, föremål, vad kameran ser
    var mw = 150, mh = mw * WH / WW, x = LW - mw - 12, y = 46, k = mw / WW;
    g.save(); g.globalAlpha = 0.92;
    tag(x - 5, y - 5, mw + 10, mh + 10);
    g.drawImage(miniCv, x, y, mw, mh); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, y, mw, mh);
    if (exitPos) { g.fillStyle = exitOpen() ? '#c9bfff' : '#8a8a8a'; g.beginPath(); g.arc(x + exitPos.x * k, y + exitPos.y * k, 3.5, 0, 7); g.fill(); }
    items.forEach(function (it) {
      if (it.t !== 'moon' && it.t !== 'crystal' && it.t !== 'heart') return;
      g.fillStyle = it.t === 'moon' ? '#dcecff' : it.t === 'heart' ? PAL.heart : '#8ff0ff'; g.fillRect(x + it.x * k - 1.6, y + it.y * k - 1.6, 3.2, 3.2);
    });
    mons.forEach(function (m) {
      if (m.hidden) return; var b = m.type === 'boss';
      g.fillStyle = b ? '#ff3b3b' : '#ff8a7a'; g.beginPath(); g.arc(x + m.x * k, y + m.y * k, b ? 3.6 : 1.6, 0, 7); g.fill();
    });
    if (backPos) { g.fillStyle = '#5fe0f0'; g.beginPath(); g.arc(x + backPos.x * k, y + backPos.y * k, 3, 0, 7); g.fill(); }
    if (puzzle && puzzle.found && !puzzle.chest.taken) { g.fillStyle = '#ffd23f'; g.fillRect(x + puzzle.chest.x * k - 3, y + puzzle.chest.y * k - 3, 6, 6); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x + P.x * k, y + P.y * k, 2.8, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,225,77,0.85)'; g.lineWidth = 1; g.strokeRect(x + Math.max(0, camX) * k, y + Math.max(0, camY) * k, Math.min(WW, LW / ZW) * k, Math.min(WH, LH / ZW) * k);
    g.restore();
  }
  window.addEventListener('resize', resize);

  // ---------- kartan ritas en gång per nivå ----------
  function renderMapCache() {
    var pw = Math.round(WW * RSW), ph = Math.round(WH * RSW), x, y;
    [mapCv, caveCv, lightCv, canCv].forEach(function (c) { if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; } });
    mg.setTransform(RSW, 0, 0, RSW, 0, 0); mg.clearRect(0, 0, WW, WH);
    oreTiles = []; smeltPos = null; exitPos = null; backPos = null;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) drawGround(mg, x, y);
    drawCaveRims(mg);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var t = map[y][x];
      if (t === ORE) oreTiles.push({ x: x, y: y });
      else if (t === SMELT) smeltPos = { x: (x + 0.5) * TS, y: (y + 0.5) * TS };
      else if (t === EXIT) exitPos = { x: (x + 0.5) * TS, y: (y + 0.5) * TS };
      else if (t === BACK) backPos = { x: (x + 0.5) * TS, y: (y + 0.5) * TS };
      drawObject(mg, t, x, y);
    }
    // mörker över grottorna, mjuka kanter
    cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, pw, ph);
    cg.setTransform(RSW, 0, 0, RSW, 0, 0);
    cg.filter = 'blur(' + Math.round(9 * RSW) + 'px)';
    cg.fillStyle = 'rgba(6,7,18,' + CAVE_DARK[biome.i] + ')';
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (isCave[y][x]) cg.fillRect(x * TS - 3, y * TS - 3, TS + 6, TS + 6);
    cg.filter = 'none';
    ng.setTransform(1, 0, 0, 1, 0, 0); ng.clearRect(0, 0, pw, ph);
    if (biome.canopy) {                                          // skugga från trädkronor med ljusfläckar och lianer
      ng.setTransform(RSW, 0, 0, RSW, 0, 0);
      ng.fillStyle = 'rgba(6,34,10,0.34)'; ng.fillRect(0, 0, WW, WH);
      ng.globalCompositeOperation = 'destination-out';
      for (var ci = 0; ci < 28; ci++) {
        var lx = hash(ci, 3, 300) * WW, ly = hash(ci, 5, 301) * WH, lr = 30 + hash(ci, 7, 302) * 55;
        var lgr = ng.createRadialGradient(lx, ly, lr * 0.2, lx, ly, lr); lgr.addColorStop(0, 'rgba(0,0,0,0.9)'); lgr.addColorStop(1, 'rgba(0,0,0,0)');
        ng.fillStyle = lgr; ng.beginPath(); ng.arc(lx, ly, lr, 0, 7); ng.fill();
      }
      ng.globalCompositeOperation = 'source-over';
      for (ci = 0; ci < 20; ci++) {
        var vx = hash(ci, 9, 303) * WW, vl = 24 + hash(ci, 11, 304) * 70;
        ng.strokeStyle = '#1f5a22'; ng.lineWidth = 2; ng.beginPath(); ng.moveTo(vx, 0); ng.quadraticCurveTo(vx + 8, vl * 0.5, vx, vl); ng.stroke();
        ng.fillStyle = '#2f7a2a'; for (var lf = 8; lf < vl; lf += 10) { ng.beginPath(); ng.ellipse(vx + (lf % 20 ? 4 : -4), lf, 4.5, 2, lf % 20 ? 0.6 : -0.6, 0, 7); ng.fill(); }
      }
      for (ci = 0; ci < 14; ci++) {                              // stora blad längs kanterna
        var side = ci % 4, bx2 = side === 0 ? hash(ci, 1, 305) * WW : side === 1 ? hash(ci, 1, 305) * WW : side === 2 ? 0 : WW;
        var by2 = side === 0 ? 0 : side === 1 ? WH : hash(ci, 2, 306) * WH, ba = Math.atan2(WH / 2 - by2, WW / 2 - bx2);
        ng.save(); ng.translate(bx2, by2); ng.rotate(ba);
        ng.fillStyle = ci % 2 ? '#1c4f1f' : '#2a6a28'; ng.beginPath(); ng.ellipse(22, 0, 26, 9, 0, 0, 7); ng.fill();
        ng.strokeStyle = 'rgba(120,200,100,0.35)'; ng.lineWidth = 1; ng.beginPath(); ng.moveTo(0, 0); ng.lineTo(46, 0); ng.stroke(); ng.restore();
      }
    }
    miniCv.width = 300; miniCv.height = 180; mn.clearRect(0, 0, 300, 180); mn.drawImage(mapCv, 0, 0, 300, 180);
    mapDirty = false;
  }

  function drawGround(c, x, y) {
    var px = x * TS, py = y * TS, r = hash(x, y, 1), i, a, b;
    if (puzzle && x > puzzle.x0 && x < puzzle.x0 + 6 && y > puzzle.ry && y < puzzle.ry + 3) {   // skattkammarens stengolv
      c.fillStyle = r < 0.5 ? '#8a8578' : '#938e80'; c.fillRect(px, py, TS, TS); c.strokeStyle = 'rgba(40,35,30,0.45)'; c.lineWidth = 1;
      c.strokeRect(px + 0.5, py + 0.5, TS / 2, TS / 2); c.strokeRect(px + TS / 2 + 0.5, py + TS / 2 + 0.5, TS / 2 - 1, TS / 2 - 1); return;
    }
    if (isCave[y][x]) {
      c.fillStyle = biome.cave[r < 0.5 ? 0 : 1]; c.fillRect(px, py, TS, TS);
      for (i = 0; i < 4; i++) {
        a = hash(x, y, 10 + i); b = hash(x, y, 20 + i);
        c.fillStyle = i === 0 ? 'rgba(0,0,0,0.3)' : 'rgba(170,180,255,0.06)';
        c.beginPath(); c.ellipse(px + 4 + a * 24, py + 4 + b * 24, 1.5 + a * 2.5, 1 + b * 1.5, 0, 0, 7); c.fill();
      }
      return;
    }
    c.fillStyle = biome.ground[Math.floor(r * 4)]; c.fillRect(px, py, TS, TS);
    a = hash(x, y, 2);
    c.fillStyle = a < 0.5 ? 'rgba(255,255,170,0.045)' : 'rgba(0,40,0,0.06)';
    c.beginPath(); c.ellipse(px + 16, py + 16, 14 + a * 6, 10 + a * 4, a * 3, 0, 7); c.fill();
    c.lineWidth = 1.2; c.lineCap = 'round';
    for (i = 0; i < 5; i++) {
      var bx = px + 3 + hash(x, y, 30 + i) * 26, by = py + 7 + hash(x, y, 40 + i) * 23, lean = (hash(x, y, 50 + i) - 0.5) * 5;
      c.strokeStyle = biome.blade[i % 2];
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + lean, by - 3.5 - hash(x, y, 60 + i) * 3.5); c.stroke();
    }
    if (biome.flowers && hash(x, y, 70) < 0.07) {        // små blommor
      var fx_ = px + 6 + hash(x, y, 71) * 20, fy_ = py + 6 + hash(x, y, 72) * 20;
      c.fillStyle = biome.flowers[Math.floor(hash(x, y, 73) * biome.flowers.length)];
      for (i = 0; i < 5; i++) { c.beginPath(); c.arc(fx_ + Math.cos(i * 1.257) * 2, fy_ + Math.sin(i * 1.257) * 2, 1.4, 0, 7); c.fill(); }
      c.fillStyle = '#e0a020'; c.beginPath(); c.arc(fx_, fy_, 1.1, 0, 7); c.fill();
    }
    if (biome.canopy && hash(x, y, 77) < 0.16) {               // ormbunkar i djungeln
      var fxb = px + 6 + hash(x, y, 78) * 20, fyb = py + 20 + hash(x, y, 79) * 8;
      c.strokeStyle = '#1d5a1f'; c.lineWidth = 1.6; c.lineCap = 'round';
      for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(fxb, fyb); c.quadraticCurveTo(fxb + i * 4, fyb - 10, fxb + i * 7, fyb - 12 + Math.abs(i) * 3); c.stroke(); }
    }
    if (biome.cracks && hash(x, y, 74) < 0.16) {           // glödande sprickor i lavalandet
      var kx = px + 4 + hash(x, y, 75) * 22, ky = py + 4 + hash(x, y, 76) * 20;
      c.lineCap = 'round'; c.beginPath(); c.moveTo(kx, ky); c.lineTo(kx + 6, ky + 3); c.lineTo(kx + 9, ky + 9); c.moveTo(kx + 6, ky + 3); c.lineTo(kx + 12, ky + 1);
      c.strokeStyle = 'rgba(255,200,80,0.3)'; c.lineWidth = 4; c.stroke(); c.strokeStyle = 'rgba(255,110,30,0.9)'; c.lineWidth = 1.6; c.stroke();
    }
  }

  function drawCaveRims(c) {
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      if (!isCave[y][x]) continue;
      var px = x * TS, py = y * TS;
      [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
        var nx = x + d[0], ny = y + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || isCave[ny][nx]) return;
        c.fillStyle = 'rgba(0,0,0,0.35)';                 // inre skugga
        if (d[1] === -1) c.fillRect(px, py, TS, 6); else if (d[1] === 1) c.fillRect(px, py + TS - 3, TS, 3);
        else if (d[0] === -1) c.fillRect(px, py, 5, TS); else c.fillRect(px + TS - 5, py, 5, TS);
        c.fillStyle = biome.rim;                          // stenkant ut mot marken
        for (var i = 0; i < 4; i++) {
          var k = (i + 0.5) / 4 * TS, rr_ = 3 + hash(x * 4 + i, y, 77 + d[0] * 3 + d[1]) * 2.5;
          var ex = d[0] === 0 ? px + k : (d[0] === -1 ? px : px + TS), ey = d[1] === 0 ? py + k : (d[1] === -1 ? py : py + TS);
          c.beginPath(); c.arc(ex, ey, rr_, 0, 7); c.fill();
        }
      });
    }
  }

  function boulder(c, cx, cy, rw, rh, light, dark, seed) {
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(cx + 3, cy + rh * 0.8, rw * 1.02, rh * 0.42, 0, 0, 7); c.fill();
    c.beginPath();
    for (var i = 0; i < 9; i++) {
      var a = i / 9 * Math.PI * 2, k = 0.84 + hash(seed, i, 80) * 0.24;
      var px = cx + Math.cos(a) * rw * k, py = cy + Math.sin(a) * rh * k;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath();
    var gr = c.createLinearGradient(cx, cy - rh, cx, cy + rh); gr.addColorStop(0, light); gr.addColorStop(1, dark);
    c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(10,12,20,0.55)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.ellipse(cx - rw * 0.3, cy - rh * 0.4, rw * 0.32, rh * 0.18, -0.3, 0, 7); c.fill();
  }

  function drawTree(c, x, y, px, py) {                        // träd ser olika ut i varje värld
    var s = 0.85 + hash(x, y, 90) * 0.3, cx = px + 16 + (hash(x, y, 91) - 0.5) * 4, cy = py + 13, i;
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(cx + 4, py + 28, 13 * s, 5, 0, 0, 7); c.fill();
    if (biome.tree === 'cactus') {
      c.fillStyle = '#3f8f4a';
      rr(c, cx - 4, py + 6, 8, 22, 4); c.fill(); rr(c, cx - 12, py + 11, 5, 10, 2.5); c.fill(); rr(c, cx - 12, py + 18, 10, 4, 2); c.fill();
      rr(c, cx + 7, py + 8, 5, 10, 2.5); c.fill(); rr(c, cx + 2, py + 15, 10, 4, 2); c.fill();
      c.strokeStyle = '#2a6a34'; c.lineWidth = 1;
      for (i = -2; i <= 2; i += 2) { c.beginPath(); c.moveTo(cx + i, py + 8); c.lineTo(cx + i, py + 27); c.stroke(); }
      if (hash(x, y, 92) < 0.3) { c.fillStyle = '#ff7ab0'; c.beginPath(); c.arc(cx, py + 6, 2.5, 0, 7); c.fill(); }
      return;
    }
    if (biome.tree === 'dead') {
      c.strokeStyle = '#1e1513'; c.lineCap = 'round'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(cx, py + 28); c.lineTo(cx, py + 10); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(cx, py + 16); c.lineTo(cx - 9, py + 8); c.moveTo(cx, py + 13); c.lineTo(cx + 8, py + 5); c.moveTo(cx - 5, py + 12); c.lineTo(cx - 7, py + 4); c.stroke();
      c.fillStyle = 'rgba(255,120,40,0.7)'; c.beginPath(); c.arc(cx + 8, py + 5, 1.4, 0, 7); c.fill();
      return;
    }
    c.fillStyle = '#5b3a1e'; c.fillRect(cx - 3, py + 15, 6, 13); c.fillStyle = '#43290f'; c.fillRect(cx + 1, py + 15, 2, 13);
    if (biome.tree === 'pine') {
      for (i = 0; i < 3; i++) {
        var w = (13 - i * 3.5) * s, ty = py + 20 - i * 6;
        c.fillStyle = '#1f4f35'; c.beginPath(); c.moveTo(cx - w, ty); c.lineTo(cx, ty - 10 * s); c.lineTo(cx + w, ty); c.closePath(); c.fill();
        c.fillStyle = '#f4f8fc'; c.beginPath(); c.moveTo(cx - w * 0.55, ty - 4 * s); c.lineTo(cx, ty - 10 * s); c.lineTo(cx + w * 0.55, ty - 4 * s); c.closePath(); c.fill();
      }
      return;
    }
    var leaf = biome.tree === 'jungle' ? ['#14401a', '#1f5a22', '#2f7a2a', '#4f9a3c'] : ['#1d4a1b', '#2e6b2a', '#3f8a38', '#5aa64e'];
    c.fillStyle = leaf[0]; c.beginPath(); c.arc(cx + 1, cy + 2, 13.5 * s, 0, 7); c.fill();
    c.fillStyle = leaf[1]; c.beginPath(); c.arc(cx, cy, 12 * s, 0, 7); c.fill();
    c.fillStyle = leaf[2]; c.beginPath(); c.arc(cx - 3 * s, cy - 3 * s, 8 * s, 0, 7); c.fill();
    c.fillStyle = leaf[3]; c.beginPath(); c.arc(cx - 5 * s, cy - 6 * s, 3.5 * s, 0, 7); c.fill();
    if (biome.tree === 'jungle') {                              // lianer
      c.strokeStyle = '#2f6a22'; c.lineWidth = 1.4;
      for (i = 0; i < 2; i++) { var lx = cx - 7 + i * 12; c.beginPath(); c.moveTo(lx, cy + 4); c.quadraticCurveTo(lx + 3, cy + 12, lx, cy + 17); c.stroke(); }
    } else if (hash(x, y, 92) < 0.25) {                         // äpplen
      c.fillStyle = '#e0413a';
      for (i = 0; i < 3; i++) { c.beginPath(); c.arc(cx - 6 + hash(x, y, 93 + i) * 12, cy - 4 + hash(x, y, 96 + i) * 10, 1.8, 0, 7); c.fill(); }
    }
  }

  function drawObject(c, t, x, y) {
    var px = x * TS, py = y * TS, i;
    if (t === STONE) {
      var big = 11 + hash(x, y, 81) * 3;
      boulder(c, px + 16, py + 17, big, big * 0.82, biome.stone[0], biome.stone[1], x * 31 + y);
    } else if (t === TREE) {
      drawTree(c, x, y, px, py);
    } else if (t === ORE) {
      var MM = MET[oreT[x + ',' + y] || 0];
      boulder(c, px + 16, py + 17, 14, 12, '#6b6f7a', '#3a3d47', x * 17 + y * 5);
      for (i = 0; i < 3; i++) {
        var ox = px + 8 + hash(x, y, 100 + i) * 15, oy = py + 9 + hash(x, y, 110 + i) * 13, r = 2.6 + hash(x, y, 120 + i) * 1.8;
        c.fillStyle = MM.c3; c.beginPath(); c.moveTo(ox, oy - r); c.lineTo(ox + r, oy); c.lineTo(ox, oy + r); c.lineTo(ox - r, oy); c.closePath(); c.fill();
        c.fillStyle = MM.c2; c.beginPath(); c.moveTo(ox, oy - r * 0.8); c.lineTo(ox + r * 0.7, oy - 0.2); c.lineTo(ox, oy + r * 0.5); c.lineTo(ox - r * 0.7, oy - 0.2); c.closePath(); c.fill();
        c.fillStyle = MM.c1; c.fillRect(ox - 1, oy - r * 0.6, 1.5, 1.5);
      }
    } else if (t === WATER) {                                    // damm med strandkant och näckrosblad
      var wg = c.createLinearGradient(0, py, 0, py + TS); wg.addColorStop(0, '#3f8fc4'); wg.addColorStop(1, '#2a6a9e');
      c.fillStyle = wg; c.fillRect(px, py, TS, TS);
      c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1;
      for (i = 0; i < 2; i++) { var wy = py + 9 + i * 12 + hash(x, y, 140 + i) * 4, wx = px + 5 + hash(x, y, 150 + i) * 12; c.beginPath(); c.moveTo(wx, wy); c.quadraticCurveTo(wx + 4, wy - 2, wx + 8, wy); c.stroke(); }
      if (hash(x, y, 160) < 0.35) { var lx2 = px + 8 + hash(x, y, 161) * 16, ly2 = py + 8 + hash(x, y, 162) * 16; c.fillStyle = '#4f9a3a'; c.beginPath(); c.moveTo(lx2, ly2); c.arc(lx2, ly2, 4.5, 0.4, 6.0); c.closePath(); c.fill(); }
      c.strokeStyle = '#d8c690'; c.lineWidth = 3;
      [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(function (dd) {
        var nt = map[y + dd[1]] ? map[y + dd[1]][x + dd[0]] : STONE; if (nt === WATER) return;
        c.beginPath();
        if (dd[1] === -1) { c.moveTo(px, py + 1.5); c.lineTo(px + TS, py + 1.5); } else if (dd[1] === 1) { c.moveTo(px, py + TS - 1.5); c.lineTo(px + TS, py + TS - 1.5); }
        else if (dd[0] === -1) { c.moveTo(px + 1.5, py); c.lineTo(px + 1.5, py + TS); } else { c.moveTo(px + TS - 1.5, py); c.lineTo(px + TS - 1.5, py + TS); }
        c.stroke();
      });
    } else if (t === FLAX) {                                     // lin: tuva med höga stjälkar, stora blå blommor och frökapslar
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(px + 16, py + 28, 11, 3.5, 0, 0, 7); c.fill();
      c.fillStyle = '#3f7a2c'; c.beginPath(); c.ellipse(px + 16, py + 26, 9, 4, 0, 0, 7); c.fill();
      for (i = 0; i < 5; i++) {
        var bx3 = px + 8 + i * 4, tipx = px + 4 + i * 6 + (hash(x, y, 170 + i) - 0.5) * 3, top = py + 5 + hash(x, y, 180 + i) * 7;
        c.strokeStyle = '#5a9a3a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(bx3, py + 26); c.quadraticCurveTo((bx3 + tipx) / 2, (top + py + 26) / 2 + 2, tipx, top); c.stroke();
        c.strokeStyle = '#6fb04a'; c.lineWidth = 1; c.beginPath(); var my2 = (top + py + 26) / 2; c.moveTo((bx3 + tipx) / 2, my2); c.lineTo((bx3 + tipx) / 2 + (i % 2 ? 3 : -3), my2 - 3); c.stroke();
        if (i === 1 || i === 3) { c.fillStyle = '#c9a86a'; c.beginPath(); c.arc(tipx, top, 1.8, 0, 7); c.fill(); continue; }   /* frökapsel */
        for (var pe = 0; pe < 5; pe++) { var pa = pe * 1.2566 - 1.57; c.fillStyle = pe % 2 ? '#7fa8ff' : '#5b8bff'; c.beginPath(); c.arc(tipx + Math.cos(pa) * 2.6, top + Math.sin(pa) * 2.6, 2.1, 0, 7); c.fill(); }
        c.fillStyle = '#ffe680'; c.beginPath(); c.arc(tipx, top, 1.1, 0, 7); c.fill();
      }
    } else if (t === DOOR) {                                     // skattkammarens dörr med runa
      c.fillStyle = '#5c6069'; c.fillRect(px, py, TS, TS);
      rr(c, px + 4, py + 3, TS - 8, TS - 3, 4); c.fillStyle = '#6b4220'; c.fill(); c.strokeStyle = '#2a1a0c'; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = '#8a5a2b'; c.lineWidth = 1; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px + 9 + i * 7, py + 5); c.lineTo(px + 9 + i * 7, py + TS - 1); c.stroke(); }
      c.strokeStyle = '#ffe14d'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(px + 16, py + 9); c.lineTo(px + 12, py + 17); c.lineTo(px + 20, py + 17); c.lineTo(px + 16, py + 25); c.stroke();
    } else if (t === SMELT) {
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(px + 18, py + 29, 15, 4.5, 0, 0, 7); c.fill();
      rr(c, px + 2, py + 3, TS - 4, TS - 5, 5);
      var sg = c.createLinearGradient(0, py, 0, py + TS); sg.addColorStop(0, '#8a766b'); sg.addColorStop(1, '#4e403a');
      c.fillStyle = sg; c.fill(); c.strokeStyle = '#2b211d'; c.lineWidth = 1.5; c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;          // tegelfogar
      for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px + 3, py + 9 + i * 7); c.lineTo(px + TS - 3, py + 9 + i * 7); c.stroke(); }
      c.fillStyle = '#1e1310'; c.beginPath(); c.moveTo(px + 9, py + 27); c.lineTo(px + 9, py + 17); c.arc(px + 16, py + 17, 7, Math.PI, 0); c.lineTo(px + 23, py + 27); c.closePath(); c.fill();
      c.fillStyle = '#5e4c44'; c.fillRect(px + 21, py - 4, 6, 9);   // skorsten
    }
  }

  // smältugnens eld, portalen och glittrande malm ändras varje bildruta
  function drawDynamicTiles() {
    var i;
    oreTiles.forEach(function (o) {
      if (map[o.y][o.x] !== ORE) return;
      var tw = Math.sin(time * 2.3 + hash(o.x, o.y, 99) * 40);
      if (tw > 0.96) {
        var sx = o.x * TS + 8 + hash(o.x, o.y, 100) * 15, sy = o.y * TS + 9 + hash(o.x, o.y, 110) * 13, k = (tw - 0.96) * 25 * 4;
        g.strokeStyle = 'rgba(255,250,210,0.9)'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(sx - k, sy); g.lineTo(sx + k, sy); g.moveTo(sx, sy - k); g.lineTo(sx, sy + k); g.stroke();
      }
    });
    if (smeltPos) {
      var fxp = smeltPos.x, fyp = smeltPos.y + 8;
      if (state === 'play' && canBuyAny()) {                    // ugnen visar ! när du har råd med något
        var ey2 = smeltPos.y - 36 + Math.sin(time * 5) * 3;
        g.save(); g.globalCompositeOperation = 'lighter'; glow(smeltPos.x, ey2, 18, '255,225,77', 0.4); g.restore();
        g.fillStyle = PAL.bolt; g.beginPath(); g.arc(smeltPos.x, ey2, 9, 0, 7); g.fill();
        g.fillStyle = '#1a2a1a'; g.font = 'bold 14px ' + TXT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', smeltPos.x, ey2 + 1); g.textAlign = 'left';
      }
      for (i = 0; i < 4; i++) {
        var fl = Math.sin(time * 13 + i * 2.1) * 1.5, h = 7 + Math.sin(time * 9 + i) * 2;
        g.fillStyle = ['#ff6a1a', '#ff9a2a', '#ffd36a', '#fff3b0'][i];
        g.beginPath(); g.ellipse(fxp + (i - 1.5) * 1.6 + fl * 0.5, fyp - i * 0.8, 6 - i * 1.2, h - i * 1.3, 0, 0, 7); g.fill();
      }
      if (state === 'play' && hitStop <= 0 && Math.random() < 0.3) fx.push({ k: 'p', x: smeltPos.x + 8, y: smeltPos.y - 18, vx: (Math.random() - 0.5) * 10, vy: -30, t: 0.8, life: 0.8, col: 'rgba(120,110,105,0.5)', s: 2.5 + Math.random() * 2 });
    }
    if (backPos) {                                               // portalen tillbaka: liten, turkos, pil bakåt
      var bx = backPos.x, by = backPos.y;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(bx + 2, by + 12, 10, 3.5, 0, 0, 7); g.fill();
      var bg2 = g.createRadialGradient(bx, by, 2, bx, by, 12); bg2.addColorStop(0, '#e0fbff'); bg2.addColorStop(0.5, '#3fc6d8'); bg2.addColorStop(1, '#14606e');
      g.fillStyle = bg2; g.beginPath(); g.ellipse(bx, by, 10, 12, 0, 0, 7); g.fill();
      g.strokeStyle = 'rgba(220,250,255,0.8)'; g.lineWidth = 1.4;
      for (i = 0; i < 2; i++) { var b0 = -time * 2.2 + i * 3.14; g.beginPath(); g.ellipse(bx, by, 7 - i * 2, 9 - i * 2.5, 0, b0, b0 + 2.2); g.stroke(); }
      g.strokeStyle = '#0d3b44'; g.lineWidth = 2; g.beginPath(); g.ellipse(bx, by, 10, 12, 0, 0, 7); g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + 3, by - 4); g.lineTo(bx - 2, by); g.lineTo(bx + 3, by + 4); g.stroke();
    }
    if (exitPos) {
      var open = exitOpen(), ex = exitPos.x, ey = exitPos.y;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(ex + 2, ey + 14, 13, 4, 0, 0, 7); g.fill();
      var pg = g.createRadialGradient(ex, ey, 2, ex, ey, 15);
      pg.addColorStop(0, open ? '#e6e0ff' : '#8a8a8a'); pg.addColorStop(0.5, open ? '#7a6bff' : '#555'); pg.addColorStop(1, open ? '#2b1e8a' : '#2a2a2a');
      g.fillStyle = pg; g.beginPath(); g.ellipse(ex, ey, 13, 15, 0, 0, 7); g.fill();
      g.strokeStyle = open ? 'rgba(220,210,255,0.8)' : 'rgba(150,150,150,0.5)'; g.lineWidth = 1.6;
      for (i = 0; i < 3; i++) {                             // virvel
        var a0 = time * (open ? 3 : 0.6) + i * 2.094;
        g.beginPath(); g.ellipse(ex, ey, 9 - i * 2, 11 - i * 2.5, 0, a0, a0 + 2.2); g.stroke();
      }
      g.strokeStyle = '#1b1530'; g.lineWidth = 2; g.beginPath(); g.ellipse(ex, ey, 13, 15, 0, 0, 7); g.stroke();
      if (!open) {                                          // hänglås
        g.fillStyle = '#d9b24a'; rr(g, ex - 5, ey - 1, 10, 8, 2); g.fill();
        g.strokeStyle = '#d9b24a'; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey - 1, 3.5, Math.PI, 0); g.stroke();
      } else if (state === 'play' && hitStop <= 0 && Math.random() < 0.25) {
        fx.push({ k: 'p', x: ex + (Math.random() - 0.5) * 20, y: ey + 10, vx: 0, vy: -60, t: 0.6, life: 0.6, col: '#c9bfff', s: 1.6 });
      }
    }
  }

  // ---------- ljus ----------
  function hole(x, y, r, a) {
    var gr = lg.createRadialGradient(x, y, r * 0.2, x, y, r);
    gr.addColorStop(0, 'rgba(0,0,0,' + a + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    lg.fillStyle = gr; lg.beginPath(); lg.arc(x, y, r, 0, 7); lg.fill();
  }
  function glow(x, y, r, col, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(' + col + ',' + a + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function lightR() { return C.upgrades.lantern.lightBase + Math.min(power(), 12) * 6 + P.lamp * C.upgrades.lantern.lightPerLevel + (P.moonPower ? C.moonPower.light : 0); }   // v3.6: ljusets radie
  function drawLighting() {
    var pw = lightCv.width, ph = lightCv.height, pw_ = Math.min(power(), 12);
    lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, pw, ph);
    var LT = C.upgrades.lantern, nightA = LT.night[Math.min(lapOf(level), LT.night.length - 1)];
    if (nightA > 0) { lg.fillStyle = 'rgba(6,7,18,' + nightA + ')'; lg.fillRect(0, 0, pw, ph); }   // v3.6: kväll och natt är mörka även ute
    lg.drawImage(caveCv, 0, 0);
    lg.setTransform(RSW, 0, 0, RSW, 0, 0); lg.globalCompositeOperation = 'destination-out';
    hole(P.x, P.y, lightR(), 1);                                  // lyktan ger mer ljus
    if (smeltPos) hole(smeltPos.x, smeltPos.y, 80, 0.9);
    if (exitPos) hole(exitPos.x, exitPos.y, 60, 0.7);
    items.forEach(function (it) { if (it.t !== 'meat') hole(it.x, it.y, 36, 0.7); });
    lg.globalCompositeOperation = 'source-over';
    g.drawImage(lightCv, 0, 0, WW, WH);
    g.save(); g.globalCompositeOperation = 'lighter';
    if (smeltPos) glow(smeltPos.x, smeltPos.y + 6, 60, '255,140,40', 0.22 + Math.sin(time * 11) * 0.04);
    if (exitPos && exitOpen()) glow(exitPos.x, exitPos.y, 46, '140,120,255', 0.3);
    items.forEach(function (it) { if (it.t === 'crystal') glow(it.x, it.y, 26, '110,230,255', 0.3); else if (it.t === 'heart') glow(it.x, it.y, 22, '255,77,106', 0.22); });
    g.restore();
  }
  function drawCaveEyes() {                               // i mörka grottor syns bara ögonen på avstånd
    g.save(); g.globalCompositeOperation = 'lighter';
    mons.forEach(function (m) {
      var cx = clamp(Math.floor(m.x / TS), 0, W - 1), cy = clamp(Math.floor(m.y / TS), 0, H - 1);
      if ((!isCave[cy][cx] && !(lapOf(level) > 0)) || dist(m, P) < lightR() + 20) return;   /* v3.6: ögon syns också ute på natten */
      var blink = Math.sin(time * 1.3 + m.ph * 3) > 0.97 ? 0.2 : 1;
      g.fillStyle = 'rgba(255,60,60,' + 0.95 * blink + ')';
      g.beginPath(); g.ellipse(m.x - 4, m.y - 2, 2.2, 1.6 * blink + 0.2, 0, 0, 7); g.ellipse(m.x + 4, m.y - 2, 2.2, 1.6 * blink + 0.2, 0, 0, 7); g.fill();
      glow(m.x, m.y - 2, 10, '255,40,40', 0.25);
    });
    g.restore();
  }

  // ---------- figurer ----------
  function shadow(x, y, rw, a) { g.fillStyle = 'rgba(0,0,0,' + (a || 0.3) + ')'; g.beginPath(); g.ellipse(x, y, rw, rw * 0.35, 0, 0, 7); g.fill(); }

  function stick(x, y, fx_, fy_, swing, armed, walk, moving, offH) {
    var lg_ = moving ? Math.sin(walk) * 5 : 0, bob = moving ? Math.abs(Math.cos(walk)) * 1.2 : 0;
    var ang = Math.atan2(fy_, fx_) + (swing > 0 ? (0.18 - swing) * 8 - 0.7 : 0);
    var hx = x + fx_ * 9, hy = y - 2 - bob + fy_ * 6;
    function body(col, w) {
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.arc(x, y - 14 - bob, 5, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(x, y - 9 - bob); g.lineTo(x, y + 3 - bob);
      g.moveTo(x, y + 3 - bob); g.lineTo(x - 5 + lg_, y + 12); g.moveTo(x, y + 3 - bob); g.lineTo(x + 5 - lg_, y + 12);
      g.moveTo(x, y - 6 - bob); g.lineTo(hx, hy);
      g.moveTo(x, y - 6 - bob);
      if (offH) g.lineTo(offH.x, offH.y); else g.lineTo(x - fx_ * 6 - lg_ * 0.4, y - 1 - bob - fy_ * 2);
      g.stroke();
    }
    body('rgba(10,20,10,0.55)', 5.5);                    // kontur
    body(PAL.chalk, 2.6);
    if (armed) drawWeapon(hx, hy, ang, armed);
  }

  function spinStick(x, y, a, armed) {                            // v3.7.3: kroppen står, armar och svärd roterar som en stel stång, alltid ovanpå
    var G = spinGeo(), ca = Math.cos(a), sa = Math.sin(a), K = G.K, ph = spinPhase(), dip = ph < 0 ? -ph * 3 : Math.max(0, 1 - ph * 4) * 3, cy = G.cy + dip * 0.6;
    y += dip * 0.5;                                                  // sjunker ihop inför snurren
    var hx = x + ca * G.hand, hy = cy + sa * G.hand * K, bx = x - ca * 8, by = cy - sa * 8 * K;
    var tx = x + ca * G.R, ty = cy + sa * G.R * K, ad = Math.atan2(ty - hy, tx - hx), Lp = Math.hypot(tx - hx, ty - hy);
    function body(col, w) {
      g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.arc(x, y - 14, 5, 0, 7); g.stroke();                                         // huvud
      g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x, y + 3);                                         // kropp
      g.moveTo(x, y + 3); g.lineTo(x - 6, y + 12); g.moveTo(x, y + 3); g.lineTo(x + 6, y + 12); g.stroke();   // bred stans
    }
    function arms(col, w) { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, by); g.lineTo(hx, hy); g.stroke(); }
    body('rgba(10,20,10,0.55)', 5.5); body(PAL.chalk, 2.6);
    arms('rgba(10,20,10,0.55)', 5.5); arms(PAL.chalk, 2.6);
    if (armed) drawWeapon(hx, hy, ad, { sword: armed.sword, len: Lp, col: armed.col, edge: armed.edge, glow: armed.glow, wood: armed.wood, star: armed.star, stone: armed.stone });
  }
  function swordLook(l) {                                       // svärdet ser ut som sitt material
    if (l <= 2) return { col: '#9a9ea6', edge: '#e1e4ea', glow: null, stone: true };
    if (l <= 5) return { col: '#e0763a', edge: '#ffc49a', glow: null };
    if (l <= 8) return { col: '#c9d0da', edge: '#ffffff', glow: l >= 8 ? 'rgba(210,225,255,0.18)' : null };
    if (l <= 11) return { col: '#f0c94a', edge: '#fff1a8', glow: 'rgba(255,225,77,0.25)' };
    if (l <= 15) return { col: '#6ab8ff', edge: '#e6f5ff', glow: 'rgba(120,190,255,0.35)', star: true };
    if (l <= 16) return { col: '#e4ecff', edge: '#ffffff', glow: 'rgba(205,225,255,0.5)', star: true };   // v3.8: Månsvärd
    return { col: '#ff5a4a', edge: '#ffd9d2', glow: 'rgba(255,90,70,0.5)', star: true };   // v3.10: rött stjärnsvärd
  }
  function drawWeapon(hx, hy, ang, a) {
    var ca = Math.cos(ang), sa = Math.sin(ang), L = a.len;
    if (!a.sword) {                                       // pinne
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + ca * L, hy + sa * L); g.stroke();
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#6b4220'; g.beginPath(); g.arc(hx + ca * L * 0.6, hy + sa * L * 0.6, 1.6, 0, 7); g.fill();
      return;
    }
    var px = -sa, py = ca, bx = hx + ca * 4, by = hy + sa * 4;
    g.beginPath();                                         // klinga
    g.moveTo(bx + px * 2.4, by + py * 2.4); g.lineTo(hx + ca * (L - 5) + px * 2, hy + sa * (L - 5) + py * 2);
    g.lineTo(hx + ca * L, hy + sa * L); g.lineTo(hx + ca * (L - 5) - px * 2, hy + sa * (L - 5) - py * 2);
    g.lineTo(bx - px * 2.4, by - py * 2.4); g.closePath();
    g.fillStyle = a.col; g.fill(); g.strokeStyle = 'rgba(10,15,30,0.7)'; g.lineWidth = 1.2; g.stroke();
    g.strokeStyle = a.edge || 'rgba(255,255,255,0.75)'; g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(bx + px * 0.6, by + py * 0.6); g.lineTo(hx + ca * (L - 4), hy + sa * (L - 4)); g.stroke();
    if (a.stone) {                                         // stenklinga med prickar
      g.fillStyle = 'rgba(60,62,70,0.7)';
      for (var gi = 0; gi < 4; gi++) { var f0 = 0.3 + gi * 0.15, sg2 = gi % 2 ? 0.8 : -0.8; g.beginPath(); g.arc(hx + ca * L * f0 + px * sg2, hy + sa * L * f0 + py * sg2, 0.9, 0, 7); g.fill(); }
    }
    if (a.star && Math.sin(time * 9) > 0.3) {               // stjärnsvärdet glittrar
      var sf = 0.35 + 0.55 * ((Math.sin(time * 2.7) + 1) / 2), sxp = hx + ca * L * sf, syp = hy + sa * L * sf;
      g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.beginPath(); g.moveTo(sxp - 3, syp); g.lineTo(sxp + 3, syp); g.moveTo(sxp, syp - 3); g.lineTo(sxp, syp + 3); g.stroke();
    }
    g.strokeStyle = '#8a6a2a'; g.lineWidth = 3; g.lineCap = 'round';   // parerstång
    g.beginPath(); g.moveTo(bx + px * 5, by + py * 5); g.lineTo(bx - px * 5, by - py * 5); g.stroke();
    if (a.glow) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = a.glow; g.lineWidth = 6;
      g.beginPath(); g.moveTo(bx, by); g.lineTo(hx + ca * L, hy + sa * L); g.stroke(); g.restore();
    }
  }

  // Rustningen växer: 1 bröstplåt, 2 axelskydd, 3 hjälm, 4 blått stål med plym, 5 guld som glimmar
  // Rustningen har fyra delar (0 bröstplåt, 1 hjälm, 2 axelskydd, 3 benskydd) som byggs och byts en i taget.
  var ARMOR_MAT = [{ col: '#e0763a', dark: '#7a3414' }, { col: '#c9d0da', dark: '#545c6a' }, { col: '#f0c94a', dark: '#a8781f' }, { col: '#6ab8ff', dark: '#2a5aa0' }, { col: '#e4ecff', dark: '#5d6fa8' }, { col: '#ff5a4a', dark: '#8a1f1a' }];   // v3.8: månsilver
  var ARMOR_PART = ['Bröstplåt', 'Hjälm', 'Axelskydd', 'Benskydd'];
  function armorPartTier(p, a) { a = a == null ? P.armor : a; if (a > 17) return 5; if (a > 16) return 4; return a < p + 1 ? -1 : Math.min(3, Math.floor((a - p - 1) / 4)); }   // v3.8: 17 = Månrustning
  function drawArmor() {
    var a = P.armor; if (a <= 0) return;
    var bob = P.moving ? Math.abs(Math.cos(P.walk)) * 1.2 : 0, lgw = P.moving ? Math.sin(P.walk) * 5 : 0, x = P.x, y = P.y - bob, M, s;
    g.lineJoin = 'round'; g.lineWidth = 1.2; g.lineCap = 'round';
    var tl = armorPartTier(3);                                   // benskydd
    if (tl >= 0) {
      M = ARMOR_MAT[tl]; g.lineWidth = 3.4;
      for (s = -1; s <= 1; s += 2) {
        var fx2 = x + s * 5 - s * lgw, k1 = 0.45, k2 = 0.9;
        g.strokeStyle = M.dark; g.lineWidth = 4.4; g.beginPath(); g.moveTo(x + (fx2 - x) * k1, y + 3 + 9 * k1 + bob * k1); g.lineTo(x + (fx2 - x) * k2, y + 3 + 9 * k2 + bob * k2); g.stroke();
        g.strokeStyle = M.col; g.lineWidth = 2.8; g.stroke();
      }
      g.lineWidth = 1.2;
    }
    var tc = armorPartTier(0);                                   // bröstplåt
    if (tc >= 0) {
      M = ARMOR_MAT[tc];
      g.beginPath(); g.moveTo(x - 5, y - 9); g.lineTo(x + 5, y - 9); g.lineTo(x + 4, y + 1); g.quadraticCurveTo(x, y + 4, x - 4, y + 1); g.closePath();
      g.fillStyle = M.col; g.fill(); g.strokeStyle = M.dark; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(x - 2.5, y - 7); g.lineTo(x - 2.5, y - 1); g.stroke();
    }
    var ts = armorPartTier(2);                                   // axelskydd
    if (ts >= 0) {
      M = ARMOR_MAT[ts];
      for (s = -1; s <= 1; s += 2) { g.beginPath(); g.ellipse(x + s * 5.5, y - 8, 3.4, 2.6, 0, Math.PI, 0); g.closePath(); g.fillStyle = M.col; g.fill(); g.strokeStyle = M.dark; g.stroke(); }
    }
    var th = armorPartTier(1);                                   // hjälm
    if (th >= 0) {
      M = ARMOR_MAT[th];
      g.beginPath(); g.arc(x, y - 14, 6.3, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(x + 6.3, y - 13); g.lineTo(x - 6.3, y - 13); g.closePath();
      g.fillStyle = M.col; g.fill(); g.strokeStyle = M.dark; g.stroke();
      g.fillStyle = M.dark; g.fillRect(x - 0.8, y - 14, 1.6, 4);
      if (th >= 2) { g.fillStyle = th >= 3 ? '#ff4d6a' : '#e8eef5'; g.beginPath(); g.moveTo(x, y - 20); g.quadraticCurveTo(x + 5, y - 26, x + 1, y - 27); g.quadraticCurveTo(x - 2, y - 24, x, y - 20); g.fill(); }
    }
    var lowest = Math.min(tl, tc, ts, th);                       // hel rustning av guld eller bättre glimmar
    if (lowest >= 2) { g.save(); g.globalCompositeOperation = 'lighter'; glow(x, y - 4, 20, lowest >= 3 ? '120,190,255' : '255,210,80', 0.12 + 0.08 * Math.sin(time * 4)); g.restore(); }
  }

  // Sköld: rak överkant och spets nedåt, emblem efter material (koppar nitar, järn blått kors, guld rött fält, stjärnmalm stjärna).
  function drawShieldShape(cx, cy, sc, tier, lit) {
    var M = ARMOR_MAT[tier];
    g.save(); g.translate(cx, cy); g.scale(sc, sc); g.lineJoin = 'round';
    function path() { g.beginPath(); g.moveTo(-6, -7); g.quadraticCurveTo(0, -9, 6, -7); g.lineTo(6, -1); g.quadraticCurveTo(5.5, 5.5, 0, 9.5); g.quadraticCurveTo(-5.5, 5.5, -6, -1); g.closePath(); }
    path(); g.strokeStyle = 'rgba(10,20,10,0.55)'; g.lineWidth = 3.4; g.stroke();
    g.fillStyle = M.col; g.fill();
    g.save(); path(); g.clip();
    if (tier === 0) {
      g.fillStyle = M.dark; g.fillRect(-7, -2.6, 14, 2.4);
      g.fillStyle = '#ffd08a'; [[-3.6, -5.2], [3.6, -5.2], [-3, 3], [3, 3]].forEach(function (q) { g.beginPath(); g.arc(q[0], q[1], 0.85, 0, 7); g.fill(); });
    } else if (tier === 1) {
      g.fillStyle = '#3d6fb8'; g.fillRect(-1.7, -9, 3.4, 19); g.fillRect(-7, -3.6, 14, 3.4);
    } else if (tier === 2) {
      g.strokeStyle = M.dark; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 10); g.moveTo(-7, -1.4); g.lineTo(7, -1.4); g.stroke();
      g.fillStyle = '#c8324a'; g.beginPath(); g.moveTo(0, -5.4); g.lineTo(3, -1.4); g.lineTo(0, 2.6); g.lineTo(-3, -1.4); g.closePath(); g.fill();   /* röd ädelsten */
      g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(0, -4.4); g.lineTo(1.2, -2.6); g.lineTo(0, -1.8); g.closePath(); g.fill();
    } else if (tier === 4) {                                      // v3.8: Månsköld med en halvmåne
      g.fillStyle = '#6f83b8'; g.beginPath(); g.arc(0, -0.8, 4.4, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-0.6, -0.8, 4, Math.PI * 0.5, Math.PI * 1.5); g.arc(0.9, -0.8, 3.1, Math.PI * 1.5, Math.PI * 0.5, true); g.closePath(); g.fill();
    } else {
      g.fillStyle = '#ffffff'; g.beginPath();
      for (var si = 0; si < 10; si++) { var sa = -Math.PI / 2 + si * Math.PI / 5, sr = si % 2 ? 1.8 : 4.2; g.lineTo(Math.cos(sa) * sr, -0.5 + Math.sin(sa) * sr); }
      g.closePath(); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-6, -8, 2, 13);   /* glans */
    g.restore();
    if (tier < 2) { g.fillStyle = '#d9b24a'; g.beginPath(); g.arc(0, -1.4, 1.7, 0, 7); g.fill(); g.strokeStyle = M.dark; g.lineWidth = 0.6; g.stroke(); }
    path(); g.lineWidth = 1.4; g.strokeStyle = lit ? '#ffffff' : M.dark; g.stroke();
    if (tier >= 2) { g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, tier === 4 ? 15 : 12, tier === 4 ? '215,230,255' : tier === 3 ? '120,190,255' : '255,210,80', (tier === 4 ? 0.2 : 0.14) + 0.06 * Math.sin(time * 4)); g.restore(); }
    if (tier === 3 && Math.sin(time * 7) > 0.4) { g.strokeStyle = '#ffffff'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(2, -6); g.lineTo(5, -6); g.moveTo(3.5, -7.5); g.lineTo(3.5, -4.5); g.stroke(); }
    g.restore();
  }
  // Båge: ang = skjutriktning, L = halva längden, pull 0-1 drar strängen bakåt, nocked = pil på strängen.
  var BOW_COL = [null, { limb: '#a8743c', dark: '#5e3b18' }, { limb: '#c9d0da', dark: '#545c6a' }, { limb: '#f0c94a', dark: '#a8781f' }, { limb: '#e4ecff', dark: '#5d6fa8' }, { limb: '#ff5a4a', dark: '#8a1f1a' }];   // v3.8: Månbåge, v3.10: röd stjärnbåge
  function drawBowShape(cx, cy, ang, L, tier, pull, nocked) {
    var B = BOW_COL[Math.max(1, Math.min(5, tier))], dx = Math.cos(ang), dy = Math.sin(ang), px = -dy, py = dx, back = L * 0.42;
    var t1x = cx + px * L - dx * back, t1y = cy + py * L - dy * back, t2x = cx - px * L - dx * back, t2y = cy - py * L - dy * back;
    var nx = cx - dx * (back + pull * 5), ny = cy - dy * (back + pull * 5);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(245,245,235,0.95)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(t1x, t1y); g.lineTo(nx, ny); g.lineTo(t2x, t2y); g.stroke();
    if (nocked) {
      var ax = cx + dx * L * 0.55, ay = cy + dy * L * 0.55;
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(nx, ny); g.lineTo(ax, ay); g.stroke();
      g.fillStyle = '#e1e4ea'; g.beginPath(); g.moveTo(ax + dx * 3, ay + dy * 3); g.lineTo(ax + px * 1.6, ay + py * 1.6); g.lineTo(ax - px * 1.6, ay - py * 1.6); g.closePath(); g.fill();
    }
    function limbs() {
      g.beginPath(); g.moveTo(t1x, t1y);
      g.quadraticCurveTo(cx + px * L * 0.75 + dx * L * 0.14, cy + py * L * 0.75 + dy * L * 0.14, cx, cy);
      g.quadraticCurveTo(cx - px * L * 0.75 + dx * L * 0.14, cy - py * L * 0.75 + dy * L * 0.14, t2x, t2y);
    }
    limbs(); g.strokeStyle = 'rgba(10,20,10,0.6)'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = B.limb; g.lineWidth = 2.3; g.stroke();
    g.strokeStyle = B.dark; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + px * 2, cy + py * 2); g.lineTo(cx - px * 2, cy - py * 2); g.stroke();   /* handtag */
    g.fillStyle = B.dark; g.beginPath(); g.arc(t1x, t1y, 1.1, 0, 7); g.arc(t2x, t2y, 1.1, 0, 7); g.fill();
    if (tier >= 3) { g.save(); g.globalCompositeOperation = 'lighter'; glow(cx, cy, L * 1.2, tier >= 4 ? '215,230,255' : '255,210,80', tier >= 4 ? 0.24 : 0.16); g.restore(); }
  }
  function drawQuiver(x, y, s, n) {                              // koger på ryggen med fjädrar som sticker upp
    g.save(); g.translate(x, y); g.rotate(-s * 0.5);
    var k = Math.min(3, n);
    for (var i = 0; i < k; i++) {
      var ox = (i - (k - 1) / 2) * 2.2;
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 1; g.beginPath(); g.moveTo(ox, -4); g.lineTo(ox, -8); g.stroke();
      g.fillStyle = i % 2 ? '#f4f4f4' : '#e0503a'; g.beginPath(); g.moveTo(ox, -7); g.lineTo(ox - 1.4, -10.5); g.lineTo(ox + 1.4, -10.5); g.closePath(); g.fill();
    }
    rr(g, -3, -5, 6, 11, 1.5); g.fillStyle = '#7a4a22'; g.fill(); g.strokeStyle = 'rgba(10,20,10,0.6)'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = '#c9a06a'; g.beginPath(); g.moveTo(-3, -2); g.lineTo(3, -2); g.moveTo(-3, 3); g.lineTo(3, 3); g.stroke();
    g.restore();
  }

  function drawPlayer() {
    var pw = power(), armed;
    if (P.sword === 0) armed = { len: Math.max(20, reach() - 9) };   // v3.8: spetsen når så långt som slaget träffar
    else { var sl = swordLook(P.sword); armed = { sword: true, len: reach() - 9, col: sl.col, edge: sl.edge, glow: sl.glow, wood: sl.wood, star: sl.star }; }
    shadow(P.x, P.y + 12, 9, 0.32);
    var faded = P.inv > 0 && state === 'play' && Math.floor(time * 20) % 2;
    g.save(); if (faded) g.globalAlpha = 0.35;
    // kraften syns som ett sken som växer med styrkan (gnistorna kommer från update)
    if (pw >= 1 || P.pu > 0) {
      var pk = P.pu > 0 ? P.pu / 0.6 : 0, pulse = 0.85 + 0.15 * Math.sin(time * 3);
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(P.x, P.y - 3, 18 + Math.min(pw, 12) * 2 + pk * 22, '255,225,77', (Math.min(0.05 + 0.025 * pw, 0.3) + pk * 0.45) * pulse);
      g.restore();
    }
    // svepbåge när man slår
    if (P.swing > 0 && !(P.spinT > 0)) {
      var k = P.swing / 0.18, a0 = Math.atan2(P.fy, P.fx);
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,250,220,' + (0.45 * k) + ')'; g.lineWidth = 7 * k + 1;
      g.beginPath(); g.arc(P.x, P.y - 2, reach() * 0.92, a0 - 0.9 + (1 - k) * 0.6, a0 + 0.3 + (1 - k) * 0.9); g.stroke();
      g.restore();
    }
    var sd = P.fx >= 0 ? 1 : -1, bobP = P.moving ? Math.abs(Math.cos(P.walk)) * 1.2 : 0, shooting = P.bow > 0 && P.shotT > 0, offH = null;
    if (P.bow > 0 && P.arrows > 0) drawQuiver(P.x - sd * 4, P.y - 5 - bobP, sd, P.arrows);                    // på ryggen, bakom kroppen
    if (P.bow > 0 && !shooting) drawBowShape(P.x - sd * 2, P.y - 4 - bobP, sd > 0 ? Math.PI + 0.9 : -0.9, 10, P.bow, 0, false);
    if (P.shield > 0 && !P.blocking && !(P.bashT > 0)) drawShieldShape(P.x - sd * 5, P.y - 3 - bobP, 0.7, P.shield - 1, false);
    var hxP = P.x + P.fx * 9, hyP = P.y - 2 - bobP + P.fy * 6, pull = shooting ? clamp((P.shotT - 0.2) / 0.15, 0, 1) : 0;
    var shX = P.x + P.fx * 9, shY = P.y - 5 - bobP + P.fy * 5, bf = Math.max(0, P.blockFlash);
    if (shooting) offH = { x: hxP - P.fx * (4.6 + pull * 5), y: hyP - P.fy * (4.6 + pull * 5) };   // handen på strängen
    else if (P.blocking) offH = { x: shX, y: shY + 2 };
    if (P.spinT > 0) spinStick(P.x, P.y, spinAngle(), armed);      // v3.7.3: hela gubben snurrar med svärdet
    else stick(P.x, P.y, P.fx, P.fy, P.swing, (shooting || P.fish) ? null : armed, P.walk, P.moving, offH);
    drawArmor();
    if (shooting) drawBowShape(hxP, hyP, Math.atan2(P.fy, P.fx), 11, P.bow, pull, pull > 0);
    if (P.fish) drawRodLine(hxP, hyP);
    if (P.shield > 0 && P.bashT > 0 && !P.blocking) {          // v3.7.2: knuff, skölden stöts framåt och lyser
      var bkk = P.bashT / 0.3, push = Math.sin((1 - bkk) * Math.PI) * 10;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(shX + P.fx * push, shY + P.fy * push, 26, '170,220,255', 0.6 * bkk); g.restore();
      drawShieldShape(shX + P.fx * push, shY + P.fy * push, 1.15, P.shield - 1, true);
    }
    if (P.shield > 0 && P.blocking) {                          // skölden uppe framför
      g.save(); g.globalCompositeOperation = 'lighter'; glow(shX, shY, 16 + bf * 40, '230,245,255', 0.18 + bf * 1.6); g.restore();
      drawShieldShape(shX, shY, 1, P.shield - 1, bf > 0);
    }
    if (P.slow > 0) {                                          // fast i nät
      g.save(); g.globalAlpha = Math.min(1, P.slow); g.strokeStyle = 'rgba(235,235,245,0.85)'; g.lineWidth = 1;
      for (var wi = 0; wi < 5; wi++) { var wa = wi * 1.26; g.beginPath(); g.moveTo(P.x + Math.cos(wa) * 14, P.y - 2 + Math.sin(wa) * 14); g.lineTo(P.x - Math.cos(wa) * 14, P.y - 2 - Math.sin(wa) * 14); g.stroke(); }
      g.beginPath(); g.arc(P.x, P.y - 2, 9, 0, 7); g.stroke(); g.restore();
    }
    g.restore();
  }

  function drawRodLine(hx, hy) {                                 // fiskespö, lina och flöte
    var f = P.fish, dx = f.x - hx, dy = f.y - hy, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    var tx = hx + ux * 18, ty = hy + uy * 10 - 12, bite = f.phase === 'bite', by = f.y + (bite ? 2.5 : Math.sin(time * 3) * 1.2);
    g.lineCap = 'round'; g.strokeStyle = 'rgba(10,20,10,0.55)'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(hx, hy); g.lineTo(tx, ty); g.stroke();
    g.strokeStyle = '#a8743c'; g.lineWidth = 1.8; g.stroke();
    g.strokeStyle = 'rgba(240,240,240,0.85)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + f.x) / 2, Math.max(ty, by) + 6, f.x, by - 3); g.stroke();
    var rr2 = (time * (bite ? 24 : 8)) % 10 + 3;
    g.strokeStyle = 'rgba(255,255,255,' + (bite ? 0.75 : 0.3) + ')'; g.lineWidth = 1; g.beginPath(); g.ellipse(f.x, by + 2, rr2, rr2 * 0.4, 0, 0, 7); g.stroke();
    g.fillStyle = '#e53b3b'; g.beginPath(); g.arc(f.x, by - 1, 2.8, Math.PI, 0); g.fill();
    if (!bite) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(f.x, by - 1, 2.8, 0, Math.PI); g.fill(); }
    if (bite) {                                                  // napp! gul pratbubbla
      var ey3 = P.y - 36 + Math.sin(time * 14) * 1.5;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(P.x, ey3, 16, '255,225,77', 0.45); g.restore();
      g.fillStyle = PAL.bolt; g.beginPath(); g.arc(P.x, ey3, 8, 0, 7); g.fill();
      g.fillStyle = '#1a2a1a'; g.font = 'bold 13px ' + TXT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', P.x, ey3 + 1); g.textAlign = 'left';
    }
  }
  function drawEHint() {                                         // liten lapp ovanför gubben: vad E gör här
    if (state !== 'play') return;
    if (backPos && level >= 2 && Math.hypot(backPos.x - P.x, backPos.y - P.y) < 80) {
      g.font = 'bold 12px ' + TXT; var bt = 'Tillbaka till nivå ' + (level - 1), bw = g.measureText(bt).width + 14;
      tag(backPos.x - bw / 2 + 12, backPos.y - 38, bw, 18); g.fillStyle = '#bff4fb'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(bt, backPos.x + 12, backPos.y - 29); g.textAlign = 'left';
    }
    if (touchMode || P.fish) return;
    var mode = eMode(), txt = mode === 'skin' ? 'E: flå' : mode === 'fish' ? 'E: fiska' : null;
    if (!txt) return;
    g.font = 'bold 12px ' + TXT; var w = g.measureText(txt).width + 14;
    tag(P.x - w / 2, P.y - 46, w, 18); g.fillStyle = PAL.chalk; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, P.x, P.y - 37); g.textAlign = 'left';
  }
  var PREY_COL = { rabbit: ['#a8774a', '#5e3b18'], hare: ['#f2f2ee', '#8a909a'], lizard: ['#9bb34a', '#4e5e1f'], salamander: ['#e2552a', '#6a1a0a'] };
  function drawPrey() {
    prey.forEach(function (p) {
      var col = PREY_COL[p.kind], hopY = p.moving ? -Math.abs(Math.sin(p.hop)) * 4 : 0;
      shadow(p.x, p.y + 7, 7, 0.25);
      g.save(); g.translate(p.x, p.y + hopY); if (p.fx < 0) g.scale(-1, 1); if (p.dead) g.rotate(Math.PI / 2 * 0.9);
      g.lineWidth = 1; g.strokeStyle = col[1]; g.fillStyle = col[0];
      if (p.kind === 'rabbit' || p.kind === 'hare') {
        g.beginPath(); g.ellipse(0, 0, 7, 5, 0, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.arc(6, -3, 3.6, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(4.6, -9, 1.4, 4, -0.25, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(7.4, -8.6, 1.4, 4, 0.25, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-7, -1, 2, 0, 7); g.fill();
      } else {
        g.lineWidth = 2.6; g.strokeStyle = col[0]; g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-11, 1, -15, 4); g.stroke();   /* svans */
        g.lineWidth = 1.6; g.strokeStyle = col[1];
        g.beginPath(); g.moveTo(-3, 2); g.lineTo(-5, 6); g.moveTo(3, 2); g.lineTo(5, 6); g.moveTo(-3, -2); g.lineTo(-5, -5); g.moveTo(3, -2); g.lineTo(5, -5); g.stroke();
        g.lineWidth = 1; g.fillStyle = col[0]; g.beginPath(); g.ellipse(0, 0, 7, 3.2, 0, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(8, 0, 3.4, 2.4, 0, 0, 7); g.fill(); g.stroke();
        g.fillStyle = p.kind === 'salamander' ? '#1a1a1a' : '#6f8a2a'; g.beginPath(); g.arc(-2, 0, 1, 0, 7); g.arc(2, -0.5, 1, 0, 7); g.fill();
      }
      if (p.dead) { g.strokeStyle = '#1a1a1a'; g.lineWidth = 1; var exx = p.kind === 'rabbit' || p.kind === 'hare' ? 7 : 9, eyy = p.kind === 'rabbit' || p.kind === 'hare' ? -3.5 : -0.6; g.beginPath(); g.moveTo(exx - 1, eyy - 1); g.lineTo(exx + 1, eyy + 1); g.moveTo(exx + 1, eyy - 1); g.lineTo(exx - 1, eyy + 1); g.stroke(); }
      else { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(p.kind === 'rabbit' || p.kind === 'hare' ? 7.3 : 9, p.kind === 'rabbit' || p.kind === 'hare' ? -3.6 : -0.6, 0.9, 0, 7); g.fill(); }
      g.restore();
    });
  }

  function eyes(x, y, gap, r, pr) {
    var d = Math.hypot(P.x - x, P.y - y) || 1, lx = (P.x - x) / d * r * 0.45, ly = (P.y - y) / d * r * 0.45;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - gap, y, r, 0, 7); g.arc(x + gap, y, r, 0, 7); g.fill();
    g.fillStyle = '#111'; g.beginPath(); g.arc(x - gap + lx, y + ly, pr, 0, 7); g.arc(x + gap + lx, y + ly, pr, 0, 7); g.fill();
  }

  function drawStuns() {                                       // v3.6: små stjärnor över yra monster
    mons.forEach(function (m) {
      if (!(m.stunT > 0)) return;
      for (var i = 0; i < 3; i++) {
        var a = time * 6 + i * 2.094, x = m.x + Math.cos(a) * (m.r + 3), y = m.y - m.r - 8 + Math.sin(a) * 3;
        g.fillStyle = i === 0 ? PAL.bolt : '#fff6c4'; g.beginPath();
        for (var k = 0; k < 10; k++) { var rr2 = k % 2 ? 1.4 : 3.4, b = k * 0.628 - 1.571; g.lineTo(x + Math.cos(b) * rr2, y + Math.sin(b) * rr2); }
        g.closePath(); g.fill();
      }
    });
  }
  // v3.7.1: monstren får världens färger och en liten detalj (löv, sand, frost, glöd). null = grundfärgerna i config.
  var MON_LOOK = [
    null,
    { slime: '#3f9e3a', bat: '#5d7d34', spider: '#3e4f26', ghost: '#c4ecd0', brute: '#5f8a3a', deco: 'leaf' },
    { slime: '#d8b25a', bat: '#a8763e', spider: '#8a5a2e', ghost: '#f0e0b6', brute: '#c47e3e', deco: 'sand' },
    { slime: '#9fd6f4', bat: '#cfdcea', spider: '#6f82a6', ghost: '#eaf7ff', brute: '#e6edf4', deco: 'frost' },
    { slime: '#ff6a2a', bat: '#5a2626', spider: '#2a1818', ghost: '#ffb35a', brute: '#4a3838', deco: 'magma' }
  ];
  function monBase(m) { var L = MON_LOOK[biome.i]; return (L && L[m.type]) || C.monsters[m.type].color; }
  function monDeco(m) {
    var L = MON_LOOK[biome.i], dc = L && L.deco; if (!dc) return;
    var t = m.type, top = t === 'slime' ? m.y + 2 - m.r * 0.8 : t === 'brute' ? m.y - m.r + 2 : t === 'bat' ? m.y - 6 : t === 'spider' ? m.y - 9 : m.y - 11;
    if (dc === 'leaf') {                                         // Djungeln: ett blad på huvudet
      if (t === 'ghost' || t === 'bat') return;
      g.save(); g.translate(m.x + 3, top - 1); g.rotate(-0.5 + Math.sin(time * 3 + m.ph) * 0.15);
      g.fillStyle = '#86e05a'; g.beginPath(); g.ellipse(0, -5, 3.4, 6, 0, 0, 7); g.fill();
      g.strokeStyle = '#3c7a26'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 1); g.lineTo(0, -9); g.stroke(); g.restore();
    } else if (dc === 'sand') {                                  // Öknen: mörkare fläckar och en liten tagg
      g.fillStyle = 'rgba(90,50,10,0.35)';
      [[-0.4, 0.1, 2.4], [0.35, -0.2, 1.8], [0.1, 0.45, 1.6]].forEach(function (q) { g.beginPath(); g.arc(m.x + q[0] * m.r, m.y + 2 + q[1] * m.r, q[2], 0, 7); g.fill(); });
      if (t === 'slime' || t === 'brute') { g.fillStyle = '#7a4a1a'; g.beginPath(); g.moveTo(m.x - 3, top + 2); g.lineTo(m.x, top - 6); g.lineTo(m.x + 3, top + 2); g.closePath(); g.fill(); }
    } else if (dc === 'frost') {                                 // Snölandet: iskristaller ovanpå och vit kant
      g.fillStyle = 'rgba(255,255,255,0.95)'; g.strokeStyle = 'rgba(120,180,220,0.9)'; g.lineWidth = 0.8;
      [-5, 0, 5].forEach(function (dx, j) { var h = j === 1 ? 7 : 5; g.beginPath(); g.moveTo(m.x + dx - 2.2, top + 2); g.lineTo(m.x + dx, top + 2 - h); g.lineTo(m.x + dx + 2.2, top + 2); g.closePath(); g.fill(); g.stroke(); });
    } else if (dc === 'magma') {                                 // Lavalandet: glöd, och en liten eldflamma på huvudet (v3.10: förut sprickor som täckte ögonen)
      g.save(); g.globalCompositeOperation = 'lighter'; glow(m.x, m.y, m.r * 1.7, '255,110,40', 0.28 + 0.08 * Math.sin(time * 4 + m.ph)); g.restore();
      if (t !== 'slime' && t !== 'brute') return;
      var fl = Math.sin(time * 9 + m.ph), big = t === 'brute', h = (big ? 10 : 8) + fl * 1.6, w = big ? 4.6 : 3.8, fx = m.x + Math.sin(time * 6 + m.ph) * 0.8, fy = top + 2;
      g.save(); g.globalCompositeOperation = 'lighter'; glow(fx, fy - h * 0.5, h * 1.3, '255,140,40', 0.4); g.restore();
      [[1, '#ff5a1a'], [0.68, '#ffa630'], [0.38, '#fff0a0']].forEach(function (q) {   // tre lager: röd, orange, ljusgul kärna
        var s = q[0]; g.fillStyle = q[1]; g.beginPath(); g.moveTo(fx - w * s, fy);
        g.quadraticCurveTo(fx - w * s, fy - h * s * 0.55, fx + fl * 0.9 * s, fy - h * s);
        g.quadraticCurveTo(fx + w * s, fy - h * s * 0.55, fx + w * s, fy);
        g.quadraticCurveTo(fx, fy + w * s * 0.7, fx - w * s, fy); g.closePath(); g.fill();
      });
    }
  }
  function drawMonsters() {
    mons.forEach(function (m) {
      var d = m.type === 'boss' ? { color: biome.bossColor } : { color: monBase(m) }, flash = m.hit > 0, white = flash && FXC.flash !== false;   // v3.7.1: färg efter värld
      var col = white ? '#ffffff' : flash ? shade(d.color, 0.35) : d.color;
      if (m.type === 'boss' && (m.ai === 'windCharge' || m.ai === 'windSlam') && Math.sin(time * 25) > 0) col = '#ff6b5a';   // varning
      var k = clamp(m.pop / 0.18, 0, 1), e = easeOutBack(k), sx = 1, sy = 1;
      if (k < 1) { sx = 1.3 + (1 - 1.3) * e; sy = 0.7 + (1 - 0.7) * e; }
      var fly = (m.type === 'bat' || m.type === 'ghost') ? 6 + Math.sin(time * 4 + m.ph) * 2 : 0;
      shadow(m.x, m.y + m.r * 0.85 + (fly ? 4 : 0), m.r * (fly ? 0.7 : 1), fly ? 0.2 : 0.3);
      if (m.elite) { g.save(); g.globalCompositeOperation = 'lighter'; glow(m.x, m.y - fly, m.r * 2.2, '200,120,255', 0.32 + 0.1 * Math.sin(time * 5 + m.ph)); g.restore(); }
      g.save(); g.translate(m.x, m.y + m.r); g.scale(sx, sy); g.translate(-m.x, -(m.y + m.r) - fly);
      if (m.type === 'boss') { drawBoss(m, white); } else if (m.type === 'slime') {
        var wob = 0.8 + 0.1 * Math.sin(time * 6 + m.ph), r = m.r, cy = m.y + 2;
        var gr = g.createRadialGradient(m.x - r * 0.4, cy - r * 0.5, 1, m.x, cy, r * 1.2);
        gr.addColorStop(0, shade(col, 0.45)); gr.addColorStop(1, shade(col, -0.3));
        g.fillStyle = gr; g.beginPath(); g.ellipse(m.x, cy, r, r * wob, 0, 0, 7); g.fill();
        g.strokeStyle = shade(d.color, -0.6); g.lineWidth = 1.6; g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.ellipse(m.x - r * 0.45, cy - r * 0.45 * wob, r * 0.25, r * 0.15, -0.5, 0, 7); g.fill();
        eyes(m.x, cy - 2, 4, 2.6, 1.3);
      } else if (m.type === 'bat') {
        var f = Math.sin(time * 18 + m.ph), wing = white ? '#eeeeee' : shade(d.color, -0.35);
        g.fillStyle = wing; g.strokeStyle = shade(d.color, -0.7); g.lineWidth = 1;
        [-1, 1].forEach(function (s) {
          g.beginPath(); g.moveTo(m.x + s * 3, m.y - 2);
          g.quadraticCurveTo(m.x + s * 10, m.y - 12 - f * 6, m.x + s * 17, m.y - 5 - f * 6);
          g.lineTo(m.x + s * 13, m.y + 1 - f * 2); g.lineTo(m.x + s * 10, m.y - 1 - f * 1.5); g.lineTo(m.x + s * 6, m.y + 3); g.closePath();
          g.fill(); g.stroke();
        });
        g.fillStyle = col; g.beginPath(); g.ellipse(m.x, m.y, 6, 7, 0, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(m.x - 4, m.y - 5); g.lineTo(m.x - 3, m.y - 10); g.lineTo(m.x - 1, m.y - 6);
        g.moveTo(m.x + 4, m.y - 5); g.lineTo(m.x + 3, m.y - 10); g.lineTo(m.x + 1, m.y - 6); g.fill();
        g.fillStyle = '#ff4d4d'; g.beginPath(); g.arc(m.x - 2.3, m.y - 2, 1.6, 0, 7); g.arc(m.x + 2.3, m.y - 2, 1.6, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.fillRect(m.x - 2, m.y + 2.5, 1, 2); g.fillRect(m.x + 1, m.y + 2.5, 1, 2);
      } else if (m.type === 'spider') {
        var lgp = Math.sin(time * 14 + m.ph) * 2;
        g.strokeStyle = shade(d.color, -0.4); g.lineWidth = 1.6; g.lineCap = 'round';
        for (var li = 0; li < 4; li++) {
          for (var sd = -1; sd <= 1; sd += 2) {
            var ly = m.y - 4 + li * 3, o = li % 2 ? lgp : -lgp;
            g.beginPath(); g.moveTo(m.x + sd * 4, ly); g.quadraticCurveTo(m.x + sd * 11, ly - 6 + o, m.x + sd * 14, ly + 4 + o); g.stroke();
          }
        }
        g.fillStyle = col; g.beginPath(); g.ellipse(m.x, m.y + 4, 7, 8, 0, 0, 7); g.fill();
        g.fillStyle = shade(col, 0.15); g.beginPath(); g.arc(m.x, m.y - 5, 5, 0, 7); g.fill();
        g.fillStyle = '#ff3b3b'; [-2.5, -1, 1, 2.5].forEach(function (ex) { g.beginPath(); g.arc(m.x + ex, m.y - 6, 0.9, 0, 7); g.fill(); });
        g.fillStyle = '#d6203f'; g.beginPath(); g.moveTo(m.x, m.y + 1); g.lineTo(m.x + 2.5, m.y + 4); g.lineTo(m.x, m.y + 7); g.lineTo(m.x - 2.5, m.y + 4); g.closePath(); g.fill();
      } else if (m.type === 'ghost') {
        var wv = time * 6 + m.ph;
        g.globalAlpha = 0.72 + 0.15 * Math.sin(time * 3 + m.ph);
        g.fillStyle = col; g.beginPath(); g.moveTo(m.x - 10, m.y + 8); g.lineTo(m.x - 10, m.y - 2); g.arc(m.x, m.y - 2, 10, Math.PI, 0); g.lineTo(m.x + 10, m.y + 8);
        for (var wi2 = 0; wi2 < 4; wi2++) { var wx = m.x + 10 - (wi2 + 0.5) * 5; g.quadraticCurveTo(wx + 1, m.y + 12 + Math.sin(wv + wi2) * 2, wx - 2.5, m.y + 8); }
        g.closePath(); g.fill(); g.strokeStyle = 'rgba(80,90,140,0.6)'; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = '#1a1a2e'; g.beginPath(); g.ellipse(m.x - 3.5, m.y - 3, 2, 3, 0, 0, 7); g.ellipse(m.x + 3.5, m.y - 3, 2, 3, 0, 0, 7); g.fill();
        g.beginPath(); g.ellipse(m.x, m.y + 3, 2, 1.6, 0, 0, 7); g.fill();
        g.globalAlpha = 1;
      } else {
        var r2 = m.r, arm = Math.sin(time * 5 + m.ph) * 2;
        g.fillStyle = shade(d.color, -0.25); g.strokeStyle = shade(d.color, -0.65); g.lineWidth = 1.6;
        g.beginPath(); g.arc(m.x - r2 - 2, m.y + 3 + arm, 5, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.arc(m.x + r2 + 2, m.y + 3 - arm, 5, 0, 7); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(m.x, m.y + 1, r2 * 1.05, r2 * 0.95, 0, 0, 7);   // rund kropp, ingen låda
        var bg = g.createLinearGradient(0, m.y - r2, 0, m.y + r2); bg.addColorStop(0, shade(col, 0.25)); bg.addColorStop(1, shade(col, -0.35));
        g.fillStyle = bg; g.fill(); g.stroke();
        g.fillStyle = '#efe3c4'; [-1, 1].forEach(function (s) {           // horn
          g.beginPath(); g.moveTo(m.x + s * (r2 - 6), m.y - r2 + 1); g.quadraticCurveTo(m.x + s * (r2 + 2), m.y - r2 - 4, m.x + s * (r2 + 1), m.y - r2 - 10);
          g.lineTo(m.x + s * (r2 - 1), m.y - r2 + 2); g.closePath(); g.fill();
        });
        g.fillStyle = '#ffd23f'; g.fillRect(m.x - 8, m.y - 5, 5, 4); g.fillRect(m.x + 3, m.y - 5, 5, 4);
        g.fillStyle = '#1a0a0a'; g.fillRect(m.x - 6, m.y - 4, 2, 2.5); g.fillRect(m.x + 4, m.y - 4, 2, 2.5);
        g.strokeStyle = '#1a0a0a'; g.lineWidth = 2; g.beginPath();
        g.moveTo(m.x - 9, m.y - 8); g.lineTo(m.x - 3, m.y - 6); g.moveTo(m.x + 9, m.y - 8); g.lineTo(m.x + 3, m.y - 6); g.stroke();
        g.fillStyle = '#2a0c0c'; rr(g, m.x - 6, m.y + 3, 12, 5, 2); g.fill();
        g.fillStyle = '#fff'; g.fillRect(m.x - 4, m.y + 3, 2, 2); g.fillRect(m.x + 2, m.y + 3, 2, 2);
      }
      if (m.type !== 'boss' && !white) monDeco(m);
      g.restore();
      if (m.type === 'boss') drawBossExtras(m);
      if (m.hp < m.maxHp && m.type !== 'boss') {
        var bw = 26, bx = m.x - bw / 2, by = m.y - m.r - 12 - fly;
        rr(g, bx - 1, by - 1, bw + 2, 6, 3); g.fillStyle = 'rgba(20,5,5,0.85)'; g.fill();
        var hpk = Math.max(0, m.hp / m.maxHp);
        if (hpk > 0) { rr(g, bx, by, bw * hpk, 4, 2); g.fillStyle = hpk > 0.5 ? '#ff6b5a' : '#ff3b3b'; g.fill(); }
      }
    });
  }

  function heartPath(c, x, y, s) {
    c.beginPath(); c.moveTo(x, y + s * 0.8);
    c.bezierCurveTo(x - s * 1.4, y - s * 0.2, x - s * 0.6, y - s * 1.2, x, y - s * 0.4);
    c.bezierCurveTo(x + s * 0.6, y - s * 1.2, x + s * 1.4, y - s * 0.2, x, y + s * 0.8);
  }
  function crystalShape(x, y, s) {
    g.fillStyle = '#3cb8d8'; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x + 7 * s, y); g.lineTo(x, y + 10 * s); g.closePath(); g.fill();
    g.fillStyle = '#9ff3ff'; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x - 7 * s, y); g.lineTo(x, y + 10 * s); g.closePath(); g.fill();
    g.fillStyle = '#e4fdff'; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x - 3.5 * s, y - 3 * s); g.lineTo(x + 3.5 * s, y - 3 * s); g.closePath(); g.fill();
    g.strokeStyle = '#1b6f85'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - 10 * s); g.lineTo(x + 7 * s, y); g.lineTo(x, y + 10 * s); g.lineTo(x - 7 * s, y); g.closePath(); g.stroke();
  }
  function meatShape(x, y, s) {
    g.save(); g.translate(x, y); g.rotate(-0.5); g.scale(s, s);
    g.fillStyle = '#efe6d2'; g.strokeStyle = '#6b5a40'; g.lineWidth = 1;
    g.fillRect(-11, -1.5, 8, 3); g.beginPath(); g.arc(-11, -2, 2, 0, 7); g.arc(-11, 2, 2, 0, 7); g.fill();
    var mgr = g.createRadialGradient(1, -2, 1, 2, 0, 9); mgr.addColorStop(0, '#e07a4a'); mgr.addColorStop(1, '#8a3a1e');
    g.fillStyle = mgr; g.beginPath(); g.ellipse(2, 0, 8, 6.5, 0, 0, 7); g.fill(); g.strokeStyle = '#5a220f'; g.stroke();
    g.fillStyle = 'rgba(255,230,200,0.5)'; g.beginPath(); g.ellipse(0, -3, 3, 1.4, -0.3, 0, 7); g.fill();
    g.restore();
  }

  function drawItems() {
    items.forEach(function (it) {
      var bob = Math.sin(time * 4 + it.x) * 2;
      shadow(it.x, it.y + 9, 6 - bob * 0.4, 0.25);
      if (it.t === 'meat') meatShape(it.x, it.y + bob, 1);
      else if (it.t === 'heart') {
        var hs = 9 * (1 + 0.07 * Math.sin(time * 6));
        heartPath(g, it.x, it.y + bob, hs);
        var hg = g.createLinearGradient(0, it.y - 9, 0, it.y + 9); hg.addColorStop(0, '#ff8a9c'); hg.addColorStop(1, '#d6203f');
        g.fillStyle = hg; g.fill(); g.strokeStyle = '#6a0a1c'; g.lineWidth = 1.3; g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(it.x - 4, it.y + bob - 4, 2.2, 1.3, -0.6, 0, 7); g.fill();
      } else if (it.t === 'ore') iconMetal(it.x, it.y + bob, it.k || 0);
      else if (it.t === 'moon') moonShape(it.x, it.y + bob, 1);
      else if (it.t === 'arrows') { iconArrowSmall(it.x - 3, it.y + bob); iconArrowSmall(it.x + 3, it.y + bob + 2); }
      else if (it.t === 'flax') { g.save(); g.translate(it.x, it.y + bob); g.scale(1.3, 1.3); iconFlaxS(0, 0); g.restore(); }
      else crystalShape(it.x, it.y + bob, 1);
    });
  }

  function drawPuzzle() {                                       // kista, runstenar, plattor, block och spak
    var pz = puzzle; if (!pz) return;
    var ch = pz.chest;
    if (!ch.taken) {
      shadow(ch.x, ch.y + 9, 11, 0.3);
      rr(g, ch.x - 11, ch.y - 7, 22, 15, 3); g.fillStyle = '#8a5a2b'; g.fill(); g.strokeStyle = '#3a220c'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#d9b24a'; g.fillRect(ch.x - 11, ch.y - 2, 22, 2.5); g.fillRect(ch.x - 1.5, ch.y - 4, 3, 6);
      if (pz.solved) { g.save(); g.globalCompositeOperation = 'lighter'; glow(ch.x, ch.y, 26, '255,210,80', 0.35 + 0.15 * Math.sin(time * 5)); g.restore(); }
    }
    if (pz.kind === 'runes') {
      pz.runes.forEach(function (ru, i) {
        shadow(ru.x, ru.y + 11, 8, 0.3);
        rr(g, ru.x - 7, ru.y - 12, 14, 22, 5); g.fillStyle = '#7b7f86'; g.fill(); g.strokeStyle = '#3a3c41'; g.lineWidth = 1.5; g.stroke();
        var lit = ru.lit > 0, bad = ru.bad > 0;
        if (lit || bad || pz.solved) { g.save(); g.globalCompositeOperation = 'lighter'; glow(ru.x, ru.y - 2, 22, bad ? '255,70,70' : '255,225,77', pz.solved && !lit ? 0.22 : 0.6); g.restore(); }
        g.strokeStyle = bad ? '#ff6b6b' : (lit || pz.solved) ? PAL.bolt : '#c9ccd2'; g.lineWidth = 2; g.lineCap = 'round';
        runeGlyph(ru.x, ru.y - 2, i);
      });
    } else {
      pz.plates.forEach(function (pl) {
        var cx = (pl.tx + 0.5) * TS, cy = (pl.ty + 0.5) * TS, on = !!blockAt(pl.tx, pl.ty);
        g.fillStyle = on ? '#ffe14d' : '#8a8f99'; g.beginPath(); g.ellipse(cx, cy + 2, 11, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#3a3c41'; g.lineWidth = 1.5; g.stroke();
        if (on) { g.save(); g.globalCompositeOperation = 'lighter'; glow(cx, cy, 20, '255,225,77', 0.35); g.restore(); }
      });
      var lv = pz.lever, la = lv.flip > 0 ? 0.7 : -0.6;
      g.fillStyle = '#5c6069'; rr(g, lv.x - 7, lv.y + 3, 14, 7, 2); g.fill();
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(lv.x, lv.y + 6); g.lineTo(lv.x + Math.sin(la) * 13, lv.y + 6 - Math.cos(la) * 13); g.stroke();
      g.fillStyle = '#ff4d6a'; g.beginPath(); g.arc(lv.x + Math.sin(la) * 13, lv.y + 6 - Math.cos(la) * 13, 3.4, 0, 7); g.fill();
      pz.blocks.forEach(function (b) {
        var bx = b.tx * TS + b.ox, by = b.ty * TS + b.oy;
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(bx + 4, by + TS - 5, TS - 4, 5);
        rr(g, bx + 2, by + 1, TS - 4, TS - 4, 4);
        var gr = g.createLinearGradient(0, by, 0, by + TS);
        if (pz.ice) { gr.addColorStop(0, '#eaf8ff'); gr.addColorStop(1, '#7fb8e0'); } else { gr.addColorStop(0, '#b4b8c2'); gr.addColorStop(1, '#5c6069'); }
        g.fillStyle = gr; g.fill();
        g.strokeStyle = pz.ice ? '#3f7fae' : '#2f3138'; g.lineWidth = 1.6; g.stroke();
        if (pz.ice) { g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx + 7, by + 18); g.lineTo(bx + 16, by + 7); g.moveTo(bx + 12, by + 22); g.lineTo(bx + 22, by + 10); g.stroke(); }
        else { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1; g.beginPath(); g.moveTo(bx + 8, by + 8); g.lineTo(bx + 14, by + 14); g.lineTo(bx + 12, by + 20); g.stroke(); }
      });
    }
  }
  function runeGlyph(x, y, i) {                                  // sju olika runtecken
    var G = [[[-4, -6, 4, -6], [0, -6, 0, 6]], [[-4, -6, 0, 0], [0, 0, 4, -6], [0, 0, 0, 6]], [[-4, 6, 0, -6], [0, -6, 4, 6], [-2, 1, 2, 1]],
      [[-4, -6, -4, 6], [-4, 0, 4, -6], [-4, 0, 4, 6]], [[-4, -6, 4, 6], [4, -6, -4, 6]], [[0, -6, 4, 0], [4, 0, 0, 6], [0, 6, -4, 0], [-4, 0, 0, -6]],
      [[-4, -6, 4, -6], [4, -6, -4, 6], [-4, 6, 4, 6]]];
    g.beginPath(); G[i % G.length].forEach(function (l) { g.moveTo(x + l[0], y + l[1]); g.lineTo(x + l[2], y + l[3]); }); g.stroke();
  }
  function chargeRing(k, rgb) {                                   // v3.7.3: laddningsring på marken under gubben
    var cx = P.x, cy = P.y + 11, rx = 25, ry = 10, st = -Math.PI / 2, end = st + k * 6.283, full = k >= 1, q;
    g.save(); g.lineCap = 'round';
    g.strokeStyle = 'rgba(10,15,10,0.45)'; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke();   // spår
    g.strokeStyle = 'rgba(' + rgb + ',0.28)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke();
    g.globalCompositeOperation = 'lighter';
    if (full) { var pl = 0.5 + 0.5 * Math.sin(time * 12); glow(cx, cy, 34, rgb, 0.22 + 0.18 * pl);
      g.strokeStyle = 'rgba(' + rgb + ',' + (0.35 + 0.4 * pl) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, rx + 4 + pl * 3, ry + 2 + pl * 1.5, 0, 0, 7); g.stroke(); }
    if (k > 0) {
      g.strokeStyle = 'rgba(' + rgb + ',0.32)'; g.lineWidth = 10; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, st, end); g.stroke();   // glöd
      g.strokeStyle = 'rgba(' + rgb + ',0.95)'; g.lineWidth = 3.5; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, st, end); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, st, end); g.stroke();
      if (!full) glow(cx + Math.cos(end) * rx, cy + Math.sin(end) * ry, 9, '255,255,255', 0.85);   // ljuspunkt i spetsen
    }
    for (q = 0; q < 4; q++) {                                    // fyra kvartsmärken
      var qa = st + q * Math.PI / 2, on = k >= q / 4 + 0.001 || full;
      g.fillStyle = on ? '#ffffff' : 'rgba(' + rgb + ',0.45)'; g.beginPath(); g.arc(cx + Math.cos(qa) * rx, cy + Math.sin(qa) * ry, on ? 2 : 1.4, 0, 7); g.fill();
    }
    if (full) for (q = 0; q < 3; q++) {                          // gnistor som snurrar runt när ringen är hel
      var oa = time * 5 + q * 2.094, ox = cx + Math.cos(oa) * (rx + 2), oy = cy + Math.sin(oa) * (ry + 1) - 3, ss = 3.2;
      g.strokeStyle = '#ffffff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ox - ss, oy); g.lineTo(ox + ss, oy); g.moveTo(ox, oy - ss); g.lineTo(ox, oy + ss); g.stroke();
    }
    g.restore();
  }
  function drawChargeRings() {
    if (P.spinCharge > 0) chargeRing(P.spinCharge, PWR.spin);
    if (P.bowHold > 0 && P.pwrCd <= 0 && P.arrows > 0) chargeRing(Math.min(1, P.bowHold / C.powers.arrow.charge), PWR.parrow);
  }
  function drawPowers() {                                     // v3.7: laddningsringar och snurrslagets svep
    var k;
    var stMax = C.powers.endure.stamina[P.endure || 0];        // v3.7.1: orkmätare när orken inte är full
    if (P.stamina != null && P.stamina < stMax - 0.01) {
      var sk2 = P.stamina / stMax, bw = 28, bx = P.x - bw / 2, by = P.y + 17;
      rr(g, bx - 1, by - 1, bw + 2, 6, 3); g.fillStyle = 'rgba(10,20,10,0.75)'; g.fill();
      if (sk2 > 0) { rr(g, bx, by, Math.max(2, bw * sk2), 4, 2); g.fillStyle = P.tired ? (Math.sin(time * 10) > 0 ? '#9aa0a8' : '#6a7078') : sk2 > 0.5 ? '#7dff8a' : sk2 > 0.25 ? '#ffe14d' : '#ff8a5a'; g.fill(); }
    }
    if (P.spinT > 0 && spinPhase() >= 0) {                        // v3.7.3: fyllt svep vars längd följer farten (rörelseoskärpa), vindstreck
      var ph2 = spinPhase(), a1 = spinAngle(), G2 = spinGeo(), K2 = G2.K, sl2 = swordLook(Math.max(1, P.sword));
      var w = (spinAngleAt(P.spinT) - spinAngleAt(P.spinT + 0.016)) / 0.016, span = clamp(w * 0.11, 0.25, 3.4);
      var fade = Math.min(1, P.spinT / 0.1), hex = sl2.col.replace('#', ''), rgb = parseInt(hex.substr(0, 2), 16) + ',' + parseInt(hex.substr(2, 2), 16) + ',' + parseInt(hex.substr(4, 2), 16);
      var rin = G2.hand + 2, rout = G2.R + 2, N = 10;
      g.save(); g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < N; i++) {                              // skivor från svansen till svärdet, ljusare närmast svärdet
        var s0 = a1 - span * (1 - i / N), s1b = a1 - span * (1 - (i + 1) / N), al = Math.pow((i + 1) / N, 1.6) * 0.55 * fade;
        g.fillStyle = 'rgba(' + rgb + ',' + al + ')'; g.beginPath();
        g.ellipse(G2.cx, G2.cy, rout, rout * K2, 0, s0, s1b); g.ellipse(G2.cx, G2.cy, rin, rin * K2, 0, s1b, s0, true); g.closePath(); g.fill();
      }
      g.lineCap = 'round';
      for (i = 0; i < 4; i++) {                                  // vit kant längs spetsen, tjockast vid svärdet
        var e0 = a1 - span * (1 - i / 4), e1 = a1 - span * (1 - (i + 1) / 4);
        g.strokeStyle = 'rgba(255,255,255,' + (0.25 + i * 0.22) * fade + ')'; g.lineWidth = 1 + i * 0.9;
        g.beginPath(); g.ellipse(G2.cx, G2.cy, rout, rout * K2, 0, e0, e1); g.stroke();
      }
      if (w > 9) for (i = 0; i < 3; i++) {                        // vindstreck utanför när det går fort
        var wr = rout + 7 + i * 6, wa = a1 - 0.5 - i * 0.55;
        g.strokeStyle = 'rgba(255,255,255,' + 0.5 * fade * Math.min(1, (w - 9) / 8) + ')'; g.lineWidth = 1.4;
        g.beginPath(); g.ellipse(G2.cx, G2.cy, wr, wr * K2, 0, wa - 0.45, wa); g.stroke();
      }
      g.strokeStyle = 'rgba(255,225,77,' + 0.4 * fade * (1 - ph2) + ')'; g.lineWidth = 3; g.beginPath(); g.ellipse(P.x, P.y + 9, rout * (0.5 + ph2 * 0.8), rout * (0.5 + ph2 * 0.8) * 0.4, 0, 0, 7); g.stroke();   // tryckvåg på marken
      g.strokeStyle = 'rgba(255,225,77,' + 0.45 * fade + ')'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(G2.cx, G2.cy, G2.R, G2.R * K2, 0, 0, 7); g.stroke();   // v3.8: hur långt snurren når
      g.restore();
    }
  }
  function drawArrows() {
    arrows.forEach(function (a) {
      var l = Math.hypot(a.vx, a.vy) || 1, ux = a.vx / l, uy = a.vy / l;
      if (a.power) {                                             // v3.7.2: lysande svans och större pil
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        var tr = a.trail || [];
        for (var ti = 1; ti < tr.length; ti++) { var tk = ti / tr.length; g.strokeStyle = 'rgba(' + PWR.parrow + ',' + 0.6 * tk + ')'; g.lineWidth = 2 + 7 * tk; g.beginPath(); g.moveTo(tr[ti - 1].x, tr[ti - 1].y); g.lineTo(tr[ti].x, tr[ti].y); g.stroke(); }
        glow(a.x - ux * 4, a.y - uy * 4, 24, PWR.parrow, 0.7); glow(a.x, a.y, 10, '255,255,255', 0.6);
        g.restore(); g.save(); g.translate(a.x, a.y); g.scale(1.5, 1.5); g.translate(-a.x, -a.y);
      }
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(a.x - ux * 12, a.y - uy * 12); g.lineTo(a.x, a.y); g.stroke();
      g.fillStyle = ['#9a9ea6', '#e0763a', '#c9d0da', '#f0c94a', '#6ab8ff', '#e4ecff', '#ff5a4a'][a.head || 0]; g.beginPath(); g.moveTo(a.x + ux * 4, a.y + uy * 4); g.lineTo(a.x - uy * 2.5, a.y + ux * 2.5); g.lineTo(a.x + uy * 2.5, a.y - ux * 2.5); g.closePath(); g.fill();
      g.strokeStyle = '#f4f4f4'; g.lineWidth = 1.2; g.beginPath();
      g.moveTo(a.x - ux * 12, a.y - uy * 12); g.lineTo(a.x - ux * 15 - uy * 3, a.y - uy * 15 + ux * 3);
      g.moveTo(a.x - ux * 12, a.y - uy * 12); g.lineTo(a.x - ux * 15 + uy * 3, a.y - uy * 15 - ux * 3); g.stroke();
      if (a.power) g.restore();
    });
  }
  function drawShots() {                                     // spindelnät i luften
    shots.forEach(function (sh) {
      g.strokeStyle = 'rgba(240,240,250,0.9)'; g.lineWidth = 1.2; g.beginPath();
      for (var i = 0; i < 4; i++) { var a = i * 0.785 + time * 3; g.moveTo(sh.x - Math.cos(a) * 6, sh.y - Math.sin(a) * 6); g.lineTo(sh.x + Math.cos(a) * 6, sh.y + Math.sin(a) * 6); }
      g.stroke(); g.beginPath(); g.arc(sh.x, sh.y, 3.5, 0, 7); g.stroke();
    });
  }
  function drawBossExtras(m) {
    var top = m.y - m.r * 1.65;
    if (m.phase2 && !m.hidden) { g.save(); g.globalCompositeOperation = 'lighter'; glow(m.x, m.y, m.r * 2.2, '255,60,40', 0.12 + 0.06 * Math.sin(time * 6)); g.restore(); }
    if (m.ai === 'windCharge') {                               // varning: rusar längs linjen
      g.save(); g.setLineDash([8, 6]); g.strokeStyle = 'rgba(255,60,60,' + (0.5 + 0.4 * Math.sin(time * 20)) + ')'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x + m.dirx * 220, m.y + m.diry * 220); g.stroke(); g.restore();
    } else if (m.ai === 'windSlam') {                          // varning: chockvåg inom ringen
      var k2 = clamp(1 - m.aiT / (0.85 * DF().wind), 0, 1);
      g.save(); g.setLineDash([10, 8]); g.strokeStyle = 'rgba(255,60,60,0.75)'; g.lineWidth = 3;
      g.beginPath(); g.arc(m.x, m.y + 6, C.boss.slamRadius, 0, 7); g.stroke(); g.restore();
      g.fillStyle = 'rgba(255,60,60,' + (0.14 * k2) + ')'; g.beginPath(); g.arc(m.x, m.y + 6, C.boss.slamRadius * k2, 0, 7); g.fill();
    } else if (m.ai === 'emerge') {                            // varning: Sandkungen dyker upp här
      g.save(); g.setLineDash([6, 5]); g.strokeStyle = 'rgba(255,60,60,' + (0.6 + 0.3 * Math.sin(time * 18)) + ')'; g.lineWidth = 3;
      g.beginPath(); g.arc(m.ex, m.ey, 46, 0, 7); g.stroke(); g.restore();
    } else if (m.ai === 'stun') {                              // yr
      for (var i = 0; i < 3; i++) { var a = time * 5 + i * 2.1; g.fillStyle = PAL.bolt; g.beginPath(); g.arc(m.x + Math.cos(a) * 16, top + Math.sin(a) * 5, 2.4, 0, 7); g.fill(); }
    }
  }
  function rockShape(cx, cy, rw, rh, light, dark, seed) {
    g.beginPath();
    for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283, kk = 0.82 + hash(seed, i, 400) * 0.26, px = cx + Math.cos(a) * rw * kk, py = cy + Math.sin(a) * rh * kk; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.closePath();
    var gr = g.createLinearGradient(cx, cy - rh, cx, cy + rh); gr.addColorStop(0, light); gr.addColorStop(1, dark);
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(15,15,25,0.6)'; g.lineWidth = 1.5; g.stroke();
  }
  function furBlob(cx, cy, r, c1, c2) {
    g.beginPath();
    for (var i = 0; i < 18; i++) { var a = i / 18 * 6.283, r2 = r * (i % 2 ? 0.86 : 1.06), px = cx + Math.cos(a) * r2, py = cy + Math.sin(a) * r2; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.closePath();
    var gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r); gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(90,110,140,0.6)'; g.lineWidth = 1.2; g.stroke();
  }
  function bossEyes(cx, cy, gap, r, rgb) {
    g.save(); g.globalCompositeOperation = 'lighter';
    [-1, 1].forEach(function (s) { glow(cx + s * gap, cy, r * 3.2, rgb, 0.5); g.fillStyle = 'rgba(' + rgb + ',1)'; g.beginPath(); g.arc(cx + s * gap, cy, r, 0, 7); g.fill(); });
    g.restore();
  }
  // Varje boss har en egen form: stengolem, gorilla, skorpion, yeti och lavademon.
  function drawBoss(m, white) {
    var k = m.kind, R = m.r * 1.3, t = time + m.ph, i, s;
    var look = Math.atan2(P.y - m.y, P.x - m.x), lx = Math.cos(look), ly = Math.sin(look);
    var up = (m.ai === 'windSlam' || m.ai === 'windRain') ? 1 : 0, lean = (m.ai === 'windCharge' || m.ai === 'charge') ? 1 : 0, dizzy = m.ai === 'stun' ? 1 : 0;
    var rage = m.phase2 ? 1 : 0, br = 1 + Math.sin(t * 2.4) * 0.03;
    function W_(c) { return white ? '#ffffff' : c; }
    if (m.hidden) {                                             // en sandhög som rör sig
      g.fillStyle = '#d9b56a'; g.beginPath(); g.ellipse(m.x, m.y + 6, R * 0.75, R * 0.38, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#c49a52'; for (i = 0; i < 4; i++) { g.beginPath(); g.arc(m.x - R * 0.4 + i * R * 0.27, m.y + 6 - Math.abs(Math.sin(t * 8 + i)) * 4, 3, 0, 7); g.fill(); }
      return;
    }
    g.save(); g.translate(m.x + lx * lean * 5, m.y + dizzy * 3); g.scale(br, 2 - br);
    if (k === 'golem') {
      var st = W_('#9a9da6'), sd = W_('#5b5e66');
      var armY = up ? -R * 0.95 : R * 0.1 + Math.sin(t * 3) * 2;
      for (s = -1; s <= 1; s += 2) rockShape(s * R * 0.95, armY, R * 0.36, R * 0.32, st, sd, 7 + s);
      rockShape(0, R * 0.15, R * 0.8, R * 0.7, st, sd, 1);
      rockShape(-R * 0.35, -R * 0.32, R * 0.45, R * 0.4, st, sd, 2);
      rockShape(R * 0.38, -R * 0.28, R * 0.42, R * 0.38, st, sd, 3);
      rockShape(0, -R * 0.62, R * 0.42, R * 0.36, st, sd, 4);
      g.fillStyle = W_('#5f8f3a'); g.beginPath(); g.ellipse(-R * 0.3, R * 0.05, R * 0.25, R * 0.12, 0.3, 0, 7); g.ellipse(R * 0.35, -R * 0.45, R * 0.18, R * 0.09, -0.4, 0, 7); g.fill();
      if (rage) {
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,140,40,' + (0.6 + 0.3 * Math.sin(t * 8)) + ')'; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(-R * 0.2, -R * 0.1); g.lineTo(0, R * 0.2); g.lineTo(R * 0.25, R * 0.05); g.moveTo(0, R * 0.2); g.lineTo(-R * 0.1, R * 0.5); g.stroke(); g.restore();
      }
      g.fillStyle = W_('#757880');
      [-1, 0, 1].forEach(function (q) { g.beginPath(); g.moveTo(q * R * 0.22 - R * 0.09, -R * 0.9); g.lineTo(q * R * 0.22, -R * 1.18 - (q ? 0 : R * 0.1)); g.lineTo(q * R * 0.22 + R * 0.09, -R * 0.9); g.closePath(); g.fill(); });
      bossEyes(lx * 2, -R * 0.64 + ly * 1.5, R * 0.16, R * 0.08, rage ? '255,80,60' : '255,220,90');
    } else if (k === 'ape') {
      var fur = W_('#5a4130'), furD = W_('#33241a'), skin = W_('#a08a6a');   // brun päls syns mot djungelns gröna mark
      for (s = -1; s <= 1; s += 2) {
        var hx = s * R * (up ? 0.7 : 1.0), hy = up ? -R * 1.05 : R * 0.75 + Math.sin(t * 6 + s) * 2;
        g.strokeStyle = fur; g.lineWidth = R * 0.32; g.lineCap = 'round';
        g.beginPath(); g.moveTo(s * R * 0.55, -R * 0.35); g.quadraticCurveTo(s * R * 1.05, -R * 0.1, hx, hy); g.stroke();
        g.fillStyle = furD; g.beginPath(); g.arc(hx, hy, R * 0.2, 0, 7); g.fill();
      }
      g.fillStyle = fur; g.beginPath(); g.ellipse(0, R * 0.05, R * 0.78, R * 0.72, 0, 0, 7); g.fill();
      g.fillStyle = skin; g.beginPath(); g.ellipse(0, R * 0.15, R * 0.42, R * 0.38, 0, 0, 7); g.fill();
      for (i = 0; i < 9; i++) {                                 // man av löv
        var la = Math.PI * (1.05 + i * 0.1);
        g.fillStyle = W_(i % 2 ? '#2f7a2a' : '#4f9a3c'); g.beginPath(); g.ellipse(Math.cos(la) * R * 0.78, -R * 0.2 + Math.sin(la) * R * 0.62, R * 0.2, R * 0.09, la, 0, 7); g.fill();
      }
      g.fillStyle = fur; g.beginPath(); g.arc(0, -R * 0.62, R * 0.36, 0, 7); g.fill();
      g.fillStyle = skin; g.beginPath(); g.ellipse(lx * 2, -R * 0.55 + ly, R * 0.24, R * 0.2, 0, 0, 7); g.fill();
      bossEyes(lx * 2, -R * 0.66 + ly, R * 0.11, R * 0.06, rage ? '255,70,50' : '150,255,110');
      g.fillStyle = W_('#1a1a12'); g.fillRect(lx * 2 - R * 0.1, -R * 0.48 + ly, R * 0.2, 2);
    } else if (k === 'scorpion') {
      var sh = W_('#c98a3a'), shD = W_('#7a4f1c');
      g.rotate(look);
      g.strokeStyle = shD; g.lineWidth = 2.4; g.lineCap = 'round';
      for (i = 0; i < 3; i++) for (s = -1; s <= 1; s += 2) {
        var bx = -R * 0.25 + i * R * 0.25, wg = Math.sin(t * 12 + i * 2 + s) * 3;
        g.beginPath(); g.moveTo(bx, s * R * 0.3); g.lineTo(bx - 4 + wg, s * R * 0.75); g.lineTo(bx - 8 + wg, s * R * 0.95); g.stroke();
      }
      for (s = -1; s <= 1; s += 2) {
        var opn = (up || lean) ? 0.55 : 0.2 + 0.1 * Math.sin(t * 4);
        g.strokeStyle = sh; g.lineWidth = 4; g.beginPath(); g.moveTo(R * 0.4, s * R * 0.25); g.lineTo(R * 0.85, s * R * 0.45); g.stroke();
        g.fillStyle = sh; g.beginPath(); g.ellipse(R * 1.0, s * R * 0.45, R * 0.24, R * 0.14, s * opn, 0, 7); g.fill(); g.strokeStyle = shD; g.lineWidth = 1.2; g.stroke();
      }
      for (i = 0; i < 3; i++) { g.fillStyle = i % 2 ? shD : sh; g.beginPath(); g.ellipse(R * 0.25 - i * R * 0.33, 0, R * 0.3, R * (0.36 - i * 0.04), 0, 0, 7); g.fill(); }
      for (i = 0; i < 6; i++) {                                 // svansen böjer sig över ryggen
        var th = Math.PI * (1 + i * 0.17) + Math.sin(t * 3) * 0.05 * (lean ? 0 : 1);
        var tx = -R * 0.45 + Math.cos(th) * R * 0.55, ty = Math.sin(th) * R * 0.38 - i * R * 0.03;
        g.fillStyle = i % 2 ? shD : sh; g.beginPath(); g.arc(tx, ty, R * (0.2 - i * 0.02), 0, 7); g.fill();
        if (i === 5) { g.fillStyle = W_('#3a2a1a'); g.beginPath(); g.moveTo(tx + R * 0.08, ty); g.lineTo(tx + R * 0.36, ty + R * 0.12); g.lineTo(tx + R * 0.06, ty + R * 0.16); g.closePath(); g.fill(); }
      }
      if (rage) bossEyes(R * 0.52, 0, R * 0.1, R * 0.05, '255,70,50');
      else { g.fillStyle = '#1a0f08'; g.beginPath(); g.arc(R * 0.52, -R * 0.1, R * 0.05, 0, 7); g.arc(R * 0.52, R * 0.1, R * 0.05, 0, 7); g.fill(); }
    } else if (k === 'yeti') {
      var fW = W_('#f2f6fb'), fS = W_('#c8d6e6');
      for (s = -1; s <= 1; s += 2) furBlob(s * R * 0.95, up ? -R * 0.95 : R * 0.35 + Math.sin(t * 4 + s) * 2, R * 0.3, fW, fS);
      furBlob(0, R * 0.05, R * 0.82, fW, fS);
      furBlob(0, -R * 0.55, R * 0.42, fW, fS);
      g.fillStyle = W_('#6f9bd1'); g.beginPath(); g.ellipse(lx * 2, -R * 0.5 + ly, R * 0.26, R * 0.22, 0, 0, 7); g.fill();
      g.fillStyle = W_('#bfe6ff');
      for (s = -1; s <= 1; s += 2) { g.beginPath(); g.moveTo(s * R * 0.2, -R * 0.85); g.lineTo(s * R * 0.48, -R * 1.25); g.lineTo(s * R * 0.36, -R * 0.82); g.closePath(); g.fill(); }
      bossEyes(lx * 2, -R * 0.56 + ly, R * 0.1, R * 0.05, rage ? '255,70,50' : '210,245,255');
      g.fillStyle = W_('#2a3a5a'); g.beginPath(); g.arc(lx * 2, -R * 0.42 + ly, R * 0.08, 0, Math.PI); g.fill();
    } else {
      var bas = W_('#2a1f22'), basL = W_('#4d3c3c');
      for (s = -1; s <= 1; s += 2) rockShape(s * R * 0.95, up ? -R * 0.95 : R * 0.25 + Math.sin(t * 5 + s) * 2, R * 0.3, R * 0.28, basL, bas, 20 + s);
      rockShape(0, R * 0.05, R * 0.8, R * 0.75, basL, bas, 21);
      rockShape(0, -R * 0.6, R * 0.4, R * 0.36, basL, bas, 22);
      g.save(); g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(255,120,30,' + (0.75 + 0.2 * Math.sin(t * 6)) + ')'; g.lineWidth = rage ? 3 : 2;
      g.beginPath(); g.moveTo(-R * 0.4, -R * 0.2); g.lineTo(-R * 0.1, R * 0.1); g.lineTo(-R * 0.25, R * 0.5); g.moveTo(-R * 0.1, R * 0.1); g.lineTo(R * 0.3, 0); g.lineTo(R * 0.45, R * 0.4); g.stroke();
      for (i = 0; i < 5; i++) {                                 // flammande krona
        var fx2 = (i - 2) * R * 0.16, fh = R * (0.35 + 0.15 * Math.sin(t * 10 + i * 1.7)) * (rage ? 1.3 : 1);
        g.fillStyle = i % 2 ? 'rgba(255,200,60,0.9)' : 'rgba(255,110,30,0.9)';
        g.beginPath(); g.moveTo(fx2 - R * 0.1, -R * 0.85); g.quadraticCurveTo(fx2, -R * 0.85 - fh * 1.2, fx2 + R * 0.1, -R * 0.85); g.closePath(); g.fill();
      }
      g.restore();
      bossEyes(lx * 2, -R * 0.62 + ly, R * 0.11, R * 0.06, '255,230,120');
    }
    g.restore();
  }
  function drawGroundFx() {                                     // is, eld och stenregnets skuggor ligger under figurerna
    fx.forEach(function (f) {
      if (f.k === 'ice') {
        var ia = Math.min(1, f.t);
        g.fillStyle = 'rgba(190,230,255,' + 0.45 * ia + ')'; g.beginPath(); g.arc(f.x, f.y, f.R, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,255,255,' + 0.7 * ia + ')'; g.lineWidth = 1.2; g.beginPath();
        for (var i = 0; i < 6; i++) { var an = i * 1.05; g.moveTo(f.x, f.y); g.lineTo(f.x + Math.cos(an) * f.R * 0.8, f.y + Math.sin(an) * f.R * 0.8); }
        g.stroke();
      } else if (f.k === 'fire') {
        var fa = Math.min(1, f.t / 0.6), fl = 6 + Math.sin(time * 15 + f.x) * 2;
        g.save(); g.globalCompositeOperation = 'lighter'; glow(f.x, f.y, 16, '255,120,30', 0.4 * fa);
        g.fillStyle = 'rgba(255,170,50,' + 0.9 * fa + ')'; g.beginPath(); g.moveTo(f.x - 5, f.y); g.quadraticCurveTo(f.x, f.y - fl * 2, f.x + 5, f.y); g.closePath(); g.fill(); g.restore();
      } else if (f.k === 'rock') {
        var rk = 1 - f.t / f.life;
        g.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.35 * rk) + ')'; g.beginPath(); g.ellipse(f.x, f.y, 6 + 14 * rk, (6 + 14 * rk) * 0.5, 0, 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,60,60,0.55)'; g.lineWidth = 1.5; g.beginPath(); g.arc(f.x, f.y, 22, 0, 7); g.stroke();
      }
    });
  }
  function drawRock(f) { var k = f.t / f.life; rockShape(f.x, f.y - k * k * 240 - 6, 9, 8, biome.stone[0], biome.stone[1], 50); }
  function drawBossIntro() {                                    // bossens namn glider in
    var k = bossIntro / BOSS_INTRO_T, slide = k > 0.88 ? (1 - k) / 0.12 : 1, a = k < 0.12 ? k / 0.12 : 1;
    g.save(); g.globalAlpha = a;
    g.fillStyle = 'rgba(10,6,6,0.72)'; g.fillRect(0, LH / 2 - 74, LW, 148);
    var x = LW / 2 - (1 - easeOutCubic(slide)) * LW * 0.6;
    chalkTitle(biome.boss, x, LH / 2 - 22, 58);
    g.font = 'bold 16px ' + TXT; g.fillStyle = '#ff8a7a'; g.textAlign = 'center'; g.fillText('Väktare i ' + biome.name, x, LH / 2 + 20);
    var qa = clamp((1 - k) * BOSS_INTRO_T / 0.5 - 0.6, 0, 1);    // v3.8: repliken kommer strax efter namnet
    g.globalAlpha = a * qa; g.font = 'italic 19px ' + TXT; g.fillStyle = PAL.chalk; g.fillText('”' + bossQuote() + '”', LW / 2, LH / 2 + 52);
    g.restore(); g.textAlign = 'left';
  }

  function moonDisc(x, y, r, n, dim) {                           // v3.8: månen i tio bitar, n lyser (vänster halva först)
    g.save(); g.globalCompositeOperation = 'lighter'; if (n > 0) glow(x, y, r * 1.9, '200,220,255', 0.12 + n * 0.025); g.restore();
    for (var i = 0; i < 10; i++) {
      var a0 = -Math.PI / 2 - i * Math.PI / 5, a1 = a0 - Math.PI / 5, on = i < n;
      g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a1, a0); g.closePath();
      g.fillStyle = on ? '#eef3ff' : (dim ? 'rgba(60,70,100,0.55)' : '#2b3352'); g.fill();
      g.strokeStyle = on ? 'rgba(111,131,184,' + (r < 14 ? 0.7 : 0.22) + ')' : 'rgba(150,165,210,' + (r < 14 ? 0.3 : 0.1) + ')'; g.lineWidth = Math.max(0.5, r / 40); g.stroke();   // tunna fogar, synliga i HUD:en
    }
    g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = 'rgba(10,15,30,0.7)'; g.lineWidth = Math.max(1, r / 14); g.stroke();
    if (n > 0) { g.fillStyle = 'rgba(111,131,184,0.35)'; [[-0.35, -0.3, 0.16], [-0.5, 0.25, 0.1], [-0.15, 0.45, 0.08]].forEach(function (q) { g.beginPath(); g.arc(x + q[0] * r, y + q[1] * r, q[2] * r, 0, 7); g.fill(); }); }   // kratrar
  }
  function drawMoonAura() {                                       // v3.8: Månkraften lyser svagt runt gubben
    if (!P.moonPower) return;
    g.save(); g.globalCompositeOperation = 'lighter'; glow(P.x, P.y - 4, 30, '200,220,255', 0.1 + 0.04 * Math.sin(time * 2.2)); g.restore();
  }
  function moonShape(x, y, sc) {                                // månsten
    g.save(); g.globalCompositeOperation = 'lighter'; glow(x, y, 16 * sc, '170,210,255', 0.35); g.restore();
    g.beginPath(); g.moveTo(x, y - 8 * sc); g.lineTo(x + 6 * sc, y - 2 * sc); g.lineTo(x + 4 * sc, y + 7 * sc); g.lineTo(x - 4 * sc, y + 7 * sc); g.lineTo(x - 6 * sc, y - 2 * sc); g.closePath();
    g.fillStyle = '#dcecff'; g.fill(); g.strokeStyle = '#6a8fc0'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#9fc2ee'; g.beginPath(); g.arc(x + sc, y + sc, 2.8 * sc, 0, 7); g.fill();
    g.fillStyle = '#dcecff'; g.beginPath(); g.arc(x + 2.3 * sc, y + 0.2 * sc, 2.3 * sc, 0, 7); g.fill();
  }

  function drawFx() {
    fx.forEach(function (f) {
      if (f.k === 'ice' || f.k === 'fire') return;                // ritas i drawGroundFx
      if (f.k === 'rock') { drawRock(f); return; }
      if (f.k === 'shard') {                                     // v3.8: månskärvan stiger och lyser
        var sk = 1 - f.t / f.life, sy = f.y - easeOutCubic(sk) * 40;
        g.save(); g.globalAlpha = Math.min(1, f.t / 0.4); g.translate(f.x, sy); g.rotate(sk * 6); moonShape(0, 0, 1.4 - sk * 0.4); g.restore(); return;
      }
      if (f.k === 'p') {
        var k = Math.max(0, f.t / f.life);
        g.globalAlpha = Math.min(1, k * 1.6); g.fillStyle = f.col;
        g.beginPath(); g.arc(f.x, f.y, f.s * (0.4 + 0.6 * k), 0, 7); g.fill(); g.globalAlpha = 1;
      } else if (f.k === 's') {                            // gnista: liten fyruddig stjärna som glittrar till och slocknar
        var sk = f.t / f.life, tw = Math.sin(sk * Math.PI), r = f.s * (0.6 + tw * 1.4);
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = tw; g.fillStyle = f.col;
        g.beginPath(); g.moveTo(f.x, f.y - r * 2); g.lineTo(f.x + r * 0.45, f.y); g.lineTo(f.x, f.y + r * 2); g.lineTo(f.x - r * 0.45, f.y); g.closePath();
        g.moveTo(f.x - r * 2, f.y); g.lineTo(f.x, f.y + r * 0.45); g.lineTo(f.x + r * 2, f.y); g.lineTo(f.x, f.y - r * 0.45); g.closePath(); g.fill();
        g.restore();
      } else if (f.k === 'a') {                              // luftpartiklar
        var ak = Math.min(1, f.t / 1.5, (f.life - f.t) / 1);
        if (f.blink) ak *= 0.5 + 0.5 * Math.sin(time * 4 + f.s * 9 + f.life);
        g.save(); if (f.glow) g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.max(0, ak); g.fillStyle = f.col;
        g.beginPath(); g.arc(f.x, f.y, f.s, 0, 7); g.fill(); g.restore();
      } else if (f.k === 'w') {                              // chockvåg
        var wk = 1 - f.t / f.life;
        g.strokeStyle = 'rgba(255,170,80,' + (1 - wk) * 0.9 + ')'; g.lineWidth = 8 * (1 - wk) + 2;
        g.beginPath(); g.arc(f.x, f.y, f.R * wk, 0, 7); g.stroke();
      } else if (f.k === 'bash' || f.k === 'pwr') {        // v3.7: sköldknuffens våg (v3.9: kraftpilens träff i lila)
        var bk = 1 - f.t / f.life;
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(' + (f.k === 'pwr' ? PWR.parrow : PWR.bash) + ',' + (1 - bk) * 0.9 + ')'; g.lineWidth = 7 * (1 - bk) + 2;
        g.beginPath(); g.arc(f.x, f.y, 14 + easeOutCubic(bk) * f.R, 0, 7); g.stroke(); g.restore();
      } else if (f.k === 'r') {                            // ljusring vid power-up
        var rk = 1 - f.t / f.life;
        g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,225,77,' + (1 - rk) * 0.8 + ')'; g.lineWidth = 4 * (1 - rk) + 1;
        g.beginPath(); g.arc(f.x, f.y, 10 + easeOutCubic(rk) * 60, 0, 7); g.stroke(); g.restore();
      } else drawBolt(f.x1, f.y1, f.x2, f.y2, f.seed, 2.5);
    });
  }

  function drawTexts() {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    texts.forEach(function (t) {
      var k = t.t / t.life, sc = easeOutBack(Math.min(1, t.t / 0.15));
      g.save(); g.translate(t.x, t.y); g.scale(sc, sc);
      g.globalAlpha = 1 - k * k; g.font = 'bold 15px ' + TXT;
      g.strokeStyle = 'rgba(10,15,10,0.85)'; g.lineWidth = 4; g.strokeText(t.txt, 0, 0);
      g.fillStyle = t.col; g.fillText(t.txt, 0, 0);
      g.restore();
    });
    g.textAlign = 'left';
  }

  // ---------- HUD ----------
  var bossBarTop = false, hudStatRows = 1, hudGap = 0, hudFit = 0;   // v3.7.1: bossens hälsa flyttar upp när bossen eller gubben är längst ned; v3.8.1: förrådets rader, glapp och hoptryckningssteg
  function tag(x, y, w, h) {                              // kritlapp
    rr(g, x, y, w, h, 9); g.fillStyle = 'rgba(16,36,18,0.78)'; g.fill();
    g.strokeStyle = 'rgba(250,250,242,0.55)'; g.lineWidth = 1.4; g.stroke();
  }
  function iconMetal(x, y, t) {
    var M = MET[t || 0];
    g.fillStyle = M.c3; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.closePath(); g.fill();
    g.fillStyle = M.c2; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y - 0.5); g.lineTo(x, y + 3); g.lineTo(x - 4, y - 0.5); g.closePath(); g.fill();
    g.fillStyle = M.c1; g.fillRect(x - 1, y - 3.5, 1.6, 1.6);
  }
  function iconStone(x, y) {
    g.fillStyle = '#9a9ea6'; g.beginPath(); g.moveTo(x - 6, y + 4); g.lineTo(x - 5, y - 2); g.lineTo(x - 1, y - 5); g.lineTo(x + 5, y - 3); g.lineTo(x + 6, y + 3); g.lineTo(x + 1, y + 5); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - 2, y - 2, 2.2, 1.2, -0.4, 0, 7); g.fill();
  }
  function iconWood(x, y) {
    g.fillStyle = '#8a5a2b'; rr(g, x - 7, y - 3.5, 13, 7, 3); g.fill();
    g.fillStyle = '#d9a46a'; g.beginPath(); g.ellipse(x + 6, y, 2.6, 3.4, 0, 0, 7); g.fill();
    g.strokeStyle = '#8a5a2b'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(x + 6, y, 1.2, 1.8, 0, 0, 7); g.stroke();
  }
  function iconOre(x, y) { g.fillStyle = '#a8781f'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.closePath(); g.fill(); g.fillStyle = PAL.gold; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4, y - 0.5); g.lineTo(x, y + 3); g.lineTo(x - 4, y - 0.5); g.closePath(); g.fill(); }
  function iconSword(x, y) {
    var col = P.sword ? swordLook(P.sword).col : '#8a5a2b';
    g.strokeStyle = col; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, y + 6); g.lineTo(x + 6, y - 6); g.stroke();
    if (P.sword) { g.strokeStyle = '#8a6a2a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x, y + 6); g.stroke(); }
  }
  function iconSkull(x, y) {
    g.fillStyle = PAL.chalk; g.beginPath(); g.arc(x, y - 1, 6, 0, 7); g.fill(); g.fillRect(x - 3.5, y + 3, 7, 3.5);
    g.fillStyle = '#1a2a1a'; g.beginPath(); g.arc(x - 2.3, y - 1, 1.6, 0, 7); g.arc(x + 2.3, y - 1, 1.6, 0, 7); g.fill();
  }

  function drawHeart(cx, cy, s, full) {                        // blankt hjärta med glans och kontur, fylls efter hälsa
    heartPath(g, cx, cy, s); g.fillStyle = '#2a0d14'; g.fill();
    if (full > 0) {
      g.save(); heartPath(g, cx, cy, s); g.clip();
      var hg = g.createLinearGradient(0, cy - s, 0, cy + s); hg.addColorStop(0, '#ff8a9c'); hg.addColorStop(1, '#d6203f');
      g.fillStyle = hg; g.fillRect(cx - s * 1.5, cy - s * 1.5, s * 3 * full, s * 3);
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(cx - s * 0.45, cy - s * 0.38, s * 0.28, s * 0.16, -0.6, 0, 7); g.fill();
      g.restore();
    }
    heartPath(g, cx, cy, s);
    if (full >= 1) { g.strokeStyle = '#5a0a1c'; g.lineWidth = 1.6; } else { g.strokeStyle = 'rgba(250,250,242,0.65)'; g.lineWidth = 1.5; }   // tomt hjärta: ljus kontur
    g.stroke();
  }

  function drawHud() {
    g.textBaseline = 'middle';
    // hälsa
    var n = P.hearts, hpc = C.player.hpPerHeart, low = state === 'play' && P.hp <= maxHp() * 0.3;
    var beat = low ? 1 + 0.1 * Math.max(0, Math.sin(time * 9)) : 1, w1;
    if (low) {                                                   // låg hälsa: röd kant som pulserar
      var lv = g.createRadialGradient(LW / 2, LH / 2, LH * 0.35, LW / 2, LH / 2, LW * 0.7);
      lv.addColorStop(0, 'rgba(255,0,0,0)'); lv.addColorStop(1, 'rgba(200,0,30,' + (0.16 + 0.1 * Math.sin(time * 9)) + ')');
      g.fillStyle = lv; g.fillRect(0, 0, LW, LH);
    }
    if (n <= 10) {                                               // upp till 10 hjärtan, två rader om fem
      var rows = n > 5 ? 2 : 1, cols = Math.min(n, 5), hs = 8.5, hw = 21;
      w1 = cols * hw + 16; tag(10, 8, w1, rows === 2 ? 50 : 30);
      for (var i = 0; i < n; i++) {
        var hcx = 18 + hs + (i % 5) * hw, hcy = 23 + Math.floor(i / 5) * 20;
        drawHeart(hcx, hcy, hs * beat, clamp((P.hp - i * hpc) / hpc, 0, 1));
      }
    } else {                                                     // fler än 10 (äldre sparningar): ett hjärta och en mätare
      w1 = 200; tag(10, 8, w1, 30);
      drawHeart(30, 23, 10 * beat, 1);
      var hk = clamp(P.hp / maxHp(), 0, 1);
      rr(g, 48, 17, 96, 12, 6); g.fillStyle = '#3a1018'; g.fill();
      if (hk > 0) { rr(g, 48, 17, Math.max(12, 96 * hk), 12, 6); var hg2 = g.createLinearGradient(0, 17, 0, 29); hg2.addColorStop(0, '#ff8a9c'); hg2.addColorStop(1, '#d6203f'); g.fillStyle = hg2; g.fill(); }
      g.font = 'bold 13px ' + TXT; g.fillStyle = PAL.chalk; g.fillText(Math.ceil(P.hp) + '/' + maxHp(), 150, 24);
    }
    // förråd
    var stats = [
      [iconWood, String(P.wood)],
      [iconStone, String(P.stone)],
      [function (x, y) { meatShape(x + 2, y, 0.6); }, String(P.meat), touchMode ? null : KS('use')],
      [iconSword, P.sword ? 'nivå ' + P.sword : 'pinne']
    ];
    var hasFlax = P.flax > 0 || P.rod;
    if (hasFlax) stats.splice(2, 0, [iconFlaxS, String(P.flax)]);
    if (P.hide > 0 || P.quiver) stats.splice(hasFlax ? 3 : 2, 0, [iconHideS, String(P.hide)]);
    if (P.moonEver || P.moon > 0) stats.splice(2, 0, [function (x, y) { moonShape(x, y, 0.62); }, String(P.moon)]);
    stats.splice(0, 0, [function (x, y) { g.save(); g.translate(x, y); g.scale(0.55, 0.55); iconBolt(); g.restore(); }, P.bolts + '/' + C.boltPower.max, touchMode ? null : KS('bolt')]);
    var metStats = [];                                           // metaller som du har eller kan bryta
    for (var mt = 0; mt < MET.length; mt++) if (metalAmt(mt) > 0 || mt <= P.pick) (function (q) { metStats.push([function (x, y) { iconMetal(x, y, q); }, String(metalAmt(q))]); })(mt);
    stats.splice.apply(stats, [3, 0].concat(metStats));
    if (P.bow > 0) stats.splice(1, 0, [iconArrowSmall, String(P.arrows), touchMode ? null : KS('bow')]);   // pilar
    if (P.shards > 0) stats.push([function (x, y) { moonDisc(x, y, 8.5, Math.min(10, P.shards)); }, (P.shards > C.moonPower.perLap ? Math.min(C.moonPower.perLap, P.shards - C.moonPower.perLap) : P.shards) + '/' + C.moonPower.perLap]);   // v3.8: månskärvor i det här varvet
    g.font = 'bold 15px ' + TXT;
    // nivårutan mäts först; förrådet trycks ihop i steg så att allt ryms på en rad (v3.8.1), två rader bara som sista utväg
    var left = quota - kills, open = left <= 0 || exitOpen(), t2 = 'Nivå ' + level + (lapOf(level) ? ', varv ' + (lapOf(level) + 1) : ''), t3 = open ? 'öppen' : String(left);
    var w2 = g.measureText(t2).width, w3 = g.measureText(t3).width, wR = w2 + w3 + 54;
    var RX = LW - 44;                                        // plats för pausknappen längst till höger
    var x0 = 10 + w1 + 10, avail = Math.max(120, RX - 10 - wR - 8 - x0);
    var FITS = [{ f: 15, gap: 24, key: true }, { f: 15, gap: 18, key: true }, { f: 14, gap: 14, key: true }, { f: 15, gap: 16, key: false }, { f: 13, gap: 15, key: false }, { f: 12, gap: 14, key: false }];
    function itemW(s, fit) { return 14 + g.measureText(s[1]).width + (fit.key && s[2] ? 24 : 0) + fit.gap; }
    var fit = null, fi;
    for (fi = 0; fi < FITS.length && !fit; fi++) {
      g.font = 'bold ' + FITS[fi].f + 'px ' + TXT; var tw0 = 18 - FITS[fi].gap + 14;
      stats.forEach(function (s) { tw0 += itemW(s, FITS[fi]); });
      if (tw0 <= avail) fit = FITS[fi];
    }
    if (!fit) { fit = FITS[3]; fi = FITS.length + 1; }           // får inte plats ens hoptryckt: bryt rad
    hudFit = fi - 1; g.font = 'bold ' + fit.f + 'px ' + TXT;
    var hudRows = [[]], rw = [18 - fit.gap + 14];
    stats.forEach(function (s) {
      var iw = itemW(s, fit), r = hudRows.length - 1;
      if (hudRows[r].length && rw[r] + iw > avail) { hudRows.push([]); rw.push(18 - fit.gap + 14); r++; }
      hudRows[r].push(s); rw[r] += iw;
    });
    hudRows.forEach(function (row, ri) {
      var ty = 8 + ri * 34, cy = ty + 15;
      tag(x0, ty, rw[ri], 30);
      var xx = x0 + 18;
      row.forEach(function (s) {
        s[0](xx, cy); xx += 14;
        g.fillStyle = PAL.chalk; g.fillText(s[1], xx, cy + 1); xx += g.measureText(s[1]).width;
        if (fit.key && s[2]) {                                 // tangent som visar vad man trycker
          rr(g, xx + 5, cy - 9, 19, 19, 4); g.fillStyle = 'rgba(250,250,242,0.15)'; g.fill(); g.strokeStyle = 'rgba(250,250,242,0.75)'; g.lineWidth = 1.3; g.stroke();
          g.fillStyle = PAL.chalk; g.font = 'bold 12px ' + TXT; g.textAlign = 'center'; g.fillText(s[2], xx + 14.5, cy + 1); g.textAlign = 'left'; g.font = 'bold ' + fit.f + 'px ' + TXT;
          xx += 24;
        }
        xx += fit.gap;
      });
    });
    g.font = 'bold 15px ' + TXT;
    var hudExtra = (hudRows.length - 1) * 34;                    // fler rader: målet och bossens ruta flyttar ned
    hudStatRows = hudRows.length; hudGap = (RX - 10 - wR) - (x0 + Math.max.apply(null, rw));   // glappet till nivårutan (test)
    var goal = forgeGoal();                                      // nästa mål i smedjan
    if (goal && state === 'play') {
      g.font = 'bold 13px ' + TXT; var gtx = 'Nästa: ' + goal.name + ', ' + goal.price, gw = g.measureText(gtx).width + 22;
      if (gtx !== goalLast) { goalLast = gtx; goalUntil = time + 6; }      // visas en stund när målet ändras, och alltid när du har råd
      var gA = goal.can ? 1 : clamp((goalUntil - time) / 0.6, 0, 1);
      if (gA > 0) { g.save(); g.globalAlpha = gA; tag(x0, 42 + hudExtra, gw, 22); g.fillStyle = goal.can ? '#7dff8a' : 'rgba(250,250,242,0.85)'; g.fillText(gtx, x0 + 11, 53 + hudExtra); g.restore(); }
      g.font = 'bold 15px ' + TXT;
    }
    // nivå och monster kvar, högerställt
    tag(RX - 10 - wR, 8, wR, 30);
    g.fillStyle = PAL.chalk; g.fillText(t2, RX - wR + 6, 24);
    if (!open) iconSkull(RX - w3 - 30, 23);
    else {                                                       // öppen portal: liten lila virvel i stället för dödskallen
      g.save(); g.translate(RX - w3 - 30, 23); g.strokeStyle = '#c9bfff'; g.lineWidth = 2;
      g.beginPath(); g.ellipse(0, 0, 6, 8.5, 0, 0, 7); g.stroke();
      g.globalAlpha = 0.6; g.beginPath(); g.arc(0, 0, 3, time * 4, time * 4 + 4.2); g.stroke(); g.restore();
    }
    g.fillStyle = open ? '#c9bfff' : PAL.chalk; g.fillText(t3, RX - w3 - 18, 24);
    // pausknapp
    if (state === 'play') {
      g.fillStyle = 'rgba(16,36,18,0.85)'; g.beginPath(); g.arc(BTN_PAUSE.x, BTN_PAUSE.y, BTN_PAUSE.r, 0, 7); g.fill();
      g.strokeStyle = 'rgba(250,250,242,0.7)'; g.lineWidth = 1.5; g.stroke();
      g.save(); g.translate(BTN_PAUSE.x, BTN_PAUSE.y); g.scale(0.6, 0.6); iconPause(); g.restore();
    }
    // meddelande
    if (msgT > 0) {
      var a = Math.min(1, msgT / 0.4), k = easeOutCubic(Math.min(1, (3 - msgT) / 0.25));
      g.save(); g.globalAlpha = a; g.font = 'bold 17px ' + TXT;
      var mw = g.measureText(msg).width + 34, my = 30 + 22 * k + hudExtra;
      tag(LW / 2 - mw / 2, my, mw, 32);
      g.textAlign = 'center'; g.fillStyle = PAL.bolt; g.fillText(msg, LW / 2, my + 17);
      g.restore(); g.textAlign = 'left';
    }
    // bossens hälsa: smal ruta längst ned, eller uppe när bossen eller gubben är längst ned (v3.7.1)
    var boss = null; mons.forEach(function (m) { if (m.type === 'boss') boss = m; });
    if (boss) {
      var sbo = toScreen(boss.x, boss.y), spl = toScreen(P.x, P.y), lowest = Math.max(sbo.y + boss.r, spl.y + 20);
      if (lowest > LH - 120) bossBarTop = true; else if (lowest < LH - 190) bossBarTop = false;   // glapp så att den inte hoppar fram och tillbaka
      var bw2 = 300, bx2 = LW / 2 - bw2 / 2, by2 = bossBarTop ? 114 + hudExtra : LH - 22;
      g.save(); g.globalAlpha = 0.9;
      tag(bx2 - 12, by2 - 23, bw2 + 24, 38);
      g.font = 'bold 14px ' + TXT; g.textAlign = 'center'; g.fillStyle = PAL.chalk; g.fillText(biome.boss, LW / 2, by2 - 10);
      rr(g, bx2, by2, bw2, 9, 5); g.fillStyle = 'rgba(40,10,10,0.9)'; g.fill();
      var bk = Math.max(0, boss.hp / boss.maxHp);
      if (bk > 0) { rr(g, bx2, by2, Math.max(10, bw2 * bk), 9, 5); g.fillStyle = '#ff4d4d'; g.fill(); }
      g.restore(); g.textAlign = 'left';
    }
    // hint vid smältstation
    if (state === 'play' && smeltPos && Math.hypot(smeltPos.x - P.x, smeltPos.y - P.y) < TS * 2) {
      var ht = touchMode ? 'Tryck Smid för att öppna smedjan' : 'E: öppna smedjan';
      g.font = 'bold 13px ' + TXT;
      var sp2 = toScreen(smeltPos.x, smeltPos.y), hw2 = g.measureText(ht).width + 20, hx = clamp(sp2.x - hw2 / 2, 6, LW - hw2 - 6), hy = sp2.y + 26 * ZW;
      tag(hx, hy, hw2, 24);
      g.fillStyle = PAL.chalk; g.textAlign = 'center'; g.fillText(ht, hx + hw2 / 2, hy + 13); g.textAlign = 'left';
    }
  }

  function drawVignette() {
    if (!vignette) {
      vignette = g.createRadialGradient(LW / 2, LH / 2, LH * 0.45, LW / 2, LH / 2, LW * 0.72);
      vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,10,0,0.42)');
    }
    g.fillStyle = vignette; g.fillRect(0, 0, LW, LH);
  }

  // ---------- titel och död ----------
  var saved = null;
  function chalkTitle(text, x, y, size) {
    g.font = 'bold ' + size + 'px ' + HAND; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 10; g.strokeText(text, x + 3, y + 4);
    g.fillStyle = PAL.chalk; g.fillText(text, x, y);
    g.globalAlpha = 0.35; g.fillText(text, x + 1.2, y - 1); g.globalAlpha = 1;   // kritstruktur
  }
  // ---------- sparplatser (v3.4) ----------
  var SLOT_N = 3, slot = 1, slots = [null, null, null], titleSel = 0, confirmDel = { i: -1, until: 0 }, titleMsg = '', titleMsgUntil = 0, importSlot = 0, importPending = false, newPick = -1, diffSel = 0, moreSlot = -1;   // moreSlot: platsen som visar Fler val   // newPick: platsen där man väljer svårighet för nytt spel
  var DIFF_DESC = { latt: 'Bra att börja med', medel: 'Lite svårare', svar: 'För den som vill ha en utmaning' };
  function slotKey(i) { return 'mm-plats-' + i; }
  function loadSlot(i) { try { var s = JSON.parse(localStorage.getItem(slotKey(i))); if (s && s.level >= 1) return s; } catch (e) {} return null; }
  function refreshSlots() { for (var i = 0; i < SLOT_N; i++) slots[i] = loadSlot(i + 1); }
  function migrateOldSave() {                                     // den gamla sparningen flyttas till första lediga plats
    try {
      var old = localStorage.getItem(SAVE_KEY); if (!old) return;
      for (var i = 1; i <= SLOT_N; i++) if (!localStorage.getItem(slotKey(i))) { localStorage.setItem(slotKey(i), old); localStorage.removeItem(SAVE_KEY); return; }
    } catch (e) {}
  }
  function tmsg(t) { titleMsg = t; titleMsgUntil = time + 4; }
  function playSlot(i) { slot = i; titleSel = i - 1; settings.slot = i; applySettings(); var s = loadSlot(i); if (s) continueGame(s); else newGame(); }
  function cardRect(i) { return { x: 55 + i * 290, y: 262, w: 270, h: 200 }; }
  function cardBtns(i) {                                         // stor knapp och en liten "Fler val"; där finns kopia och radera med förklaring
    var c = cardRect(i), del = confirmDel.i === i && time < confirmDel.until, sm = c.y + 162;
    if (newPick === i) return [0, 1, 2].map(function (j) { return { k: 'd' + j, x: c.x + 12 + j * 84, y: c.y + 70, w: 78, h: 46, t: DIFF_NAME[DIFF_ORDER[j]], main: true }; })
      .concat([{ k: 'cancel', x: c.x + 70, y: sm, w: 130, h: 28, t: 'Avbryt' }]);
    if (moreSlot === i) {
      var back = { k: 'back', x: c.x + 70, y: sm, w: 130, h: 28, t: 'Tillbaka' };
      if (slots[i]) return [{ k: 'exp', x: c.x + 12, y: c.y + 56, w: 246, h: 44, t: 'Spara en kopia', sub: 'Som fil, för att flytta eller säkra spelet', mid: true },
        { k: 'del', x: c.x + 12, y: c.y + 106, w: 246, h: 44, t: del ? 'Säker? Tryck igen' : 'Radera spelet', sub: del ? 'Det går inte att ångra' : 'Platsen blir tom', mid: true, red: del }, back];
      return [{ k: 'imp', x: c.x + 12, y: c.y + 56, w: 246, h: 44, t: 'Hämta en sparad kopia', sub: 'Välj filen du sparat tidigare', mid: true }, back];
    }
    return [{ k: slots[i] ? 'play' : 'new', x: c.x + 12, y: c.y + 100, w: 246, h: 48, t: slots[i] ? 'Fortsätt spela' : 'Starta nytt spel', main: true },
      { k: 'more', x: c.x + 70, y: sm, w: 130, h: 28, t: 'Fler val' }];
  }
  function startNew(i, d) { settings.diff = d; applySettings(); newPick = -1; playSlot(i + 1); }
  function chooseSlot(i) {                                       // spela, eller välj svårighet först på en tom plats
    if (slots[i]) { playSlot(i + 1); return; }
    newPick = i; diffSel = Math.max(0, DIFF_ORDER.indexOf(settings.diff)); sfx('click');
  }
  function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }
  function askDelete(i) {
    if (confirmDel.i === i && time < confirmDel.until) { try { localStorage.removeItem(slotKey(i + 1)); } catch (e) {} confirmDel.i = -1; moreSlot = -1; refreshSlots(); sfx('click'); tmsg('Plats ' + (i + 1) + ' är tom nu.'); }
    else { confirmDel = { i: i, until: time + 3 }; sfx('deny'); tmsg('Tryck Radera igen för att radera plats ' + (i + 1) + '. Det går inte att ångra.'); }
  }
  function exportSlot(i) {
    var s = slots[i]; if (!s) { tmsg('Plats ' + (i + 1) + ' är tom.'); return; }
    try {
      var blob = new Blob([JSON.stringify({ game: 'malm-och-monster', v: 1, save: s })], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'Malm och Monster - plats ' + (i + 1) + ' - nivå ' + s.level + '.mms';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      sfx('craft'); tmsg('Sparfilen hamnar bland dina hämtade filer.');
    } catch (e) { tmsg('Det gick inte att spara filen.'); }
  }
  var fileIn = document.createElement('input'); fileIn.type = 'file'; fileIn.accept = '.mms,.json'; fileIn.style.display = 'none'; document.body.appendChild(fileIn);
  function openImport(i) { importSlot = i; fileIn.value = ''; fileIn.click(); }
  fileIn.addEventListener('change', function () {
    var f = fileIn.files && fileIn.files[0]; if (!f) return;
    if (f.size > 300000) { sfx('deny'); tmsg('Filen är för stor för att vara en sparfil.'); return; }
    var rd = new FileReader();
    rd.onload = function () {
      var s = null; try { var o = JSON.parse(rd.result); s = o && o.game === 'malm-och-monster' ? o.save : o; } catch (e) {}
      if (!s || typeof s !== 'object' || typeof s.level !== 'number' || s.level < 1 || s.level > 999 || typeof s.hearts !== 'number') { sfx('deny'); tmsg('Det där är ingen sparfil från Malm & Monster.'); return; }
      refreshSlots(); if (slots[importSlot]) { sfx('deny'); tmsg('Plats ' + (importSlot + 1) + ' är inte tom.'); return; }
      try { localStorage.setItem(slotKey(importSlot + 1), JSON.stringify(s)); } catch (e) { tmsg('Det gick inte att spara.'); return; }
      refreshSlots(); titleSel = importSlot; moreSlot = -1; sfx('heart'); tmsg('Spelet lästes in i plats ' + (importSlot + 1) + ' (nivå ' + s.level + ').');
    };
    rd.readAsText(f);
  });
  function titleHit(p, isTouch) {
    for (var i = 0; i < SLOT_N; i++) {
      var c = cardRect(i); if (!inRect(p, c)) continue;
      if (newPick >= 0 && newPick !== i) newPick = -1;
      if (moreSlot >= 0 && moreSlot !== i) moreSlot = -1;
      titleSel = i;
      var bs = cardBtns(i);
      for (var j = 0; j < bs.length; j++) if (inRect(p, bs[j])) {
        var k = bs[j].k;
        if (k.charAt(0) === 'd' && k.length === 2) startNew(i, DIFF_ORDER[+k.charAt(1)]);
        else if (k === 'cancel') { newPick = -1; sfx('click'); }
        else if (k === 'more') { moreSlot = i; sfx('click'); }
        else if (k === 'back') { moreSlot = -1; confirmDel.i = -1; sfx('click'); }
        else if (k === 'del') askDelete(i); else if (k === 'exp') exportSlot(i);
        else if (k === 'imp') { if (isTouch) { importPending = true; importSlot = i; } else openImport(i); }   // på plattan öppnas filväljaren när fingret släpper
        else chooseSlot(i);
        return;
      }
      if (newPick !== i && moreSlot !== i) chooseSlot(i);         // tryck var som helst på kortet
      return;
    }
    newPick = -1; moreSlot = -1;
  }
  function titleButton(b, hi) {
    if (b.main) {
      rr(g, b.x, b.y, b.w, b.h, 10); g.fillStyle = hi ? '#fff0a0' : PAL.bolt; g.fill(); g.strokeStyle = 'rgba(10,20,10,0.6)'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#1a2a1a'; g.font = 'bold ' + (b.w > 120 ? 21 : 17) + 'px ' + TXT;
    } else if (b.mid) {                                         // knapp med förklaring under
      rr(g, b.x, b.y, b.w, b.h, 9); g.fillStyle = b.red ? 'rgba(200,40,60,0.85)' : 'rgba(250,250,242,0.13)'; g.fill(); g.strokeStyle = 'rgba(250,250,242,0.5)'; g.lineWidth = 1.2; g.stroke();
      g.textAlign = 'center'; g.fillStyle = PAL.chalk; g.font = 'bold 16px ' + TXT; g.fillText(b.t, b.x + b.w / 2, b.y + 15);
      g.font = '12px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.75)'; g.fillText(b.sub, b.x + b.w / 2, b.y + 32); return;
    } else {
      rr(g, b.x, b.y, b.w, b.h, 7); g.fillStyle = 'rgba(250,250,242,0.08)'; g.fill();
      g.strokeStyle = 'rgba(250,250,242,0.35)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = 'rgba(250,250,242,0.85)'; g.font = 'bold 13px ' + TXT;
    }
    g.textAlign = 'center'; g.fillText(b.t, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  function overlayTitle() {
    g.fillStyle = 'rgba(8,16,10,0.9)'; g.fillRect(0, 0, LW, LH);
    var cx = LW / 2, cy = 100;
    for (var i = 0; i < 7; i++) {                               // hjälten med blixtar, spelets kännetecken
      var a = time * 1.6 + i * 0.898, b = a + 0.55;
      drawBolt(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28, cx + Math.cos(b) * 56, cy + Math.sin(b) * 56, Math.floor(time * 10) + i * 7, 2);
    }
    g.save(); g.translate(cx, cy + 6); g.scale(2.1, 2.1);
    stick(0, 0, 0.8, -0.6, 0, { sword: true, len: 26, col: '#ffe14d', glow: 'rgba(255,225,77,0.3)' }, time * 3, false);
    g.restore();
    chalkTitle('Malm & Monster', cx, 194, 56);
    g.font = 'bold 15px ' + TXT; g.fillStyle = PAL.bolt; g.fillText('Mines & Monsters, version 3.10.2', cx, 232);
    for (i = 0; i < SLOT_N; i++) {                              // tre sparplatser
      var c = cardRect(i), s = slots[i], del = confirmDel.i === i && time < confirmDel.until, pick = newPick === i;
      tag(c.x, c.y, c.w, c.h);
      if (del) { rr(g, c.x, c.y, c.w, c.h, 9); g.fillStyle = 'rgba(200,40,60,0.35)'; g.fill(); }
      if (i === titleSel && !touchMode) { rr(g, c.x, c.y, c.w, c.h, 9); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.textAlign = 'left'; g.font = 'bold 16px ' + TXT; g.fillStyle = PAL.bolt; g.fillText('Plats ' + (i + 1), c.x + 14, c.y + 20);
      g.font = 'bold 20px ' + TXT; g.fillStyle = PAL.chalk;
      if (moreSlot === i) {
        g.font = 'bold 17px ' + TXT; g.fillText('Fler val', c.x + 90, c.y + 20);
      } else if (pick) {
        g.fillText('Välj svårighet', c.x + 14, c.y + 50);
        g.font = '14px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.8)'; g.fillText(DIFF_DESC[DIFF_ORDER[diffSel]] + (touchMode ? '' : ' (Enter startar)'), c.x + 14, c.y + 136);
      } else if (s) {
        g.fillText('Nivå ' + s.level + ', ' + biomeOf(s.level).name, c.x + 14, c.y + 50);
        if (s.shards) moonDisc(c.x + c.w - 26, c.y + 22, 12, Math.min(10, s.shards));   // v3.8: hur mycket av månen man samlat
        g.font = '15px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.8)';
        g.fillText((s.sword ? swordName(s.sword) : 'Pinne') + ', ' + (DIFF_NAME[s.diff] || DIFF_NAME[settings.diff]), c.x + 14, c.y + 76);
      } else {
        g.fillText('Tom plats', c.x + 14, c.y + 50);
        g.font = '15px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.6)'; g.fillText('Inget sparat spel här', c.x + 14, c.y + 76);
      }
      cardBtns(i).forEach(function (bt) { titleButton(bt, pick && bt.k === 'd' + diffSel && !touchMode); });
      g.textAlign = 'left';
    }
    g.textAlign = 'center';
    g.font = '14px ' + UI; g.fillStyle = 'rgba(250,250,242,0.6)';
    g.fillText(touchMode ? 'Vänster tumme går, Slå-knappen slår. Paus finns uppe till höger.' : 'Gå med ' + moveKeysText() + ', ' + KN('attack') + ' slår, ' + KN('use') + ' smider och äter, ' + (lastInput === 'pad' ? 'Start' : 'Esc') + ' pausar.', cx, 494);
    var tm = time < titleMsgUntil ? titleMsg : (touchMode ? '' : 'Vänster och höger väljer plats, Enter spelar.');
    g.font = 'bold 15px ' + TXT; g.fillStyle = time < titleMsgUntil ? PAL.bolt : 'rgba(250,250,242,0.45)'; g.fillText(tm, cx, 526);
    g.textAlign = 'left';
  }
  function overlayDead() {
    var vg = g.createRadialGradient(LW / 2, LH / 2, 60, LW / 2, LH / 2, LW * 0.7);
    vg.addColorStop(0, 'rgba(40,0,0,0.55)'); vg.addColorStop(1, 'rgba(90,0,10,0.85)');
    g.fillStyle = vg; g.fillRect(0, 0, LW, LH);
    chalkTitle('Du föll!', LW / 2, LH / 2 - 24, 52);
    g.font = '16px ' + UI; g.fillStyle = 'rgba(250,250,242,0.9)';
    g.fillText((DF().keep >= 1 ? 'Du behöll all malm. ' : DF().keep >= 0.75 ? 'Du tappade en fjärdedel av malmen. ' : DF().keep > 0 ? 'Du tappade halva malmen. ' : 'Du tappade all malm. ') + (touchMode ? 'Tryck på skärmen' : 'Tryck Enter') + ' för att försöka nivå ' + level + ' igen.', LW / 2, LH / 2 + 30);
    g.textAlign = 'left';
  }

  function draw() {
    if (mapDirty) renderMapCache();
    g.setTransform(RS, 0, 0, RS, 0, 0);
    g.fillStyle = '#0c140c'; g.fillRect(0, 0, LW, LH);
    var s = trauma * trauma * (FXC.shake == null ? 1 : FXC.shake);
    g.save();
    if (s > 0.001) {                                       // skaka kameran, aldrig spelarens position
      g.translate(LW / 2, LH / 2); g.rotate(0.012 * s * Math.sin(shakeT * 1.1)); g.scale(1 + 0.02 * s, 1 + 0.02 * s);
      g.translate(-LW / 2 + 10 * s * (0.6 * Math.sin(shakeT * 1.7) + 0.4 * Math.sin(shakeT * 3.1)),
        -LH / 2 + 7 * s * (0.6 * Math.sin(shakeT * 2.3) + 0.4 * Math.sin(shakeT * 3.7)));
    }
    g.scale(ZW, ZW); g.translate(-camX, -camY);                // kameran; på dator och platta visar den hela kartan
    g.drawImage(mapCv, 0, 0, WW, WH);
    drawDynamicTiles(); drawGroundFx(); drawItems(); drawPrey(); drawPuzzle(); drawMonsters(); drawStuns(); drawShots(); drawArrows(); drawChargeRings(); drawMoonAura(); drawPlayer(); drawPowers(); drawEHint(); drawFx();
    if (biome.canopy) g.drawImage(canCv, 0, 0, WW, WH);          // djungelns lövtak
    var lapT = lapOf(level);                                     // varv 2 kväll, varv 3+ natt
    if (lapT > 0) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = lapT === 1 ? 0.5 : 0.75; g.fillStyle = lapT === 1 ? '#ffb07a' : '#6a78c0'; g.fillRect(0, 0, WW, WH); g.restore(); }
    var gd = guideNow() || powerGuide();                         // v3.9: Prova-rutan för en ny kraft
    drawLighting(); drawCaveEyes(); drawTexts(); drawGuideArrow(gd); drawMoonriseWorld();
    g.restore();
    drawVignette();
    if (stormT > 0) { g.fillStyle = FXC.flash !== false ? 'rgba(255,250,220,' + stormT * 1.1 + ')' : 'rgba(255,225,77,' + stormT * 0.3 + ')'; g.fillRect(0, 0, LW, LH); }
    if (state !== 'title') {
      drawHud(); if (PHONE && ZW > 1.01 && state === 'play') drawMinimap();
      drawGuideText(gd); drawTouch(); drawPowerBadges(); if (bossIntro > 0 && state === 'play') drawBossIntro();
    }
    if (fade > 0) { g.fillStyle = 'rgba(0,0,0,' + fade + ')'; g.fillRect(0, 0, LW, LH); }
    if (state === 'paused') inBox960(overlayPause);
    if (state === 'keys') inBox960(overlayKeys);
    if (state === 'forge') inBox960(overlayForge);
    if (state === 'dead') inBox960(overlayDead);
    if (state === 'story') { g.fillStyle = 'rgba(6,10,22,0.96)'; g.fillRect(0, 0, LW, LH); inBox960(overlayStory); }   // v3.8
    if (state === 'moonrise') inBox960(overlayMoonrise);
    if (state === 'title') { g.fillStyle = 'rgba(8,16,10,0.9)'; g.fillRect(0, 0, LW, LH); inBox960(overlayTitle); }   // mörkt över hela skärmen, även utanför menyrutan
    if (touchMode && window.innerHeight > window.innerWidth * 1.05) {
      g.fillStyle = 'rgba(8,16,10,0.88)'; g.fillRect(0, 0, LW, LH);
      inBox960(function () {
        chalkTitle(PHONE ? 'Vrid mobilen' : 'Vrid plattan', LW / 2, LH / 2 - 20, 56);
        g.font = '22px ' + UI; g.fillStyle = PAL.chalk; g.fillText('Spelet spelas i liggande läge.', LW / 2, LH / 2 + 40); g.textAlign = 'left';
      });
    }
  }

  // ---------- pekskärmskontroller ----------
  // Knappar för barn: tydlig ritad ikon och ett kort ord i fet, rak stil (ingen skrivstil, inga emoji som ser olika ut på olika plattor).
  function touchButton(b, pressed, icon, label, dim, badge) {
    g.globalAlpha = dim ? 0.35 : pressed ? 0.95 : 0.7;
    g.fillStyle = 'rgba(16,36,18,0.92)'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    g.strokeStyle = pressed ? PAL.bolt : PAL.chalk; g.lineWidth = 3; g.stroke();
    g.globalAlpha = dim ? 0.45 : 1;
    var s = b.r / 28, iy = b.y - b.r * 0.16;
    g.save(); g.translate(b.x, iy); g.scale(s, s); icon(); g.restore();
    g.font = 'bold ' + Math.round(b.r * 0.3) + 'px ' + TXT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(10,20,10,0.9)'; g.lineWidth = 3;
    g.strokeText(label, b.x, b.y + b.r * 0.55); g.fillStyle = pressed ? PAL.bolt : PAL.chalk; g.fillText(label, b.x, b.y + b.r * 0.55);
    if (badge != null) {                                     // antal kött
      var bx = b.x + b.r * 0.72, by = b.y - b.r * 0.72;
      g.fillStyle = PAL.heart; g.beginPath(); g.arc(bx, by, 12, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 14px ' + TXT; g.fillText(String(badge), bx, by + 1);
    }
    g.textAlign = 'left'; g.globalAlpha = 1;
  }
  function iconSwordBig() {                                  // svärd snett uppåt höger, ca 40 px
    var col = P.sword ? swordLook(P.sword).col : '#e4e8ef';
    g.save(); g.rotate(-Math.PI / 4); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-3.5, -4); g.lineTo(-3.5, -20); g.lineTo(0, -25); g.lineTo(3.5, -20); g.lineTo(3.5, -4); g.closePath();
    g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(10,15,30,0.8)'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#8a6a2a'; g.fillRect(-10, -4, 20, 4.5);            // parerstång
    g.fillStyle = '#5b3a1e'; g.fillRect(-2.5, 0.5, 5, 10);             // grepp
    g.fillStyle = '#d9b24a'; g.beginPath(); g.arc(0, 12.5, 3.2, 0, 7); g.fill();
    g.restore();
  }
  function iconHammer() {
    g.save(); g.rotate(-Math.PI / 5);
    g.fillStyle = '#8a5a2b'; g.fillRect(-2.5, -6, 5, 26);
    rr(g, -12, -16, 24, 11, 3); g.fillStyle = '#b8bcc6'; g.fill(); g.strokeStyle = 'rgba(10,15,30,0.8)'; g.lineWidth = 1.5; g.stroke();
    g.restore();
  }
  function iconMeat() { meatShape(1, 0, 1.2); }
  function iconBolt() {                                      // blixt-ikon för knapp och HUD
    g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, 20, '255,225,77', 0.3); g.restore();
    g.beginPath(); g.moveTo(4, -16); g.lineTo(-8, 2); g.lineTo(-1, 2); g.lineTo(-5, 16); g.lineTo(9, -4); g.lineTo(2, -4); g.lineTo(6, -16); g.closePath();
    g.fillStyle = PAL.bolt; g.fill(); g.strokeStyle = '#7a5a10'; g.lineWidth = 1.5; g.stroke();
  }
  function iconShieldRound() { drawShieldShape(0, 0, 1.5, Math.max(0, Math.min(5, P.shield > 0 ? P.shield - 1 : 0)), false); }
  function iconBow() { drawBowShape(5, 0, 0, 15, Math.max(1, P.bow || 1), 0.6, true); }
  function iconArrows() {
    for (var i = -1; i <= 1; i++) {
      g.save(); g.rotate(-0.7 + i * 0.25);
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, i * 3); g.lineTo(10, i * 3); g.stroke();
      g.fillStyle = '#c9d0da'; g.beginPath(); g.moveTo(14, i * 3); g.lineTo(9, i * 3 - 3); g.lineTo(9, i * 3 + 3); g.closePath(); g.fill();
      g.restore();
    }
  }
  function iconArrowSmall(x, y) {
    g.save(); g.translate(x, y); g.rotate(-0.8); g.strokeStyle = '#c9a06a'; g.lineWidth = 2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-7, 0); g.lineTo(5, 0); g.stroke(); g.fillStyle = '#e1e4ea'; g.beginPath(); g.moveTo(8, 0); g.lineTo(4, -3); g.lineTo(4, 3); g.closePath(); g.fill(); g.restore();
  }
  function iconFlaxS(x, y) {
    g.save(); g.translate(x, y); g.strokeStyle = '#6aa64a'; g.lineWidth = 1.3;
    for (var i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 2, 8); g.quadraticCurveTo(i * 3, 0, i * 4, -5); g.stroke(); g.fillStyle = '#7ab0ff'; g.beginPath(); g.arc(i * 4, -5, 2.4, 0, 7); g.fill(); }
    g.restore();
  }
  function iconHideS(x, y) {
    g.save(); g.translate(x, y); g.fillStyle = '#b07a4a'; g.strokeStyle = '#5e3b18'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-6, -5); g.quadraticCurveTo(0, -8, 6, -5); g.lineTo(8, -1); g.quadraticCurveTo(5, 1, 7, 6); g.quadraticCurveTo(0, 4, -7, 6); g.quadraticCurveTo(-5, 1, -8, -1); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  function iconRod() {
    g.lineCap = 'round'; g.strokeStyle = 'rgba(10,20,10,0.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-13, 13); g.lineTo(11, -13); g.stroke();
    g.strokeStyle = '#a8743c'; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = '#5e3b18'; g.beginPath(); g.arc(-7, 7, 3, 0, 7); g.fill();
    g.strokeStyle = 'rgba(240,240,240,0.9)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(11, -13); g.lineTo(12, 5); g.stroke();
    g.fillStyle = '#e53b3b'; g.beginPath(); g.arc(12, 8, 3.4, Math.PI, 0); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(12, 8, 3.4, 0, Math.PI); g.fill();
  }
  function iconKnife() {
    g.save(); g.rotate(-0.7);
    g.fillStyle = '#6b4220'; rr(g, -14, -3, 11, 6, 2); g.fill(); g.strokeStyle = 'rgba(10,15,30,0.7)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#9a9ea6'; g.beginPath(); g.moveTo(-3, -4); g.lineTo(9, -3); g.lineTo(15, 0); g.lineTo(9, 3.5); g.lineTo(-3, 4); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#e1e4ea'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1, -2); g.lineTo(12, -1); g.stroke();
    g.restore();
  }
  function powerArc(col) { g.strokeStyle = col; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 21, -2.6, 1.2); g.stroke(); g.beginPath(); g.moveTo(17, 12); g.lineTo(11, 19); g.lineTo(21, 20); g.fillStyle = col; g.fill(); }
  function iconSpin() { powerArc(PAL.bolt); g.save(); g.scale(0.7, 0.7); iconSwordBig(); g.restore(); }
  function iconBash() { powerArc('#a0d7ff'); g.save(); g.scale(0.75, 0.75); iconShieldRound(); g.restore(); }
  function iconPowerArrow() { g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 0, 22, '124,200,255', 0.5); g.restore(); iconArrows(); }
  function iconRun() {                                          // v3.7.1: springande gubbe med fartstreck
    g.save(); g.scale(1.25, 1.25); stick(2, 4, 1, 0, 0, null, 2.2, true); g.restore();
    g.strokeStyle = '#7dff8a'; g.lineWidth = 2.5; g.lineCap = 'round';
    [[-20, -8, -10], [-22, 0, -12], [-20, 8, -10]].forEach(function (q) { g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[1]); g.stroke(); });
  }
  function iconQuiverBig() { g.save(); g.scale(1.8, 1.8); drawQuiver(0, 2, -1, 3); g.restore(); }
  // ---------- storyn: den fallande månen (v3.8) ----------
  var STORY_INTRO = [
    { art: 'crack', t: 'En natt sprack månen.' },
    { art: 'fall', t: 'Bitar av den regnade ner över landet och borrade sig djupt ner i jorden.' },
    { art: 'miner', t: 'Du är gruvarbetare. Du vaknar vid gruvan, och allt är tystare och mörkare än förut.' },
    { art: 'stone', t: 'Månstenarna du hittar är bitar av månen. Varje bit kan ge dig en kraft.' },
    { art: 'disc', t: 'Fem väktare har tagit var sin stor skärva av månen. Den första, Grottkungen, väntar i Ängen.' }
  ];
  var STORY_WORLD = [null,
    'Månljuset når knappt ner genom löven. Någonstans här vaktar Djungeljätten nästa skärva.',
    'Där skärvan slog ner blev sanden blank som glas. Sandkungen har grävt ner den.',
    'Isjätten tror att kylan kan hålla månen kvar hos honom för alltid.',
    'Jorden brinner där skärvorna föll. Lavaherren vaktar den sista skärvan i det här varvet.'];
  var STORY_LAP = { lap1: 'Månen sjunker och det blir kväll. Väktarna har vaknat igen, starkare än förut, och var och en har hittat en ny skärva.',
                    lap2: 'Natten har kommit. Månen är nästan hel, men mörkret har vuxit. Håll lyktan nära.' };
  var BOSS_QUOTE = ['Bitarna under jorden är mina!', 'Djungeln gömmer allt. Även månen.', 'Sanden har slukat skärvan. Du får den aldrig!',
                    'Kylan bevarar månen. Den stannar här hos mig.', 'Elden ska smälta ihop månen åt mig!'];
  var BOSS_QUOTE2 = ['Du har Månkraften... men den här skärvan är min!', 'Kvällen är min tid. Kom närmare.', 'Den här gången gräver jag ner dig!',
                     'Kom närmare, så fryser jag ditt månljus.', 'Två halvor av en måne? Jag tar båda!'];
  function bossQuote() { return (lapOf(level) ? BOSS_QUOTE2 : BOSS_QUOTE)[biome.i]; }
  var storyCards = [], storyI = 0, storyT = 0, moonT = 0, moonDelay = 0, moonSnd = null;
  function showStory(cards) { storyCards = cards; storyI = 0; storyT = 0; state = 'story'; keys = {}; mouse.down = false; touch.joyId = touch.atkId = touch.eId = null; }
  function endStory() { state = 'play'; keys = {}; storyCards = []; save(); }
  function storyNext(skip) {
    if (storyT < 0.45) return;                                     // ett kvarglömt tryck ska inte hoppa förbi texten
    if (skip || storyI >= storyCards.length - 1) { endStory(); sfx('click'); return; }
    storyI++; storyT = 0; sfx('click');
  }
  function storyAtLevel(n, firstInWorld) {                         // en gång per värld (första varvet) och per nytt varv
    if (n < P.maxLevel || state !== 'play') return;
    var key = n === 26 ? 'lap1' : n === 51 ? 'lap2' : firstInWorld && n > 1 && lapOf(n) === 0 ? 'w' + biomeOf(n).i : null;
    if (!key || P.seen.indexOf(key) >= 0) return;
    P.seen.push(key); save();
    showStory([{ art: key.charAt(0) === 'w' ? 'disc' : 'lap', t: key.charAt(0) === 'w' ? STORY_WORLD[biomeOf(n).i] : STORY_LAP[key], title: key.charAt(0) === 'w' ? biomeOf(n).name : lapOf(n) === 1 ? 'Kväll' : 'Natt' }]);
  }
  function wrapLines(text, maxW) {
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (wd) { var tt = cur ? cur + ' ' + wd : wd; if (g.measureText(tt).width > maxW && cur) { lines.push(cur); cur = wd; } else cur = tt; });
    if (cur) lines.push(cur); return lines;
  }
  function storyArt(art, cx, cy, t) {
    if (art === 'crack' || art === 'fall') {
      var split = art === 'crack' ? Math.min(1, t / 1.2) * 6 : 6;
      g.save(); g.beginPath(); g.rect(0, 0, cx, LH); g.clip(); moonDisc(cx - split, cy, 62, 10); g.restore();
      g.save(); g.beginPath(); g.rect(cx, 0, LW, LH); g.clip(); moonDisc(cx + split, cy, 62, 10); g.restore();
      g.strokeStyle = 'rgba(6,10,22,0.95)'; g.lineWidth = 3 + split; g.beginPath(); g.moveTo(cx + 4, cy - 64); g.lineTo(cx - 6, cy - 30); g.lineTo(cx + 7, cy - 4); g.lineTo(cx - 5, cy + 26); g.lineTo(cx + 3, cy + 64); g.stroke();
      if (art === 'fall') for (var i = 0; i < 7; i++) {           // bitar som faller
        var ph = (t * 0.55 + i * 0.37) % 1, fx2 = cx - 210 + i * 70 + Math.sin(i * 2.3) * 20, fy = cy - 40 + ph * 150;
        g.globalAlpha = Math.min(1, (1 - ph) * 3); g.strokeStyle = 'rgba(200,220,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(fx2 - 12, fy - 26); g.lineTo(fx2, fy); g.stroke();
        moonShape(fx2, fy, 0.9); g.globalAlpha = 1;
      }
    } else if (art === 'miner') {
      g.save(); g.globalCompositeOperation = 'lighter'; glow(cx, cy, 90, '255,210,120', 0.18); g.restore();
      g.save(); g.translate(cx, cy + 10); g.scale(2.4, 2.4); stick(0, 0, 0.8, -0.6, 0, { sword: true, len: 18, col: '#9a9ea6', edge: '#e1e4ea', stone: true }, 0, false); g.restore();
    } else if (art === 'stone') {
      moonShape(cx, cy, 4.4 + 0.2 * Math.sin(t * 3));
    } else if (art === 'disc') {
      moonDisc(cx, cy, 58, Math.min(10, P.shards), true);
    } else if (art === 'lap') {
      moonDisc(cx, cy, 58, Math.min(10, P.shards), true);
      g.fillStyle = 'rgba(6,10,22,' + (0.35 + 0.1 * Math.sin(t)) + ')'; g.beginPath(); g.arc(cx, cy, 60, 0, 7); g.fill();
    }
  }
  function overlayStory() {
    var c = storyCards[storyI]; if (!c) return;
    var a = Math.min(1, storyT / 0.4), cx = LW / 2;
    g.save(); g.globalAlpha = a; storyArt(c.art, cx, 170, storyT); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (c.title) chalkTitle(c.title, cx, 286, 40);
    g.font = '24px ' + TXT; var lines = wrapLines(c.t, 640), y0 = (c.title ? 350 : 320) - (lines.length - 1) * 17;
    lines.forEach(function (ln, i) { g.globalAlpha = Math.min(1, Math.max(0, (storyT - 0.15 - i * 0.25) / 0.4)); g.fillStyle = PAL.chalk; g.fillText(ln, cx, y0 + i * 34); });
    g.globalAlpha = 1;
    if (storyCards.length > 1) for (var i = 0; i < storyCards.length; i++) { g.fillStyle = i === storyI ? PAL.bolt : 'rgba(250,250,242,0.3)'; g.beginPath(); g.arc(cx - (storyCards.length - 1) * 9 + i * 18, 470, 4, 0, 7); g.fill(); }
    if (storyT > 0.45) {
      g.font = '15px ' + TXT; g.fillStyle = 'rgba(250,250,242,' + (0.55 + 0.25 * Math.sin(time * 3)) + ')';
      var more = storyI < storyCards.length - 1;
      g.fillText((touchMode ? 'Tryck på skärmen' : lastInput === 'pad' ? 'Tryck A' : 'Tryck Enter eller klicka') + (more ? ' för att gå vidare' : ' för att spela') + (more && !touchMode ? (lastInput === 'pad' ? ', B hoppar över' : ', Esc hoppar över') : ''), cx, 520);
    }
    g.textAlign = 'left';
  }
  function startMoonrise() { state = 'moonrise'; moonT = 0; moonDelay = 0; keys = {}; mouse.down = false; touch.joyId = touch.atkId = touch.eId = null; moonSnd = window.LJUD && LJUD.playFile ? LJUD.playFile('laddning') : null; if (!moonSnd) sfx('summon'); }
  function endMoonrise() {
    if (moonT < C.moonPower.scene) return;
    P.moonPower = 1; state = 'play'; keys = {}; powerUp(); if (moonSnd && LJUD.stopFile) LJUD.stopFile(moonSnd, 0.3); moonSnd = null; sfxFile('kraft', 'level'); save();
    say('Månkraften lyser i dig! Titta i smedjan: svärd, rustning, sköld, båge, pilspetsar och lykta har fått en månnivå.');
  }
  function drawMoonriseWorld() {                                   // i världen: skärvorna flyger ihop ovanför gubben
    if (state !== 'moonrise') return;
    var t = moonT, mp = toWorld(LW / 2, LH * 0.36), mx = mp.x, my = mp.y;   // halvmånen alltid i bild, strålen går till gubben
    g.fillStyle = 'rgba(5,8,22,' + Math.min(0.7, t * 0.55) + ')'; g.fillRect(-200, -200, WW + 400, WH + 400);
    if (t < 1.7) {
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 - (i + 0.5) * Math.PI / 5, sx = mx + Math.cos(-2.4 + i * 1.2) * 300, sy = my + Math.sin(-2.4 + i * 1.2) * 220 - 60;
        var k = easeOutCubic(Math.min(1, t / 1.5)), tx = mx + Math.cos(a) * 16, ty = my + Math.sin(a) * 16;
        g.save(); g.translate(sx + (tx - sx) * k, sy + (ty - sy) * k); g.rotate((1 - k) * 8 + i); moonShape(0, 0, 1.3); g.restore();
      }
    } else {
      var k2 = Math.min(1, (t - 1.6) / 0.6), pulse = 1 + 0.05 * Math.sin(t * 5);
      g.save(); g.globalCompositeOperation = 'lighter';
      if (t < 2.4) { g.globalAlpha = 1 - k2; glow(mx, my, 90 * (0.5 + k2), '255,255,255', 0.9); g.globalAlpha = 1; }
      if (t > 2.1) {                                               // ljusstrålen ner till gubben
        var bk = Math.min(1, (t - 2.1) / 0.5), bg = g.createLinearGradient(mx, my, P.x, P.y + 10);
        bg.addColorStop(0, 'rgba(220,232,255,' + 0.55 * bk + ')'); bg.addColorStop(1, 'rgba(220,232,255,' + 0.1 * bk + ')');
        var bdx = P.x - mx, bdy = P.y - my, bl = Math.hypot(bdx, bdy) || 1, qx = -bdy / bl, qy = bdx / bl;   // bredden vinkelrätt mot strålen
        g.fillStyle = bg; g.beginPath(); g.moveTo(mx + qx * 10, my + qy * 10); g.lineTo(mx - qx * 10, my - qy * 10); g.lineTo(P.x - qx * 26, P.y - qy * 26); g.lineTo(P.x + qx * 26, P.y + qy * 26); g.closePath(); g.fill();
        glow(P.x, P.y - 4, 40 + 6 * Math.sin(t * 4), '210,228,255', 0.35 * bk);
      }
      g.restore();
      moonDisc(mx, my, 26 * pulse, 5);
    }
  }
  function overlayMoonrise() {                                     // texten för Månkraften
    var t = moonT; if (t < 2.2) return;
    var a = Math.min(1, (t - 2.2) / 0.5); g.save(); g.globalAlpha = a; g.textAlign = 'center'; g.textBaseline = 'middle';
    chalkTitle('Månkraften', LW / 2, 70, 54);
    g.fillStyle = 'rgba(6,10,22,0.78)'; g.fillRect(0, LH - 150, LW, 150);
    g.font = '21px ' + TXT; g.fillStyle = PAL.chalk;
    g.fillText('De fem skärvorna blev en halvmåne, och dess ljus fyller dig.', LW / 2, LH - 118);
    g.fillText('Du slår hårdare, lyser upp mörkret, och smedjan har fått månnivåer.', LW / 2, LH - 86);
    if (t >= C.moonPower.scene) { g.font = '15px ' + TXT; g.fillStyle = 'rgba(250,250,242,' + (0.55 + 0.25 * Math.sin(time * 3)) + ')'; g.fillText(touchMode ? 'Tryck på skärmen för att spela vidare' : lastInput === 'pad' ? 'Tryck A för att spela vidare' : 'Tryck Enter eller klicka för att spela vidare', LW / 2, LH - 44); }
    g.restore(); g.textAlign = 'left';
  }
  function iconPause() { g.fillStyle = PAL.chalk; rr(g, -9, -11, 6, 22, 2); g.fill(); rr(g, 3, -11, 6, 22, 2); g.fill(); }

  // ---------- paus och inställningar ----------
  var pauseSel = 0, confirmNew = 0;                       // confirmNew: tid kvar för "Säker?"-läget
  var PROWS = [
    { k: 'diff', label: 'Svårighet (från nästa nivå)', vals: ['latt', 'medel', 'svar'], names: ['Lätt', 'Medel', 'Svår'] },
    { k: 'music', label: 'Musik', vals: [0, 0.25, 0.5], names: ['Av', 'Låg', 'Hög'] },
    { k: 'song', label: 'Musikstycke', vals: ['auto', 'ny', 'spel', 'klassisk'], names: ['Efter läge', 'Ny', 'Spelmusik', 'Klassisk'] },   // v3.8: Efter läge = Ny i bossfighter, Spelmusik i menyer, annars Klassisk
    { k: 'sfx', label: 'Ljudeffekter', vals: [0, 0.4, 0.8], names: ['Av', 'Låg', 'Hög'] },
    { k: 'shake', label: 'Skärmskak', vals: [0, 0.5, 1], names: ['Av', 'Lite', 'Full'] },
    { k: 'flash', label: 'Blinkningar vid träff', vals: [true, false], names: ['På', 'Av'] },
    { k: 'numbers', label: 'Skadetal', vals: [true, false], names: ['På', 'Av'] },
    { k: 'guide', label: 'Guide på nivå 1', vals: [true, false], names: ['På', 'Av'] },
    { k: 'controls', label: 'Styrning: tangenter och handkontroll', action: true }   // v3.7.1: öppnar Styrning
  ];
  var PX = LW / 2 - 220, PW = 440, PY0 = 128, PH = 32, PSTEP = 37, PBY = PY0 + PROWS.length * PSTEP + 26;
  var PB_GO = { x: LW / 2 - 112, y: PBY, w: 200, h: 48 }, PB_NEW = { x: LW / 2 + 112, y: PBY, w: 200, h: 48 };
  function inBox(p, b) { return Math.abs(p.x - b.x) < b.w / 2 + 6 && Math.abs(p.y - b.y) < b.h / 2 + 6; }
  function askNew() {                                       // v3.4: till titeln (spelet är sparat), där väljer man plats
    save(); confirmNew = 0; state = 'title'; refreshSlots(); titleSel = slot - 1; if (window.LJUD) LJUD.duck(false); sfx('click');
  }
  function onPauseBtn(p) { return Math.hypot(p.x - BTN_PAUSE.x, p.y - BTN_PAUSE.y) < BTN_PAUSE.r + 14; }
  function pauseGame() {
    if (state !== 'play') return;
    state = 'paused'; pauseSel = 0; confirmNew = 0; keys = {}; mouse.down = false; touch.joyId = touch.atkId = touch.eId = null;
    if (window.LJUD) LJUD.duck(true);
  }
  function resumeGame() {
    if (state !== 'paused') return;
    state = 'play'; if (window.LJUD) LJUD.duck(false); sfx('click');
  }
  function cycleRow(i, dir) {
    if (PROWS[i].action) { openKeys(); return; }
    var r = PROWS[i], idx = r.vals.indexOf(settings[r.k]); if (idx < 0) idx = 0;
    idx = (idx + (dir || 1) + r.vals.length) % r.vals.length;
    settings[r.k] = r.vals[idx]; applySettings(); sfx('click');
    if (r.k === 'diff') say('Svårighet: ' + DIFF_NAME[settings.diff] + '. Gäller från nästa nivå.');
  }
  function pauseHit(p) {
    for (var i = 0; i < PROWS.length; i++) {
      var y = PY0 + i * PSTEP;
      if (p.x > PX && p.x < PX + PW && p.y > y - 3 && p.y < y + PH + 3) { pauseSel = i; cycleRow(i, 1); return; }
    }
    if (inBox(p, PB_GO)) resumeGame();
    else if (inBox(p, PB_NEW)) { pauseSel = PROWS.length + 1; askNew(); }
  }
  function overlayPause() {
    g.fillStyle = 'rgba(8,16,10,0.82)'; g.fillRect(0, 0, LW, LH);
    chalkTitle('Paus', LW / 2, 84, 46);
    g.textBaseline = 'middle';
    PROWS.forEach(function (r, i) {
      var y = PY0 + i * PSTEP, idx = r.vals ? r.vals.indexOf(settings[r.k]) : 0;
      tag(PX, y, PW, PH);
      if (i === pauseSel && !touchMode) { rr(g, PX, y, PW, PH, 9); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.font = 'bold 18px ' + TXT; g.textAlign = 'left'; g.fillStyle = PAL.chalk; g.fillText(r.label, PX + 18, y + PH / 2 + 1);
      g.textAlign = 'right'; g.fillStyle = PAL.bolt; g.fillText(r.action ? 'Ändra' : r.names[idx < 0 ? 0 : idx], PX + PW - 18, y + PH / 2 + 1);
    });
    [[PB_GO, 'Fortsätt', PROWS.length], [PB_NEW, 'Till titeln', PROWS.length + 1]].forEach(function (b) {
      var B = b[0]; tag(B.x - B.w / 2, B.y - B.h / 2, B.w, B.h);
      if (b[2] === PROWS.length + 1 && confirmNew > 0) { rr(g, B.x - B.w / 2, B.y - B.h / 2, B.w, B.h, 9); g.fillStyle = 'rgba(200,40,60,0.55)'; g.fill(); }
      if (pauseSel === b[2] && !touchMode) { rr(g, B.x - B.w / 2, B.y - B.h / 2, B.w, B.h, 9); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.textAlign = 'center'; g.fillStyle = PAL.chalk; g.font = 'bold ' + (b[2] === PROWS.length + 1 && confirmNew > 0 ? 18 : 22) + 'px ' + TXT; g.fillText(b[1], B.x, B.y + 1);
    });
    g.font = '15px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.75)';
    g.fillText(confirmNew > 0 ? 'Nytt spel börjar om från nivå 1. Svärd, malm och styrka försvinner.' : touchMode ? 'Tryck på en rad för att ändra den.' : 'Pilarna väljer och ändrar. Esc eller P fortsätter.', LW / 2, PBY + 44);
    g.font = '12px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.45)'; g.fillText('Malm & Monster, version 3.8', LW / 2, LH - 14);
    g.textAlign = 'left';
  }

  // ---------- styrning (v3.7.1, flikar v3.7.5) ----------
  var keySel = 0, keySlot = 0, keyWait = false, keyTab = 0;          // keyTab 0 = mus och tangentbord (plats 0-1), 1 = handkontroll (plats 2)
  var KX = LW / 2 - 300, KW = 600, KY0 = 152, KH = 29, KSTEP = 33, KBY = KY0 + KEY_ACTS.length * KSTEP + 24;
  var KB_RESET = { x: LW / 2 - 112, y: KBY, w: 200, h: 42 }, KB_DONE = { x: LW / 2 + 112, y: KBY, w: 200, h: 42 };
  var KTAB_Y = 84, KTAB_H = 32, KTAB_W = 236, KTABS = ['Mus och tangentbord', 'Handkontroll'];
  function ktabX(t) { return LW / 2 - KTAB_W - 6 + t * (KTAB_W + 12); }
  function moveKeysText() {
    if (lastInput === 'pad') return 'vänster spak';
    var b = keyBinds(), std = ['up', 'down', 'left', 'right'].every(function (a) { return b[a][0] === KEY_DEF[a][0] && b[a][1] === KEY_DEF[a][1]; });
    return std ? 'WASD eller pilarna' : ['up', 'left', 'down', 'right'].map(function (a) { return KS(a); }).join(' ');
  }
  function keyCols() {                                             // rutorna som syns på fliken: plats, x, bredd, rubrik
    return keyTab === 0 ? [{ j: 0, x: KX + 236, w: 170, h: 'Tangent' }, { j: 1, x: KX + 414, w: 170, h: 'Tangent eller mus' }]
                        : [{ j: 2, x: KX + 330, w: 210, h: 'Knapp på handkontrollen' }];
  }
  function setKeyTab(t) { if (keyTab === t) return; keyTab = t; keySlot = t === 1 ? 2 : 0; keyWait = false; sfx('click'); }
  function openKeys() { state = 'keys'; keySel = 0; keyTab = lastInput === 'pad' ? 1 : 0; keySlot = keyTab ? 2 : 0; keyWait = false; keys = {}; sfx('click'); }
  function closeKeys() { keyWait = false; state = 'paused'; keys = {}; applySettings(); sfx('click'); }
  function setKey(act, slot, k) {                                 // en tangent kan bara göra en sak: tas bort från andra handlingar
    var kb = keyBinds();
    KEY_ACTS.forEach(function (a) { var b = kb[a[0]]; for (var j = 0; j < 3; j++) if (b[j] === k) b[j] = ''; });
    kb[act][slot] = k; applySettings();
  }
  function resetKeys() { settings.keys = null; keyBinds(); applySettings(); sfx('click'); }
  function keysKey(k) {
    var N = KEY_ACTS.length;
    if (keyWait) {
      if (k === 'Escape') { keyWait = false; return; }
      if (k === 'Backspace' || k === 'Delete') { keyBinds()[KEY_ACTS[keySel][0]][keySlot] = ''; applySettings(); keyWait = false; sfx('click'); return; }
      if (k === 'p' || k === 'Enter' || k === 'Tab' || k === 'Meta' || k === 'Alt' || k === 'Control' || k === 'CapsLock') { sfx('deny'); return; }   // fasta eller osäkra tangenter
      setKey(KEY_ACTS[keySel][0], keySlot, k); keyWait = false; sfx('click'); return;
    }
    if (k === 'Escape' || k === 'p') closeKeys();
    else if (k === 'Tab') setKeyTab(1 - keyTab);
    else if (k === 'ArrowUp') keySel = (keySel + N + 1) % (N + 2);
    else if (k === 'ArrowDown') keySel = (keySel + 1) % (N + 2);
    else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      var right = k === 'ArrowRight';
      if (keySel >= N) keySel = keySel === N ? N + 1 : N;
      else if (keyTab === 0) { if (right) { if (keySlot === 0) keySlot = 1; else setKeyTab(1); } else if (keySlot === 1) keySlot = 0; }   // förbi kanten = nästa flik
      else if (!right) { setKeyTab(0); keySlot = 1; }
    }
    else if (k === 'Enter' || k === ' ') { if (keySel < N) keyWait = true; else if (keySel === N) resetKeys(); else closeKeys(); }
  }
  function keysHit(p, btn) {
    btn = btn || 0;
    var onBox = null, cols = keyCols();
    for (var i = 0; i < KEY_ACTS.length; i++) {
      var y = KY0 + i * KSTEP;
      cols.forEach(function (c) { if (p.x > c.x && p.x < c.x + c.w && p.y > y && p.y < y + KH) onBox = { i: i, j: c.j }; });
    }
    if (keyWait && (btn !== 0 || (onBox && onBox.i === keySel && onBox.j === keySlot))) {   // v3.7.2: en musknapp väljs som tangent
      setKey(KEY_ACTS[keySel][0], keySlot, 'Mouse' + btn); keyWait = false; sfx('click'); return;
    }
    if (btn !== 0) return;
    for (var t = 0; t < 2; t++) if (p.x > ktabX(t) && p.x < ktabX(t) + KTAB_W && p.y > KTAB_Y - 4 && p.y < KTAB_Y + KTAB_H + 4) { setKeyTab(t); return; }
    if (onBox) { keySel = onBox.i; keySlot = onBox.j; keyWait = true; sfx('click'); return; }
    keyWait = false;
    if (inBox(p, KB_RESET)) resetKeys(); else if (inBox(p, KB_DONE)) closeKeys();
  }
  function overlayKeys() {
    g.fillStyle = 'rgba(8,16,10,0.9)'; g.fillRect(0, 0, LW, LH);
    chalkTitle('Styrning', LW / 2, 52, 38);
    g.textBaseline = 'middle';
    for (var t = 0; t < 2; t++) {                                   // flikar
      var tx = ktabX(t), onT = t === keyTab;
      tag(tx, KTAB_Y, KTAB_W, KTAB_H);
      if (onT) { rr(g, tx, KTAB_Y, KTAB_W, KTAB_H, 9); g.fillStyle = 'rgba(255,225,77,0.16)'; g.fill(); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.font = 'bold 16px ' + TXT; g.textAlign = 'center'; g.fillStyle = onT ? PAL.chalk : 'rgba(250,250,242,0.6)'; g.fillText(KTABS[t], tx + KTAB_W / 2, KTAB_Y + KTAB_H / 2 + 1);
    }
    var kb = keyBinds(), cols = keyCols();
    g.font = 'bold 13px ' + TXT; g.textAlign = 'center'; g.fillStyle = 'rgba(250,250,242,0.6)';
    cols.forEach(function (c) { g.fillText(c.h, c.x + c.w / 2, KY0 - 11); });
    KEY_ACTS.forEach(function (a, i) {
      var y = KY0 + i * KSTEP;
      tag(KX, y, KW, KH);
      if (i === keySel && !touchMode) { rr(g, KX, y, KW, KH, 8); g.strokeStyle = 'rgba(255,225,77,0.5)'; g.lineWidth = 1.5; g.stroke(); }
      g.font = 'bold 16px ' + TXT; g.textAlign = 'left'; g.fillStyle = PAL.chalk; g.fillText(a[1], KX + 16, y + KH / 2 + 1);
      cols.forEach(function (c) {
        var on = i === keySel && c.j === keySlot, wait = on && keyWait, kk = kb[a[0]][c.j];
        rr(g, c.x, y + 3, c.w, KH - 6, 6); g.fillStyle = wait ? 'rgba(255,225,77,0.35)' : 'rgba(250,250,242,0.08)'; g.fill();
        g.strokeStyle = on ? PAL.bolt : 'rgba(250,250,242,0.3)'; g.lineWidth = on ? 2 : 1; g.stroke();
        g.textAlign = 'center'; g.font = (wait ? '' : 'bold ') + '14px ' + TXT; g.fillStyle = kk || wait ? PAL.chalk : 'rgba(250,250,242,0.35)';
        g.fillText(wait ? 'Tryck nu' : kk ? keyName(kk) : 'tom', c.x + c.w / 2, y + KH / 2 + 1);
      });
    });
    [[KB_RESET, 'Som från början', KEY_ACTS.length], [KB_DONE, 'Klar', KEY_ACTS.length + 1]].forEach(function (b) {
      var B = b[0]; tag(B.x - B.w / 2, B.y - B.h / 2, B.w, B.h);
      if (keySel === b[2] && !touchMode) { rr(g, B.x - B.w / 2, B.y - B.h / 2, B.w, B.h, 9); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.textAlign = 'center'; g.fillStyle = PAL.chalk; g.font = 'bold 18px ' + TXT; g.fillText(b[1], B.x, B.y + 1);
    });
    g.font = '14px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.75)'; g.textAlign = 'center';
    var hint = keyWait ? (keyTab ? 'Tryck knappen på handkontrollen. Esc ångrar, Backsteg tömmer rutan.' : 'Tryck tangenten eller musknappen (vänster: klicka i samma ruta). Esc ångrar, Backsteg tömmer.')
      : keyTab ? 'Vänster spak går alltid och höger spak siktar. Välj en ruta med A och tryck sedan knappen.' : 'Klicka på en ruta och tryck sedan tangenten eller musknappen. Tab byter flik.';
    g.fillText(hint, LW / 2, KBY + 36);
    g.textAlign = 'left';
  }

  // ---------- smedjan (v2.2) ----------
  var FX0 = LW / 2 - 270, FW = 540, FY0 = 164, FH = 50, FSTEP = 56, FBY = FY0 + 6 * FSTEP + 18, forgeTab = 0;   // två flikar, högst sex rader
  var TABS = ['Vapen och skydd', 'Verktyg', 'Krafter'], TAB_W = 186, TAB_Y = 118, TAB_H = 36;   // v3.7: tre flikar
  function tabX(i) { return 480 - (TABS.length * TAB_W + (TABS.length - 1) * 12) / 2 + i * (TAB_W + 12); }
  function recipe(k, lvl) {                                      // v3.6: metallen kostar mer på Medel och Svår (costMul, tal eller lista per metall)
    var c = baseRecipe(k, lvl), m = DF().costMul || 1;
    if (c && c.metal != null && m.length) m = m[c.metal] != null ? m[c.metal] : 1;   // en faktor per metall: koppar, järn, guld, stjärnmalm, röd
    if (!c || c.metal == null || m === 1) return c;
    var o = {}; for (var q in c) o[q] = c[q]; o.n = Math.round(c.n * m); return o;
  }
  function baseRecipe(k, lvl) {                                  // kostnaden för att nå nivå lvl (som i config)
    var Cc = C.crafting;
    if (k === 'sword') return Cc.sword[lvl];
    if (k === 'pick') return lvl === 1 ? Cc.stonePick : Cc.pick[lvl - 1];
    if (k === 'shield') return Cc.shield[lvl];
    if (k === 'bow') return Cc.bow[lvl];
    if (k === 'arrows') return P.bow ? Cc.arrows : null;
    if (k === 'armor') return Cc.armor[lvl];
    if (k === 'rod') return Cc.rod;
    if (k === 'knife') return Cc.knife;
    if (k === 'quiver') return Cc.quiver[lvl];
    if (k === 'head') return Cc.arrowHead[lvl];
    if (k === 'spin' || k === 'bash' || k === 'parrow') return { moon: C.powers.cost[lvl] };
    if (k === 'endure') return { moon: C.powers.endure.cost[lvl] };   // v3.7.1   // v3.7: krafter kostar månsten
    return Cc.lantern[lvl];                                       // v3.6: lyktan kostar metall, månsten blir kraft
  }
  var QUIVER_NAME = ['Större koger', 'Läderkoger', 'Förstärkt koger', 'Koger med kopparband', 'Stort koger med järnband'];   // v3.7.2: fem steg
  function swordName(l) { return l <= 2 ? 'Stensvärd' : l <= 5 ? 'Kopparsvärd' : l <= 8 ? 'Järnsvärd' : l <= 11 ? 'Guldsvärd' : l <= 15 ? 'Stjärnsvärd' : l <= 16 ? 'Månsvärd' : 'Rött stjärnsvärd'; }
  function U2() { return C.upgrades; }
  var BOW_NAME = ['Träbåge', 'Järnbåge', 'Guldbåge', 'Månbåge', 'Röd stjärnbåge'];
  function moonBase() { return { sword: C.weapon.maxSwordLevel, armor: C.upgrades.armor.max, shield: 4, bow: 3, head: 4, lamp: C.upgrades.lantern.max }; }   // v3.8: högsta nivån utan Månkraften
  var RED_TIER = { sword: 1, armor: 1, shield: 1, bow: 1, head: 1 };   // v3.10: får en röd nivå efter månnivån (inte lyktan)
  function cap(s2) { return s2.charAt(0).toUpperCase() + s2.slice(1); }
  function allRows() {
    var U = C.upgrades, rows = [
      { tab: 0, k: 'sword', name: swordName(Math.min(P.sword + 1, C.weapon.maxSwordLevel + 2)), lvl: P.sword, max: C.weapon.maxSwordLevel, desc: 'Mer skada mot monstren', icon: iconSwordBig },
      { tab: 0, k: 'armor', name: P.armor < U.armor.max ? ARMOR_PART[P.armor % 4] + ' av ' + MET[Math.floor(P.armor / 4)].name : P.armor === U.armor.max ? 'Månrustning' : 'Röd stjärnrustning', lvl: P.armor, max: U.armor.max,
        desc: P.armor < U.armor.max ? (P.armor < 4 ? 'Ny del till rustningen' : 'Byter ut ' + ARMOR_PART[P.armor % 4].toLowerCase() + ' av ' + MET[Math.floor(P.armor / 4) - 1].name) + ', mindre skada' : P.armor === U.armor.max ? 'Månsilver, mindre skada' : P.armor === U.armor.max + 1 ? 'Röd stjärnmalm, ännu mindre skada' : 'Rustningen glöder av röd stjärnmalm', icon: iconShield },
      { tab: 0, k: 'shield', name: P.shield === 4 ? 'Månsköld' : 'Sköld av ' + GEAR_MET[Math.min(5, P.shield)], lvl: P.shield, max: 4,
        desc: P.shield < 6 ? 'Håll in: stoppar ' + Math.round(C.shield.block[P.shield + 1] * 100) + ' % framifrån' : 'Stoppar ' + Math.round(C.shield.block[6] * 100) + ' % framifrån', icon: iconShieldRound },
      { tab: 0, k: 'bow', name: BOW_NAME[Math.min(4, P.bow)], lvl: P.bow, max: 3,
        desc: P.bow === 0 ? 'Skjut pilar på avstånd, siktar själv' : 'Längre räckvidd och mer skada', icon: iconBow },
      { tab: 0, k: 'head', name: 'Pilspetsar av ' + GEAR_MET[Math.min(5, P.arrowHead)], lvl: P.arrowHead, max: 4,
        desc: 'Alla dina pilar gör mer skada' + (P.bow ? ': ' + fmt(arrowDamage()) + (P.arrowHead < 6 ? ' blir ' + fmt(Math.max(C.bow.headDmg[P.arrowHead + 1] * C.bow.bowMul[P.bow], damage() * C.bow.dmgMul[P.bow])) : '') : ''), icon: iconArrows },
      { tab: 0, k: 'arrows', name: 'Pilar med ' + (P.arrowHead ? GEAR_MET[P.arrowHead - 1] : 'sten') + 'spets (+' + C.bow.arrowsPerCraft + ')', lvl: P.arrows, max: maxArrows(),
        desc: P.bow ? 'Trä och sten. Skada ' + fmt(arrowDamage()) + ' (spetsen ovan)' : 'Kräver en pilbåge', icon: iconArrows },
      { tab: 1, k: 'pick', name: !P.hasPick ? 'Stenhacka' : cap(PICK_NAME[Math.min(4, P.pick + 1)]), lvl: P.hasPick ? P.pick + 1 : 0, max: 5,
        desc: !P.hasPick ? 'Behövs för att bryta koppar' : P.pick < 4 ? 'Kan bryta ' + MET[P.pick + 1].name + (P.pick === 3 ? ' (finns från kvällen, nivå 26)' : '') : 'Bryter all malm', icon: iconPick },
      { tab: 1, k: 'lamp', name: P.lamp < U.lantern.max ? 'Lykta' : 'Månlykta', lvl: P.lamp, max: U.lantern.max, desc: P.lamp === 0 ? 'Mer ljus i grottorna' : 'Starkare ljus i grottorna och på natten', icon: iconLamp },
      { tab: 1, k: 'rod', name: 'Fiskespö', lvl: P.rod, max: 1, desc: 'Fiska vid dammar. En fisk räknas som mat.', icon: iconRod },
      { tab: 1, k: 'knife', name: 'Jaktkniv', lvl: P.knife, max: 1, desc: 'Flå djur som du fångat. Ger kött och ibland skinn.', icon: iconKnife },
      { tab: 2, k: 'spin', name: 'Snurrslag' + (P.spin ? ', nivå ' + Math.min(3, P.spin + 1) : ''), lvl: P.spin, max: 3,
        desc: P.spin ? 'Större och starkare snurr' : (touchMode ? 'Håll fingret till höger, släpp: slår alla runt dig' : 'Håll in ' + KN('attack') + ', släpp: slår alla runt dig'), icon: iconSpin },
      { tab: 2, k: 'bash', name: 'Sköldknuff' + (P.bash ? ', nivå ' + Math.min(3, P.bash + 1) : ''), lvl: P.bash, max: 3,
        desc: !P.shield ? 'Kräver en sköld' : P.bash ? 'Längre knuff, yrare monster' : 'Tryck snabbt på Sköld: alla runt dig flyger', icon: iconBash },
      { tab: 2, k: 'parrow', name: 'Kraftpil' + (P.parrow ? ', nivå ' + Math.min(3, P.parrow + 1) : ''), lvl: P.parrow, max: 3,
        desc: !P.bow ? 'Kräver en pilbåge' : P.parrow ? 'Starkare, går igenom fler' : (touchMode ? 'Håll in Skjut, släpp: pilen går igenom flera' : 'Håll in ' + KN('bow') + ', släpp: pilen går igenom flera'), icon: iconPowerArrow },
      { tab: 2, k: 'endure', name: 'Uthållighet' + (P.endure ? ', nivå ' + Math.min(3, P.endure + 1) : ''), lvl: P.endure, max: 3,
        desc: P.endure < 3 ? 'Spring längre: ' + fmt(C.powers.endure.stamina[P.endure + 1]) + ' s i stället för ' + fmt(C.powers.endure.stamina[P.endure]) + ' s' : 'Du orkar springa ' + fmt(C.powers.endure.stamina[3]) + ' s', icon: iconRun },
      { tab: 1, k: 'quiver', name: P.quiver < QUIVER_NAME.length ? QUIVER_NAME[P.quiver] : 'Koger', lvl: P.quiver, max: QUIVER_NAME.length,
        desc: P.quiver < QUIVER_NAME.length ? 'Bär ' + maxArrows(P.quiver + 1) + ' pilar i stället för ' + maxArrows() : 'Bär ' + maxArrows() + ' pilar', icon: iconQuiverBig }
    ];
    var MB = moonBase();                                          // v3.8: Månkraften ger en nivå till; utan den visas vad som väntar
    rows.forEach(function (r) {
      if (MB[r.k] == null) return;
      if (P.moonPower) r.max = MB[r.k] + 1 + (RED_TIER[r.k] || 0);
      else if (r.lvl >= MB[r.k]) { r.moonLock = true; r.desc = 'Nästa nivå kräver Månkraften (fem månskärvor)'; }
    });
    rows.forEach(function (r) { r.cost = r.lvl < r.max ? recipe(r.k, r.lvl + 1) : null; });
    return rows;
  }
  function forgeRows() { return allRows().filter(function (r) { return r.tab === forgeTab; }); }
  function rowByKey(rows, k) { for (var i = 0; i < rows.length; i++) if (rows[i].k === k) return rows[i]; return null; }
  function canAfford(c) { return !!c && P.wood >= (c.wood || 0) && P.stone >= (c.stone || 0) && P.flax >= (c.flax || 0) && P.hide >= (c.hide || 0) && (c.metal == null || metalAmt(c.metal) >= c.n) && P.moon >= (c.moon || 0); }
  function costText(c) {
    if (!c) return ''; var p = [];
    if (c.wood) p.push(c.wood + ' trä'); if (c.stone) p.push(c.stone + ' sten'); if (c.flax) p.push(c.flax + ' lin'); if (c.hide) p.push(c.hide + ' skinn');
    if (c.metal != null) p.push(c.n + ' ' + MET[c.metal].name); if (c.moon) p.push(c.moon + (c.moon === 1 ? ' månsten' : ' månstenar'));
    return p.join(' + ');
  }
  function missingText(c) {
    var p = [];
    if ((c.wood || 0) > P.wood) p.push((c.wood - P.wood) + ' trä');
    if ((c.stone || 0) > P.stone) p.push((c.stone - P.stone) + ' sten');
    if ((c.flax || 0) > P.flax) p.push((c.flax - P.flax) + ' lin');
    if ((c.hide || 0) > P.hide) p.push((c.hide - P.hide) + ' skinn');
    if (c.metal != null && metalAmt(c.metal) < c.n) p.push((c.n - metalAmt(c.metal)) + ' ' + MET[c.metal].name + (P.pick < c.metal ? ' (kräver ' + PICK_NAME[c.metal] + ')' : ''));
    if ((c.moon || 0) > P.moon) p.push((c.moon - P.moon) + ' månsten');
    return p.join(' och ');
  }
  function pay(c) { P.wood -= c.wood || 0; P.stone -= c.stone || 0; P.flax -= c.flax || 0; P.hide -= c.hide || 0; if (c.metal != null) addMetal(c.metal, -c.n); P.moon -= c.moon || 0; }
  function forgeGoal() {                                        // nästa mål: svärdet, eller hackan om svärdet kräver malm du inte kan bryta
    var rows = allRows(), sw = rowByKey(rows, 'sword'), pk = rowByKey(rows, 'pick'), r = sw;
    if (!sw.cost) r = rowByKey(rows, 'armor').cost ? rowByKey(rows, 'armor') : null;
    else if (sw.cost.metal != null && (!P.hasPick || sw.cost.metal > P.pick) && pk.cost) r = pk;
    return r && r.cost ? { k: r.k, tab: r.tab, name: r.name, price: costText(r.cost), can: canAfford(r.cost) } : null;
  }
  function canBuyAny() { return allRows().some(function (r) { return r.cost && canAfford(r.cost); }); }
  function openForge() {
    state = 'forge'; var gl = forgeGoal(); forgeTab = gl ? gl.tab : 0; forgeSel = 0;
    if (gl) forgeRows().forEach(function (r, i) { if (r.k === gl.k) forgeSel = i; });
    keys = {}; mouse.down = false; touch.joyId = touch.atkId = touch.eId = null;
    sfx('click'); if (window.LJUD) LJUD.duck(true);
  }
  function closeForge() { if (state !== 'forge') return; state = 'play'; if (window.LJUD) LJUD.duck(false); if (powerReminder && !powerGuide()) say(powerReminder); powerReminder = ''; }   // v3.9: Prova-rutan ersätter påminnelsen
  function switchTab(t) { if (forgeTab === t) return; forgeTab = t; forgeSel = 0; sfx('click'); }
  var howToT = 0, powerReminder = '';                            // v3.7.2: Så gör du-rutan lyser efter köp; påminnelse när smedjan stängs
  function howTo(k) {                                            // hur man använder en kraft, tre rader
    var T = touchMode;
    if (k === 'spin') return [T ? 'Håll fingret på högra sidan av skärmen.' : 'Håll in ' + KN('attack') + '.', 'En gul ring växer runt gubben. Släpp när den är hel:', 'svärdet snurrar runt dig och träffar alla nära. Ett kort tryck slår som vanligt.'];
    if (k === 'bash') return ['Tryck snabbt på ' + (T ? 'Sköld-knappen' : KN('shield')) + ' och släpp direkt.', 'Alla monster nära dig knuffas bort och blir yra en stund.', 'Håller du in ' + (T ? 'Sköld' : KN('shield')) + ' skyddar skölden dig som förut.' + (T ? ' Blå ring på knappen = redo.' : '')];
    if (k === 'parrow') return ['Håll in ' + (T ? 'Skjut-knappen' : KN('bow')) + '. En lila ring växer runt gubben.', 'Släpp när ringen är hel: en kraftpil som går igenom flera monster.', 'Ett kort tryck skjuter en vanlig pil.'];
    if (k === 'endure') return ['Spring: ' + (T ? 'dra styrspaken ända ut.' : 'håll in ' + KN('run') + ' medan du går.'), 'Mätaren under gubben visar hur länge du orkar.', 'Tom mätare: gubben är trött en liten stund. Mer Uthållighet = längre spring.'];
    return null;
  }
  function buy(i) {
    var r = forgeRows()[i]; if (!r) return;
    forgeSel = i;                                                 // v3.7.2: Så gör du visar det man just köpt
    if (r.k === 'arrows' && !P.bow) { sfx('deny'); say('Du behöver en pilbåge först.'); return; }
    if (r.k === 'bash' && !P.shield) { sfx('deny'); say('Sköldknuffen kräver en sköld. Gör en under Vapen och skydd.'); return; }
    if (r.k === 'parrow' && !P.bow) { sfx('deny'); say('Kraftpilen kräver en pilbåge. Gör en under Vapen och skydd.'); return; }
    if (!r.cost && r.moonLock) { sfx('deny'); say('Det här är högsta nivån tills du har Månkraften. Besegra alla fem väktarna och samla deras månskärvor.'); return; }
    if (!r.cost) { sfx('deny'); say(r.k === 'arrows' ? 'Kogret är fullt. Gör ett större koger under Verktyg.' : r.max === 1 ? 'Du har redan ' + r.name.toLowerCase() + '.' : r.name + ' är redan på högsta nivån'); return; }
    if (!canAfford(r.cost)) { sfx('deny'); say('Behöver ' + missingText(r.cost) + ' till'); return; }
    pay(r.cost);
    if (r.k === 'sword') { P.sword++; say(P.sword === 1 ? 'Du gjorde ett stensvärd!' : P.sword > C.weapon.maxSwordLevel + 1 ? 'Rött stjärnsvärd! Klingan glöder som kvällsmånen.' : P.sword > C.weapon.maxSwordLevel ? 'Månsvärd! Klingan lyser som månen.' : swordName(P.sword) + ', nivå ' + P.sword); }
    else if (r.k === 'armor' && P.armor >= U2().armor.max) { P.armor++; say(P.armor > U2().armor.max + 1 ? 'Röd stjärnrustning! Den glöder i kvällsljuset.' : 'Månrustning! Månsilver täcker hela rustningen.'); }
    else if (r.k === 'armor') { var ap = (P.armor) % 4, am = Math.floor(P.armor / 4); P.armor++; say(ARMOR_PART[ap] + ' av ' + MET[am].name + '! Rustningen är nu nivå ' + P.armor + ' av 16.'); }
    else if (r.k === 'pick') { if (!P.hasPick) { P.hasPick = true; say('Du gjorde en stenhacka! Nu kan du bryta koppar.'); } else { P.pick++; say('Ny ' + PICK_NAME[P.pick] + '! Nu kan du bryta ' + MET[P.pick].name + '.'); } }
    else if (r.k === 'lamp') { P.lamp++; say(P.lamp > U2().lantern.max ? 'Månlykta! Den lyser med månens ljus.' : 'Lyktan är nu nivå ' + P.lamp); }
    else if (r.k === 'shield') { P.shield++; say((P.shield === 5 ? 'Månsköld' : 'Ny sköld av ' + GEAR_MET[P.shield - 1]) + '! Håll in ' + (touchMode ? 'Sköld' : KN2('shield')) + ' för att parera.'); }
    else if (r.k === 'bow') { P.bow++; if (P.bow === 1) P.arrows = Math.max(P.arrows, Math.min(5, maxArrows())); say(BOW_NAME[P.bow - 1] + '! ' + (touchMode ? 'Tryck Skjut' : 'Tryck ' + KN('bow')) + ' för att skjuta.'); }
    else if (r.k === 'arrows') { var a0 = P.arrows; P.arrows = Math.max(a0, Math.min(maxArrows(), a0 + C.bow.arrowsPerCraft)); say('+' + (P.arrows - a0) + ' pilar (du har ' + P.arrows + ' av ' + maxArrows() + ')'); }
    else if (r.k === 'head') { P.arrowHead++; say('Pilspetsar av ' + GEAR_MET[P.arrowHead - 1] + '! Pilarna gör nu ' + fmt(arrowDamage()) + ' i skada.'); }
    else if (r.k === 'rod') { P.rod = 1; say('Ett fiskespö! Ställ dig vid en damm och tryck ' + (touchMode ? 'Fiska' : KN('use')) + '.'); }
    else if (r.k === 'knife') { P.knife = 1; say('En jaktkniv! Fånga ett djur och tryck ' + (touchMode ? 'Flå' : KN('use')) + ' för att flå det.'); }
    else if (r.k === 'endure') { P.endure++; P.stamina = C.powers.endure.stamina[P.endure]; say('Uthållighet nivå ' + P.endure + '! Nu orkar du springa ' + fmt(P.stamina) + ' sekunder.'); }
    else if (r.k === 'spin') { P.spin++; say(P.spin === 1 ? 'Snurrslag! ' + (touchMode ? 'Håll fingret på högra sidan tills ringen är full och släpp.' : 'Håll in ' + KN('attack') + ' tills ringen är full och släpp.') : 'Snurrslaget är nu nivå ' + P.spin + '.'); }
    else if (r.k === 'bash') { P.bash++; say(P.bash === 1 ? 'Sköldknuff! Tryck snabbt på ' + (touchMode ? 'Sköld' : KN('shield')) + ' och släpp direkt.' : 'Sköldknuffen är nu nivå ' + P.bash + '.'); }
    else if (r.k === 'parrow') { P.parrow++; say(P.parrow === 1 ? 'Kraftpil! Håll in ' + (touchMode ? 'Skjut' : KN('bow')) + ' tills den lila ringen är full och släpp.' : 'Kraftpilen är nu nivå ' + P.parrow + '.'); }
    else { P.quiver++; say(QUIVER_NAME[P.quiver - 1] + '! Nu kan du bära ' + maxArrows() + ' pilar.'); }
    if ((r.k === 'spin' || r.k === 'bash' || r.k === 'parrow') && P[r.k] === 1 && !P.tips[r.k]) P.tips[r.k] = 1;   // v3.9: Prova-rutan visas när smedjan stängs
    if (howTo(r.k)) { howToT = 3; powerReminder = { spin: 'Snurrslag: håll in och släpp när ringen är hel.', bash: 'Sköldknuff: tryck snabbt på Sköld.', parrow: 'Kraftpil: håll in Skjut och släpp när ringen är hel.', endure: 'Spring: ' + (touchMode ? 'dra styrspaken ända ut.' : 'håll in ' + KN('run') + '.') }[r.k]; }
    if (r.tab === 2) sfxFile('kraft', 'craft'); else sfx('craft'); powerUp(); save();   // v3.8: krafter har eget ljud
  }
  function forgeHit(p) {
    for (var t = 0; t < TABS.length; t++) if (p.x > tabX(t) && p.x < tabX(t) + TAB_W && p.y > TAB_Y - 4 && p.y < TAB_Y + TAB_H + 4) { switchTab(t); return; }
    var n = forgeRows().length;
    for (var i = 0; i < n; i++) { var y = FY0 + i * FSTEP; if (p.x > FX0 && p.x < FX0 + FW && p.y > y - 3 && p.y < y + FH + 3) { forgeSel = i; buy(i); return; } }
    if (Math.abs(p.x - 480) < 100 && Math.abs(p.y - FBY) < 30) closeForge();   // menyrutan är alltid 960 bred
  }
  function iconShield() {
    g.beginPath(); g.moveTo(0, -14); g.lineTo(12, -9); g.quadraticCurveTo(11, 8, 0, 15); g.quadraticCurveTo(-11, 8, -12, -9); g.closePath();
    g.fillStyle = ARMOR_MAT[P.armor >= 17 ? 5 : P.armor >= 16 ? 4 : Math.min(3, Math.floor(P.armor / 4))].col; g.fill(); g.strokeStyle = 'rgba(10,15,30,0.8)'; g.lineWidth = 1.6; g.stroke();   // färgen på nästa del
    g.fillStyle = '#d9b24a'; g.fillRect(-1.5, -9, 3, 18); g.fillRect(-7, -2, 14, 3);
  }
  function iconPick() {
    g.save(); g.rotate(-Math.PI / 5); g.fillStyle = '#8a5a2b'; g.fillRect(-2, -8, 4, 26);
    g.beginPath(); g.moveTo(-15, -6); g.quadraticCurveTo(0, -16, 15, -6); g.lineTo(12, -4); g.quadraticCurveTo(0, -11, -12, -4); g.closePath();
    g.fillStyle = '#b8bcc6'; g.fill(); g.strokeStyle = 'rgba(10,15,30,0.8)'; g.lineWidth = 1.4; g.stroke(); g.restore();
  }
  function iconLamp() {
    g.save(); g.globalCompositeOperation = 'lighter'; glow(0, 1, 20, '255,210,100', 0.35); g.restore();
    g.fillStyle = '#3a3a44'; rr(g, -8, -10, 16, 22, 3); g.fill(); g.fillStyle = '#ffd36a'; rr(g, -5, -6, 10, 14, 2); g.fill();
    g.strokeStyle = '#3a3a44'; g.lineWidth = 2; g.beginPath(); g.arc(0, -12, 5, Math.PI, 0); g.stroke();
  }
  function overlayForge() {
    g.fillStyle = 'rgba(22,12,8,0.86)'; g.fillRect(0, 0, LW, LH);
    chalkTitle('Smedjan', LW / 2, 54, 40);
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = PAL.gold;
    var inv = ['trä ' + P.wood, 'sten ' + P.stone];
    for (var mt2 = 0; mt2 < MET.length; mt2++) if (metalAmt(mt2) > 0 || mt2 <= P.pick) inv.push(MET[mt2].name + ' ' + metalAmt(mt2));
    if (P.flax > 0 || P.rod) inv.push('lin ' + P.flax); if (P.hide > 0) inv.push('skinn ' + P.hide);
    if (P.moonEver || P.moon > 0) inv.push('månsten ' + P.moon);
    g.font = 'bold 16px ' + TXT; g.fillText('Du har: ' + inv.join(', '), LW / 2, 94);
    var all = allRows();
    for (var t = 0; t < TABS.length; t++) {                     // flikar
      var tx = tabX(t), on = t === forgeTab;
      tag(tx, TAB_Y, TAB_W, TAB_H);
      if (on) { rr(g, tx, TAB_Y, TAB_W, TAB_H, 9); g.fillStyle = 'rgba(255,225,77,0.16)'; g.fill(); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.font = 'bold 17px ' + TXT; g.fillStyle = on ? PAL.chalk : 'rgba(250,250,242,0.6)'; g.fillText(TABS[t], tx + TAB_W / 2, TAB_Y + TAB_H / 2 + 1);
      if (all.some(function (r) { return r.tab === t && r.cost && canAfford(r.cost); })) {   // något går att köpa här
        g.fillStyle = PAL.bolt; g.beginPath(); g.arc(tx + TAB_W - 14, TAB_Y + TAB_H / 2, 8, 0, 7); g.fill();
        g.fillStyle = '#1a2a1a'; g.font = 'bold 13px ' + TXT; g.fillText('!', tx + TAB_W - 14, TAB_Y + TAB_H / 2 + 1);
      }
    }
    var goal = forgeGoal();
    forgeRows().forEach(function (r, i) {
      var y = FY0 + i * FSTEP, maxed = r.lvl >= r.max, can = !maxed && canAfford(r.cost);
      tag(FX0, y, FW, FH);
      if (i === forgeSel && !touchMode) { rr(g, FX0, y, FW, FH, 9); g.strokeStyle = PAL.bolt; g.lineWidth = 2.5; g.stroke(); }
      g.save(); g.translate(FX0 + 34, y + FH / 2); g.scale(0.72, 0.72); r.icon(); g.restore();
      g.textAlign = 'left'; g.font = 'bold 18px ' + TXT; g.fillStyle = PAL.chalk; g.fillText(r.name, FX0 + 66, y + 19);
      if (goal && goal.k === r.k && !maxed) {                  // rekommendation
        var nw = g.measureText(r.name).width; g.font = 'bold 12px ' + TXT; var bt = 'Bra att köpa nu', bw3 = g.measureText(bt).width + 14;
        rr(g, FX0 + 76 + nw, y + 10, bw3, 19, 6); g.fillStyle = PAL.bolt; g.fill(); g.fillStyle = '#1a2a1a'; g.fillText(bt, FX0 + 83 + nw, y + 20);
      }
      g.font = '13px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.75)'; g.fillText(r.desc, FX0 + 66, y + 37);
      g.textAlign = 'right'; g.font = '12px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.8)';
      g.fillText(r.k === 'arrows' ? r.lvl + ' av ' + r.max + ' pilar' : r.max === 1 ? (r.lvl ? 'Har den' : '') : 'Nivå ' + r.lvl + ' av ' + r.max, FX0 + FW - 18, y + 17);
      g.font = 'bold 15px ' + TXT; g.fillStyle = maxed ? '#c9bfff' : can ? '#7dff8a' : '#ff9a8a';
      g.fillText(maxed ? (r.k === 'arrows' ? 'Fullt' : 'Klar') : r.cost ? costText(r.cost) : 'Kräver båge', FX0 + FW - 18, y + 36);
    });
    var hr = forgeTab === 2 && forgeRows()[forgeSel], ht2 = hr && howTo(hr.k);   // v3.7.2: Så gör du, för den valda kraften
    if (ht2) {
      var hy = FY0 + forgeRows().length * FSTEP + 4, hh = 86;
      tag(FX0, hy, FW, hh);
      if (howToT > 0) { rr(g, FX0, hy, FW, hh, 9); g.fillStyle = 'rgba(255,225,77,' + 0.16 * Math.min(1, howToT) + ')'; g.fill(); g.strokeStyle = PAL.bolt; g.lineWidth = 2; g.stroke(); howToT -= 1 / 60; }
      g.textAlign = 'left'; g.font = 'bold 15px ' + TXT; g.fillStyle = PAL.bolt; g.fillText('Så gör du: ' + hr.name.replace(/, nivå \d/, ''), FX0 + 16, hy + 18);
      g.font = '14px ' + TXT; g.fillStyle = PAL.chalk; ht2.forEach(function (ln, li) { g.fillText(ln, FX0 + 16, hy + 39 + li * 18); });
    }
    tag(LW / 2 - 95, FBY - 24, 190, 48);
    g.textAlign = 'center'; g.fillStyle = PAL.chalk; g.font = 'bold 22px ' + TXT; g.fillText('Stäng', LW / 2, FBY + 1);
    g.font = '15px ' + TXT; g.fillStyle = 'rgba(250,250,242,0.75)';
    g.fillText(touchMode ? 'Tryck på en flik eller en rad för att köpa.' : 'Tab byter flik. Pilarna väljer, Enter köper (eller 1 till 6). E eller Esc stänger.', LW / 2, FBY + 42);
    g.textAlign = 'left';
  }

  // ---------- guide på nivå 1 ----------
  function nearest(list) {
    var b = null, bd = 1e9;
    list.forEach(function (o) { var d = Math.hypot(o.x - P.x, o.y - P.y); if (d < bd) { bd = d; b = o; } });
    return b;
  }
  function treeList() { var l = []; for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (map[y][x] === TREE) l.push({ x: (x + 0.5) * TS, y: (y + 0.5) * TS }); return l; }
  function stoneList() { var l = []; for (var y = 1; y < H - 1; y++) for (var x = 1; x < W - 1; x++) if (map[y][x] === STONE && breakableStone(x, y)) l.push({ x: (x + 0.5) * TS, y: (y + 0.5) * TS }); return l; }
  function oreList(k) { return oreTiles.filter(function (o) { return map[o.y][o.x] === ORE && (oreT[o.x + ',' + o.y] || 0) === k; }).map(function (o) { return { x: (o.x + 0.5) * TS, y: (o.y + 0.5) * TS }; }); }
  function guideNow() {
    if (!settings.guide || level !== 1 || state !== 'play') return null;
    var T = touchMode, hit = T ? 'tryck Slå' : 'slå med ' + KN('attack');
    if (guideMoved < 80 && P.sword === 0 && P.wood === 0) return { t: T ? 'Dra med vänster tumme för att gå.' : 'Gå med ' + moveKeysText() + '.' };
    if (P.sword === 0 && P.wood < 2) return { t: 'Hugg träd: gå fram till ett träd och ' + hit + '. Trä: ' + P.wood + ' av 2.', target: nearest(treeList()) };
    if (P.sword === 0 && P.stone < 3) return { t: 'Bryt sten: ' + hit + ' på en grå sten. Sten: ' + P.stone + ' av 3.', target: nearest(stoneList()) };
    if (P.sword === 0) return { t: 'Gå till ugnen, ' + (T ? 'tryck Smid' : 'tryck ' + KN('use')) + ' och gör ett stensvärd.', target: smeltPos };
    if (!P.hasPick && P.wood < 2) return { t: 'Nu behövs en stenhacka. Hugg mer trä: ' + P.wood + ' av 2.', target: nearest(treeList()) };
    if (!P.hasPick && P.stone < 3) return { t: 'Bryt mer sten till stenhackan: ' + P.stone + ' av 3.', target: nearest(stoneList()) };
    if (!P.hasPick) return { t: 'Gå till ugnen och gör en stenhacka. Den behövs för att bryta koppar.', target: smeltPos };
    if (P.sword < 3 && P.ore < 4) return { t: 'Med stenhackan kan du bryta den orange kopparmalmen. Koppar: ' + P.ore + '.', target: nearest(oreList(0)) };
    if (kills < quota) return { t: 'Besegra monstren. Många gömmer sig i grottorna. ' + (quota - kills) + ' kvar.', target: nearest(mons) };
    return { t: 'Portalen är öppen! Gå in i den.', target: exitPos };
  }
  function drawGuideArrow(gd) {
    if (!gd || !gd.target) return;
    var x = gd.target.x, y = gd.target.y - 30 + Math.sin(time * 5) * 4;
    g.save(); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x, y + 12); g.lineTo(x - 11, y); g.lineTo(x - 5, y); g.lineTo(x - 5, y - 13); g.lineTo(x + 5, y - 13); g.lineTo(x + 5, y); g.lineTo(x + 11, y); g.closePath();
    g.strokeStyle = 'rgba(10,20,10,0.85)'; g.lineWidth = 4; g.stroke(); g.fillStyle = PAL.bolt; g.fill();
    g.restore();
  }
  function powerGuide() {                                       // v3.9: Prova den nya kraften, tills man har använt den en gång
    if (state !== 'play' || !P.tips || guideNow()) return null;   // settings.guide stängs av efter nivå 1, så Prova-rutan hänger inte på den
    var T = touchMode;
    if (P.tips.spin === 1 && P.spin) return { keep: true, power: 'spin', t: P.spinCd > 0 ? 'Snurrslaget laddar om. Vänta tills den gula ringen ' + (T ? 'runt Slå' : 'nere till vänster') + ' är hel.' : 'Prova snurrslaget: ' + (T ? 'håll fingret på högra sidan' : 'håll in ' + KN('attack')) + ' tills den gula ringen är hel, släpp sedan.' };
    if (P.tips.bash === 1 && P.bash && P.shield) return { keep: true, power: 'bash', t: 'Prova sköldknuffen: tryck snabbt på ' + (T ? 'Sköld' : KN('shield')) + ' och släpp direkt.' };
    if (P.tips.parrow === 1 && P.parrow && P.bow && P.arrows > 0) return { keep: true, power: 'parrow', t: 'Prova kraftpilen: håll in ' + (T ? 'Skjut' : KN('bow')) + ' tills den lila ringen är hel, släpp sedan.' };
    return null;
  }
  var guideLast = '', guideShowT = 0;
  function drawGuideText(gd) {                                   // nere i mitten; visas en stund när instruktionen ändras, pilen finns kvar
    if (!gd) return;
    if (gd.t !== guideLast) { guideLast = gd.t; guideShowT = 5; }
    if (gd.keep && guideShowT < 1) guideShowT = 1;                // v3.9: Prova-rutan står kvar tills kraften är använd
    if (guideShowT <= 0) return;
    var fs = 16, maxW = touchMode ? LW - 440 : LW - 2 * (badgeW() + 30), cx = touchMode ? LW / 2 - 45 : LW / 2;   // v3.9: plats för kraftringarna nere till vänster
    g.save(); g.globalAlpha = Math.min(1, guideShowT / 0.6); g.textBaseline = 'middle';
    g.font = 'bold ' + fs + 'px ' + TXT; var w = g.measureText(gd.t).width + 30;
    if (w > maxW) { fs = Math.max(11, Math.floor(fs * maxW / w)); g.font = 'bold ' + fs + 'px ' + TXT; w = g.measureText(gd.t).width + 30; }
    var x = cx - w / 2, y = LH - 50;
    tag(x, y, w, 32); rr(g, x, y, w, 32, 9); g.strokeStyle = PAL.bolt; g.lineWidth = 2; g.stroke();
    g.textAlign = 'center'; g.fillStyle = PAL.chalk; g.fillText(gd.t, cx, y + 17); g.textAlign = 'left';
    g.restore();
  }
  var ringPrev = {}, ringFlash = {};
  function readyRing(x, y, r, cdk, rgb, hi, key) {             // v3.9: ring som fylls medan kraften laddar om, blinkar till när den blir redo
    var k = clamp(cdk || 0, 0, 1), ready = k <= 0, st = -Math.PI / 2;
    function ring(rad, a0, a1, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.arc(x, y, rad, a0, a1); g.stroke(); }
    function c(al) { return 'rgba(' + rgb + ',' + al + ')'; }
    if (ready && ringPrev[key] > 0) ringFlash[key] = time;       // just blev den redo
    ringPrev[key] = k;
    g.save(); g.lineCap = 'round';
    ring(r, 0, 7, 'rgba(8,16,8,0.7)', 7);                         // mörkt spår
    ring(r, 0, 7, c(0.2), 1);
    g.globalCompositeOperation = 'lighter';
    if (ready) {                                                  // redo: hel ring som andas lugnt
      var br = 0.5 + 0.5 * Math.sin(time * 2.6);
      ring(r, 0, 7, c(0.16 + 0.14 * br), 10);
      ring(r, 0, 7, c(0.85 + 0.15 * br), 3.5);
    } else {                                                      // laddar: matt båge med en ljus prick som visar var den är
      var end = st + (1 - k) * 6.283;
      ring(r, st, end, c(0.14), 8);
      ring(r, st, end, c(0.55), 3.5);
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.arc(x + Math.cos(end) * r, y + Math.sin(end) * r, 2.3, 0, 7); g.fill();
    }
    var ft = ringFlash[key] != null ? time - ringFlash[key] : 9;
    if (ft >= 0 && ft < 0.55) { var fk = ft / 0.55;               // en våg ut från ringen när kraften blir redo
      ring(r, 0, 7, 'rgba(255,255,255,' + (1 - fk) * 0.75 + ')', 3);
      ring(r + easeOutCubic(fk) * 16, 0, 7, c((1 - fk) * 0.9), 4 * (1 - fk) + 1); }
    g.globalCompositeOperation = 'source-over';
    if (hi) {                                                     // Prova-rutan pekar hit: vit streckad ring som snurrar
      g.setLineDash([7, 6]); g.lineDashOffset = -time * 18;
      ring(r + 9, 0, 7, 'rgba(250,250,242,' + (0.7 + 0.3 * Math.sin(time * 4)) + ')', 2.5);
      g.setLineDash([]);
    }
    g.restore();
  }
  function powerBadges() {                                       // v3.9: krafterna som har omladdning, för datorn och handkontrollen
    var L = [];
    if (P.spin > 0) L.push({ k: 'spin', act: 'attack', icon: iconSwordBig, cd: P.spinCd / C.powers.spin.cooldown[P.spin], rgb: PWR.spin });
    if (P.shield > 0 && P.bash > 0) L.push({ k: 'bash', act: 'shield', icon: iconShieldRound, cd: P.bashCd / C.powers.bash.cooldown[P.bash], rgb: PWR.bash });
    if (P.bow > 0 && P.parrow > 0) L.push({ k: 'parrow', act: 'bow', icon: iconBow, cd: P.pwrCd / C.powers.arrow.cooldown[P.parrow], rgb: PWR.parrow });
    return L;
  }
  function badgeW() { return touchMode ? 0 : powerBadges().length * 56; }
  function drawPowerBadges() {                                   // v3.9: nere till vänster: ikon, ring som visar när kraften är redo, tangenten
    if (touchMode || state !== 'play') return;
    var L = powerBadges(), pg = powerGuide(), r = 21;
    L.forEach(function (b, i) {
      var x = 38 + i * 56, y = LH - 38, ready = b.cd <= 0;
      g.save(); g.fillStyle = 'rgba(14,30,16,0.95)'; g.beginPath(); g.arc(x, y, r + 6, 0, 7); g.fill(); g.restore();   // tät botten så stenar och gräs inte syns igenom
      g.save(); g.globalAlpha = ready ? 1 : 0.4; g.translate(x, y - 2); g.scale(0.62, 0.62); b.icon(); g.restore();
      readyRing(x, y, r + 3, b.cd, b.rgb, pg && pg.power === b.k, b.k);
      var ks = KS(b.act);
      if (ks) { g.save(); g.font = 'bold 11px ' + TXT; g.textAlign = 'center'; g.textBaseline = 'middle'; var kw = Math.max(16, g.measureText(ks).width + 8);
        rr(g, x + 9 - kw / 2 + 6, y + 8, kw, 15, 4); g.fillStyle = 'rgba(16,36,18,0.95)'; g.fill(); g.strokeStyle = 'rgba(250,250,242,0.7)'; g.lineWidth = 1; g.stroke();
        g.fillStyle = PAL.chalk; g.fillText(ks, x + 15, y + 16); g.restore(); }
    });
  }
  function drawTouch() {
    if (!touchMode || state !== 'play') return;
    g.save();
    if (touch.joyId !== null) {
      g.globalAlpha = 0.45; g.strokeStyle = PAL.chalk; g.lineWidth = 3;
      g.beginPath(); g.arc(touch.jx0, touch.jy0, JOY_R, 0, 7); g.stroke();
      g.globalAlpha = 0.65; g.fillStyle = PAL.chalk;
      g.beginPath(); g.arc(touch.jx0 + clamp(touch.jx, -1, 1) * JOY_R, touch.jy0 + clamp(touch.jy, -1, 1) * JOY_R, 24, 0, 7); g.fill();
    } else {                                                  // tyst ledtråd där tummen brukar vara
      g.globalAlpha = 0.22; g.strokeStyle = PAL.chalk; g.lineWidth = 3;
      g.beginPath(); g.arc(110, LH - 110, JOY_R, 0, 7); g.stroke();
      g.globalAlpha = 0.4; g.font = '15px ' + TXT; g.fillStyle = PAL.chalk; g.textAlign = 'center';
      g.fillText('dra för att gå', 110, LH - 110); g.textAlign = 'left';
    }
    var nearSmelt = smeltPos && Math.hypot(smeltPos.x - P.x, smeltPos.y - P.y) < TS * 2;
    var pg = powerGuide();
    touchButton(BTN_ATK, touch.atkId !== null, iconSwordBig, 'Slå');
    if (P.spin > 0) readyRing(BTN_ATK.x, BTN_ATK.y, BTN_ATK.r + 5, P.spinCd / C.powers.spin.cooldown[P.spin], PWR.spin, pg && pg.power === 'spin', 'spin');   // v3.9: gul ring = snurrslaget är redo
    touchButton(BTN_BOLT, touch.boltId != null, iconBolt, 'Blixt', P.bolts === 0, P.bolts || null);
    if (P.shield > 0) touchButton(BTN_SHIELD, touch.shieldId != null, iconShieldRound, 'Sköld');
    if (P.shield > 0 && P.bash > 0) readyRing(BTN_SHIELD.x, BTN_SHIELD.y, BTN_SHIELD.r + 5, P.bashCd / C.powers.bash.cooldown[P.bash], PWR.bash, pg && pg.power === 'bash', 'bash');   // v3.7.2: blå ring = knuffen är redo
    if (P.bow > 0) touchButton(BTN_BOW, touch.bowId != null, iconBow, 'Skjut', P.arrows === 0, P.arrows || null);
    if (P.bow > 0 && P.parrow > 0) readyRing(BTN_BOW.x, BTN_BOW.y, BTN_BOW.r + 5, P.pwrCd / C.powers.arrow.cooldown[P.parrow], PWR.parrow, pg && pg.power === 'parrow', 'parrow');   // v3.9: lila ring = kraftpilen är redo
    var em = eMode();
    if (em === 'forge' || nearSmelt) touchButton(BTN_E, touch.eId !== null, iconHammer, 'Smid', false);
    else if (em === 'skin') touchButton(BTN_E, touch.eId !== null, iconKnife, 'Flå', !P.knife);
    else if (em === 'fish') touchButton(BTN_E, touch.eId !== null, iconRod, 'Fiska', false);
    else touchButton(BTN_E, touch.eId !== null, iconMeat, 'Ät', P.meat === 0 || P.hp >= maxHp(), P.meat);
    g.restore();
  }

  // ---------- indata ----------
  window.addEventListener('keydown', function (e) {
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].indexOf(k) >= 0 || state === 'keys') e.preventDefault();
    lastInput = 'kb'; onKeyDown(k);
  });
  function onKeyDown(k) {                                     // v3.7.4: tangenter och handkontrollens knappar går hit
    if (window.LJUD) LJUD.init();                        // ljud får starta först efter en tangent eller ett tryck
    if (state === 'keys') { keysKey(k); return; }        // v3.7.1: välj egna tangenter
    if (keys[k]) return; keys[k] = true;
    if (state === 'story') { if (k === 'Escape' || k === 'Backspace') storyNext(true); else if (k === 'Enter' || k === ' ' || isKey('attack', k) || isKey('use', k)) storyNext(); return; }   // v3.8
    if (state === 'moonrise') { if (k === 'Enter' || k === ' ' || k === 'Escape' || isKey('attack', k) || isKey('use', k)) endMoonrise(); return; }
    if (state === 'forge') {
      if (k === 'Escape' || k === 'e' || k === 'p' || isKey('use', k)) closeForge();
      else if (k === 'Tab' || k === 'ArrowRight' || k === 'd') switchTab((forgeTab + 1) % TABS.length);
      else if (k === 'ArrowLeft' || k === 'a') switchTab((forgeTab + TABS.length - 1) % TABS.length);
      else if (k === 'ArrowUp' || k === 'w') forgeSel = (forgeSel + forgeRows().length - 1) % forgeRows().length;
      else if (k === 'ArrowDown' || k === 's') forgeSel = (forgeSel + 1) % forgeRows().length;
      else if (k === 'Enter' || k === ' ') buy(forgeSel);
      else if ('123456'.indexOf(k) >= 0 && k.length === 1 && +k <= forgeRows().length) { forgeSel = +k - 1; buy(forgeSel); }
      return;
    }
    if (k === 'Escape' || k === 'p') { if (state === 'play') pauseGame(); else if (state === 'paused') resumeGame(); else if (state === 'title') { newPick = -1; moreSlot = -1; } return; }
    if (state === 'paused') {
      var NR = PROWS.length, NSEL = NR + 2, GO = NR, NEWB = NR + 1;
      if (k === 'ArrowUp' || k === 'w') pauseSel = pauseSel === NEWB ? NR - 1 : (pauseSel + NSEL - 1) % NSEL;
      else if (k === 'ArrowDown' || k === 's') pauseSel = pauseSel === GO ? 0 : (pauseSel + 1) % NSEL;
      else if (pauseSel >= GO && (k === 'ArrowLeft' || k === 'a' || k === 'ArrowRight' || k === 'd')) pauseSel = pauseSel === GO ? NEWB : GO;
      else if (pauseSel === GO && (k === 'Enter' || k === ' ')) resumeGame();
      else if (pauseSel === NEWB && (k === 'Enter' || k === ' ')) askNew();
      else if (k === 'ArrowLeft' || k === 'a') cycleRow(pauseSel, -1);
      else if (k === 'ArrowRight' || k === 'd' || k === 'Enter' || k === ' ') cycleRow(pauseSel, 1);
      return;
    }
    if (isKey('shield', k)) shieldPress();
    if (state === 'play' && isKey('attack', k)) attack();   // slå direkt, så att korta tryck aldrig missas
    if (state === 'title') {                               // sparplatser
      if (moreSlot >= 0 && (k === 'Enter' || k === ' ')) return;
      if (newPick >= 0) {                                   // välj svårighet för nytt spel
        if (k === 'ArrowLeft' || k === 'a') diffSel = (diffSel + 2) % 3; else if (k === 'ArrowRight' || k === 'd') diffSel = (diffSel + 1) % 3;
        else if (k === 'Enter' || k === ' ') startNew(newPick, DIFF_ORDER[diffSel]); else if (k === 'Backspace') newPick = -1;
        return;
      }
      if (k === 'ArrowLeft' || k === 'a') { titleSel = (titleSel + SLOT_N - 1) % SLOT_N; sfx('click'); }
      else if (k === 'ArrowRight' || k === 'd') { titleSel = (titleSel + 1) % SLOT_N; sfx('click'); }
      else if (k === 'Enter' || k === ' ') chooseSlot(titleSel);
      else if ((k === 'Delete' || k === 'Backspace') && slots[titleSel]) askDelete(titleSel);
      return;
    }
    if (isKey('bolt', k)) castStorm();
    if (isKey('bow', k)) pressBow();
    if (isKey('use', k)) useE();
    if (k === 'Enter') {
      if (state === 'dead') { P.hp = maxHp(); startLevel(level); }
    }
  }
  function onKeyUp(k) { keys[k] = false; if (isKey('bow', k)) releaseBow(); if (isKey('shield', k)) shieldRelease(); }
  window.addEventListener('keyup', function (e) { onKeyUp(e.key.length === 1 ? e.key.toLowerCase() : e.key); });

  // ---------- handkontroll (v3.7.4) ----------
  // Vänster spak går (analogt), höger spak siktar, knapparna är som tangenter ('Pad0'...) och kan bytas i Styrning.
  // I menyerna: spak och styrkors väljer, A = Enter, B = tillbaka, Start = paus.
  var padPrev = {}, padStick = { x: 0, y: 0 }, padAim = null, padMenuT = 0;
  var PAD_MENU = { 0: 'Enter', 1: 'Escape', 9: 'p', 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight', 4: 'ArrowLeft', 5: 'ArrowRight' };
  function pollPads(dt) {
    var pads = [], gp = null;
    try { pads = navigator.getGamepads ? navigator.getGamepads() || [] : []; } catch (e) { pads = []; }
    for (var pi = 0; pi < pads.length; pi++) if (pads[pi] && pads[pi].connected !== false) { gp = pads[pi]; break; }
    padStick.x = 0; padStick.y = 0; padAim = null;
    if (!gp) return;
    var ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, l = Math.hypot(ax, ay);
    if (l > 0.22) { padStick.x = ax; padStick.y = ay; lastInput = 'pad'; touchMode = false; }
    var rx = gp.axes[2] || 0, ry = gp.axes[3] || 0;
    if (Math.hypot(rx, ry) > 0.5) padAim = { x: rx, y: ry };
    var menu = state !== 'play' && !(state === 'keys' && keyWait);
    if (menu) {                                                   // vänster spak i menyerna fungerar som pilarna
      padMenuT -= dt;
      if (l > 0.6 && padMenuT <= 0) { padMenuT = 0.25; var mk = Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'ArrowRight' : 'ArrowLeft') : (ay > 0 ? 'ArrowDown' : 'ArrowUp'); onKeyDown(mk); onKeyUp(mk); }
      if (l < 0.3) padMenuT = 0;
    }
    for (var b = 0; b < gp.buttons.length && b < 17; b++) {
      var bt = gp.buttons[b], on = !!(bt && (bt.pressed || bt.value > 0.5)), was = !!padPrev[b];
      if (on === was) continue;
      padPrev[b] = on;
      if (on) { lastInput = 'pad'; touchMode = false; }
      if (menu) { var mk2 = PAD_MENU[b]; if (mk2 && on) { onKeyDown(mk2); onKeyUp(mk2); } continue; }
      if (state === 'play' && b === 9) { if (on) { onKeyDown('p'); onKeyUp('p'); } continue; }   // Start pausar
      if (on) onKeyDown('Pad' + b); else onKeyUp('Pad' + b);
    }
  }
  window.addEventListener('gamepadconnected', function () {
    lastInput = 'pad'; touchMode = false;
    var t = 'Handkontroll ansluten! Vänster spak går, A slår. Byt knappar under Styrning i pausmenyn.';
    if (state === 'title') tmsg(t); else say(t);
  });
  window.addEventListener('blur', function () { keys = {}; mouse.down = false; touch.shieldId = null; touch.bowId = null; touch.joyId = touch.atkId = touch.eId = null; if (P) { P.bowHold = 0; P.atkHold = 0; P.spinCharge = 0; } pauseGame(); });
  document.addEventListener('visibilitychange', function () {   // appen i bakgrunden: pausa och tysta
    if (document.hidden) { pauseGame(); if (window.LJUD) LJUD.suspend(); }
    else if (window.LJUD) LJUD.resume();
  });
  function mpos(e) {
    var r = cv.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * LW / r.width; mouse.y = (e.clientY - r.top) * LH / r.height; mouse.has = true;
  }
  cv.addEventListener('mousemove', mpos);
  cv.addEventListener('mousedown', function (e) {
    if (performance.now() - lastTouch < 800) return;     // webbläsarens låtsas-musklick efter en touch
    if (window.LJUD) LJUD.init();
    mpos(e);
    var mp = { x: mouse.x, y: mouse.y };
    if (e.button === 1 || e.button > 2) e.preventDefault();     // mitten- och sidoknappar: ingen rullning eller bakåt
    if (state === 'keys') { keysHit(toBox(mp), e.button); return; }
    if (state !== 'play' && e.button !== 0) return;            // menyerna svarar bara på vänster knapp
    if (state === 'story') { storyNext(); return; }              // v3.8
    if (state === 'moonrise') { endMoonrise(); return; }
    if (state === 'forge') { forgeHit(toBox(mp)); return; }
    if (state === 'paused') { pauseHit(toBox(mp)); return; }
    if (state === 'title') { titleHit(toBox(mp), false); return; }
    if (state === 'dead') { if (performance.now() - deadAt > 700) { P.hp = maxHp(); startLevel(level); } return; }
    if (state === 'play' && onPauseBtn(mp)) { pauseGame(); return; }
    lastInput = 'kb'; var mk = 'Mouse' + e.button;                // v3.7.2: musknapparna är som tangenter (Styrning)
    if (keys[mk]) return; keys[mk] = true; mouse.down = true;
    if (!P.moving && (isKey('attack', mk) || isKey('bow', mk))) { var mw2 = toWorld(mouse.x, mouse.y), dx = mw2.x - P.x, dy = mw2.y - P.y, l = Math.hypot(dx, dy) || 1; P.fx = dx / l; P.fy = dy / l; }
    if (isKey('shield', mk)) shieldPress();
    if (isKey('attack', mk)) attack();
    if (isKey('bow', mk)) pressBow();
    if (isKey('bolt', mk)) castStorm();
    if (isKey('use', mk)) useE();
  });
  window.addEventListener('mouseup', function (e) {
    var mk = 'Mouse' + e.button; if (e.button === 1 || e.button > 2) e.preventDefault();
    if (!keys[mk]) return; keys[mk] = false; mouse.down = e.buttons !== 0;
    if (isKey('bow', mk)) releaseBow();
    if (isKey('shield', mk)) shieldRelease();
  });
  window.addEventListener('auxclick', function (e) { if (e.button !== 0) e.preventDefault(); });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // pekskärm och penna (Android-plattor). Musen hanteras ovan.
  function lpos(e) { var r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * LW / r.width, y: (e.clientY - r.top) * LH / r.height }; }
  function onBtn(p, b) { return Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.35; }
  function goFullscreen() {
    var el = document.documentElement, standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    if (standalone || document.fullscreenElement || !el.requestFullscreen) return;
    el.requestFullscreen().then(function () {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () {});
    }).catch(function () {});
  }
  cv.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse') return;
    e.preventDefault(); touchMode = true; lastTouch = performance.now(); lastInput = 'touch';
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    if (window.LJUD) LJUD.init();
    var p = lpos(e);
    if (state === 'story') { storyNext(); return; }              // v3.8
    if (state === 'moonrise') { endMoonrise(); return; }
    if (state === 'forge') { forgeHit(toBox(p)); return; }
    if (state === 'paused') { pauseHit(toBox(p)); return; }
    if (state === 'keys') { keysHit(toBox(p)); return; }
    if (state === 'play' && onPauseBtn(p)) { pauseGame(); return; }
    if (state === 'title') {
      goFullscreen();
      titleHit(toBox(p), true);
      return;
    }
    if (state === 'dead') {
      if (performance.now() - deadAt > 700) { P.hp = maxHp(); startLevel(level); }   // spärr så att ett kvarglömt finger inte startar om direkt
      return;
    }
    if (P.shield > 0 && Math.hypot(p.x - BTN_SHIELD.x, p.y - BTN_SHIELD.y) < BTN_SHIELD.r * 1.1) { touch.shieldId = e.pointerId; shieldPress(); return; }
    if (P.bow > 0 && Math.hypot(p.x - BTN_BOW.x, p.y - BTN_BOW.y) < BTN_BOW.r * 1.1) { touch.bowId = e.pointerId; pressBow(); return; }
    if (Math.hypot(p.x - BTN_BOLT.x, p.y - BTN_BOLT.y) < BTN_BOLT.r * 1.1) { touch.boltId = e.pointerId; castStorm(); return; }
    if (onBtn(p, BTN_E)) { touch.eId = e.pointerId; useE(); return; }
    if (p.x >= LW / 2) {                                    // hela högra halvan slår
      if (touch.atkId === null) { touch.atkId = e.pointerId; if (!P.moving) aimNearest(); attack(); }
      return;
    }
    if (touch.joyId === null) { touch.joyId = e.pointerId; touch.jx0 = p.x; touch.jy0 = p.y; touch.jx = 0; touch.jy = 0; }
  }, { passive: false });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== touch.joyId) return;
    e.preventDefault();
    var p = lpos(e), dx = p.x - touch.jx0, dy = p.y - touch.jy0, l = Math.hypot(dx, dy);
    if (l > JOY_R) {                                         // joysticken följer med om tummen glider långt
      touch.jx0 += dx * (1 - JOY_R / l); touch.jy0 += dy * (1 - JOY_R / l);
      dx = p.x - touch.jx0; dy = p.y - touch.jy0;
    }
    touch.jx = dx / JOY_R; touch.jy = dy / JOY_R;
  }, { passive: false });
  function endTouch(e) {
    if (importPending) { importPending = false; openImport(importSlot); }   // filväljaren kräver att fingret släpper
    if (e.pointerId === touch.joyId) { touch.joyId = null; touch.jx = touch.jy = 0; }
    if (e.pointerId === touch.atkId) touch.atkId = null;
    if (e.pointerId === touch.eId) touch.eId = null;
    if (e.pointerId === touch.boltId) touch.boltId = null;
    if (e.pointerId === touch.shieldId) { touch.shieldId = null; shieldRelease(); }
    if (e.pointerId === touch.bowId) { touch.bowId = null; releaseBow(); }
  }
  cv.addEventListener('pointerup', endTouch);
  cv.addEventListener('pointercancel', endTouch);

  // ---------- huvudloop ----------
  P = newPlayer(); level = 1; buildLevel(1, 0); state = 'title'; applySettings();
  migrateOldSave(); refreshSlots(); titleSel = Math.max(0, Math.min(SLOT_N - 1, (settings.slot || 1) - 1)); slot = titleSel + 1;
  resize();
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    pollPads(dt); realUpdate(dt);
    if (hitStop > 0) hitStop -= dt; else update(dt);
    draw(); requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // för test: window.__sg exponerar läge
  window.__sg = { pollPads: function () { pollPads(0.02); }, get keys() { return keys; }, get settings() { return settings; }, maxArrows: maxArrows, setDiff: function (d) { settings.diff = d; applySettings(); }, go: function (n, story) { startLevel(n); if (!story && state === 'story') endStory(); }, pressBow: function () { pressBow(); }, shieldTap: function () { shieldPress(); shieldRelease(); }, releaseBow: function () { releaseBow(); }, allRows: function () { return allRows(); }, get P() { return P; }, get state() { return state; }, get level() { return level; }, get mons() { return mons; },
    get items() { return items; }, get map() { return map; }, build: function (n) { buildLevel(n, 0); }, get puzzle() { return puzzle; }, get oreT() { return oreT; },
    get shots() { return shots; }, get biome() { return biome.name; }, buy: function (i) { buy(i); }, forge: function () { openForge(); },
    step: function (sec) { for (var t = 0; t < sec; t += 0.02) { pollPads(0.02); realUpdate(0.02); if (hitStop > 0) hitStop -= 0.02; else update(0.02); } },   // test: spola fram
    get bossIntro() { return bossIntro; }, get slots() { return slots; }, get slot() { return slot; }, playSlot: function (i, story) { playSlot(i); if (!story && state === 'story') endStory(); }, storyNext: function (skip) { storyT = 9; storyNext(skip); }, dmg: function () { return damage(); }, musicWanted: function () { return musicWanted(); }, get hudRows() { return hudStatRows; }, get hudGap() { return hudGap; }, get hudFit() { return hudFit; }, get msg() { return msgT > 0 ? msg : ''; }, powerGuide: function () { return powerGuide(); }, badges: function () { return touchMode ? 0 : powerBadges().length; }, light: function () { return lightR(); }, get story() { return { i: storyI, n: storyCards.length, moonT: moonT, moonDelay: moonDelay }; }, endMoonrise: function () { moonT = 99; endMoonrise(); }, bossDefeated: function (m) { bossDefeated(m); }, titleHit: function (x, y, t) { titleHit({ x: x, y: y }, t); }, toTitle: function () { askNew(); }, get prey() { return prey; }, get pond() { return pond; }, useE: function () { useE(); }, tab: function (t) { forgeTab = t; }, get backPos() { return backPos; }, get arrows() { return arrows; }, shoot: function () { shoot(); }, hurt: function (d, x, y) { return hurtPlayer(d, x, y); },
    get fx() { return { trauma: trauma, hitStop: hitStop, texts: texts.length, particles: fx.length }; } };
})();
