// COMBO KINGS entry point: boots the run, wires mouse, touch and keyboard
// input to the engine, and stages the deterministic ?shot= states the
// screenshots are taken from.

import { createRun, startBattle, playHand, discardCards, buyRelic, applyForge, nextFloor, scoreHand, stageShot } from './engine.mjs';
import { render } from './render.mjs';
import { sfx } from './audio.mjs';

const root = document.getElementById('app');
const shotName = new URLSearchParams(location.search).get('shot');

let state = shotName ? stageShot(shotName) : createRun({ mode: 'tower', seed: 20261218 });
let seedCounter = 1;

function preview() {
  if (state.screen !== 'battle' || !state.battle || state.selected.length === 0) return null;
  try {
    return scoreHand(state, state.selected.map((i) => state.battle.hand[i]));
  } catch {
    return null;
  }
}

function draw() {
  render(state, root, preview());
}

function toggleCard(index) {
  if (state.screen !== 'battle') return;
  const at = state.selected.indexOf(index);
  if (at >= 0) {
    state.selected.splice(at, 1);
    sfx.deselect();
  } else if (state.selected.length < 5) {
    state.selected.push(index);
    sfx.select();
  }
  draw();
}

function doPlay() {
  if (state.screen !== 'battle' || state.selected.length === 0) return;
  const hpBefore = state.hp;
  const result = playHand(state, state.selected.slice());
  if (!result) return;
  sfx.playHand(result.type);
  if (result.bombCount > 0) sfx.bomb();
  sfx.damage(result.damage >= 500);
  state.floatingDamage = result.damage;
  if (state.hp < hpBefore) sfx.hurt();
  if (state.screen === 'win') sfx.win();
  if (state.screen === 'lose') sfx.lose();
  draw();
  setTimeout(() => {
    if (state.floatingDamage === result.damage) {
      state.floatingDamage = null;
      draw();
    }
  }, 1600);
}

function doDiscard() {
  if (state.screen !== 'battle' || state.selected.length === 0) return;
  if (discardCards(state, state.selected.slice())) {
    sfx.discard();
    if (state.screen === 'lose') sfx.lose();
    draw();
  }
}

function startRun(mode) {
  seedCounter++;
  const dayEl = document.getElementById('daily-day');
  const day = dayEl ? Number(dayEl.value) : 18;
  state = createRun({ mode, seed: 20261218 + seedCounter * 7919, day, heat: state.heat ?? 0 });
  startBattle(state);
  sfx.deal();
  draw();
}

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  if (action === 'card') toggleCard(Number(el.dataset.index));
  else if (action === 'play') doPlay();
  else if (action === 'discard') doDiscard();
  else if (action === 'buy') { if (buyRelic(state, el.dataset.id)) { sfx.buy(); draw(); } }
  else if (action === 'forge') { if (applyForge(state, el.dataset.id)) { sfx.buy(); draw(); } }
  else if (action === 'heat') { state.heat = Number(el.dataset.heat); sfx.click(); draw(); }
  else if (action === 'next-floor') { sfx.deal(); nextFloor(state); draw(); }
  else if (action === 'map') { state.screenBeforeMap = state.screen; state.screen = 'map'; sfx.click(); draw(); }
  else if (action === 'back-battle') { state.screen = 'battle'; sfx.click(); draw(); }
  else if (action === 'start-tower') startRun('tower');
  else if (action === 'start-quick') startRun('quick');
  else if (action === 'start-daily') startRun('daily');
  else if (action === 'again') startRun(state.mode);
  else if (action === 'title') { state = createRun({ mode: 'tower' }); draw(); }
});

document.addEventListener('keydown', (event) => {
  if (state.screen === 'battle') {
    if (event.key >= '1' && event.key <= '8') toggleCard(Number(event.key) - 1);
    else if (event.key === 'Enter') doPlay();
    else if (event.key === 'd' || event.key === 'D') doDiscard();
    else if (event.key === 'Escape') { state.selected = []; draw(); }
  } else if (event.key === 'Enter' && state.screen === 'title') {
    startRun('tower');
  }
});

draw();
