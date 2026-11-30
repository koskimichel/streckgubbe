# Malm & Monster (Mines & Monsters), version 3.10.2

v3.10.2 (användaren dog direkt mot Djungeljätten på mobilen från en ny start, Medel; gäller alla bossar):
- Bossen gör mindre skada: `C.boss.dmgBase` 5 (var 7), `dmgPerLevel` 0,75 (var 1,1), rusningsträff `chargeHit` x1,2 (var 1,4). Medel nivå 10: 16/20 i stället för 23/33.
- En rusning som träffar tar slut: bossen vilar `hitRest` (0,7 s) och Djungeljättens serie bryts, så den kan inte träffa två gånger direkt.
- Djungeljättens nästa rusning i serien varnar `chainWind` (0,6 s x wind, var 0,35). Medel varnar längre: `wind` 0,85 (var 0,75), för att hinna reagera med pekskärm.
- Test: två kontroller i gruppen v3.10.1.

v3.10.1:
- Bossarna fastnade vid träd (gick rakt mot gubben utan väg runt), så man kunde skjuta dem på avstånd; Sandkungen gräver sig förbi och blev därför svårast. `bossSmash(m, dx, dy)` (05) körs före `move` när bossen går och rusar: träd, grå sten (`breakableStone`) och malm som bossens cirkel når krossas (`markMined`, `mapDirty`), malmen ramlar ut som föremål. Kantstenar, vatten, skattkammarens väggar håller; rusar bossen in i kanten blir den yr som förut. Rusar den in i ett träd/sten krossas det men rusningen (och Djungeljättens serie) tar slut och bossen är yr `C.boss.smashStun` (0,9 s); annars blev Djungeljätten för svår i den täta djungeln. Går den mot kant/vatten glider den åt sidan. Test: gruppen v3.10.1.

v3.10 (balans efter användarens test på kvällen, nivå 26, Medel):
- Vanligt slag knuffar på riktigt: `C.monsters.hitPush` (300), och monstret vacklar `stagger` s (`stagger(m, t)` i 04: `m.stagT`, kan inte slå, glider bakåt). Bjässar och elit `heavy` x. Pilar knuffar `arrowPush` x och vacklar halva tiden. Knuffen avtar `kDecay = 0.85^(dt*60)` (lika oavsett bildfrekvens; förut åts 90 px/s upp av monstrets fart direkt). Bossen som förut. Obs: trycket som startar snurrladdningen är ett vanligt slag och knuffar det främsta monstret.
- Turordning: `assignAttackers()` (05) varje bildruta: högst `DF().attackers` (Lätt 4, Medel 6, Svår 8) av monstren inom synhåll anfaller (`m.tok`, närmast först, den som redan anfaller får 30 px företräde, `m.hadTok`). De andra väntar i en ring 92-126 px runt gubben och glider åt sidan; går man in i dem slår de ändå. Spindlar och bossen räknas inte.
- Monstren växer långsammare efter nivå 25: `growN(n)` (01, `C.laps.growFrom`/`growMul` 0,5) används för hälsa och skada (vanliga monster, boss, hjälpare, pusselslem), inte fart.
- Röd stjärnmalm (grabbens idé: månens kvällsljus gör stjärnmalmen röd): `MET[4]`, `P.red` (sparas), malmsort 4 från varv 2 (`mixOf(n)` ger `oreMix[5]` från nivå 26), kräver stjärnhacka (`P.pick` 4, `PICK_NAME[4]`, `crafting.pick[4]` av stjärnmalm). Kvällens kistor ger röd, bossarna stjärnmalm + röd. Meddelande första gången (`P.redSeen`). Svart stjärnmalm på natten är tänkt till v4.0.
- Röd nivå på utrustningen efter månnivån (`RED_TIER` i 10: svärd 17, rustning 18, sköld 6, båge 5, pilspetsar 6; inte lyktan), kräver Månkraften. `GEAR_MET` = materialnamn per nivåsteg (koppar..stjärnmalm, månsilver, röd stjärnmalm); månsilver är ingen malm längre i `MET`. Ritas i rött: `swordLook(17)`, `ARMOR_MAT[5]`, `BOW_COL[5]`, `armorPartTier` 5, pilspets index 6. Svärd över nivå 15 ger `weapon.highBonus` (2) extra per nivå. `costMul` har en femte faktor för röd.
- Priser: månnivåerna kostar ingen månsten och 4 stjärnmalm (x costMul, 10 på Medel; lyktan 3). Månsten går bara till krafter: 1/2/3 (Uthållighet 1/1/2), allt runt nivå 28. Vanliga pilar följer svärdet bättre (`bow.dmgMul` 0,85-1,5). Kogret och pilarna (5 per tillverkning) som förut.
- `ensureOre` tittar på all utrustning (förut bara svärd och hacka): lyktan behövde järn som inte finns efter Snölandet. Balanstestets simulering gav av misstag järn ur kvällens kistor, därför syntes det inte.
- Lavalandets slem och bjässar har en liten eldflamma på huvudet (`monDeco`, magma) i stället för sprickor som täckte ögonen (grabben påpekade det). Fladdermöss och spindlar har bara glöden.
- Balans (econSim): Medel allt utom månnivåerna runt 29, månnivån + röd nivå runt 34 (simuleringen bryter all malm). Test: gruppen v3.10.

v3.9 (guidning för krafterna, backloggens första punkt, och redo-ringar):
- Redo-ringar (`readyRing(x, y, r, cdk, rgb, hi, key)`): på plattan runt Slå (guld, snurrslaget), Sköld (isblå, sköldknuffen) och Skjut (lila, kraftpilen). Färgerna ligger i `PWR` (00-start.js) och används också för laddningsringen under gubben, kraftpilens svans och träffvåg (fx `k: 'pwr'`). Ringen: mörkt spår, matt båge med vit prick medan den laddar, hel ring som andas när den är redo, en våg ut när den just blivit redo (`ringFlash[key]`). Prova-rutan pekar med en vit streckad ring som snurrar (inte gul, så den inte blandas ihop med snurrslaget). På datorn/handkontrollen ritar `drawPowerBadges` en ikon per kraft med omladdning nere till vänster med ringen och tangenten (`KS`); `powerBadges()`, `badgeW()` (guidetexten får smalare plats). Ringen fylls medan kraften laddar om och pulserar när den är redo.
- `P.tips` (sparas): `spin`/`bash`/`parrow` = 1 när kraften köps första gången (i `buy`), 2 när den använts (`tipUsed` i `doSpin`, `shieldBash`, `shoot(power)`, med beröm). `powerGuide()` ger Prova-rutan (`keep`: står kvar i `drawGuideText` tills kraften används; `power` ger gul ring runt knappen/ikonen). Den hänger inte på `settings.guide` (som stängs av efter nivå 1). `closeForge` hoppar över påminnelsen när Prova-rutan visas. Äldre sparningar: krafter man redan har får 2.
- Tips (`tipOnce`, högst var 25:e s per sort): släpper man snurren eller kraftpilen före hel ring två gånger i rad (`earlyN`, `earlyRelease`); håller man in Slå 0,7 s medan snurren laddar om (`cdHoldT`); första gången orken tar slut (`P.tips.tired`, nämner Uthållighet om den inte är max).
- Test: `__sg.msg`, `__sg.powerGuide()`, `__sg.badges()`; gruppen Guidning för krafterna.

v3.8.1:
- HUD (efter användarens skärmdumpar, nivå 6): förrådet ritades in under nivårutan. Nu trycks det ihop i steg (`FITS` i `drawHud`: mindre mellanrum, sedan utan tangentrutor Q/F/E, sedan mindre text) så att allt ryms på en rad; två rader (`hudRows`, `hudExtra` flyttar Nästa-rutan, meddelanden och bossens ruta) bara som sista utväg. Nivårutan visar en lila portal och öppen i stället för portalen är öppen. Test: `__sg.hudRows`, `__sg.hudGap` (glapp till nivårutan, >= 0), `__sg.hudFit` (steget).

v3.8 (storyn: den fallande månen):
- Varje boss släpper en månskärva (`P.shards`, sparas; fx `shard`). Fem skärvor (`C.moonPower.perLap`) startar efter `C.moonPower.delay` s scenen `state = 'moonrise'` (`startMoonrise`, `drawMoonriseWorld` i världen, `overlayMoonrise` i 960-rutan, `moonT`). Man kan gå vidare efter `C.moonPower.scene` s (`endMoonrise`), då `P.moonPower = 1`: skada x `dmgMul` (i `damage()`), ljus + `light` (i `lightR()`), svagt månsken runt gubben (`drawMoonAura`).
- Månnivåer i smedjan: en nivå till på svärd (16, Månsvärd), rustning (17, Månrustning), sköld (5), båge (4), pilspetsar (5) och lykta (5). Recepten är sista elementet i `C.crafting.*` (stjärnmalm + oftast 1 månsten). `moonBase()` ger högsta nivån utan Månkraften; utan den får raden `moonLock` och texten Nästa nivå kräver Månkraften. `MET[4]` = månsilver (bara namn/färg, ingen malm), `ARMOR_MAT[4]`, `BOW_COL[4]`, `swordLook(16)`; `armorPartTier` ger 4 för rustning 17. Balans (test.html `econSim(diff, maxN, moonFrom)`): Medel har råd med månnivåerna (metall) runt nivå 40, med månstenarna till krafterna runt 46.
- Berättelse: `state = 'story'` med kort (`showStory`, `storyNext`, `endStory`, `overlayStory`, `storyArt`). Introt (`STORY_INTRO`, 5 kort) vid nytt spel, ett kort första gången man kommer till en ny värld i varv 1 (`STORY_WORLD`) och vid nivå 26 och 51 (`STORY_LAP`); visade nycklar i `P.seen` (sparas). Ett tryck de första 0,45 s räknas inte. Esc/B hoppar över.
- Bossens namnskylt visas `BOSS_INTRO_T` = 3,4 s med en replik (`BOSS_QUOTE`, `BOSS_QUOTE2` från varv 2, `bossQuote()`). Första månstenen får en egen text. HUD:en visar skärvorna i varvet (`moonDisc`, tio bitar, vänster halva först); sparplatsen på titeln visar samma måne.
- Äldre sparningar: skärvor = besegrade bossar (`floor((maxLevel-1)/5)` + boss på maxLevel), `seen` fylls med världarna man redan varit i. Har man fem skärvor utan Månkraften spelas scenen när man laddar.
- Snurrslaget mot många monster: `doSpin` sätter bara upp snurren (`P.spinDmg`, `P.spinHits`); `spinSweep(done)` körs varje bildruta medan `P.spinT > 0` och träffar ett monster när klingan passerar dess vinkel på snurrens ellips (sista bildrutan tar resten). Varje träff: skada, knuff `C.powers.spin.push` x `knockback` (som sköldknuffen), yr `spin.stun[L]` s (inte bossen), gnistor, `sfx('hit')` och en stigande ton (`LJUD.note`), kort hit-stop; tre eller fler träffar ger kraftigare avslutning. `hurtPlayer` gör ingen skada medan `P.spinT > 0`. Laddningen per nivå `spin.charge[L]` (0,55/0,45/0,32 s efter `hold` 0,3 s), skada `dmgMul` 1,3/1,6/2,0.
- Monstren går inte in i gubben eller i varandra (`separateMonsters`, efter monsterloopen i `update`): de stannar `m.r + P.r + 3` från gubben (jagar inte närmare, glider inte runt honom), monster för nära varandra (0,85 x radierna) glider isär, bossen flyttas inte. Står ett monster fast mot en vägg glider gubben undan lite. Monstrens slag når `m.r + P.r + 6` (förut +3) och sköldväggen +8, så balansen är densamma.
- Ljudfiler (`ljud/`, ca 450 KB, från Pixabay med fri licens, kopior av användarens filer i `../Ljudfiler`): `traff` (snurrträff, tonen höjs med `playbackRate` per monster), `plock` (allt som plockas upp), `kraft` (köpa kraft, få Månkraften), `laddning` (Månkraften-scenen, `moonSnd` tonas ut), `kista`, `boss` (boss besegrad), `ata`, `uppladdning` (stigande ton medan snurren/kraftpilen laddas: `chargeSoundStart(k, rate, secs)`/`chargeSoundStop(k)`; `secs` = tiden kvar tills ringen är hel, `playFile(k, rate, secs)` spelar exakt så länge och tonar ut de sista 0,05 s, kraftpilen först efter 0,15 s, tystnar när `state` inte är play). Vanliga träffar, pilträffar, sköldknuff och fångade djur spelar också `traff` (förut blip-ljudet `hit`); `kill` har inget pip längre.
- Bakgrundsmusik: `settings.song` ('auto' = Efter läge, standard: `musicWanted()` ger Ny vid boss, Spelmusik på titeln/i smedjan/i berättelsen, annars Klassisk; `updateMusic()` i `realUpdate` byter med övertoning; bosslåten laddas i förväg nivån före (`LJUD.preload`). 'ny' = `ljud/musik.mp3`, xtremefreddy game music loop 6, blev tjatig som enda musik; 'spel' = `ljud/spelmusik.mp3`; 'klassisk' = den skapade; äldre inställningar utan `songV: 1` får 'auto'), raden Musikstycke i pausmenyn (raderna är tätare: `PY0` 128, `PSTEP` 37). `ljud.js`: `SONGS` (a/b = slingans start/slut, b = hela takter: musik 8 x 3,645 s, spelmusik 8 takter), `loadSong`, `startSong` (tonar över från `synthBus`, den skapade musiken), `stopSong`, `setSong`. Låten går genom `musicFilter`/`musicBus`, så volym, ducking i menyer och dovare grottor fungerar; tonarten per värld gäller bara den skapade. Spelar den skapade tills filen är laddad. `ljud.js`: `FILES` (start = hoppa över tystnad, dur, gain utjämnad), `loadFiles` vid `init`, `playFile(k, rate)`, `stopFile(h, fade)`. I spelet: `sfxFile(k, fb, rate)` spelar filen, annars det skapade ljudet `fb`. `bygg.py --publicera` kopierar också `ljud/*.mp3` till `publicera/ljud/`.
- Svärdet ritas så långt slaget når: `len = reach() - 9` (pinnen minst 20), svepbågen på `reach() * 0.92`. Snurrens bana (`spinGeo`) är ellipsen med R = `spin.radius[L]` och `flat` 0,72, och träffen (monster, rutor, djur) använder samma ellips; en tunn gul ring visar räckvidden. Knuff `spin.push` 6,3.
- Rutslaget är en egen funktion `hitTile(t, quiet)` (träd, sten, lin, malm). Vanliga slag tar rutan framför; snurren samlar rutorna inom ellipsen i `P.spinTiles` (`doSpin`) och slår på var och en när klingan passerar (quiet: inga meddelanden om för hård malm). Snurren fångar också djur som klingan passerar.
- Fix: `continueGame` tillåter svärdsnivå 16 (Månsvärd), förut blev det 15 efter omladdning.
- Test: `__sg.playSlot(i, story)` och `__sg.go(n, story)` stänger berättelsen om inte `story` är sant; `__sg.storyNext`, `__sg.story`, `__sg.endMoonrise`, `__sg.dmg`, `__sg.light`. Slutet på nivå 50 (hela månen) är tänkt till v4.0.

v3.7.5:
- Styrning har två flikar (`keyTab`, `KTABS`, `ktabX`, `setKeyTab`, `keyCols`): Mus och tangentbord (plats 0 och 1) och Handkontroll (plats 2). Öppnas på fliken för det man senast använde (`lastInput`). Byt flik genom att klicka, Tab, eller vänster/höger förbi kanten (LB/RB på kontrollen). Pausmenyns rad heter Styrning: tangenter och handkontroll.

v3.7.4:
- Sköld: fullt skydd (50-90 %) och studs framifrån som förut; från sidan och bakifrån halvt skydd (`C.shield.backBlock`), ingen studs. Skölden är en vägg framåt: ett monster som rör skölden medan det inte kan slå (`m.cd > 0` eller `P.inv > 0`) studsar bort och blir yrt (`m.bounceCd`); monster som kan slå slår mot skölden (minskad skada) och studsar i `hurtPlayer`. Förut gick de rakt igenom. Mot fem slem i 4 s: 5 skada med sköld, 20 utan.
- Handkontroll (Gamepad API): `pollPads(dt)` körs varje bildruta (och i `__sg.step`). Vänster spak går (analogt, `padStick`), höger spak siktar (`padAim` sätter `P.fx/fy`), knapparna är tangenter `Pad0`-`Pad16` (`PAD_NAME`: A, B, X, Y, LB, RB, LT, RT, Back, Start, L3, R3, styrkors). Standard: styrkors går, A slå, B sköld, X skjut, Y blixt, LB spring, RB smid/ät, Start paus. I menyerna (`PAD_MENU`): spak/styrkors = pilar, A = Enter, B = Escape, Start = p. `gamepadconnected` visar ett meddelande.
- Tangentbindningar har tre platser (`KEY_DEF[act][2]` = handkontrollen); äldre sparade med två platser får handkontrollens standardknapp. Styrning har tre kolumner (`keyBoxX`, `KBOX_W`). Tangenthändelserna går via `onKeyDown(k)`/`onKeyUp(k)` som handkontrollen också anropar. `lastInput` (kb/pad/touch) styr vilka knappnamn texterna visar (`KN`, `KS`, `moveKeysText`).

v3.7.3:
- Bågens sikte (`shoot`): först det närmaste målet framför gubben (monster eller djur, inom `C.bow.aimCone` = cos ca 45 grader från `P.fx/P.fy`), annars närmaste monster runt om, sist närmaste djur.
- Laddningsringen (`chargeRing`, `drawChargeRings`, ritas före gubben) ligger som en ellips på marken: spår, glödande fyllning med ljuspunkt, fyra kvartsmärken, pulserar med snurrande gnistor när den är hel. Guld för snurrslaget, blå för kraftpilen. När den blir hel: ljusring och klick (`chargeSpin`, `P.bowFull`).
- Ett tryck = ett slag (tangent, musknapp, pekskärm anropar `attack()` vid tryck; att hålla in slår inte om och om igen). Ett tryck medan förra slaget pågår kommer ihåg i 0,2 s (`P.atkBuf`). Att hålla in laddar bara snurrslaget.
- Fix: under omladdningen räknas ingen laddning, varken för snurren (`P.atkHold = 0`) eller kraftpilen (`P.bowHold` står still medan `P.pwrCd > 0`); håller man kvar fylls ringen från noll när kraften är redo. Förut blev ringen full direkt.
- Snurrens tidslinje (`spinAngleAt`, `spinPhase`): uppladdning bakåt (`C.powers.spin.windup`, gubben sjunker ihop), sedan ett varv som börjar snabbt och bromsar in (ease-out). Svepet är en fylld skiva mellan hand och spets vars längd följer vinkelhastigheten (rörelseoskärpa), med vit kant, vindstreck vid hög fart och en tryckvåg på marken.
- Snurrslaget ritas med `spinStick`: kroppen står bredbent, armar och svärd roterar som en stel stång och ritas alltid ovanpå kroppen (inga eftersläp, inget byte bakom/framför, det såg ut som två gubbar). Banan är en platt ellips (`spinGeo`, `C.powers.spin.flat`), ett varv (`turns`); svepet, den vita spetslinjen och gnistorna följer samma ellips.

v3.7.2:
- Kogret har fem steg om +5 pilar (`crafting.quiver[1..5]`, `QUIVER_NAME`, `C.bow.quiverCap` 5-30, Lätt 15-40); steg 4 kräver koppar och steg 5 järn. Sparningen har `quiverV: 3`; v2 (tre steg) räknas om [0,1,3,5], äldre stort koger = 5. Balansmätningen visar på vilken nivå varje steg går att köpa.
- Sköldknuff: snabbt tryck på Sköld (släpp inom `C.powers.bash.tap` ms) = knuff, håll in = skydda (`shieldPress`/`shieldRelease`, tangent, musknapp och pekknapp). Slå med skölden uppe fungerar också. Tydligare effekt (`P.bashT`, skölden stöts framåt, två vågor, damm, skak, hit-stop). Blå ring runt sköldknappen på plattan visar när knuffen är redo.
- Snurrslag: gubben och svärdet snurrar ett och ett halvt varv (`spinAngle`, `P.spinA0`, `C.powers.spin.time`), svep i svärdets färg, vit spetslinje, ring på marken, gnistor och damm.
- Kraftpil: ljus dras in mot bågen medan den laddas, blixt, rekyl och skak när den skjuts, ljussvans (`a.trail`) och ljusutbrott vid varje träff.
- Smedjans flik Krafter har en ruta Så gör du för den valda kraften (`howTo`); den lyser efter köp, och när smedjan stängs kommer en kort påminnelse (`powerReminder`).
- Styrning: musknappar går att välja (`Mouse0`-`Mouse4`, `MOUSE_NAME`). Från början slår vänster och höger håller skölden (i `KEY_DEF`); äldre sparade tangenter får dem (`settings.keysV`). I Styrning väljs musknappen genom att trycka den (vänster: klicka i samma ruta). Mitten- och sidoknappar har `preventDefault`. `mouse.rdown` finns inte längre.
- Fix: `lastTouch` börjar på -9999, så att musklick de första 0,8 s efter att sidan laddats inte ignoreras.

v3.7.1:
- Monster efter värld: `MON_LOOK[biome.i]` (färg per monstertyp + `deco`: leaf, sand, frost, magma), `monBase(m)` ger färgen (även `monColor`), `monDeco(m)` ritar detaljen. Ängen har grundfärgerna i config.
- Spring och ork: alla kan springa (`C.powers.endure.speedMul`); dator: håll in springtangenten (standard C), platta: dra styrspaken ända ut (> 0.92). `P.stamina` (sekunder), `P.tired` tills 35 % är tillbaka, vila `delay` s före `regen`. Kraften Uthållighet (`P.endure` 0-3, `endure.stamina`/`regen`/`cost`) i fliken Krafter. Orkmätare under gubben i `drawPowers`. Tips om spring en gång från nivå 3 (`P.runSeen`).
- Egen styrning på datorn: `settings.keys` (två tangenter per handling, `KEY_ACTS`, `KEY_DEF`, `keyBinds`). Använd `held(act)` och `isKey(act, k)` i stället för `keys.x`; `KN(act)` ger tangentens namn i texter, `KS(act)` kort namn i HUD. Pausmenyns rad Styrning på datorn öppnar `state = 'keys'` (`overlayKeys`, `keysKey`, `keysHit`, `setKey` tar bort tangenten från andra handlingar, Som från början = `resetKeys`). Menyerna (paus, smedja, titel) har fasta tangenter.
- Bossens hälsa är en smal ruta längst ned som flyttar upp under HUD:en när bossen eller gubben är längst ned (`bossBarTop`, med glapp så att den inte hoppar).
- Månsten: man hittar knappt en per nivå (boss, kista, grotta var 3:e nivå, spöken 5 %). Krafterna kostar 1/3/5 (Uthållighet 1/2/4): första nivån av alla fyra runt nivå 6, allt runt nivå 41. `test.html` (Balans) mäter det.

v3.7:
- Krafter (`C.powers`, smedjans tredje flik Krafter, kostar månsten 1/2/3 per nivå, max 3): `P.spin`, `P.bash`, `P.parrow` (sparas). Snurrslag: håll in Slå (`chargeSpin`, `P.atkHold`, `P.spinCharge`), släpp när ringen är full (`doSpin`, träffar alla inom `radius`, `P.spinCd`). Sköldknuff: slå med skölden uppe (`attack` -> `shieldBash`, knuff + yr, fx `bash`, `P.bashCd`). Kraftpil: med `P.parrow` laddar F/Skjut när man håller in (`pressBow`/`releaseBow`, `P.bowHold`); full ring = pil som går igenom `pierce` monster (`a.power`, `a.hits`), kort tryck = vanlig pil. Ringar och svep ritas i `drawPowers`. Bash kräver sköld, kraftpil kräver båge. Månsten används bara till krafter.
- Blockpusslen är handgjorda (`C.treasure.blockMaps`, `iceMaps`, 5 x 4 rutor: P platta, B block, # sten). Planen har mur (`STONE`, går inte att bryta, `breakableStone`) med ingång mitt under och spaken utanför ingången. `blockLayout(tw)`: isbanor i Snölandet (tw % 5 === 3), annars svårare för varje vanligt blockpussel. Isblock glider tills de stöter i något (`puzzle.ice`, `blockStop`), block kan inte knuffas ut genom ingången (`puzzle.gate`). `test.html` har en lösare (`solvePuzzleMap`) som kontrollerar alla banor och placeringen på kartan.
- Testkroken `__sg` har `pressBow()`, `releaseBow()`.

v3.6:
- Balans per svårighet i `C.difficulty` (Lätt har dagens värden): `oreMul` (andel malm per nivå, i `buildLevel`), `bonusYield` (dubbel malm med bättre hacka, false på Medel/Svår), `metalDrop` (chans att monster tappar metall, `dropLoot`), `costMul` (metallpriset gånger detta, tal eller lista per metall; `recipe` räknar om `baseRecipe`). Mål: på Medel har man råd med allt runt nivå 28 (förut 18). `test.html` gruppen Balans spelar nivå för nivå med det riktiga nivåbygget (`econSim`) och mäter det.
- Sköld: skyddar en bred båge (`C.shield.arc`, cos-gräns). Monster som slår på skölden studsar bort (`shieldBounce`, `C.shield.bounce`) och blir yra (`m.stunT`, `C.shield.stun` per sköldnivå): glider, jagar och anfaller inte, stjärnor ritas i `drawStuns`. Bossen knuffas lite men blir inte yr. `hurtPlayer(dmg, sx, sy, src)`.
- Pilraden heter efter spetsen (Pilar med järnspets) och visar skadan; pilarna kostar fortfarande trä och sten.
- Lyktan kostar metall (`crafting.lantern[1..4]`), månsten används inte längre till den (sparas till krafter i v3.7). Ljusets radie `lightR()` = `lantern.lightBase` + kraft + `lightPerLevel` per nivå. Grottorna är mörkare (`CAVE_DARK`), och ute blir det mörkt på kvällen/natten (`lantern.night` per varv, i `drawLighting`); monsterögon syns då även ute.
- Testkroken `__sg` har `setDiff(d)`, `allRows()`, `go(n)` (startar nivå n).

v3.5:
- **Koden ligger i `src/` (12 delar i nummerordning, en sektion var). `spel.js` byggs av dem: `python -I verktyg/bygg.py`. Ändra alltid i `src/`, aldrig direkt i `spel.js`.** `--kolla` kontrollerar att `spel.js` stämmer med `src/`, `--publicera` bygger och kopierar spelets filer till `publicera/`. Delarna är bitar av samma IIFE och är inte giltig JS var för sig; patchskript ska rikta sig mot `src/`-filen där koden finns.
  `00-start` hjälpmedel, `01-spelstate` spelare och sparning, `02-nivaer` nivåer och natur, `03-skattkammare` (+ `continueGame`), `04-handlingar` rörelse, slag, effekter, `05-uppdatering` update och monster, `06-karta` skala, kartcache, ljus, `07-figurer`, `08-hud`, `09-titel` titel, sparplatser, pekknappar, `10-meny` paus, smedja, guide, `11-indata` tangenter, huvudloop, `__sg`.
- Kogret har steg 0-3 (`P.quiver`, recept `crafting.quiver[1..3]`, rad Större koger / Läderkoger / Stort koger i Verktyg). `maxArrows(q)` = `DF().quiverCap || C.bow.quiverCap`: 5/10/20/30, på Lätt 10/15/25/40. Sparningen har `quiverV: 2`; äldre sparningar med stort koger får steg 3. Pilar över taket behålls (taket hindrar bara nya).

v3.4:
- Tre sparplatser: localStorage `mm-plats-1..3` (`slotKey`, `slot`, `slots`, `loadSlot`, `refreshSlots`, `playSlot`). Gamla `streckgubbe-save-v1` flyttas till första lediga plats (`migrateOldSave`). Sparningen innehåller `diff`, och `continueGame` sätter svårigheten från platsen. `settings.slot` minns senaste plats.
- Titeln (`overlayTitle`, `titleHit`, `cardRect`, `cardBtns`): kort per plats med Spara fil (`exportSlot`, laddar ned `.mms` med {game, v, save}) och Radera (`askDelete`, tryck två gånger inom 3 s), tom plats har Hämta fil (`openImport`, dold `fileIn`, kontrollerar innehållet; på pekskärm öppnas den vid pointerup via `importPending`). Varje kort har en stor knapp (Fortsätt spela eller Starta nytt spel, `titleButton`) och en liten Fler val (`moreSlot`) med Spara en kopia, Radera spelet och Hämta en sparad kopia, var och en med förklarande text; på en tom plats väljer man svårighet i kortet (`newPick`, `diffSel`, `startNew`, `chooseSlot`). Tangenter: vänster/höger plats, Enter spela, Delete radera; i svårighetsvalet vänster/höger och Enter, Esc avbryter.
- Fix: `ensureOre` ger bara metaller som världen redan lämnat bakom sig (sorten <= lägsta sorten i världens `oreMix`), aldrig guld i Ängen när man har järnhacka.
- Pausmenyns andra knapp är Till titeln (`askNew` sparar och går till titeln).
- Lin ritas som en tuva med stora blå blommor och frökapslar; första gången nära lin förklaras det (`P.flaxSeen`).
- Byte från monster (`dropLoot`, `C.drops`): kött 15 %, annars metall (`lootMetal`, världens blandning) eller två pilar; spindlar tappar lin. Föremål `arrows` och `flax`.

v3.3:
- Nya rutor: `FLAX 8` (lin, går att gå på, ett slag ger `P.flax`), `WATER 9` (damm, fast hinder), `BACK 10` (portal tillbaka vid (1,1) från nivå 2). `placePond` (var 3:e nivå, n % 3 === 2, egen slump, kontrollerar nåbarhet och strand), `placeFlax` (egen slump), `pond.fish` fiskar kvar.
- Fiske: `P.rod`, E vid vatten (`waterNear`, `fishE`), `P.fish` = {phase wait/bite}, napp i `C.fishing.biteWindow` (längre på Lätt), fisk = +1 kött. Ritas i `drawRodLine`.
- Bytesdjur i `prey` (inte i `mons`, räknas inte till kvoten) på nivåer utan damm: kanin, ödla, hare, salamander efter värld (`PREY_KIND`). `updatePrey` (flyr, blir trött), `catchPrey` (svärd, pil; `shoot` siktar på djur om inget monster finns), `skinPrey` kräver `P.knife`, ger kött och ibland skinn (`P.hide`). Skinn används till `quiver` (stort koger, `maxArrows()`).
- E gör olika saker (`eMode`: forge, skin, fish, eat); pekknappen byter ikon. `drawEHint` visar en lapp på datorn.
- Portal tillbaka: `P.maxLevel` (högsta nivån), `exitOpen()` (kvot klar eller tidigare nivå), `startLevel(n, back)` sätter gubben vid utgången och `P.portalLock` tills man gått av portalen. Ingen boss på nivåer under `maxLevel`.
- Sparning: `P.chests` (lista, ersätter `chestDone`; äldre sparningar via `oldChests`), `P.minedMap` (per nivå, ersätter `mined`/`minedLevel`, nivåer < maxLevel - 12 glöms), `flax`, `hide`, `rod`, `knife`, `quiver`, `maxLevel`, `backSeen`.
- Smedjan har två flikar (`forgeTab`, `TABS`, `allRows`/`forgeRows`, `switchTab`, Tab/vänster/höger): Vapen och skydd (svärd, rustning, sköld, båge, pilar) och Verktyg (hacka, lykta, fiskespö, jaktkniv, stort koger). Fliken med något köpbart får ett !.
- Pilar kostar trä + sten (ingen metall). Pilspetsar (`P.arrowHead` 0-4, recept `arrowHead`, rad `head`) ger skada `C.bow.headDmg` x `bowMul` (`arrowDamage`, minst som förut med svärdets skada). Första fliken har sex rader.
- Aldrig fastna: `ensureOre(n)` gör om malm till den metall som svärdet eller hackan behöver om du saknar den (minst `C.bow.scarceOre` stenar, egen slump). Kopparn tar annars slut från Öknen (nivå 11).
- När man går till en tidigare nivå genom en portal raderas `P.minedMap` för den nivån: malm, träd, sten och lin växer tillbaka.
- Nästa-rutan i HUD visas 6 s när målet ändras och alltid när du har råd (`goalLast`, `goalUntil`).
- Fix: rustningsikonen i smedjan ritades aldrig färdigt (`//`-kommentar mitt på raden).

v3.2:
- Lätt är snällare (`C.difficulty.latt`): monster 70 % hälsa och 60 % skada, boss 70 % hälsa, längre tid mellan bossanfall och längre varning, all malm kvar vid död, 2 hjälpare. `regen` (hjärtan/s) läker när `P.calmT` > 3 s och inget monster är inom 170 px; `invMul` förlänger skyddet efter träff. Medel och Svår oförändrade.

v3.1:
- Stenhacka (`P.hasPick`, recept `stonePick`) krävs för all malm; äldre sparningar får `hasPick = true`. Hackraden i smedjan visar nivå 0-4 (0 = ingen hacka).
- Sköld (`P.shield` 0-4, recept `shield`, `C.shield.block`): håll Shift, höger musknapp eller `BTN_SHIELD` (`P.blocking`). Långsammare, inget slag. `hurtPlayer(dmg, sx, sy)` + `blockedFrom` minskar skada framifrån; stoppar också spindelnät.
- Pilbåge (`P.bow` 0-3, recept `bow`) och pilar (`P.arrows`, max 30, recept `arrows` ger 5): F eller `BTN_BOW`, `shoot` siktar på närmaste monster, pilar i `arrows` (`drawArrows`).
- Smedjan har sju rader (`FSTEP` 51, tangent 1-7).
- Utseende: `drawShieldShape` (sköld med spets, emblem per material: koppar nitar, järn blått kors, guld röd ädelsten, stjärnmalm stjärna), `drawBowShape` (lemmar, handtag, sträng, `pull`, pil på strängen), `drawQuiver`. Koger, båge och sköld bärs på ryggen (ritas före `stick`); vid parering hålls skölden framför och bakre armen går dit (`stick(..., offH)`), vid skott (`P.shotT`) spänns bågen i handen och svärdet göms en stund. Ikonerna använder samma ritfunktioner.


v3.0 (hantverk och skattkammare):
- Material: trä (`P.wood`, hugg träd: `treeHp`, `C.crafting.treeHits`), sten (`P.stone`, bryt grå stenar inne på kartan: `stoneHp`, `breakableStone` utesluter kanten och skattkammarens väggar), metall i fyra sorter (`MET`: 0 koppar = `P.ore`, 1 järn `P.iron`, 2 guld `P.gold`, 3 stjärnmalm `P.star`; `metalAmt`/`addMetal`). Malmsort per ruta i `oreT`, blandning per värld `C.crafting.oreMix`. Hackans nivå (`P.pick`, `PICK_NAME`) avgör vilken sort som går att bryta (sort <= hacka), annars meddelandet "För hård!".
- Recept i `C.crafting` (kostnad för att NÅ en nivå): `sword` (1-2 stensvärd av trä + sten, malm kräver minst stensvärd; 3-5 koppar, 6-8 järn, 9-11 guld, 12-15 stjärnmalm), `pick`, `armor`, `lantern0`; lyktans högre nivåer kostar månsten. Smedjan: `recipe`, `forgeRows`, `canAfford`, `costText`, `missingText`, `pay`, `forgeGoal` (föreslår hackan om svärdet kräver malm man inte kan bryta).
- Skadebalans: svärd 2.5 + 1.0 per nivå, monstrens hpPerLevel höjda; mål 2-4 slag per vanligt monster med världens svärd.
- Svärdets utseende följer materialet (`swordLook`): trä (brunt, ådring), koppar, järn, guld (sken), stjärnmalm (blått, glitter). Rustningen har fyra delar (`ARMOR_PART`: bröstplåt, hjälm, axelskydd, benskydd) som byggs och byts en i taget: nivå 1-4 koppar, 5-8 järn, 9-12 guld, 13-16 stjärnmalm (`armorPartTier`, `ARMOR_MAT`); hel rustning av guld eller bättre glimmar. Äldre sparningar (utan `armorV: 2`) räknas om. Guidetexten (`drawGuideText`) ligger nere i mitten och visas 5 s när instruktionen ändras (`guideShowT`); pilen finns kvar.
- Sparningen minns besegrad boss (`P.bossDone`), tagen kista (`P.chestDone`) och brutna rutor (`P.mined` + `P.minedLevel`, `markMined`) för nivån, så att omladdning inte ger belöningen igen; `buildLevel` hoppar då över bossen/kammaren.
- Skattkammare: en per värld, nivå `tw*5 + 1 + hash%4` (aldrig boss). `placeTreasure` ristar rum 7x4 (stenväggar, `DOOR`-ruta, kista) + plan 7x5 och kontrollerar nåbarhet (ångrar annars). `puzzle.kind` växlar per värld: `runes` (`runeHit`, ordning `seq` visas med toner `LJUD.note`) eller `blocks` (`pushBlocks`, `blockAt` i `blockedAt`, block låses på platta, spaken `resetBlocks`). `solvePuzzle` öppnar dörren, `openChest` ger trä, metall av nästa sort och månsten (+2 vid perfekt). Första gången visas en notis (`P.treasureSeen`), sedan ingen varning; kistan syns på minikartan när kammaren hittats.

v2.4 (mobil):
- `WW`/`WH` = världens mått (960 x 576), `LW`/`LH` = vyns mått i logiska enheter. Dator/platta: vy = värld, kameran visar hela kartan (som förut). Mobil (`PHONE`, minsta skärmsida < 520 CSS-px): vyn fyller skärmen (`LH` = 430, `LW` efter bildformat), större HUD och knappar.
- Kamera: `ZW` (zoom, ca 42 CSS-px per ruta på mobil), `camX/camY` följer gubben mjukt (`updateCamera` i `realUpdate`), får gå 4 rutor utanför kanten på mobil så att gubben inte hamnar under knapparna. Världen ritas med `g.scale(ZW) + g.translate(-cam)` i `draw`.
- Världens cacher (`mapCv`, `caveCv`, `lightCv`, `canCv`) ritas med `RSW` (= RS * ZW). Världskoordinater: använd `WW/WH`, aldrig `LW/LH`. Omvandling: `toScreen`, `toWorld` (musen), `toBox` (menyer).
- Menyer (titel, paus, smedja, död, vrid-meddelande) ritas i en 960 x 576-ruta via `inBox960` (sätter tillfälligt `LW/LH` = 960/576). Deras träffytor tar `toBox(p)`. Pekknappar i vyns hörn placeras av `layoutButtons`.
- Liten karta i hörnet på mobil (`drawMinimap`, `miniCv`): portal, monster, boss, månsten/kristall/hjärta, gul ram för vad kameran ser.

v2.3:
- Svårighet `settings.diff` (latt/medel/svar, `C.difficulty`, `DF()`): monster- och bosshälsa/skada, tid mellan bossanfall, varningstid, malm kvar efter död, antal hjälpare. Väljs på titeln (`BTN_DIFF`, pilar vänster/höger) och i pausmenyn; gäller från nästa nivå.
- Bossar: `kind` per värld (`BOSS_KIND`: golem, ape, scorpion, yeti, demon), ritas i `drawBoss` (egen form, andas, poser vid varning, yr, röd glöd i andra fasen). Andra fas vid halv hälsa (`phase2`): snabbare, stenregn (`windRain`, fx `rock`), hjälpare. Egna förmågor: ape rusar i serie (`chain`), scorpion gräver ned sig (`burrow/under/emerge`, `hidden`), yeti fryser marken (fx `ice`, `P.icy` ger halka), demon lämnar eld (fx `fire`). Namnskylt `drawBossIntro` (`bossIntro`). Mark-fx ritas i `drawGroundFx`.
- Djungeln: `treeMul` 1.9, lövtak med ljusfläckar och lianer (`canCv`), ormbunkar. Grottmörker per värld `CAVE_DARK`.
- Malm-hjälp: `forgeGoal` (Nästa: ... i HUD, Bra att köpa nu i smedjan), `canBuyAny` (! över ugnen). Lykta gratis från nivå 6; uppgraderas med månsten (`P.moon`, föremål `moon`: boss, gömd i grotta var 3:e nivå, spöken 5 %). Lykta max 4.
- Rustning syns (`drawArmor`): bröstplåt, axelskydd, hjälm, blått stål med plym, guld. Brutaler har rund kropp.
- Test: `__sg.step(sek)` spolar fram spelet utan bildrutor (panelen kör få bildrutor när den är dold).
- Balans: max 10 hjärtan (`C.items.maxHearts`, fler ger full hälsa; äldre sparningar behåller sina och visas som mätare), hjärta var 5:e nivå, malm per nivå 8 + 0,6n (max 22), svärdspris med kvadratterm (`upgradeCostSquare`), dyrare rustning/hacka, styrka per kristall ger mindre skada.
- Blixtkraft: kristall ger laddning (v3.0: och ingen styrka längre, styrka visas inte i HUD) (`P.bolts`, max `C.boltPower.max`), `castStorm` (Q eller `BTN_BOLT` på plattan) skadar alla monster, ljusblixt `stormT` (svag ton om blinkningar är av).
- Varv: `lapOf(n)` (efter nivå 25). Varv 2 kvällston, 3+ natt (multiply-ton i världen), elitmonster (`m.elite`, `C.laps`), fler hjälpare till bossen. HUD: "Nivå N, varv X".
- Hjärtan i HUD: `drawHeart` (blanka med glans, tomma hjärtan har ljus kontur), två rader om fem, röd pulserande kant vid låg hälsa.

v2.2:
- E-tangent vid köttet i HUD (dator), ät-tips vid låg hälsa (`eatHintT`).
- Fem världar (`BIOMES`, `biomeOf(n)`, byter var 5:e nivå): Ängen, Djungeln, Öknen, Snölandet, Lavalandet. Styr markfärger, träd (`drawTree`), stenar, grottor, luftpartiklar (`spawnAir`, fx-typ `a`) och musikens tonart (`LJUD.setBiome`).
- Boss var 5:e nivå (`C.boss`, typ `boss`, `updateBoss`: walk > windCharge/windSlam > charge > stun, chockvåg fx-typ `w`, hjälp vid halv hälsa, `bossDefeated` släpper malm/hjärta/kristall). Varningar ritas i `drawBossExtras`, hälsostapel i HUD.
- Nya monster: spindel (`spiderAI`, nät i `shots`, saktar ned via `P.slow`), spöke (svävar genom väggar).
- Smedjan (`state = 'forge'`, `openForge`/`buy`/`overlayForge`): svärd (max 15), rustning (`P.armor`, `hurtPlayer` minskar skada), hacka (`P.pick`), lykta (`P.lamp`). Sparas i sparfilen.
- Fler monster per nivå (config `level`). All skada på spelaren går via `hurtPlayer`. Tidigare: `../Streckgubbe v2.1` (tagg `v2.1`).

2D-monsterspel sett uppifrån. Ren HTML5-canvas och vanilla JavaScript. Inga beroenden, ingen server-backend. Enda byggsteget är `verktyg/bygg.py` som sätter ihop `src/` till `spel.js` (från v3.5). Svara och skriv kommentarer på svenska.

## Version 2: mål och regler
- Mål: snyggare grafik och bättre spelkänsla (ljus/skugga i grottor, variation i rutor, animerade monster, glöd, snyggare HUD, träffeffekter). Spelregler och balans ändras inte i onödan.
- Versionsregel: varje ny version är en egen mapp `Streckgubbe vN` (N = förra + 1, delversioner som `v2.1` får också egen mapp). Ändra eller radera aldrig äldre versionsmappar (v1 = `../streckgubbe`, v2 = `../Streckgubbe v2`). Git: samma repo, varje version taggas (`v1`, `v2`, ...).
- v2 körs på port **8766** och har cachenamn `streckgubbe2-*` så att den inte delar sparfil eller offline-cache med v1 (port 8765).
- Skill `game-feel` (`.claude/skills/game-feel/`): kopierad för hand från gamedev-skills/awesome-gamedev-agent-skills, commit `00a9045`, granskad 2026-11-22. Bara text. Kodexemplen är Godot/Unity: översätt till canvas (skaka kameran via `g.translate`, aldrig spelarens position; hit-stop och skak-avklingning mäts i verklig tid).
- Använd frontend-design-skillen för färgpalett och HUD. Grafiken ritas med kod, inga bildfiler eller externa resurser.

## Filer
- `config.js`: alla balansvärden (`CONFIG`). Ändra balans här, inte i `spel.js`.
- `ljud.js` (v2.1): `LJUD` med `init` (vid första tangent/tryck), `play(namn)`, `setVolumes`, `setCave`, `duck`, `suspend`/`resume`. Allt syntetiseras med Web Audio, inga ljudfiler. Musik: 96 bpm, C-Am-F-G, fast melodi (AABA), dovare i grottor.
- v2.1 i `spel.js`: `settings` (sparas i localStorage `mm-installningar`, styr `FXC` och volymer via `applySettings`), paus (`state = 'paused'`, `pauseGame`/`resumeGame`, `overlayPause`, rader i `PROWS`), auto-paus vid blur/visibilitychange, guide på nivå 1 (`guideNow`, pil + text, stängs av när nivå 2 nås). Text att läsa använder `TXT` (rak fet stil); `HAND` bara för stora rubriker. Pekknappar har ritade ikoner (`iconSwordBig`, `iconHammer`, `iconMeat`).
- `spel.js` (~1020 rader, en IIFE) i sektioner, i denna ordning. Spellogiken (generering, rörelse, strid) är samma som v1; v2 ändrade nästan bara ritningen:
  - hjälpmedel: `mulberry` (seedad slump), `dist`, `clamp`, `easeOutBack`, `hash(x,y,k)` (stabil slump per ruta för utseende), `shade`, `rr` (rundad rektangel)
  - spelstate: `newPlayer`, `damage`, `reach`, `upgradeCost`, `addTrauma`/`freeze`/`floatText` (träffkänsla), `save`/`load` (localStorage-nyckel `streckgubbe-save-v1`)
  - nivågenerering: `reachable` (malm = hinder), `openFrom` (malm = öppen), `carvePath`, `buildLevel(n, attempt)`. Seed per nivå är fast. Sätter `mapDirty`.
  - rörelse, handlingar (`attack`, `useE`), effekter (`sparks`, `bolt`, `drawBolt`), `update(dt)` (spel-tid), `realUpdate(dt)` (verklig tid: skak, toning, texter), `die`
  - rendering: `resize` (canvas skalas till fönstret, `RS` = renderingsskala, all ritning i logiska 960×576 via `setTransform`), `renderMapCache` (kartan ritas en gång per nivå till `mapCv`, grottmörker till `caveCv`; sätt `mapDirty = true` när en ruta ändras), `drawDynamicTiles` (eld, portal, glitter), `drawLighting` (mörker med ljushål via `destination-out`), figurer, `drawHud` (kritlappar via `tag`), `overlayTitle`/`overlayDead`, `draw`
  - indata (mellanslag och musklick slår direkt vid tryck), huvudloop (hit-stop pausar `update` men inte `realUpdate`/`draw`)
- Stil: "krita på sommaräng". Palett i `PAL`; blixtgult (`#ffe14d`) är enda starka accenten. Stora rubriker med `HAND` (Segoe Print, ingen skrivstilsreserv), all annan text med `TXT` (Trebuchet MS/Roboto fet). Inga versaler-rubriker.
- `config.js`: `effects` (shake, hitStop, flash, damageNumbers) styr träffkänslan och tillgänglighet.
- `sw.js`: offline-cache (network-first, bara egen origin och `r.ok`). **Höj `VERSION` när någon spelfil ändras.**
- `index.html`, `manifest.webmanifest`, `icon.svg`: PWA-skal.
- `starta-spelet.bat`: lokal server på `127.0.0.1:8766` (Python, annars låst `serve@14.2.4`).
- `verktyg/moln-setup.sh`: setup-skript för Claude Code-molnmiljön (LF-radslut, se `.gitattributes`).

Rutor: `GRASS 0, STONE 1, TREE 2, CAVE 3, ORE 4, SMELT 5, EXIT 6`. Karta 30×18 rutor à 32 px. Start (2,2), smältstation (4,2), portal (27,15).

## Invarianter
- Allt som placeras (monster, föremål, portal) måste gå att nå från start (`openFrom`). Annars låser sig nivån eftersom portalen kräver att alla monster dör.
- Dela aldrig med ett avstånd som kan bli 0.
- Inga externa beroenden eller CDN-anrop utan att fråga användaren.

## Testa billigt
- **Testa aldrig på användarens spelport (8766) eller på koski.nu.** Sparning och inställningar ligger i webbläsarens localStorage per adress, så tester där kan skriva över användarens framsteg. Använd en egen testport, **8777** (`python -m http.server 8777 --bind 127.0.0.1`), som bara används för tester. Där får localStorage rensas fritt. Stoppa testservern efteråt.
- **Automatiska tester: `test.html`** (bara för utvecklaren, finns aldrig i `publicera/`). Starta testservern och öppna `http://localhost:8777/test.html`, tryck Kör alla tester (eller kör `window.__runTests()` och läs `window.__testDone` / `window.__testResults`). Sidan vägrar köra på andra portar och laddar då inte ens spelet. Den kör spelet i en iframe och kontrollerar: recept och inställningar, nivå 1-100 (nåbarhet, dammar, boss, portal tillbaka), malm per värld och `ensureOre`, smedjans kostnader, strid/sköld/pilar, hacka/lin/fiske/jakt, portaler, sparning och omladdning, gammal sparning, sparplatser (radera, hämta fil). Tar ca 3 s. Kör den efter varje ändring och lägg till en kontroll när något nytt byggs. Obs: efter en träff fryser spelet kort (hit-stop), så `step` behöver minst 0,2 s innan nästa kontroll.
Starta `python -m http.server <port> --bind 127.0.0.1` i mappen och öppna sidan i webbläsarpanelen. Använd `window.__sg` i stället för skärmdumpar:
`P`, `state` ('title'|'play'|'dead'), `level`, `mons`, `items`, `map`, `build(n)` (bygger nivå n utan att starta den).
Kontrollera nåbarhet för många nivåer med en loop över `build(n)`. Stoppa servern efteråt. Den inbyggda webbläsaren blockerar service workers; felet "unknown error when fetching the script" därifrån är väntat.

## Arbetssätt
- Kommentarer med // får aldrig hamna mitt på en rad med flera satser (resten av raden blir kommentar). Använd /* */ eller lägg kommentaren sist. Testa alltid att ett sparat spel läses in rätt (spara, ladda om, Enter, jämför alla fält i P) efter ändringar i save/continueGame.
- Kostnadseffektivt: små ändringar görs direkt. Delegera bara stora, avgränsade uppgifter, och till billigast lämpliga modell.
- Säkerhet: inga dolda filer, hooks eller skript som körs automatiskt. Granska skills och kod från GitHub innan installation. Fråga innan nya filer sparas.

## Pekskärm (Android-plattor)
- `touchMode` slås på av `(pointer: coarse)` eller första touch. Pointer-händelser med `pointerType !== 'mouse'` hanteras i indata-sektionen; musen har egen hantering och ignorerar låtsas-musklick inom 800 ms efter touch.
- Vänstra halvan: flytande joystick (`touch.jx/jy`, radie `JOY_R`, analog fart). Högra halvan: slå (med `aimNearest` när man står still). `BTN_E`: smid/ät. Titel: tryck = fortsätt, `BTN_NEW` = nytt spel. Död: tryck (spärr 700 ms).
- Stående läge visar "Vrid plattan". Manifestet: `display: fullscreen`, `orientation: landscape`.
- Testa: emulera bredd < 768 i webbläsarpanelen och skicka `PointerEvent` med `pointerType: 'touch'` till canvasen. Panelen pausar nästan bilduppdateringen när den är dold; mät rörelse över ~2 s.
- Publicering: webbhotell (one.com) med https. Mappen `publicera/` (ignoreras av git) innehåller exakt det som ska upp: `index.html`, `spel.js`, `config.js`, `sw.js`, `manifest.webmanifest`, `icon.svg`, `icon-192.png`, `icon-512.png`, `ljud.js`. Aldrig `CLAUDE.md`, `.claude/`, `.git/`, `verktyg/` eller `.bat`. Bygg om mappen efter varje ändring (`python -I verktyg/bygg.py --publicera`) och höj `VERSION` i `sw.js`.
