// The cast and the climb: six AI rivals with readable rules, the 12-floor
// tower they guard, and the 18 relics the between-floor shop can sell.

export const RIVALS = [
  {
    id: 'vexa', name: 'VEXA THE GAMBLER', initial: 'V', hue: 320,
    hp: 420, atk: 9, rule: 'double-down',
    ruleText: 'DOUBLE DOWN — every 3rd attack hits twice as hard.',
    taunt: 'Double or nothing, darling.',
  },
  {
    id: 'brine', name: 'BARON BRINE', initial: 'B', hue: 200,
    hp: 560, atk: 10, rule: 'saltwater',
    ruleText: 'SALTWATER — your ♥ Hearts score half chips.',
    taunt: 'The tide takes what it wants.',
  },
  {
    id: 'hex', name: 'MOTHER HEX', initial: 'H', hue: 265,
    hp: 640, atk: 11, rule: 'hex-tax',
    ruleText: 'HEX TAX — your first discard each battle costs 5 HP.',
    taunt: 'Every shortcut has a price, dear.',
  },
  {
    id: 'cogs', name: 'CAPTAIN COGS', initial: 'C', hue: 35,
    hp: 780, atk: 12, rule: 'plated',
    ruleText: 'PLATED — damage under 100 is halved. Hit big or not at all.',
    taunt: 'Small hits just polish the armor.',
  },
  {
    id: 'static', name: 'SISTER STATIC', initial: 'S', hue: 160,
    hp: 860, atk: 13, rule: 'static-shuffle',
    ruleText: 'STATIC SHUFFLE — after each hand you play, 2 of your cards are replaced.',
    taunt: 'Can you hear the signal breaking?',
  },
  {
    id: 'null', name: 'KING NULL', initial: 'N', hue: 0,
    hp: 1100, atk: 15, rule: 'null-suit',
    ruleText: 'NULL SUIT — the suit you scored most with last hand scores 0 chips.',
    taunt: 'Your best suit is already forgotten.',
  },
];

export function rivalById(id) {
  return RIVALS.find((r) => r.id === id) ?? RIVALS[0];
}

// Twelve floors; bosses hold floors 4, 8 and 12 with scaled health and bite.
export const TOWER = [
  { floor: 1, rival: 'vexa', hpScale: 1.0, atkBonus: 0, boss: false, coins: 45 },
  { floor: 2, rival: 'brine', hpScale: 1.0, atkBonus: 0, boss: false, coins: 50 },
  { floor: 3, rival: 'hex', hpScale: 1.05, atkBonus: 1, boss: false, coins: 55 },
  { floor: 4, rival: 'brine', hpScale: 1.5, atkBonus: 3, boss: true, coins: 90 },
  { floor: 5, rival: 'cogs', hpScale: 1.1, atkBonus: 1, boss: false, coins: 65 },
  { floor: 6, rival: 'static', hpScale: 1.1, atkBonus: 2, boss: false, coins: 70 },
  { floor: 7, rival: 'null', hpScale: 1.15, atkBonus: 2, boss: false, coins: 80 },
  { floor: 8, rival: 'cogs', hpScale: 1.7, atkBonus: 4, boss: true, coins: 120 },
  { floor: 9, rival: 'vexa', hpScale: 1.5, atkBonus: 3, boss: false, coins: 90 },
  { floor: 10, rival: 'hex', hpScale: 1.6, atkBonus: 4, boss: false, coins: 100 },
  { floor: 11, rival: 'static', hpScale: 1.7, atkBonus: 5, boss: false, coins: 110 },
  { floor: 12, rival: 'null', hpScale: 2.4, atkBonus: 7, boss: true, coins: 200 },
];

export const RELICS = [
  { id: 'gilded-suit', name: 'Gilded Suit', price: 90, unlockFloor: 1, text: 'Flushes gain +2 Mult.', glyph: '♠' },
  { id: 'iron-pair', name: 'Iron Pair', price: 60, unlockFloor: 1, text: 'Pairs gain +20 Chips.', glyph: '♦' },
  { id: 'lucky-seven', name: 'Lucky Seven', price: 70, unlockFloor: 1, text: 'Each scoring 7 adds +15 Chips.', glyph: '7' },
  { id: 'wild-heart', name: 'Wild Heart', price: 140, unlockFloor: 1, text: 'Add a permanent Wild card to your deck.', glyph: '★' },
  { id: 'deep-pockets', name: 'Deep Pockets', price: 65, unlockFloor: 1, text: '+1 Discard every battle.', glyph: '♣' },
  { id: 'extra-hand', name: 'Extra Hand', price: 110, unlockFloor: 1, text: '+1 Hand to play every battle.', glyph: '♥' },
  { id: 'combo-crown', name: 'Combo Crown', price: 120, unlockFloor: 5, text: 'Each combo-chain link adds +0.25 more Mult.', glyph: '♛' },
  { id: 'vampire-chip', name: 'Vampire Chip', price: 80, unlockFloor: 1, text: 'Heal 2 HP after every hand you play.', glyph: '●' },
  { id: 'bomb-vest', name: 'Bomb Vest', price: 85, unlockFloor: 1, text: 'Bomb cards add +100 Chips when they score.', glyph: '✦' },
  { id: 'royal-decree', name: 'Royal Decree', price: 75, unlockFloor: 1, text: 'Scoring J, Q and K add +5 Chips each.', glyph: '♜' },
  { id: 'ace-high', name: 'Ace High', price: 95, unlockFloor: 5, text: 'A scoring Ace adds +1 Mult.', glyph: 'A' },
  { id: 'coin-magnet', name: 'Coin Magnet', price: 70, unlockFloor: 1, text: 'Win 25% more coins from every floor.', glyph: '◉' },
  { id: 'stone-skin', name: 'Stone Skin', price: 100, unlockFloor: 5, text: 'Rival attacks deal 20% less damage.', glyph: '◆' },
  { id: 'mirror-suit', name: 'Mirror Suit', price: 85, unlockFloor: 5, text: 'Two Pair gains +30 Chips.', glyph: '♞' },
  { id: 'straight-shooter', name: 'Straight Shooter', price: 90, unlockFloor: 5, text: 'Straights gain +2 Mult.', glyph: '➤' },
  { id: 'house-edge', name: 'House Edge', price: 130, unlockFloor: 9, text: 'All hands deal 10% more damage.', glyph: '⚑' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', price: 160, unlockFloor: 9, text: 'Once per run, revive at 50 HP instead of falling.', glyph: '♨' },
  { id: 'golden-deck', name: 'Golden Deck', price: 150, unlockFloor: 9, text: 'Gold cards triple their chips instead of doubling.', glyph: '♟' },
];

export function relicById(id) {
  return RELICS.find((r) => r.id === id) ?? null;
}

// Deck Forge: permanent deck upgrades sold beside the relics. Tempering a
// suit adds chips to every scoring card of that suit for the rest of the
// run; Gild and Wild reshape the deck itself; Deep Forge adds a discard to
// every battle. Tempering stacks, the rest are one-time purchases.
export const FORGES = [
  { id: 'temper-spades', name: 'Temper ♠ Spades', price: 70, glyph: '♠', kind: 'suit', suit: 0, text: 'Every scoring ♠ Spade adds +4 Chips, all run. Stacks.' },
  { id: 'temper-hearts', name: 'Temper ♥ Hearts', price: 70, glyph: '♥', kind: 'suit', suit: 1, text: 'Every scoring ♥ Heart adds +4 Chips, all run. Stacks.' },
  { id: 'temper-diamonds', name: 'Temper ♦ Diamonds', price: 70, glyph: '♦', kind: 'suit', suit: 2, text: 'Every scoring ♦ Diamond adds +4 Chips, all run. Stacks.' },
  { id: 'temper-clubs', name: 'Temper ♣ Clubs', price: 70, glyph: '♣', kind: 'suit', suit: 3, text: 'Every scoring ♣ Club adds +4 Chips, all run. Stacks.' },
  { id: 'gild-card', name: 'Gild a Card', price: 90, glyph: '♟', kind: 'gold', text: 'One more Gold card joins your deck permanently (5 Gold total).' },
  { id: 'forge-wild', name: 'Forge a Wild', price: 110, glyph: '★', kind: 'wild', text: 'Add a permanent Wild card to your deck.' },
  { id: 'deep-forge', name: 'Deep Forge', price: 80, glyph: '♣', kind: 'discard', text: '+1 Discard every battle, all run.' },
];

export function forgeById(id) {
  return FORGES.find((f) => f.id === id) ?? null;
}

export const ACHIEVEMENTS = [
  { id: 'first-flush', name: 'First Flush', text: 'Play a Flush.' },
  { id: 'chain-three', name: 'Chain Reaction', text: 'Reach a combo chain of 3.' },
  { id: 'boss-slayer', name: 'Boss Slayer', text: 'Defeat a tower boss.' },
  { id: 'royal', name: 'Royalty', text: 'Play a Royal Flush.' },
  { id: 'big-hit', name: 'Heavy Hitter', text: 'Deal 1,000+ damage in one hand.' },
  { id: 'tower-clear', name: 'Combo King', text: 'Clear all 12 floors.' },
  { id: 's-grade', name: 'S-Grade Run', text: 'Finish a run with grade S.' },
  { id: 'relic-hoard', name: 'Relic Hoard', text: 'Own 5 relics at once.' },
];
