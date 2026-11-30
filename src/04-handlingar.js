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

