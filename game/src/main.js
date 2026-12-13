// Bannerfall Tactics — game orchestration: selection, movement, attacks,
// abilities, enemy phase, campaign flow and the render loop.
import { COLS, ROWS, terrainAt } from './maps.js';
import { CLASSES } from './units.js';
import {
  createState, startBattle, logLine, aliveUnits, selectedUnit,
  partyHpSnapshot, checkBattleEnd, scoreLine,
} from './state.js';
import {
  reachableTiles, pathTo, unitAt, canAttackFrom, attackTiles, manhattan, key,
} from './pathfinding.js';
import {
  forecastAttack, resolveStrike, applyDamage, applyHeal, addFloater, burst,
  abilityTargets, abilityAreaTiles,
} from './combat.js';
import { planEnemyMove } from './enemy-ai.js';
import { drawBattle, drawTitle, drawEndScreen } from './render-board.js';
import { updatePanels } from './ui-panels.js';
import { attachInput } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { seedFromUrl, shotFromUrl, fastFromUrl, createRng } from './random.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const FAST = fastFromUrl();
const state = createState(seedFromUrl());
let reachCache = null; // reachable tiles for the selected unit

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, FAST ? ms / 7 : ms));

function showBanner(text, ms = 1300) {
  state.banner = text;
  state.bannerUntil = performance.now() + (FAST ? ms / 3 : ms);
}

// ---- View model for the renderer -----------------------------------------
function currentReach(unit) {
  if (!unit || unit.hasMoved || unit.acted) return null;
  if (!reachCache || reachCache.unitId !== unit.id ||
      reachCache.x !== unit.x || reachCache.y !== unit.y) {
    reachCache = { unitId: unit.id, x: unit.x, y: unit.y, reach: reachableTiles(state.map, state.units, unit) };
  }
  return reachCache.reach;
}

function computeView() {
  const view = { moveTiles: [], attackTiles: [], abilityTiles: [], path: null, hover: state.hover };
  const unit = selectedUnit(state);
  if (state.screen === 'battle' && unit && state.phase === 'player' && !unit.acted) {
    if (state.mode === 'ability') {
      if (state.hover) view.abilityTiles = abilityAreaTiles(state, unit, state.hover.x, state.hover.y)
        .filter((t) => t.x >= 0 && t.y >= 0 && t.x < COLS && t.y < ROWS);
    } else {
      const reach = currentReach(unit);
      if (reach) {
        view.moveTiles = [...reach.stops.values()]
          .filter((t) => !(t.x === unit.x && t.y === unit.y));
        if (state.hover && reach.stops.has(key(state.hover.x, state.hover.y))) {
          view.path = pathTo(reach, unit, state.hover.x, state.hover.y);
        }
      }
      view.attackTiles = attackTiles(state.map, unit);
    }
  }
  return view;
}

function computeForecastInfo() {
  const unit = selectedUnit(state);
  const hover = state.hover;
  if (unit && hover && state.phase === 'player' && !unit.acted) {
    if (state.mode === 'ability') {
      const targets = abilityTargets(state, unit, hover.x, hover.y);
      const ability = CLASSES[unit.cls].ability;
      if (targets) {
        const detail = ability.id === 'heal'
          ? `Restore ${ability.power} HP`
          : ability.id === 'curse'
            ? 'Wither: -3 ATK for 2 rounds'
            : `${ability.power} damage to each (ignores cover, no counter)`;
        return { kind: 'ability', ability, targets, detail };
      }
      return { kind: 'text', text: `${ability.name}: ${ability.text}` };
    }
    const target = unitAt(state.units, hover.x, hover.y);
    if (target && target.side === 'enemy' && canAttackFrom(state.map, unit, unit.x, unit.y, target)) {
      return { kind: 'attack', attacker: unit, target, fc: forecastAttack(state, unit, target) };
    }
  }
  if (hover && state.screen === 'battle') {
    return {
      kind: 'tile',
      terrain: terrainAt(state.map, hover.x, hover.y),
      unit: unitAt(state.units, hover.x, hover.y),
    };
  }
  return null;
}

function refreshUI() {
  updatePanels(state, computeForecastInfo(), isMuted());
}

// ---- Animation helpers ----------------------------------------------------
async function animateMove(unit, path) {
  for (const step of path) {
    const fromX = unit.px, fromY = unit.py;
    const frames = FAST ? 3 : 9;
    for (let i = 1; i <= frames; i++) {
      unit.px = fromX + (step.x - fromX) * (i / frames);
      unit.py = fromY + (step.y - fromY) * (i / frames);
      await sleep(16);
    }
    unit.x = step.x; unit.y = step.y;
    sfx.step();
  }
  unit.px = unit.x; unit.py = unit.y;
}

async function animateLunge(unit, target) {
  const dx = Math.sign(target.x - unit.x) * 20;
  const dy = Math.sign(target.y - unit.y) * 14;
  for (let i = 1; i <= 5; i++) { unit.lungeX = dx * (i / 5); unit.lungeY = dy * (i / 5); await sleep(18); }
  for (let i = 4; i >= 0; i--) { unit.lungeX = dx * (i / 5); unit.lungeY = dy * (i / 5); await sleep(18); }
  unit.lungeX = 0; unit.lungeY = 0;
}

async function animateProjectile(unit, target, color, size = 6) {
  state.projectiles.push({
    fromX: unit.x, fromY: unit.y, toX: target.x, toY: target.y,
    color, size, born: performance.now(), life: FAST ? 70 : 330,
  });
  await sleep(FAST ? 80 : 340);
  state.projectiles = state.projectiles.filter((p) => performance.now() - p.born < p.life);
}

// ---- Combat sequences ------------------------------------------------------
async function strikeSequence(attacker, target, { allowCounter = true } = {}) {
  const fc = forecastAttack(state, attacker, target);
  const dist = manhattan(attacker.x, attacker.y, target.x, target.y);
  if (dist <= 1) { sfx.swing(); await animateLunge(attacker, target); }
  else { sfx.shoot(); await animateProjectile(attacker, target, attacker.side === 'player' ? '#ffd54f' : '#b39ddb'); }
  const result = resolveStrike(state, attacker, target, fc);
  if (result.hit) sfx.hit(); else sfx.miss();
  if (result.killed) sfx.death();
  refreshUI();
  await sleep(320);

  if (allowCounter && target.alive && attacker.alive &&
      canAttackFrom(state.map, target, target.x, target.y, attacker)) {
    const counterFc = forecastAttack(state, target, attacker, { noCounter: true });
    counterFc.dmg = Math.max(1, Math.round(counterFc.dmg * 0.6));
    logLine(state, `${target.name} counterattacks!`);
    const cDist = manhattan(target.x, target.y, attacker.x, attacker.y);
    if (cDist <= 1) { sfx.swing(); await animateLunge(target, attacker); }
    else { sfx.shoot(); await animateProjectile(target, attacker, '#ef9a9a'); }
    const counter = resolveStrike(state, target, attacker, counterFc);
    if (counter.hit) sfx.hit(); else sfx.miss();
    if (counter.killed) sfx.death();
    refreshUI();
    await sleep(320);
  }
}

async function abilitySequence(unit, tx, ty) {
  const ability = CLASSES[unit.cls].ability;
  const targets = abilityTargets(state, unit, tx, ty);
  if (!targets) return false;
  unit.cooldown = ability.cooldown;
  state.mode = 'idle';
  logLine(state, `${unit.name} uses ${ability.name}!`, 'head');

  if (ability.id === 'heal') {
    sfx.heal();
    const healed = applyHeal(state, targets[0], ability.power);
    logLine(state, `${targets[0].name} recovers ${healed} HP.`, 'heal');
    await sleep(420);
  } else if (ability.id === 'curse') {
    sfx.curse();
    await animateProjectile(unit, targets[0], '#7ee787', 7);
    targets[0].curseTurns = 2;
    addFloater(state, targets[0].x, targets[0].y - 0.55, '☠ -3 ATK', '#7ee787', true);
    logLine(state, `${targets[0].name} is withered (-3 ATK, 2 rounds).`);
    await sleep(380);
  } else if (ability.id === 'fireball') {
    sfx.fireball();
    await animateProjectile(unit, { x: tx, y: ty }, '#ff8f00', 10);
    burst(state, tx, ty, '#ff8f00', 42);
    burst(state, tx, ty, '#ffd54f', 26);
    for (const target of targets) {
      const dmg = Math.max(1, ability.power - Math.floor(target.def / 2));
      const killed = applyDamage(state, target, dmg, '#ffb74d', true);
      logLine(state, `Fireball sears ${target.name} for ${dmg}.${killed ? ` ${target.name} falls!` : ''}`, killed ? 'kill' : '');
      if (killed) sfx.death();
    }
    await sleep(480);
  } else if (ability.id === 'piercing') {
    sfx.shoot();
    const farthest = targets.reduce((a, b) =>
      manhattan(unit.x, unit.y, a.x, a.y) > manhattan(unit.x, unit.y, b.x, b.y) ? a : b);
    await animateProjectile(unit, farthest, '#ffe082', 5);
    for (const target of targets) {
      const dmg = Math.max(1, ability.power - target.def);
      const killed = applyDamage(state, target, dmg, '#ffe082', true);
      logLine(state, `Piercing arrow hits ${target.name} for ${dmg}.${killed ? ` ${target.name} falls!` : ''}`, killed ? 'kill' : '');
      if (killed) sfx.death();
    }
    await sleep(420);
  } else if (ability.id === 'cleave') {
    sfx.swing();
    await animateLunge(unit, targets[0]);
    for (const target of targets) {
      const dmg = Math.max(1, ability.power - target.def);
      const killed = applyDamage(state, target, dmg, '#ffab91', true);
      logLine(state, `Cleave carves ${target.name} for ${dmg}.${killed ? ` ${target.name} falls!` : ''}`, killed ? 'kill' : '');
      if (killed) sfx.death();
    }
    await sleep(420);
  }
  refreshUI();
  return true;
}

// ---- Turn flow --------------------------------------------------------------
async function finishActivation(unit) {
  unit.acted = true;
  if (state.selectedId === unit.id) state.selectedId = null;
  state.mode = 'idle';
  state.undoSnapshot = null;
  reachCache = null;
  refreshUI();
  if (await handleBattleEnd()) return;
  if (unit.side === 'player' && aliveUnits(state, 'player').every((u) => u.acted)) {
    state.message = 'All heroes have acted — enemy phase!';
    await sleep(450);
    await runEnemyPhase();
  }
}

async function handleBattleEnd() {
  const result = checkBattleEnd(state);
  if (!result) return false;
  state.animating = true;
  if (result === 'lost') {
    sfx.defeat();
    showBanner('Defeat…', 1600);
    logLine(state, 'The party has fallen.', 'kill');
    await sleep(1400);
    state.screen = 'defeat';
  } else if (state.battleIndex >= 2) {
    sfx.victory();
    showBanner('Victory!', 1600);
    await sleep(1400);
    state.screen = 'victory';
    logLine(state, '🏆 Campaign complete — the banner stands!', 'head');
  } else {
    sfx.victory();
    showBanner('Battle Won!', 1500);
    state.totalRounds += state.round;
    const carry = partyHpSnapshot(state);
    logLine(state, 'Battle won! Heroes recover half their missing HP.', 'head');
    refreshUI();
    await sleep(1500);
    startBattle(state, state.battleIndex + 1, carry);
    showBanner(state.map.name.split('·')[1].trim(), 1400);
    sfx.turn();
  }
  state.animating = false;
  state.message = '';
  refreshUI();
  return true;
}

async function runEnemyPhase() {
  if (state.screen !== 'battle' || state.phase !== 'player') return;
  state.phase = 'enemy';
  state.selectedId = null;
  state.mode = 'idle';
  state.undoSnapshot = null;
  showBanner('Enemy Phase', 1000);
  sfx.turn();
  refreshUI();
  await sleep(700);

  for (const foe of aliveUnits(state, 'enemy')) {
    if (state.screen !== 'battle') return;
    if (!foe.alive) continue;
    if (foe.cooldown > 0) foe.cooldown -= 1;
    if (foe.curseTurns > 0) foe.curseTurns -= 1;
    const plan = planEnemyMove(state, foe);
    state.animating = true;
    if (plan.path.length) {
      await animateMove(foe, plan.path);
      reachCache = null;
      refreshUI();
    }
    if (plan.target && plan.target.alive) {
      if (plan.useCurse) {
        await abilitySequence(foe, plan.target.x, plan.target.y);
      } else if (canAttackFrom(state.map, foe, foe.x, foe.y, plan.target)) {
        await strikeSequence(foe, plan.target);
      }
    } else {
      logLine(state, `${foe.name} advances.`);
      await sleep(180);
    }
    foe.acted = true;
    refreshUI();
    if (await handleBattleEnd()) return;
    await sleep(160);
  }

  // New round.
  state.round += 1;
  state.phase = 'player';
  state.animating = false;
  for (const hero of aliveUnits(state, 'player')) {
    hero.acted = false;
    hero.hasMoved = false;
    if (hero.cooldown > 0) hero.cooldown -= 1;
    if (hero.curseTurns > 0) hero.curseTurns -= 1;
  }
  for (const foe of state.units) if (foe.side === 'enemy') foe.acted = false;
  showBanner(`Round ${state.round} — Your Phase`, 1100);
  state.message = '';
  sfx.turn();
  logLine(state, `— Round ${state.round}: your phase —`, 'head');
  refreshUI();
}

async function endPlayerTurn() {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.animating) return;
  for (const hero of aliveUnits(state, 'player')) hero.acted = true;
  logLine(state, 'You end your turn.');
  await runEnemyPhase();
}

// ---- Player actions -----------------------------------------------------------
function selectUnit(unit) {
  state.selectedId = unit ? unit.id : null;
  state.mode = 'idle';
  reachCache = null;
  if (unit) {
    sfx.select();
    state.message = unit.acted
      ? `${unit.name} has already acted this round.`
      : `${unit.name}: blue = move, red = attack range${CLASSES[unit.cls].ability && unit.cooldown === 0 ? ', ★ ability ready' : ''}.`;
  }
  refreshUI();
}

async function onTileClick(x, y) {
  if (state.screen !== 'battle' || state.phase !== 'player' || state.animating) return;
  const clicked = unitAt(state.units, x, y);
  const unit = selectedUnit(state);

  if (unit && !unit.acted && state.mode === 'ability') {
    const targets = abilityTargets(state, unit, x, y);
    if (targets) {
      state.animating = true;
      await abilitySequence(unit, x, y);
      state.animating = false;
      await finishActivation(unit);
      return;
    }
    state.message = 'That target is not valid for the ability — Esc to cancel.';
    refreshUI();
    return;
  }

  if (unit && !unit.acted && clicked && clicked.side === 'enemy' &&
      canAttackFrom(state.map, unit, unit.x, unit.y, clicked)) {
    state.animating = true;
    await strikeSequence(unit, clicked);
    state.animating = false;
    await finishActivation(unit);
    return;
  }

  if (clicked && clicked.side === 'player') {
    selectUnit(clicked);
    return;
  }

  if (unit && !unit.acted && !unit.hasMoved) {
    const reach = currentReach(unit);
    if (reach && reach.stops.has(key(x, y)) && !(x === unit.x && y === unit.y)) {
      const path = pathTo(reach, unit, x, y);
      state.undoSnapshot = { unitId: unit.id, x: unit.x, y: unit.y };
      state.animating = true;
      await animateMove(unit, path);
      unit.hasMoved = true;
      state.animating = false;
      reachCache = null;
      state.message = `${unit.name} moved. Attack, use ★ ability, Wait — or Undo Move.`;
      refreshUI();
      return;
    }
  }

  if (clicked && clicked.side === 'enemy') {
    state.message = `${clicked.name} is out of reach — move closer or pick another hero.`;
    state.hoverUnitId = clicked.id;
    refreshUI();
  }
}

function onHover(tile) {
  const changed = JSON.stringify(tile) !== JSON.stringify(state.hover);
  state.hover = tile;
  state.hoverUnitId = tile ? (unitAt(state.units, tile.x, tile.y)?.id ?? null) : null;
  if (changed) refreshUI();
}

function onCancel() {
  if (state.mode === 'ability') state.mode = 'idle';
  else state.selectedId = null;
  state.message = '';
  refreshUI();
}

function onCycleUnit() {
  if (state.screen !== 'battle' || state.phase !== 'player') return;
  const ready = aliveUnits(state, 'player').filter((u) => !u.acted);
  if (!ready.length) return;
  const idx = ready.findIndex((u) => u.id === state.selectedId);
  selectUnit(ready[(idx + 1) % ready.length]);
}

function onAbilityButton() {
  const unit = selectedUnit(state);
  if (!unit || unit.acted || state.animating || state.phase !== 'player') return;
  const ability = CLASSES[unit.cls].ability;
  if (!ability || unit.cooldown > 0) return;
  state.mode = state.mode === 'ability' ? 'idle' : 'ability';
  state.message = state.mode === 'ability'
    ? `${ability.name}: ${ability.text}`
    : '';
  sfx.select();
  refreshUI();
}

async function onWait() {
  const unit = selectedUnit(state);
  if (!unit || unit.acted || state.animating || state.phase !== 'player') return;
  logLine(state, `${unit.name} waits.`);
  await finishActivation(unit);
}

function onUndo() {
  const snap = state.undoSnapshot;
  if (!snap || state.animating) return;
  const unit = state.units.find((u) => u.id === snap.unitId);
  if (!unit || unit.acted) return;
  unit.x = snap.x; unit.y = snap.y; unit.px = snap.x; unit.py = snap.y;
  unit.hasMoved = false;
  state.undoSnapshot = null;
  reachCache = null;
  state.message = `${unit.name} steps back. Choose another move.`;
  refreshUI();
}

function startCampaign() {
  state.rng = createRng(state.seed);
  state.kills = 0;
  state.totalRounds = 0;
  state.log = [];
  startBattle(state, 0);
  showBanner('Ember Ford', 1300);
  state.message = 'Click a hero to begin. Blue tiles are movement, red is attack range.';
  sfx.turn();
  refreshUI();
}

function onConfirmOrEndTurn() {
  if (state.screen === 'title' || state.screen === 'victory' || state.screen === 'defeat') {
    startCampaign();
  } else {
    endPlayerTurn();
  }
}

// ---- Wiring -------------------------------------------------------------------
attachInput(canvas, {
  onHover,
  onTileClick,
  onCancel,
  onConfirmOrEndTurn,
  onCycleUnit,
  onAbilityButton,
  onWait,
  onToggleMute: () => { toggleMute(); refreshUI(); },
});
document.getElementById('btn-start').addEventListener('click', startCampaign);
document.getElementById('btn-restart').addEventListener('click', startCampaign);
document.getElementById('btn-end').addEventListener('click', endPlayerTurn);
document.getElementById('btn-ability').addEventListener('click', onAbilityButton);
document.getElementById('btn-wait').addEventListener('click', onWait);
document.getElementById('btn-undo').addEventListener('click', onUndo);
document.getElementById('btn-mute').addEventListener('click', () => { toggleMute(); refreshUI(); });

// Boot: title screen (or a staged screenshot state).
startBattle(state, 0);
state.screen = 'title';
state.log = [{ text: 'The banner is raised. Three battles await.', kind: 'head' }];
const shot = shotFromUrl();
if (shot) applyShot(state, shot);
refreshUI();

// Handle for scripted play-tests — same handlers a human uses.
window.__bannerfall = {
  state, onTileClick, onHover, endPlayerTurn, startCampaign, onCycleUnit,
  onAbilityButton, onWait, onUndo,
};

// Render loop.
function frame(time) {
  for (const unit of state.units) {
    if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - 0.045);
    if (!unit.alive && unit.fade > 0) unit.fade = Math.max(0, unit.fade - 0.016);
  }
  state.floaters = state.floaters.filter((f) => time - f.born < f.life);
  state.particles = state.particles.filter((p) => time - p.born < p.life);
  state.projectiles = state.projectiles.filter((p) => time - p.born < p.life);

  if (state.screen === 'title') drawTitle(ctx, state, time);
  else if (state.screen === 'victory') drawEndScreen(ctx, state, time, true, scoreLine(state));
  else if (state.screen === 'defeat') drawEndScreen(ctx, state, time, false, scoreLine(state));
  else drawBattle(ctx, state, computeView(), time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
