// The rules of COMBO KINGS: runs, battles, combo chains, the shop and grades.
// This module is pure logic with no DOM access, so the test suite can drive
// whole games headlessly. Rendering lives in render.mjs.

import { mulberry32, shuffle, dailySeedFor } from './rng.mjs';
import { buildDeck, evaluateHand, chipValue, HAND_TYPES } from './cards.mjs';
import { RIVALS, TOWER, RELICS, rivalById, relicById } from './data.mjs';

export const HAND_SIZE = 8;
export const BASE_PLAYS = 4;
export const BASE_DISCARDS = 3;
export const MAX_HP = 100;

export function createRun(opts = {}) {
  const mode = opts.mode ?? 'tower';
  const seed = mode === 'daily' ? dailySeedFor(opts.day ?? 18) : (opts.seed ?? 20261218);
  return {
    mode,
    seed,
    day: opts.day ?? 18,
    quickRival: opts.quickRival ?? 'vexa',
    rng: mulberry32(seed),
    screen: 'title',
    floor: 1,
    hp: MAX_HP,
    maxHp: MAX_HP,
    coins: 0,
    relics: [],
    phoenixUsed: false,
    battle: null,
    shop: [],
    selected: [],
    grade: null,
    score: 0,
    unlockNote: null,
    achievements: [],
    stats: {
      handsPlayed: 0, totalDamage: 0, bestDamage: 0, bestHandType: 0,
      floorsCleared: 0, discardsUsed: 0, bestChain: 0, coinsEarned: 0,
    },
  };
}

export function hasRelic(state, id) {
  return state.relics.includes(id);
}

function award(state, id) {
  if (!state.achievements.includes(id)) state.achievements.push(id);
}

export function floorSpec(state) {
  if (state.mode === 'quick') {
    return { floor: 1, rival: state.quickRival, hpScale: 1.0, atkBonus: 0, boss: false, coins: 60 };
  }
  return TOWER[Math.min(11, Math.max(0, state.floor - 1))];
}

function drawCards(state, count) {
  const b = state.battle;
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (b.deck.length === 0) {
      b.deck = shuffle(state.rng, b.spent);
      b.spent = [];
    }
    if (b.deck.length === 0) break;
    drawn.push(b.deck.pop());
  }
  return drawn;
}

export function startBattle(state) {
  const spec = floorSpec(state);
  const rival = rivalById(spec.rival);
  const rivalMaxHp = Math.round(rival.hp * spec.hpScale);
  state.battle = {
    rivalId: rival.id,
    boss: spec.boss,
    rivalHp: rivalMaxHp,
    rivalMaxHp,
    rivalAtk: rival.atk + spec.atkBonus,
    deck: buildDeck(state.rng, { wilds: 1 + (hasRelic(state, 'wild-heart') ? 1 : 0) }),
    hand: [],
    spent: [],
    played: [],
    playsLeft: BASE_PLAYS + (hasRelic(state, 'extra-hand') ? 1 : 0),
    discardsLeft: BASE_DISCARDS + (hasRelic(state, 'deep-pockets') ? 1 : 0),
    chain: 0,
    lastType: null,
    voidSuit: -1,
    turn: 1,
    rivalTurns: 0,
    hexUsed: false,
    lastResult: null,
    log: [`${rival.name} blocks the stairs. ${rival.ruleText}`],
  };
  state.battle.hand = drawCards(state, HAND_SIZE);
  state.selected = [];
  state.screen = 'battle';
  return state.battle;
}

// Score one played hand: base chips plus scoring-card chips, times the hand
// multiplier, times the combo-chain multiplier. Relics and the rival's rule
// bend the numbers before damage lands.
export function scoreHand(state, cards) {
  const b = state.battle;
  const rival = rivalById(b.rivalId);
  const ev = evaluateHand(cards);
  const base = HAND_TYPES[ev.type];
  let chips = base.chips;
  let mult = base.mult;
  let goldScored = false;
  let bombCount = 0;
  for (const i of ev.scoring) {
    const card = cards[i];
    const as = ev.asCards[i];
    let v = chipValue(as);
    if (rival.rule === 'saltwater' && as.suit === 1) v = Math.floor(v / 2);
    if (rival.rule === 'null-suit' && as.suit === b.voidSuit) v = 0;
    if (card.special === 'gold') {
      v *= hasRelic(state, 'golden-deck') ? 3 : 2;
      goldScored = true;
    }
    if (card.special === 'bomb') {
      v += 60 + (hasRelic(state, 'bomb-vest') ? 100 : 0);
      bombCount++;
    }
    if (as.rank === 7 && hasRelic(state, 'lucky-seven')) v += 15;
    if (as.rank >= 11 && as.rank <= 13 && hasRelic(state, 'royal-decree')) v += 5;
    chips += v;
  }
  if (ev.type === 1 && hasRelic(state, 'iron-pair')) chips += 20;
  if (ev.type === 2 && hasRelic(state, 'mirror-suit')) chips += 30;
  if ((ev.type === 5 || ev.type === 8 || ev.type === 9) && hasRelic(state, 'gilded-suit')) mult += 2;
  if ((ev.type === 4 || ev.type === 8) && hasRelic(state, 'straight-shooter')) mult += 2;
  if (goldScored) mult += 1;
  if (hasRelic(state, 'ace-high') && ev.scoring.some((i) => ev.asCards[i].rank === 14)) mult += 1;

  const chain = b.lastType !== null && ev.type > b.lastType ? b.chain + 1 : 0;
  const chainStep = 0.5 + (hasRelic(state, 'combo-crown') ? 0.25 : 0);
  const chainMult = 1 + chain * chainStep;
  let damage = Math.round(chips * mult * chainMult);
  if (hasRelic(state, 'house-edge')) damage = Math.round(damage * 1.1);
  let plated = false;
  if (rival.rule === 'plated' && damage < 100) {
    damage = Math.ceil(damage / 2);
    plated = true;
  }
  return {
    type: ev.type, name: ev.name, chips, mult, chain, chainMult, damage,
    scoring: ev.scoring, asCards: ev.asCards, bombCount, plated,
  };
}

function mostCommonSuit(cards) {
  const counts = [0, 0, 0, 0];
  for (const c of cards) if (c.suit >= 0) counts[c.suit]++;
  let best = -1;
  for (let s = 0; s < 4; s++) if (counts[s] > 0 && (best < 0 || counts[s] > counts[best])) best = s;
  return best;
}

export function playHand(state, indexes) {
  const b = state.battle;
  if (!b || indexes.length === 0 || indexes.length > 5) return null;
  const picked = [...new Set(indexes)].filter((i) => i >= 0 && i < b.hand.length).sort((a, z) => a - z);
  if (picked.length === 0) return null;
  const cards = picked.map((i) => b.hand[i]);
  const result = scoreHand(state, cards);

  b.rivalHp = Math.max(0, b.rivalHp - result.damage);
  b.chain = result.chain;
  b.lastType = result.type;
  b.played = cards;
  b.lastResult = result;
  b.playsLeft--;
  state.stats.handsPlayed++;
  state.stats.totalDamage += result.damage;
  state.stats.bestDamage = Math.max(state.stats.bestDamage, result.damage);
  state.stats.bestHandType = Math.max(state.stats.bestHandType, result.type);
  state.stats.bestChain = Math.max(state.stats.bestChain, result.chain);
  if (result.type >= 5) award(state, 'first-flush');
  if (result.type === 9) award(state, 'royal');
  if (result.chain >= 3) award(state, 'chain-three');
  if (result.damage >= 1000) award(state, 'big-hit');
  b.log.push(`${result.name}: ${result.chips} chips × ${result.mult} mult${result.chain > 0 ? ` × ${result.chainMult.toFixed(2)} chain` : ''} = ${result.damage} damage.`);
  if (result.plated) b.log.push('PLATED halves the small hit.');

  const rival = rivalById(b.rivalId);
  if (rival.rule === 'null-suit') {
    b.voidSuit = mostCommonSuit(result.scoring.map((i) => result.asCards[i]));
  }
  b.hand = b.hand.filter((_, i) => !picked.includes(i));
  b.spent.push(...cards);
  b.hand.push(...drawCards(state, HAND_SIZE - b.hand.length));
  if (rival.rule === 'static-shuffle' && b.hand.length > 2) {
    const swapped = [];
    for (let k = 0; k < 2; k++) {
      const at = Math.floor(state.rng() * b.hand.length);
      swapped.push(b.hand.splice(at, 1)[0]);
    }
    b.spent.push(...swapped);
    b.hand.push(...drawCards(state, swapped.length));
    b.log.push('STATIC SHUFFLE replaces 2 of your cards.');
  }
  if (hasRelic(state, 'vampire-chip')) {
    state.hp = Math.min(state.maxHp, state.hp + 2);
  }
  state.selected = [];

  if (b.rivalHp <= 0) {
    winBattle(state);
  } else if (b.playsLeft <= 0) {
    rivalAttack(state);
    if (state.screen === 'battle') {
      b.playsLeft = BASE_PLAYS + (hasRelic(state, 'extra-hand') ? 1 : 0);
      b.turn++;
      b.chain = 0;
      b.lastType = null;
    }
  }
  return result;
}

export function rivalAttack(state) {
  const b = state.battle;
  const rival = rivalById(b.rivalId);
  b.rivalTurns++;
  let dmg = b.rivalAtk + Math.floor(state.rng() * 5);
  let doubled = false;
  if (rival.rule === 'double-down' && b.rivalTurns % 3 === 0) {
    dmg *= 2;
    doubled = true;
  }
  if (hasRelic(state, 'stone-skin')) dmg = Math.round(dmg * 0.8);
  state.hp -= dmg;
  b.log.push(`${rival.name} attacks for ${dmg}${doubled ? ' (DOUBLE DOWN!)' : ''}.`);
  if (state.hp <= 0) {
    if (hasRelic(state, 'phoenix-feather') && !state.phoenixUsed) {
      state.phoenixUsed = true;
      state.hp = 50;
      b.log.push('PHOENIX FEATHER revives you at 50 HP!');
    } else {
      state.hp = 0;
      state.screen = 'lose';
      gradeRun(state);
    }
  }
  return dmg;
}

export function discardCards(state, indexes) {
  const b = state.battle;
  if (!b || b.discardsLeft <= 0 || indexes.length === 0) return false;
  const picked = [...new Set(indexes)].filter((i) => i >= 0 && i < b.hand.length);
  if (picked.length === 0) return false;
  const rival = rivalById(b.rivalId);
  if (rival.rule === 'hex-tax' && !b.hexUsed) {
    b.hexUsed = true;
    state.hp -= 5;
    b.log.push('HEX TAX: the first discard costs 5 HP.');
    if (state.hp <= 0) {
      state.hp = 0;
      state.screen = 'lose';
      gradeRun(state);
      return true;
    }
  }
  const dropped = picked.map((i) => b.hand[i]);
  b.hand = b.hand.filter((_, i) => !picked.includes(i));
  b.spent.push(...dropped);
  b.hand.push(...drawCards(state, dropped.length));
  b.discardsLeft--;
  state.stats.discardsUsed++;
  state.selected = [];
  return true;
}

function winBattle(state) {
  const spec = floorSpec(state);
  const b = state.battle;
  state.stats.floorsCleared++;
  if (b.boss) award(state, 'boss-slayer');
  const earned = Math.round(spec.coins * (hasRelic(state, 'coin-magnet') ? 1.25 : 1));
  state.coins += earned;
  state.stats.coinsEarned += earned;
  b.log.push(`Floor cleared! +${earned} coins.`);
  const fresh = RELICS.filter((r) => r.unlockFloor === state.floor + 1);
  state.unlockNote = fresh.length > 0 ? fresh.map((r) => r.name).join(', ') : null;
  if (state.mode === 'quick' || state.floor >= 12) {
    if (state.floor >= 12) award(state, 'tower-clear');
    state.screen = 'win';
    gradeRun(state);
  } else {
    state.screen = 'shop';
    state.shop = shopOffers(state);
  }
}

export function shopOffers(state) {
  const pool = RELICS.filter((r) => r.unlockFloor <= state.floor + 1 && !hasRelic(state, r.id));
  return shuffle(state.rng, pool).slice(0, 3).map((r) => r.id);
}

export function buyRelic(state, id) {
  const relic = relicById(id);
  if (!relic || hasRelic(state, id) || state.coins < relic.price) return false;
  state.coins -= relic.price;
  state.relics.push(id);
  state.shop = state.shop.filter((s) => s !== id);
  if (state.relics.length >= 5) award(state, 'relic-hoard');
  return true;
}

export function nextFloor(state) {
  state.floor++;
  state.hp = Math.min(state.maxHp, state.hp + 10);
  startBattle(state);
}

export function gradeRun(state) {
  const s = state.stats;
  state.score = Math.round(
    s.floorsCleared * 1000 + s.totalDamage / 10 + state.hp * 5 + s.bestDamage / 5 + state.coins,
  );
  state.grade = state.score >= 15000 ? 'S' : state.score >= 10500 ? 'A' : state.score >= 6000 ? 'B' : 'C';
  if (state.grade === 'S' && state.screen === 'win') award(state, 's-grade');
  return state.grade;
}

// Deterministic staged states for the four screenshots. Each one is a real
// game state the renderer draws exactly like live play.
export function stageShot(name) {
  const state = createRun({ mode: 'tower', seed: 777 });
  const c = (rank, suit, special = null) => ({ rank, suit, special });
  if (name === 'cover') {
    state.floor = 7;
    state.hp = 76;
    state.coins = 342;
    state.relics = ['gilded-suit', 'combo-crown', 'vampire-chip'];
    startBattle(state);
    const b = state.battle;
    b.rivalMaxHp = 2600;
    b.rivalHp = 1240;
    b.played = [c(14, 1), c(13, 1, 'gold'), c(12, 1), c(11, 1), c(9, 1)];
    b.lastResult = { type: 5, name: 'Flush', chips: 320, mult: 4, chain: 3, chainMult: 2.5, damage: 1280, scoring: [0, 1, 2, 3, 4], bombCount: 0, plated: false };
    b.hand = [c(13, 0), c(13, 1), c(13, 2), c(14, 0), c(7, 2, 'bomb'), c(5, 3), c(3, 1), c(0, -1, 'wild')];
    b.playsLeft = 3;
    b.discardsLeft = 2;
    b.chain = 3;
    b.turn = 2;
    state.selected = [0, 1, 2];
    state.floatingDamage = 1280;
    state.screen = 'battle';
  } else if (name === 'shop') {
    state.floor = 8;
    state.hp = 68;
    state.coins = 386;
    state.relics = ['iron-pair', 'vampire-chip', 'combo-crown', 'stone-skin'];
    state.stats.floorsCleared = 8;
    state.shop = ['phoenix-feather', 'golden-deck', 'house-edge'];
    state.unlockNote = 'Phoenix Feather, Golden Deck, House Edge';
    state.screen = 'shop';
  } else if (name === 'map') {
    state.floor = 7;
    state.hp = 76;
    state.coins = 342;
    state.relics = ['gilded-suit', 'combo-crown', 'vampire-chip'];
    state.stats.floorsCleared = 6;
    state.screen = 'map';
  } else if (name === 'win') {
    state.floor = 12;
    state.hp = 64;
    state.coins = 512;
    state.relics = ['gilded-suit', 'combo-crown', 'wild-heart', 'phoenix-feather', 'golden-deck'];
    state.stats = {
      handsPlayed: 41, totalDamage: 18420, bestDamage: 2480, bestHandType: 9,
      floorsCleared: 12, discardsUsed: 19, bestChain: 4, coinsEarned: 905,
    };
    state.achievements = ['first-flush', 'chain-three', 'boss-slayer', 'royal', 'big-hit', 'tower-clear'];
    state.unlockNote = 'Phoenix Feather';
    state.screen = 'win';
    gradeRun(state);
    state.grade = 'S';
  }
  return state;
}

export { RIVALS, TOWER, RELICS };
