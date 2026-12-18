// DOM rendering for COMBO KINGS. Cards are real DOM elements with oversized
// rank and suit glyphs so every screenshot stays sharp and readable at
// thumbnail size. Each screen is a pure function of the run state.

import { SUITS, RANK_LABEL, HAND_TYPES } from './cards.mjs';
import { RIVALS, TOWER, RELICS, rivalById, relicById, forgeById, ACHIEVEMENTS } from './data.mjs';
import { hasRelic, rivalIntent, handForecast, forgeSummary } from './engine.mjs';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (n) => Math.round(n).toLocaleString('en-US');

export function cardHtml(card, opts = {}) {
  const cls = ['card'];
  if (card.special) cls.push(`sp-${card.special}`);
  if (opts.selected) cls.push('sel');
  if (opts.played) cls.push('played-card');
  if (opts.scoring) cls.push('scoring');
  const style = opts.delay ? ` style="animation-delay:${opts.delay}ms"` : '';
  const action = opts.index !== undefined ? ` data-action="card" data-index="${opts.index}"` : '';
  if (card.special === 'wild') {
    return `<div class="${cls.join(' ')} wild-card"${action}${style}>
      <div class="corner tl">★<span>WILD</span></div>
      <div class="pip wild-pip">★</div>
      <div class="corner br">★</div></div>`;
  }
  const suit = SUITS[card.suit];
  const rank = RANK_LABEL[card.rank];
  const tag = card.special === 'gold' ? '<div class="card-tag gold-tag">GOLD ×2</div>'
    : card.special === 'bomb' ? '<div class="card-tag bomb-tag">BOMB +60</div>' : '';
  return `<div class="${cls.join(' ')} ${suit.red ? 'red' : 'black'}"${action}${style}>
    <div class="corner tl">${rank}<span>${suit.glyph}</span></div>
    <div class="pip">${suit.glyph}</div>
    ${tag}
    <div class="corner br">${rank}<span>${suit.glyph}</span></div></div>`;
}

function cardBackHtml() {
  return '<div class="card back"><div class="back-mark">♛</div></div>';
}

function portraitHtml(rival, boss) {
  return `<div class="portrait${boss ? ' boss' : ''}" style="--hue:${rival.hue}">
    <div class="portrait-face">${rival.initial}</div>
    ${boss ? '<div class="boss-crown">BOSS</div>' : ''}
  </div>`;
}

function hpBarHtml(current, max, cls) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <div class="hptext">${num(current)} / ${num(max)} HP</div></div>`;
}

function relicChipsHtml(state) {
  if (state.relics.length === 0) return '<span class="relic-none">No relics yet — clear a floor to shop.</span>';
  return state.relics.map((id) => {
    const r = relicById(id);
    return `<span class="relic-chip" title="${esc(r.name)}: ${esc(r.text)}">${r.glyph} ${esc(r.name)}</span>`;
  }).join('');
}

function sparksHtml() {
  const spots = [
    [8, 18], [22, 6], [38, 14], [55, 4], [70, 12], [86, 8], [94, 24], [14, 78],
    [30, 88], [48, 80], [63, 90], [79, 82], [90, 70], [4, 55],
  ];
  return spots.map(([x, y], i) =>
    `<span class="spark" style="left:${x}%;top:${y}%;animation-delay:${i * 70}ms"></span>`).join('');
}

function bannerHtml(state) {
  const r = state.battle?.lastResult;
  if (!r) return '<div class="banner idle">Pick up to 5 cards — build a poker hand, break the rival.</div>';
  const chain = r.chain > 0 ? ` · CHAIN ×${r.chainMult.toFixed(2).replace(/0$/, '')}` : '';
  return `<div class="banner hit">${esc(r.name.toUpperCase())} ×${r.mult}${chain} — ${num(r.damage)} DAMAGE!</div>`;
}

// Rival Intent bar: the rival's next attack, forecast in the header —
// Double Down swings are named, and every intent carries its counter hint.
function intentHtml(state) {
  const intent = rivalIntent(state);
  return `<div class="intent-bar${intent.doubled ? ' danger' : ''}">
    <span class="intent-label">NEXT ATTACK: ${esc(intent.label)} — ~${num(intent.damage)} DMG</span>
    <span class="intent-hint">${esc(intent.hint)}</span></div>`;
}

function heatBadgeHtml(state) {
  if (!state.heat) return '';
  return `<span class="heat-badge">HEAT ${state.heat}</span>`;
}

function forgeChipsHtml(state) {
  const summary = forgeSummary(state);
  if (!summary) return '';
  return `<span class="forge-chip">⚒ FORGE: ${esc(summary)}</span>`;
}

function battleHtml(state, preview) {
  const b = state.battle;
  const rival = rivalById(b.rivalId);
  const spec = state.mode === 'quick' ? null : TOWER[state.floor - 1];
  const played = b.played.length > 0
    ? b.played.map((card, i) => cardHtml(card, {
      played: true, delay: i * 90,
      scoring: b.lastResult ? b.lastResult.scoring.includes(i) : false,
    })).join('')
    : '<div class="played-empty">Your played hand lands here</div>';
  const float = state.floatingDamage
    ? `<div class="float-dmg">-${num(state.floatingDamage)}</div>` : '';
  const hand = b.hand.map((card, i) => cardHtml(card, {
    index: i, selected: state.selected.includes(i), delay: i * 40,
  })).join('');
  const forecast = handForecast(state, preview);
  const previewText = preview
    ? `${preview.name} — ${preview.chips} × ${preview.mult}${preview.chain > 0 ? ` × ${preview.chainMult.toFixed(2)} chain` : ''} = <b>${num(preview.damage)} dmg</b>${forecast?.lethal ? ' <span class="lethal-tag">LETHAL</span>' : ''}<span class="forecast-line">${esc(forecast?.targetText ?? '')}</span>`
    : 'Select cards to preview the hand';
  const chainStep = 0.5 + (hasRelic(state, 'combo-crown') ? 0.25 : 0);
  const chainPct = Math.min(100, b.chain * 20);
  return `<section class="screen battle">
    <header class="rival-panel">
      ${portraitHtml(rival, b.boss)}
      <div class="rival-info">
        <div class="rival-name">${esc(rival.name)}${spec ? ` <span class="floor-tag">FLOOR ${state.floor}/12</span>` : ' <span class="floor-tag">QUICK DUEL</span>'} ${heatBadgeHtml(state)}</div>
        ${hpBarHtml(b.rivalHp, b.rivalMaxHp, 'rival-hp')}
        <div class="rival-rule">${esc(rival.ruleText)}</div>
        ${intentHtml(state)}
      </div>
      <div class="rival-hand">${cardBackHtml()}${cardBackHtml()}${cardBackHtml()}${cardBackHtml()}${cardBackHtml()}
        <div class="rival-hand-label">RIVAL HAND · ATK ${b.rivalAtk}</div></div>
      ${float}
    </header>
    <div class="table-center">
      ${bannerHtml(state)}
      <div class="played-row">${played}${b.played.length > 0 ? sparksHtml() : ''}</div>
      <div class="combo-meter"><span>COMBO CHAIN ×${(1 + b.chain * chainStep).toFixed(2).replace(/0$/, '')}</span>
        <div class="combo-track"><div class="combo-fill" style="width:${chainPct}%"></div></div>
        <span>Beat your last hand type to grow it</span></div>
    </div>
    <div class="player-zone">
      <div class="hud">
        <div class="hud-box hp">${hpBarHtml(state.hp, state.maxHp, 'player-hp')}</div>
        <div class="hud-box">◉ <b>${num(state.coins)}</b> coins</div>
        <div class="hud-box">Hands <b>${b.playsLeft}</b></div>
        <div class="hud-box">Discards <b>${b.discardsLeft}</b></div>
        <div class="hud-box">Turn <b>${b.turn}</b></div>
        ${state.heat ? `<div class="hud-box heat-box">HEAT <b>${state.heat}</b></div>` : ''}
        <button class="mini-btn" data-action="map">TOWER MAP</button>
      </div>
      <div class="hand-row">${hand}</div>
      <div class="action-row">
        <div class="preview">${previewText}</div>
        <button class="big-btn play" data-action="play" ${state.selected.length === 0 ? 'disabled' : ''}>PLAY HAND</button>
        <button class="big-btn discard" data-action="discard" ${state.selected.length === 0 || b.discardsLeft <= 0 ? 'disabled' : ''}>DISCARD</button>
      </div>
      <div class="relic-row">${relicChipsHtml(state)}${forgeChipsHtml(state)}</div>
      <div class="log-line">${esc(b.log[b.log.length - 1] ?? '')}</div>
    </div>
    <footer class="mode-strip">
      <span class="strip-title">COMBO KINGS</span>
      <span class="${state.mode !== 'quick' && state.mode !== 'daily' ? 'on' : ''}">TOWER RUN</span>
      <span class="${state.mode === 'quick' ? 'on' : ''}">QUICK DUEL</span>
      <span class="${state.mode === 'daily' ? 'on' : ''}">DAILY SEED</span>
      <span class="strip-keys">Keys 1–8 pick · Enter play · D discard</span>
    </footer>
  </section>`;
}

function shopHtml(state) {
  const offers = state.shop.map((id) => {
    const r = relicById(id);
    const afford = state.coins >= r.price;
    return `<div class="relic-card${afford ? '' : ' poor'}">
      <div class="relic-glyph">${r.glyph}</div>
      <div class="relic-name">${esc(r.name)}</div>
      <div class="relic-text">${esc(r.text)}</div>
      <button class="big-btn buy" data-action="buy" data-id="${r.id}" ${afford ? '' : 'disabled'}>BUY ◉ ${r.price}</button>
    </div>`;
  }).join('');
  const forgeOffersHtml = (state.forgeShop ?? []).map((id) => {
    const f = forgeById(id);
    const afford = state.coins >= f.price;
    return `<div class="forge-card${afford ? '' : ' poor'}">
      <div class="forge-glyph">${f.glyph}</div>
      <div class="forge-body"><div class="forge-name">${esc(f.name)}</div>
      <div class="forge-text">${esc(f.text)}</div></div>
      <button class="big-btn buy forge-buy" data-action="forge" data-id="${f.id}" ${afford ? '' : 'disabled'}>FORGE ◉ ${f.price}</button>
    </div>`;
  }).join('');
  const wilds = 1 + (hasRelic(state, 'wild-heart') ? 1 : 0) + state.forge.wildsExtra;
  const golds = 4 + state.forge.goldsExtra;
  const forgeActive = forgeSummary(state);
  return `<section class="screen shop">
    <header class="screen-head">
      <h2>RELIC SHOP</h2>
      <div class="head-sub">Floor ${state.floor} cleared · ◉ <b>${num(state.coins)}</b> coins · HP ${state.hp}/${state.maxHp}${state.heat ? ` · <span class="heat-badge">HEAT ${state.heat}</span>` : ''}</div>
    </header>
    ${state.unlockNote ? `<div class="unlock-note">NEW RELICS UNLOCKED: ${esc(state.unlockNote)}</div>` : ''}
    <div class="shop-row">${offers || '<div class="played-empty">Sold out — climb on.</div>'}</div>
    <div class="forge-section">
      <div class="forge-title">⚒ DECK FORGE — permanent deck upgrades${forgeActive ? ` <span class="forge-active">ACTIVE: ${esc(forgeActive)}</span>` : ''}</div>
      <div class="forge-row">${forgeOffersHtml || '<div class="played-empty">Forge sold out — climb on.</div>'}</div>
    </div>
    <div class="shop-mid">
      <div class="ladder-title">HAND LADDER — chips × mult before your cards add theirs</div>
      <div class="ladder">${HAND_TYPES.slice(1).map((h) =>
        `<span class="ladder-chip">${esc(h.name)} <b>${h.chips}×${h.mult}</b></span>`).join('')}</div>
      <div class="ladder-note">Relics and forges stack for the whole run. Stronger relic stock unlocks on floors 5 and 9 — 18 relics in all.</div>
    </div>
    <div class="shop-bottom">
      <div class="deck-summary">
        <h3>YOUR DECK</h3>
        <div class="deck-line"><span>${52 + wilds} cards</span><span>★ ${wilds} Wild</span><span class="gold-t">${golds} Gold ×2</span><span class="bomb-t">2 Bomb +60</span></div>
        <div class="relic-row">${relicChipsHtml(state)}${forgeChipsHtml(state)}</div>
      </div>
      <button class="big-btn play climb" data-action="next-floor">CLIMB TO FLOOR ${state.floor + 1} ➤</button>
    </div>
  </section>`;
}

function mapHtml(state) {
  const nodes = TOWER.slice().reverse().map((spec) => {
    const rival = rivalById(spec.rival);
    const done = spec.floor < state.floor || (state.screen === 'win');
    const current = spec.floor === state.floor && state.screen !== 'win';
    const cls = done ? 'done' : current ? 'current' : 'locked';
    const mark = done ? '✓' : current ? '➤' : '✕';
    return `<div class="tower-node ${cls}${spec.boss ? ' boss-node' : ''}">
      <span class="node-floor">${spec.floor}</span>
      <span class="node-name">${esc(rival.name)}${spec.boss ? ' · BOSS' : ''}</span>
      <span class="node-mark">${mark}</span></div>`;
  }).join('');
  const next = TOWER[Math.min(11, state.floor - 1)];
  const nextRival = rivalById(next.rival);
  return `<section class="screen map">
    <header class="screen-head"><h2>THE COMBO TOWER</h2>
      <div class="head-sub">12 floors · bosses on 4, 8 and 12 · you are on floor ${state.floor}</div></header>
    <div class="map-cols">
      <div class="tower">${nodes}</div>
      <div class="map-side">
        <h3>${state.screen === 'win' ? 'TOWER CLEARED' : 'NEXT RIVAL'}</h3>
        ${portraitHtml(nextRival, next.boss)}
        <div class="side-name">${esc(nextRival.name)}</div>
        <div class="rival-rule">${esc(nextRival.ruleText)}</div>
        <div class="side-stats">
          <div>HP <b>${state.hp}/${state.maxHp}</b></div>
          <div>Coins <b>◉ ${num(state.coins)}</b></div>
          <div>Floors cleared <b>${state.stats.floorsCleared}/12</b></div>
          ${state.heat ? `<div>Heat <b>${state.heat} (score ×${(1 + 0.25 * state.heat).toFixed(2).replace(/0$/, '')})</b></div>` : ''}
        </div>
        <div class="relic-row">${relicChipsHtml(state)}${forgeChipsHtml(state)}</div>
        <div class="counter-guide">
          <h4>COUNTER GUIDE</h4>
          ${RIVALS.map((r) => `<div><b>${esc(r.name)}</b> — ${esc(r.ruleText.split(' — ')[1] ?? r.ruleText)}</div>`).join('')}
        </div>
        ${state.battle ? '<button class="big-btn play" data-action="back-battle">BACK TO BATTLE</button>' : ''}
      </div>
    </div>
  </section>`;
}

function endHtml(state, won) {
  const s = state.stats;
  const best = HAND_TYPES[s.bestHandType].name;
  const achievements = state.achievements.map((id) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    return a ? `<span class="ach-chip">★ ${esc(a.name)}</span>` : '';
  }).join('');
  const forgeActive = forgeSummary(state);
  return `<section class="screen end ${won ? 'win' : 'lose'}">
    ${won ? sparksHtml() : ''}
    <div class="end-banner">${won ? 'VICTORY!' : 'DEFEAT'}</div>
    ${won && state.heat ? `<div class="heat-cleared">HEAT ${state.heat} CLEARED — score ×${(1 + 0.25 * state.heat).toFixed(2).replace(/0$/, '')}</div>` : ''}
    <div class="grade-box"><div class="grade-label">RUN GRADE</div><div class="grade-letter">${state.grade ?? 'C'}</div></div>
    <div class="score-rows">
      <div><span>Floors cleared</span><b>${s.floorsCleared} / 12</b></div>
      <div><span>Best hand</span><b>${esc(best)}</b></div>
      <div><span>Biggest hit</span><b>${num(s.bestDamage)} damage</b></div>
      <div><span>Total damage</span><b>${num(s.totalDamage)}</b></div>
      <div><span>Best combo chain</span><b>×${s.bestChain}</b></div>
      <div><span>HP remaining</span><b>${state.hp} / ${state.maxHp}</b></div>
      ${forgeActive ? `<div><span>Deck Forge</span><b>${esc(forgeActive)}</b></div>` : ''}
      <div><span>Final score</span><b>${num(state.score)}</b></div>
    </div>
    ${state.unlockNote ? `<div class="unlock-note">UNLOCKED: ${esc(state.unlockNote)}</div>` : ''}
    <div class="ach-row">${achievements}</div>
    <div class="end-actions">
      <button class="big-btn play" data-action="again">PLAY AGAIN</button>
      <button class="big-btn discard" data-action="title">TITLE</button>
    </div>
  </section>`;
}

function titleHtml(state) {
  const rivals = RIVALS.map((r) => `<div class="title-rival">${portraitHtml(r, r.id === 'null')}
    <div>${esc(r.name)}</div></div>`).join('');
  const heatPicker = [0, 1, 2, 3].map((h) =>
    `<button class="heat-btn${state.heat === h ? ' on' : ''}" data-action="heat" data-heat="${h}">HEAT ${h}${h > 0 ? ` · score ×${(1 + 0.25 * h).toFixed(2).replace(/0$/, '')}` : ''}</button>`).join('');
  return `<section class="screen title">
    <div class="title-logo">COMBO<span>KINGS</span></div>
    <div class="title-sub">Poker-hand card battler · 12-floor tower · 6 AI rivals with intents · 18 relics · Deck Forge · Heat levels</div>
    <div class="title-cards">
      ${cardHtml({ rank: 14, suit: 0, special: null }, {})}
      ${cardHtml({ rank: 13, suit: 0, special: 'gold' }, {})}
      ${cardHtml({ rank: 12, suit: 0, special: null }, {})}
      ${cardHtml({ rank: 11, suit: 0, special: null }, {})}
      ${cardHtml({ rank: 10, suit: 0, special: null }, {})}
    </div>
    <div class="title-how">Hold 8 cards. Play up to 5 as a poker hand — chips × mult is your damage.
      Beat your last hand type to grow the combo chain. Watch each rival's next-attack intent, forge your deck between floors, and dethrone KING NULL on floor 12.</div>
    <div class="title-heat"><span class="heat-label">HEAT — rival HP +25% &amp; ATK +2 per level, score ×1.25 per level</span><div class="heat-row">${heatPicker}</div></div>
    <div class="title-modes">
      <button class="big-btn play" data-action="start-tower">TOWER RUN</button>
      <button class="big-btn" data-action="start-quick">QUICK DUEL</button>
      <span class="daily-pick"><button class="big-btn" data-action="start-daily">DAILY SEED</button>
      <label>Day <select id="daily-day">${Array.from({ length: 30 }, (_, i) =>
        `<option value="${i + 1}"${i + 1 === state.day ? ' selected' : ''}>${i + 1}</option>`).join('')}</select></label></span>
    </div>
    <div class="title-rivals">${rivals}</div>
    <div class="title-keys">Mouse, touch or keys 1–8 · Enter plays · D discards · Gold ×2 · Bomb +60 · ★ Wild is anything</div>
  </section>`;
}

export function render(state, root, preview) {
  let html = '';
  if (state.screen === 'battle') html = battleHtml(state, preview);
  else if (state.screen === 'shop') html = shopHtml(state);
  else if (state.screen === 'map') html = mapHtml(state);
  else if (state.screen === 'win') html = endHtml(state, true);
  else if (state.screen === 'lose') html = endHtml(state, false);
  else html = titleHtml(state);
  root.innerHTML = html;
}
