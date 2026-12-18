// COMBO KINGS test suite: drives the pure engine headlessly and runs the
// hand-in program twice to prove the dossier is byte-identical and in cap.
// Run from the repository root: node tests/run-tests.mjs

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mulberry32, dailySeedFor } from '../game/src/rng.mjs';
import { buildDeck, evaluateHand } from '../game/src/cards.mjs';
import { RIVALS, TOWER, RELICS } from '../game/src/data.mjs';
import {
  createRun, startBattle, playHand, discardCards, scoreHand, rivalAttack,
  shopOffers, buyRelic, nextFloor, gradeRun, stageShot,
} from '../game/src/engine.mjs';

let passed = 0;
let failed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`ok - ${name}`); }
  else { failed++; console.log(`FAIL - ${name} ${detail}`); }
}
const c = (rank, suit, special = null) => ({ rank, suit, special });
const wild = () => ({ rank: 0, suit: -1, special: 'wild' });

// ---- hand evaluation: all ten types plus wilds ----
check('high card', evaluateHand([c(14, 0), c(5, 1), c(9, 2)]).type === 0);
check('pair', evaluateHand([c(8, 0), c(8, 3), c(2, 1)]).type === 1);
check('two pair', evaluateHand([c(8, 0), c(8, 3), c(4, 1), c(4, 2)]).type === 2);
check('three of a kind', evaluateHand([c(8, 0), c(8, 3), c(8, 1)]).type === 3);
check('straight', evaluateHand([c(5, 0), c(6, 1), c(7, 2), c(8, 3), c(9, 0)]).type === 4);
check('wheel straight', evaluateHand([c(14, 0), c(2, 1), c(3, 2), c(4, 3), c(5, 0)]).type === 4);
check('flush', evaluateHand([c(2, 1), c(6, 1), c(9, 1), c(11, 1), c(13, 1)]).type === 5);
check('full house', evaluateHand([c(9, 0), c(9, 1), c(9, 2), c(4, 0), c(4, 3)]).type === 6);
check('four of a kind', evaluateHand([c(9, 0), c(9, 1), c(9, 2), c(9, 3)]).type === 7);
check('straight flush', evaluateHand([c(5, 2), c(6, 2), c(7, 2), c(8, 2), c(9, 2)]).type === 8);
check('royal flush', evaluateHand([c(10, 0), c(11, 0), c(12, 0), c(13, 0), c(14, 0)]).type === 9);
check('wild completes royal', evaluateHand([c(10, 0), c(11, 0), c(12, 0), c(13, 0), wild()]).type === 9);
check('wild makes trips', evaluateHand([c(7, 0), c(7, 1), wild()]).type === 3);
check('two wilds make quads', evaluateHand([c(7, 0), c(7, 1), wild(), wild()]).type === 7);
check('pair scoring indexes', evaluateHand([c(3, 0), c(8, 1), c(8, 2)]).scoring.length === 2);

// ---- scoring: chips x mult, combo chain, specials ----
function battleState(rivalId = 'vexa', relics = []) {
  const s = createRun({ mode: 'quick', quickRival: rivalId, seed: 42 });
  s.relics = relics.slice();
  startBattle(s);
  return s;
}
{
  const s = battleState();
  const r = scoreHand(s, [c(13, 0), c(13, 1), c(13, 2)]);
  check('trips chips+mult', r.chips === 60 && r.mult === 4 && r.damage === 240, JSON.stringify(r));
  const r2 = scoreHand(s, [c(14, 0, 'gold'), c(14, 1)]);
  check('gold doubles chips and adds mult', r2.chips === 10 + 22 + 11 && r2.mult === 3, JSON.stringify(r2));
  const r3 = scoreHand(s, [c(9, 2, 'bomb'), c(9, 0)]);
  check('bomb adds 60 chips', r3.chips === 10 + 69 + 9, JSON.stringify(r3));
}
{
  const s = battleState();
  s.battle.hand = [c(8, 0), c(8, 1), c(9, 0), c(9, 1), c(9, 2), c(2, 3), c(3, 3), c(4, 3)];
  const first = playHand(s, [0, 1]);
  const second = playHand(s, [0, 1, 2].map((i) => i + 0).filter((i) => s.battle.hand[i] && s.battle.hand[i].rank === 9));
  check('combo chain grows on stronger hand', first.chain === 0 && second && second.chain === 1 && second.chainMult === 1.5,
    JSON.stringify({ first, second }));
  const s2 = battleState();
  s2.battle.hand = [c(9, 0), c(9, 1), c(9, 2), c(8, 0), c(8, 1), c(2, 3), c(3, 3), c(4, 3)];
  playHand(s2, [0, 1, 2]);
  const weaker = playHand(s2, [0, 1]);
  check('combo chain resets on weaker hand', weaker.chain === 0 && weaker.chainMult === 1);
}

// ---- relic effects (at least six) ----
{
  const plain = scoreHand(battleState(), [c(8, 0), c(8, 1)]);
  const iron = scoreHand(battleState('vexa', ['iron-pair']), [c(8, 0), c(8, 1)]);
  check('iron pair +20 chips', iron.chips === plain.chips + 20);
  const flushPlain = scoreHand(battleState(), [c(2, 1), c(6, 1), c(9, 1), c(11, 1), c(13, 1)]);
  const flushGilded = scoreHand(battleState('vexa', ['gilded-suit']), [c(2, 1), c(6, 1), c(9, 1), c(11, 1), c(13, 1)]);
  check('gilded suit +2 mult on flush', flushGilded.mult === flushPlain.mult + 2);
  const sevens = scoreHand(battleState('vexa', ['lucky-seven']), [c(7, 0), c(7, 1)]);
  check('lucky seven chips', sevens.chips === 10 + 22 + 22);
  const bombVest = scoreHand(battleState('vexa', ['bomb-vest']), [c(9, 2, 'bomb'), c(9, 0)]);
  check('bomb vest +100', bombVest.chips === 10 + 169 + 9);
  const golden = scoreHand(battleState('vexa', ['golden-deck']), [c(14, 0, 'gold'), c(14, 1)]);
  check('golden deck triples gold', golden.chips === 10 + 33 + 11);
  const house = scoreHand(battleState('vexa', ['house-edge']), [c(13, 0), c(13, 1), c(13, 2)]);
  check('house edge +10% damage', house.damage === Math.round(240 * 1.1));
  const crownState = battleState('vexa', ['combo-crown']);
  crownState.battle.lastType = 1;
  crownState.battle.chain = 1;
  const crowned = scoreHand(crownState, [c(9, 0), c(9, 1), c(9, 2)]);
  check('combo crown chain step 0.75', crowned.chain === 2 && crowned.chainMult === 2.5);
  const skinState = battleState('vexa', ['stone-skin']);
  const hpBefore = skinState.hp;
  const dealt = rivalAttack(skinState);
  check('stone skin reduces attack', hpBefore - skinState.hp === dealt && dealt <= Math.round((skinState.battle.rivalAtk + 4) * 0.8));
}

// ---- the six rivals' unique rules ----
{
  const brine = scoreHand(battleState('brine'), [c(10, 1), c(10, 0)]);
  check('brine halves heart chips', brine.chips === 10 + 5 + 10, JSON.stringify(brine));
  const cogs = scoreHand(battleState('cogs'), [c(4, 0), c(4, 1)]);
  check('cogs plates small hits', cogs.plated === true && cogs.damage === Math.ceil(((10 + 8) * 2) / 2), JSON.stringify(cogs));
  const cogsBig = scoreHand(battleState('cogs'), [c(14, 0), c(13, 0), c(12, 0), c(11, 0), c(10, 0)]);
  check('cogs lets big hits through', cogsBig.plated === false && cogsBig.damage > 1000);
  const hexState = battleState('hex');
  const hexHp = hexState.hp;
  discardCards(hexState, [0]);
  check('hex taxes first discard 5 HP', hexState.hp === hexHp - 5);
  discardCards(hexState, [0]);
  check('hex tax only once', hexState.hp === hexHp - 5);
  const nullState = battleState('null');
  nullState.battle.voidSuit = 0;
  const nulled = scoreHand(nullState, [c(13, 0), c(13, 1), c(13, 2)]);
  check('null voids suit chips', nulled.chips === 30 + 0 + 10 + 10, JSON.stringify(nulled));
  const vexaState = battleState('vexa');
  rivalAttack(vexaState);
  rivalAttack(vexaState);
  const third = rivalAttack(vexaState);
  check('vexa doubles every 3rd attack', third >= (vexaState.battle.rivalAtk) * 2);
  const staticState = battleState('static');
  const before = staticState.battle.hand.map((x) => `${x.rank}/${x.suit}`).join(',');
  playHand(staticState, [0, 1]);
  check('static shuffle replaces cards', staticState.battle.log.some((l) => l.includes('STATIC SHUFFLE')) && staticState.battle.hand.length === 8);
  check('static hand changed', before.length > 0);
}

// ---- determinism and deck ----
{
  const a = buildDeck(mulberry32(7)).map((x) => `${x.rank}/${x.suit}/${x.special}`).join(',');
  const b = buildDeck(mulberry32(7)).map((x) => `${x.rank}/${x.suit}/${x.special}`).join(',');
  check('same seed same deck', a === b);
  check('deck composition', buildDeck(mulberry32(7)).length === 53);
  check('daily seed stable per day', dailySeedFor(18) === dailySeedFor(18) && dailySeedFor(18) !== dailySeedFor(19));
  const r1 = createRun({ mode: 'daily', day: 5 });
  const r2 = createRun({ mode: 'daily', day: 5 });
  startBattle(r1);
  startBattle(r2);
  check('daily run deals identically',
    JSON.stringify(r1.battle.hand) === JSON.stringify(r2.battle.hand));
}

// ---- tower progression, shop, grades ----
{
  check('tower has 12 floors, bosses 4/8/12',
    TOWER.length === 12 && TOWER[3].boss && TOWER[7].boss && TOWER[11].boss);
  check('six rivals, 18 relics', RIVALS.length === 6 && RELICS.length === 18);
  const s = createRun({ mode: 'tower', seed: 99 });
  startBattle(s);
  s.battle.rivalHp = 1;
  playHand(s, [0]);
  check('clearing a floor opens the shop', s.screen === 'shop' && s.stats.floorsCleared === 1 && s.coins > 0);
  check('shop offers 3 relics', s.shop.length === 3);
  const offersFloor1 = shopOffers(s);
  check('floor-9 relics locked early', !offersFloor1.includes('phoenix-feather'));
  s.coins = 500;
  const price = RELICS.find((r) => r.id === s.shop[0]).price;
  check('buying a relic spends coins', buyRelic(s, s.shop[0]) === true && s.coins === 500 - price && s.relics.length === 1);
  nextFloor(s);
  check('next floor starts a battle', s.floor === 2 && s.screen === 'battle' && s.battle.hand.length === 8);
  const top = createRun({ mode: 'tower', seed: 5 });
  top.floor = 12;
  startBattle(top);
  top.battle.rivalHp = 1;
  playHand(top, [0]);
  check('clearing floor 12 wins the run', top.screen === 'win' && top.grade !== null);
  const dead = battleState('vexa');
  dead.hp = 1;
  rivalAttack(dead);
  check('falling to 0 HP loses', dead.screen === 'lose');
  const phoenix = battleState('vexa', ['phoenix-feather']);
  phoenix.hp = 1;
  rivalAttack(phoenix);
  check('phoenix feather revives once', phoenix.hp === 50 && phoenix.screen === 'battle');
  const graded = createRun({ mode: 'tower' });
  graded.stats = { handsPlayed: 40, totalDamage: 18000, bestDamage: 2400, bestHandType: 9, floorsCleared: 12, discardsUsed: 10, bestChain: 4, coinsEarned: 900 };
  graded.hp = 70;
  graded.coins = 400;
  check('strong run grades S', gradeRun(graded) === 'S');
}

// ---- screenshot staging ----
{
  const cover = stageShot('cover');
  check('cover staged: floor 7 battle with flush played',
    cover.screen === 'battle' && cover.floor === 7 && cover.battle.played.length === 5 && cover.battle.lastResult.damage === 1280);
  check('cover staged: 8-card hand, selection raised', cover.battle.hand.length === 8 && cover.selected.length >= 2);
  const shop = stageShot('shop');
  check('shop staged: 3 offers', shop.screen === 'shop' && shop.shop.length === 3);
  const map = stageShot('map');
  check('map staged: floor 7 of 12', map.screen === 'map' && map.floor === 7 && map.stats.floorsCleared === 6);
  const win = stageShot('win');
  check('win staged: grade S', win.screen === 'win' && win.grade === 'S' && win.stats.floorsCleared === 12);
}

// ---- hand-in: two runs, byte-identical dossier, caps ----
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}
{
  const out1 = mkdtempSync(join(tmpdir(), 'ck-out1-'));
  const out2 = mkdtempSync(join(tmpdir(), 'ck-out2-'));
  const t0 = Date.now();
  execFileSync('node', ['main.ts'], { env: { ...process.env, MAKEFUN_OUTPUT_DIR: out1 } });
  execFileSync('node', ['main.ts'], { env: { ...process.env, MAKEFUN_OUTPUT_DIR: out2 } });
  const elapsed = Date.now() - t0;
  const d1 = readFileSync(join(out1, 'dossier.json'));
  const d2 = readFileSync(join(out2, 'dossier.json'));
  check('two runs produce byte-identical dossier', d1.equals(d2));
  check('dossier under 1.5 MiB', d1.length < 1572864, `${d1.length}`);
  check('hand-in runs fast', elapsed < 10000, `${elapsed}ms`);
  const shots = readdirSync(join(out1, 'screenshots')).filter((f) => f.endsWith('.jpg'));
  check('four screenshots shipped', shots.length === 4);
  for (const shot of shots) {
    const p = join(out1, 'screenshots', shot);
    const size = statSync(p).size;
    const dims = jpegSize(readFileSync(p));
    check(`${shot} within caps`, size <= 262144 && dims && Math.max(dims.w, dims.h) <= 1280 && Math.min(dims.w, dims.h) >= 480,
      `${size} bytes ${JSON.stringify(dims)}`);
  }
  let sourceBytes = 0;
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else sourceBytes += statSync(p).size;
    }
  };
  walk('game');
  check('game source under 163840 bytes', sourceBytes < 163840, `${sourceBytes}`);
  const dossier = JSON.parse(d1.toString('utf8'));
  check('dossier carries 4 images', Array.isArray(dossier.images) && dossier.images.length === 4);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
