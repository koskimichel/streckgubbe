// Balansvärden för Streckgubbe. Justera här, inget annat behöver ändras.
// Alla "per nivå"-värden räknas med nivånummer (1, 2, 3 ...).
const CONFIG = {
  tile: 32,
  cols: 30,
  rows: 18,

  // Effekter (v2). Sänk eller stäng av om något känns obehagligt.
  effects: {
    shake: 1,              // skärmskakning, 0 = av, 1 = full
    hitStop: true,         // kort frysning vid träff
    flash: true,           // vit blinkning på monster vid träff (false = svag färgton)
    damageNumbers: true    // flygande skadetal och plock-texter
  },

  player: {
    speed: 130,            // pixlar/sekund
    startHearts: 3,        // varje hjärta = hpPerHeart hälsa
    hpPerHeart: 10,
    startStrength: 1,
    attackCooldown: 0.35,  // sekunder
    baseReach: 38,         // slagets räckvidd i pixlar
    invulnAfterHit: 0.6,   // sekunder utan skada efter träff
    levelClearHeal: 0.3    // andel av maxhälsa som återställs när nivån klaras
  },

  weapon: {
    stickDamage: 1,        // utan svärd
    swordBaseDamage: 2.5,  // svärd nivå 1 (v3.0: var 3)
    damagePerSwordLevel: 1.0,  // v3.0: var 1.5
    highBonus: 2,          // v3.10: svärd över nivå 15 (Månsvärd, rött stjärnsvärd) ger +2 extra per nivå
    damagePerStrength: 0.4,  // v2.3: var 0.8 (kristaller ger nu blixtkraft)
    maxSwordLevel: 15,    // v2.2: höjt från 10
    craftCost: 4,          // malm för första svärdet
    upgradeCostBase: 3,    // uppgradering = base + step * nuvarande nivå
    upgradeCostStep: 2,
    upgradeCostSquare: 0.3 // v2.3: dyrare för varje nivå (base + step*n + square*n*n)
  },

  mining: {
    hitsPerOre: 3,         // hack per malmblock
    oreYield: 1
  },

  items: {
    meatHeal: 12,          // hälsa per köttklubba
    meatDropChance: 0.15,  // chans att monster tappar kött (v3.4: lägre, mat finns hos djur och i dammar)
    heartMaxHpGain: 1,     // hjärtan som läggs till (1 = ett helt hjärta)
    crystalStrengthGain: 0,    // v3.0: kristaller ger bara blixtkraft (äldre sparningar behåller sin styrka)
    maxMeat: 9,
    maxHearts: 10          // v2.3: tak; fler hjärtan ger full hälsa i stället
  },

  level: {
    baseMonsters: 4,       // v2.2: fler monster (var 3)
    monstersPerLevel: 1.5, // v2.2: var 1.2
    maxMonsters: 30,       // v2.2: var 22
    baseOre: 8,
    orePerLevel: 0.6,      // v2.3: var 1.5
    maxOre: 22,            // v2.3: tak för malm per nivå
    treeDensity: 0.10,
    stoneDensity: 0.05,
    caves: 3,
    crystalsPerLevel: 1,   // kristaller gömda i grottor
    heartEveryNLevels: 5,  // ett hjärta på marken var N:e nivå
    extraMeat: 1           // köttklubbor utlagda per nivå
  },

  // Boss var femte nivå (v2.2). hp/dmg = bas + perNivå * nivå
  boss: { every: 5, hpBase: 30, hpPerLevel: 7, dmgBase: 5, dmgPerLevel: 0.75, chargeHit: 1.2, chainWind: 0.6, hitRest: 0.7, speed: 48, chargeSpeed: 270, radius: 22,
          slamRadius: 120, minionsAtHalf: 3, rewardOre: 6, smashStun: 0.9 },   // v3.10.2: mindre skada (var 7 + 1,1/nivå, rusning x1,4), Djungeljättens nästa rusning varnar längre (chainWind, var 0,35), en rusning som träffar tar slut och bossen vilar hitRest s. v3.10.1: rusar bossen in i ett träd/sten krossas det, rusningen tar slut och bossen är yr smashStun s (kanten: 1,4 s)

  // Spindelns nät (v2.2)
  spider: { shotSpeed: 170, shotCooldown: 2.2, range: 230, slowTime: 1.6, slowFactor: 0.5, shotDamage: 1 },

  // Smedjan (v2.2). Kostnad = costBase + costStep * nuvarande nivå
  upgrades: {
    armor:   { max: 16, reducePerLevel: 0.0375 },   // v3.0: fyra delar x fyra material, totalt 60 % mindre skada
    pickaxe: { max: 4, costBase: 6, costStep: 6 },   // v3.10: stjärnhacka (nivå 4) bryter röd stjärnmalm                         // färre slag per malm, nivå 3 ger dubbel malm
    lantern: { max: 4, lightBase: 80, lightPerLevel: 40, night: [0, 0.3, 0.5] }  // v3.6: kostar metall (crafting.lantern), mörkt ute på kvällen (varv 2) och natten (varv 3+)
  },

  // Hantverk (v3.0). Malmsort: 0 koppar, 1 järn, 2 guld, 3 stjärnmalm, 4 röd stjärnmalm (v3.10, från kvällen). Hackans nivå n bryter sort 0..n.
  // Recepten anger kostnaden för att NÅ en nivå: trä (wood) och metall (metal = sort, n = antal), eller månsten (moon).
  crafting: {
    treeHits: 3, woodPerTree: 1, stoneHits: 3,   // grå stenar inne på kartan ger sten
    oreMix: [[0.92, 0.08, 0, 0, 0], [0.35, 0.55, 0.10, 0, 0], [0, 0.40, 0.50, 0.10, 0], [0, 0, 0.45, 0.55, 0], [0, 0, 0.30, 0.70, 0],   // andel per värld
             [0, 0, 0.20, 0.45, 0.35]],   // v3.10: kvällen och natten (varv 2+): månens kvällsljus har gjort en del stjärnmalm röd
    sword: [null, { wood: 2, stone: 3 }, { wood: 2, stone: 4 },   // stensvärd (nivå 1-2) av trä och sten
      { wood: 2, metal: 0, n: 4 }, { wood: 2, metal: 0, n: 5 }, { wood: 2, metal: 0, n: 6 },
      { wood: 3, metal: 1, n: 4 }, { wood: 3, metal: 1, n: 5 }, { wood: 3, metal: 1, n: 6 },
      { wood: 3, metal: 2, n: 4 }, { wood: 3, metal: 2, n: 5 }, { wood: 4, metal: 2, n: 6 },
      { wood: 4, metal: 3, n: 4 }, { wood: 4, metal: 3, n: 5 }, { wood: 5, metal: 3, n: 6 }, { wood: 5, metal: 3, n: 7 },
      { wood: 6, metal: 3, n: 4 },                                // v3.8: Månsvärd (nivå 16), kräver Månkraften (v3.10: billigare, ingen månsten)
      { wood: 6, metal: 4, n: 10 }],                               // v3.10: rött stjärnsvärd (nivå 17)
    pick: [null, { wood: 2, metal: 0, n: 4 }, { wood: 3, metal: 1, n: 5 }, { wood: 3, metal: 2, n: 6 }, { wood: 3, metal: 3, n: 5 }],   // v3.10: stjärnhacka
    // Rustningen: delarna 0 bröstplåt, 1 hjälm, 2 axelskydd, 3 benskydd byggs/byts en i taget, först koppar, sedan järn, guld, stjärnmalm.
    armor: (function () { var a = [null]; for (var t = 0; t < 4; t++) for (var p = 0; p < 4; p++) a.push({ wood: 1 + (t >= 2 ? 1 : 0), metal: t, n: 2 + t + (p === 0 ? 1 : 0) }); a.push({ wood: 3, metal: 3, n: 4 }); a.push({ wood: 3, metal: 4, n: 10 }); return a; })(),   // v3.8: nivå 17 = Månrustning; v3.10: 18 = röd stjärnrustning
    stonePick: { wood: 2, stone: 3 },                            // v3.1: stenhacka krävs för koppar
    shield: [null, { wood: 2, metal: 0, n: 4 }, { wood: 2, metal: 1, n: 5 }, { wood: 2, metal: 2, n: 6 }, { wood: 3, metal: 3, n: 7 }, { wood: 3, metal: 3, n: 4 }, { wood: 3, metal: 4, n: 8 }],   // v3.8: Månsköld; v3.10: röd stjärnsköld
    bow: [null, { wood: 4, stone: 1 }, { wood: 3, metal: 1, n: 4 }, { wood: 3, metal: 2, n: 5 }, { wood: 4, metal: 3, n: 4 }, { wood: 4, metal: 4, n: 8 }],   // träbåge, järnbåge, guldbåge, månbåge (v3.8), röd stjärnbåge (v3.10)
    arrows: { wood: 1, stone: 1 },                               // v3.3: stenspetsar, ger bow.arrowsPerCraft pilar (ingen metall)
    arrowHead: [null, { wood: 1, metal: 0, n: 4 }, { wood: 1, metal: 1, n: 5 }, { wood: 2, metal: 2, n: 6 }, { wood: 2, metal: 3, n: 7 }, { wood: 2, metal: 3, n: 4 }, { wood: 2, metal: 4, n: 8 }],   // pilspetsar: koppar, järn, guld, stjärnmalm, månsilver (v3.8), röd stjärnmalm (v3.10)
    rod: { wood: 2, flax: 3 },                                   // v3.3: fiskespö
    knife: { wood: 1, stone: 2 },                                // v3.3: jaktkniv av sten
    quiver: [null, { wood: 2, flax: 2 }, { wood: 1, flax: 3, hide: 1 }, { flax: 3, hide: 2 }, { flax: 4, hide: 3, metal: 0, n: 3 }, { flax: 5, hide: 4, metal: 1, n: 3 }],   // v3.7.2: fem steg om +5 pilar, de två sista kräver koppar och järn
    lantern: [null, { metal: 0, n: 4 }, { wood: 1, metal: 1, n: 4 }, { wood: 1, metal: 2, n: 5 }, { wood: 2, metal: 3, n: 6 }, { wood: 2, metal: 3, n: 3 }]   // v3.6: lyktan kostar metall (förut månsten); v3.8: Månlykta
  },

  // Skattkammare (v3.0): en per värld på en slumpad nivå. Kistan ger trä, metall av nästa sort och en månsten.
  treasure: { chestWood: 3, moon: 1,
    // v3.7: blockpusslen är handgjorda, 5 x 4 rutor innanför en mur med ingång under mitten. P platta, B block, # sten, . golv.
    // Alla är kontrollerade med en lösare (test.html). Plattor får inte ligga mitt under dörren eller mitt över ingången.
    blockMaps: [['.....', '...P.', '.B...', '.....'],          // första: ett block som ska runt ett hörn
                ['....#', '.B.B.', '#...P', '....P'],
                ['P..B.', 'P....', '.#.B.', '#....'],
                ['...PP', 'P..B.', 'BB##.', '.....']],
    iceMaps:   [['#...P', '.....', '.B.B.', 'P...#'],          // Snölandet: isblock glider tills de stöter i något
                ['...PP', '...##', '#B.B.', '.....']] },

  // Sköld och pilbåge (v3.1). block = andel skada som stoppas framifrån per sköldnivå (0-4).
  shield: { block: [0, 0.5, 0.65, 0.8, 0.9, 0.95, 0.97], backBlock: 0.5, slow: 0.5, arc: -0.2, bounce: 260, stun: [0, 0.7, 0.85, 1.0, 1.2, 1.4, 1.6] },   // v3.6: arc = hur långt runt skölden skyddar fullt (cos), bounce = knuff, stun = sekunder yr; v3.7.4: backBlock = andel av skyddet från sidan/bakifrån
  bow: { aimCone: 0.7, range: [0, 260, 300, 340, 380, 420],   /* v3.7.3: aimCone = cos för vinkeln framåt där bågen letar först */ dmgMul: [0, 0.85, 1.0, 1.2, 1.35, 1.5], speed: 420, cooldown: 0.5, quiverCap: [5, 10, 15, 20, 25, 30], arrowsPerCraft: 5,   /* v3.5: pilar man kan bära per kogersteg (Lätt har egna) */
    headDmg: [3, 5, 8, 11, 15, 19, 24], bowMul: [0, 1.0, 1.15, 1.3, 1.5, 1.7], scarceOre: 6 },   // v3.10: vanliga pilar följer svärdet bättre (dmgMul), röd nivå   // v3.3: pilens skada = spetsen x bågen (minst som förut); scarceOre = malm du får om du saknar

  // Natur (v3.3): lin på marken, en damm var tredje nivå (2, 5, 8 ...), bytesdjur på de andra nivåerna.
  nature: { flaxPerLevel: 4, flaxByPond: 3, pondEvery: 3 },
  fishing: { fishPerPond: 4, waitMin: 1.5, waitMax: 4, biteWindow: 0.9 },
  prey: { perLevel: 3, radius: 7, speed: 105, fear: 100, runTime: 1.6, restTime: 1.1, wander: 22, meat: 1, hideChance: 0.5 },

  // Byte från monster (v3.4), utöver kött: en bit metall, två pilar (om du har båge), spindlar tappar lin (tråd).
  drops: { ore: 0.15, arrows: 0.15, arrowsN: 2, spiderFlax: 0.5 },

  // Svårighetsgrader (v2.3). mHp/mDmg = monster, bHp = bossens hälsa, gap = sekunder mellan bossens anfall,
  // wind = hur länge bossen varnar (1 = som förut), keep = andel malm kvar efter död, minions = hjälpare i bossens andra fas
  difficulty: {
    latt:  { mHp: 0.7, mDmg: 0.6, bHp: 0.7, gap: [2.5, 4.5], wind: 1.3,  keep: 1.0,  minions: 2, attackers: 4, regen: 0.25, invMul: 1.6, quiverCap: [15, 20, 25, 30, 35, 40] },   // v3.2: snällare
    //       regen = hjärtan per sekund när inget monster är nära och man inte blivit träffad på 3 s; invMul = längre skydd efter träff
    medel: { mHp: 1.4, mDmg: 1.3, bHp: 2.0, gap: [1.5, 2.5], wind: 0.85, keep: 0.5,  minions: 4, attackers: 6, oreMul: 0.85, bonusYield: false, metalDrop: 0.1, costMul: [1.2, 1.5, 2.0, 2.6, 1.4] },
    svar:  { mHp: 1.8, mDmg: 1.7, bHp: 3.0, gap: [1.0, 1.8], wind: 0.55, keep: 0.0,  minions: 5, attackers: 8, oreMul: 0.8, bonusYield: false, metalDrop: 0.08, costMul: [1.3, 1.7, 2.2, 2.9, 1.6] }
    // v3.6: oreMul = andel malm per nivå, bonusYield = dubbel malm med bättre hacka (bara Lätt), metalDrop = chans att monster tappar metall,
    //       costMul = metallpriset gånger detta (koppar, järn, guld, stjärnmalm, röd stjärnmalm). attackers (v3.10) = högst så många monster anfaller samtidigt, de andra väntar i en ring.
    //       Lätt har dagens värden. Mål: allt klart runt nivå 28 på Medel (test.html mäter).
  },

  // Storyn (v3.8): varje boss släpper en månskärva. Fem skärvor (ett varv) blir Månkraften: mer skada, mer ljus
  // och en månnivå till på svärd, rustning, sköld, båge, pilspetsar och lykta (recepten ovan, sista nivån).
  moonPower: { perLap: 5, dmgMul: 1.15, light: 40, delay: 1.6, scene: 4 },   // scene = sekunder innan man kan gå vidare

  // Krafter (v3.7): lärs i smedjan för månsten, tre nivåer var. Håll in och släpp.
  powers: {
    cost: [null, 1, 2, 3],                                     // månsten för att nå nivå 1-3 (v3.10: billigare, månsten går bara till krafter)
    spin:  { hold: 0.3, charge: [0, 0.55, 0.45, 0.32], time: 0.42, windup: 0.09, turns: 1, flat: 0.72, radius: [0, 62, 72, 84], dmgMul: [0, 1.3, 1.6, 2.0], cooldown: [0, 3, 2.5, 2],
             stun: [0, 0.6, 0.7, 0.8], push: 6.3 },   // v3.8: laddning per nivå, träffen följer svärdet, monstren kastas ut (push x knockback) och blir yra (stun s); gubben skadas inte under snurren        // snurrslag: håll in Slå, släpp
    bash:  { tap: 260, radius: [0, 72, 86, 100], push: 380, stun: [0, 1.0, 1.3, 1.6], dmgMul: 0.5, cooldown: [0, 4, 3.5, 3] },        // sköldknuff: tryck snabbt på Sköld (tap = ms), håll in = skydda
    arrow: { charge: 0.6, dmgMul: [0, 2, 2.5, 3], pierce: [0, 2, 3, 4], rangeMul: 1.3, cooldown: [0, 2.5, 2, 1.5] },          // kraftpil: håll in Skjut, släpp
    // v3.7.1: spring (alla kan), ork i sekunder per nivå av kraften Uthållighet (0-3), regen = ork per sekund efter delay s vila
    endure: { speedMul: 1.6, stamina: [2.5, 3.5, 4.5, 6], regen: [0.8, 1.0, 1.25, 1.5], delay: 0.6, cost: [null, 1, 1, 2] }
  },

  // Blixtkraft (v2.3): varje kristall ger en laddning. Q eller Blixt-knappen slår ned blixtar på alla monster.
  boltPower: { max: 3, damageBase: 10, damagePerLevel: 1.5 },

  // Efter nivå 25 börjar varv 2 (kvällsljus), sedan varv 3+ (natt). Elitmonster har mer hälsa och skada.
  laps: { eliteChancePerLap: 0.25, eliteMax: 0.6, eliteHp: 1.8, eliteDmg: 1.3, growFrom: 25, growMul: 0.5 },   // v3.10: efter nivå 25 växer monstrens hälsa och skada hälften så fort

  monsters: {
    // hp = hpBase + hpPerLevel * nivå ; dmg = dmgBase + dmgPerLevel * nivå
    slime: { from: 1, hpBase: 2,  hpPerLevel: 2.0, dmgBase: 3, dmgPerLevel: 0.9, speed: 38, speedPerLevel: 3,   maxSpeed: 85,  radius: 11, weight: 6, color: '#58c24a' },
    bat:   { from: 3, hpBase: 1,  hpPerLevel: 1.3, dmgBase: 2, dmgPerLevel: 0.8, speed: 70, speedPerLevel: 3.5, maxSpeed: 115, radius: 8,  weight: 3, color: '#8a5fc4' },
    spider: { from: 7, hpBase: 3, hpPerLevel: 1.6, dmgBase: 2, dmgPerLevel: 0.6, speed: 55, speedPerLevel: 2, maxSpeed: 90, radius: 10, weight: 3, color: '#3b3b48' },
    ghost:  { from: 9, hpBase: 2, hpPerLevel: 1.4, dmgBase: 4, dmgPerLevel: 0.9, speed: 34, speedPerLevel: 1.5, maxSpeed: 60, radius: 11, weight: 2, color: '#cfd8ff' },
    brute: { from: 5, hpBase: 6,  hpPerLevel: 3.0, dmgBase: 6, dmgPerLevel: 1.2, speed: 30, speedPerLevel: 2,   maxSpeed: 70,  radius: 15, weight: 2, color: '#c2503f' },
    aggroRange: 200,       // monster ser spelaren inom detta avstånd
    caveAggroRange: 150,
    attackCooldown: 0.9,
    knockback: 90,         // grund för snurrslagets knuff
    hitPush: 300, stagger: 0.22, heavy: 0.55, arrowPush: 0.5   // v3.10: vanligt slag knuffar och får monstret att vackla (kan inte slå); bjässar och elit hälften; pilar arrowPush x
  }
};
