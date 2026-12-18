// Cards and poker-hand evaluation for COMBO KINGS.
// A card is { rank, suit, special }: rank 2..14 (11 J, 12 Q, 13 K, 14 A),
// suit 0 spades, 1 hearts, 2 diamonds, 3 clubs; special is null, 'gold',
// 'bomb' or 'wild'. A wild card carries rank 0 and suit -1 and stands for
// whichever ordinary card makes the strongest hand.

import { shuffle } from './rng.mjs';

export const SUITS = [
  { glyph: '♠', name: 'Spades', red: false },
  { glyph: '♥', name: 'Hearts', red: true },
  { glyph: '♦', name: 'Diamonds', red: true },
  { glyph: '♣', name: 'Clubs', red: false },
];

export const RANK_LABEL = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

export function cardLabel(card) {
  if (card.special === 'wild') return 'WILD';
  return `${RANK_LABEL[card.rank]}${SUITS[card.suit].glyph}`;
}

export function chipValue(card) {
  if (card.special === 'wild') return 11;
  if (card.rank === 14) return 11;
  if (card.rank >= 11) return 10;
  return card.rank;
}

// Hand types weakest to strongest. chips and mult are the hand's base score;
// the scoring cards add their chip values on top before the multiplier.
export const HAND_TYPES = [
  { name: 'High Card', chips: 5, mult: 1 },
  { name: 'Pair', chips: 10, mult: 2 },
  { name: 'Two Pair', chips: 20, mult: 3 },
  { name: 'Three of a Kind', chips: 30, mult: 4 },
  { name: 'Straight', chips: 40, mult: 4 },
  { name: 'Flush', chips: 50, mult: 5 },
  { name: 'Full House', chips: 70, mult: 6 },
  { name: 'Four of a Kind', chips: 100, mult: 8 },
  { name: 'Straight Flush', chips: 140, mult: 10 },
  { name: 'Royal Flush', chips: 200, mult: 14 },
];

export function buildDeck(rng, opts = {}) {
  const golds = opts.golds ?? 4;
  const bombs = opts.bombs ?? 2;
  const wilds = opts.wilds ?? 1;
  const deck = [];
  for (let suit = 0; suit < 4; suit++) {
    for (let rank = 2; rank <= 14; rank++) deck.push({ rank, suit, special: null });
  }
  const marked = shuffle(rng, deck.map((_, i) => i));
  for (let i = 0; i < golds; i++) deck[marked[i]].special = 'gold';
  for (let i = 0; i < bombs; i++) deck[marked[golds + i]].special = 'bomb';
  for (let i = 0; i < wilds; i++) deck.push({ rank: 0, suit: -1, special: 'wild' });
  return shuffle(rng, deck);
}

// Evaluate one concrete set of ordinary cards (no wilds): returns the hand
// type index and the indexes of the cards that score.
function evaluatePlain(cards) {
  const n = cards.length;
  const counts = new Map();
  for (const c of cards) counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const flush = n === 5 && cards.every((c) => c.suit === cards[0].suit);
  let straight = false;
  let royal = false;
  if (n === 5 && groups.length === 5) {
    const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
    straight = ranks[4] - ranks[0] === 4 || (ranks[0] === 2 && ranks[3] === 5 && ranks[4] === 14);
    royal = straight && ranks[0] === 10;
  }
  const idxOfRank = (rank) => cards.map((c, i) => (c.rank === rank ? i : -1)).filter((i) => i >= 0);
  const all = cards.map((_, i) => i);
  if (royal && flush) return { type: 9, scoring: all };
  if (straight && flush) return { type: 8, scoring: all };
  if (groups[0][1] === 4) return { type: 7, scoring: idxOfRank(groups[0][0]) };
  if (groups[0][1] === 3 && groups[1] && groups[1][1] === 2) return { type: 6, scoring: all };
  if (flush) return { type: 5, scoring: all };
  if (straight) return { type: 4, scoring: all };
  if (groups[0][1] === 3) return { type: 3, scoring: idxOfRank(groups[0][0]) };
  if (groups[0][1] === 2 && groups[1] && groups[1][1] === 2) {
    return { type: 2, scoring: [...idxOfRank(groups[0][0]), ...idxOfRank(groups[1][0])] };
  }
  if (groups[0][1] === 2) return { type: 1, scoring: idxOfRank(groups[0][0]) };
  let best = 0;
  for (let i = 1; i < n; i++) if (cards[i].rank > cards[best].rank) best = i;
  return { type: 0, scoring: [best] };
}

// Evaluate up to five selected cards, letting each wild stand for the
// ordinary card that gives the strongest hand (ties break toward more
// scoring cards, then toward higher ranks, so results are stable).
export function evaluateHand(cards) {
  const wildAt = cards.map((c, i) => (c.special === 'wild' ? i : -1)).filter((i) => i >= 0);
  if (wildAt.length === 0) {
    const r = evaluatePlain(cards);
    return { type: r.type, name: HAND_TYPES[r.type].name, scoring: r.scoring, asCards: cards };
  }
  let best = null;
  const trial = cards.slice();
  const consider = () => {
    const r = evaluatePlain(trial);
    const rankSum = trial.reduce((s, c) => s + c.rank, 0);
    const key = r.type * 10000 + r.scoring.length * 100 + rankSum;
    if (!best || key > best.key) best = { key, type: r.type, scoring: r.scoring, asCards: trial.slice() };
  };
  const fill = (k) => {
    if (k === wildAt.length) { consider(); return; }
    for (let rank = 2; rank <= 14; rank++) {
      for (let suit = 0; suit < 4; suit++) {
        trial[wildAt[k]] = { rank, suit, special: 'wild' };
        fill(k + 1);
      }
    }
  };
  fill(0);
  return { type: best.type, name: HAND_TYPES[best.type].name, scoring: best.scoring, asCards: best.asCards };
}
