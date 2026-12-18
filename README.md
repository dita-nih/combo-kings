[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/dita-nih/combo-kings/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/dita-nih/combo-kings/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

# COMBO KINGS — Poker-Hand Card Battler · 12-Floor Tower, 6 AI Rivals with Intents, 18 Relics, Deck Forge, Heat Levels, Wilds, Combo Chains & S-Grade Runs

Entry for the [make.fun “Make the best card game” bounty](https://make.fun/bounty/best-card-game-20261218-0000).

A roguelike card battler. You hold 8 cards and play up to 5 of them as a poker
hand; the hand's chips × multiplier is the damage you deal to the rival across
the table. Climb a 12-floor tower, read each rival's next-attack intent,
spend your winnings on relics and permanent deck forges between floors, turn
up the Heat for a bigger score, and dethrone KING NULL at the top.

## How to play

- Pick up to 5 of your 8 cards (click, tap, or keys 1–8) and press PLAY HAND
  (Enter). The preview shows the hand and its exact damage before you commit,
  flags **LETHAL** when the hit already covers the rival's remaining HP, and
  forecasts the combo chain: which hand type to beat next and the multiplier
  it would reach.
- **Rival Intent:** the battle header always forecasts the rival's next
  attack — exact label (Vexa's DOUBLE DOWN ×2 is called out by name), damage
  estimate, and a one-line counter hint — so every turn is a decision, not a
  surprise.
- All ten poker hands score: High Card, Pair, Two Pair, Three of a Kind,
  Straight, Flush, Full House, Four of a Kind, Straight Flush, Royal Flush.
  Damage = (hand chips + scoring-card chips) × hand multiplier × combo chain.
- **Combo chain:** play a hand type stronger than your previous one and the
  chain grows (+0.5× per link); play a weaker or equal hand and it resets.
  Planning a rising sequence — pair, trips, straight, flush — is the core skill.
- You get 4 hands and 3 discards per battle round; when your hands run out,
  the rival attacks. Reduce the rival to 0 HP to clear the floor; fall to
  0 HP and the run ends. Clearing a floor heals 10 HP and pays coins.
- **Special cards:** Gold cards score double chips (triple with Golden Deck)
  and add +1 Mult; Bomb cards add +60 chips; Wild cards (★) stand for any
  card and always complete your strongest hand.

## Modes

- **Tower Run** — the full 12-floor climb with bosses on floors 4, 8 and 12.
- **Quick Duel** — one rival, one battle, graded on the spot.
- **Daily Seed** — pick a day from 1 to 30; the same day always deals the
  same tower, shuffles and shop, so runs are directly comparable.
- **Heat 0–3** — a difficulty dial on the title screen. Each Heat level
  raises every rival's HP by 25% and attack by 2, and multiplies the final
  score by ×1.25 (Heat 3 = ×1.75). Clearing the tower shows HEAT n CLEARED;
  Heat 0 is the standard run.

## The six rivals (each with a readable rule to counter)

- **VEXA THE GAMBLER** — DOUBLE DOWN: every 3rd attack hits twice as hard.
  Kill her before the third swing or bank HP for it.
- **BARON BRINE** — SALTWATER: your ♥ Hearts score half chips. Build around
  the other three suits.
- **MOTHER HEX** — HEX TAX: your first discard each battle costs 5 HP.
  Make the first hand count instead.
- **CAPTAIN COGS** — PLATED: damage under 100 is halved. Small hands are
  wasted; build one big hit.
- **SISTER STATIC** — STATIC SHUFFLE: after each hand you play, 2 of your
  cards are replaced. Play what you have now, not next turn.
- **KING NULL** — NULL SUIT: the suit you scored most with last hand scores
  0 chips next. Rotate suits to keep him guessing.

## The shop: 18 relics

Between floors, spend coins on three offered relics. Relics unlock as you
climb (floors 5 and 9 open stronger stock):

Gilded Suit (Flush +2 Mult), Iron Pair (Pair +20 Chips), Lucky Seven (7s
+15 Chips), Wild Heart (permanent Wild), Deep Pockets (+1 Discard), Extra
Hand (+1 Hand), Combo Crown (chain links +0.25 more), Vampire Chip (heal 2
per hand), Bomb Vest (Bombs +100 Chips), Royal Decree (J/Q/K +5 Chips), Ace
High (scoring Ace +1 Mult), Coin Magnet (+25% coins), Stone Skin (rival
attacks −20%), Mirror Suit (Two Pair +30 Chips), Straight Shooter (Straight
+2 Mult), House Edge (+10% all damage), Phoenix Feather (revive once at 50
HP), Golden Deck (Gold triples).

## The Deck Forge: permanent deck upgrades

Below the relics, the forge sells three upgrades that reshape your deck for
the rest of the run: **Temper** a suit (◉70, every scoring card of that suit
adds +4 Chips; stacks, and the offered suit rotates by floor), **Gild a
Card** (◉90, a fifth Gold card joins the deck), and **Forge a Wild** (◉110,
a permanent Wild) or **Deep Forge** (◉80, +1 Discard every battle). Active
forges are listed in the battle, shop, map and victory screens, and they
feed straight into hand scoring — a tempered suit lifts every flush you
build around it.

## Progression

Runs are graded S/A/B/C from floors cleared, damage dealt, best hit, HP
remaining and coins banked, multiplied by your Heat level (×1.25 per level).
Eight achievements track milestones (First Flush, Chain Reaction, Boss
Slayer, Royalty, Heavy Hitter, Combo King, S-Grade Run, Relic Hoard). Win
and defeat screens break the run down in full, including the HEAT n CLEARED
banner and the forge summary on a victory.

## Presentation

Cards are oversized DOM elements with giant rank and suit glyphs, readable at
thumbnail size; played cards fly to the table, scoring cards glow gold,
damage numbers float off the rival, and spark bursts mark big hits. Sound is
synthesized live with WebAudio — card picks, hand chords that rise with hand
strength, bomb booms, win and loss stingers. Everything is deterministic:
one seeded RNG drives every shuffle, and the game runs fully offline.

## Structure

- `game/src/cards.mjs` — deck building and poker-hand evaluation (wilds included)
- `game/src/data.mjs` — the 6 rivals, 12-floor tower, 18 relics, achievements
- `game/src/engine.mjs` — run/battle/shop/grade logic and screenshot staging
- `game/src/render.mjs` — every screen as DOM (title, battle, shop, map, win, loss)
- `game/src/audio.mjs` — WebAudio sound effects
- `game/src/main.mjs` — input wiring (mouse, touch, keyboard) and boot
- `game/src/rng.mjs` — seeded mulberry32 RNG and daily-seed hashing
- `main.ts` — hand-in program: copies game/ and screenshots/, writes dossier.json
- `tests/run-tests.mjs` — headless test suite over the engine and the hand-in

Run locally with `node serve.ts`, then open the printed address.
