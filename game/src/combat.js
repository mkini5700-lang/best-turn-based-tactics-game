// Combat math: forecasts, hit resolution, abilities, floating numbers.
import { tileAt } from './maps.js';
import { CLASSES, effectiveAtk } from './units.js';
import { canAttackFrom, manhattan } from './pathfinding.js';
import { logLine } from './state.js';

export function addFloater(state, x, y, text, color = '#fff', big = false) {
  state.floaters.push({ x, y, text, color, big, born: performance.now(), life: 1150 });
}

export function burst(state, x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + state.rng() * 0.5;
    const speed = 0.6 + state.rng() * 1.6;
    state.particles.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.6,
      color, born: performance.now(), life: 480 + state.rng() * 320, size: 2.5 + state.rng() * 3.5,
    });
  }
}

function flankBonus(state, attacker, target) {
  if (attacker.cls !== 'skirmisher') return 0;
  const allyBeside = state.units.some((u) =>
    u.alive && u.side === attacker.side && u.id !== attacker.id &&
    manhattan(u.x, u.y, target.x, target.y) === 1);
  return allyBeside ? 3 : 0;
}

// Full forecast shown before committing to an attack.
export function forecastAttack(state, attacker, target, opts = {}) {
  const map = state.map;
  const targetTile = tileAt(map, target.x, target.y);
  const inForest = targetTile === 'F' && !opts.ignoreCover;
  const attackerOnHill = tileAt(map, attacker.x, attacker.y) === 'H' && attacker.rangeMax > 1;
  const coverDef = inForest ? 1 : 0;
  const flank = flankBonus(state, attacker, target);
  const base = opts.power != null ? opts.power : effectiveAtk(attacker) + flank;
  const dmg = Math.max(1, base - target.def - coverDef);
  let hit = 88;
  if (inForest) hit -= 20;
  if (attackerOnHill) hit += 10;
  if (opts.guaranteed) hit = 100;
  hit = Math.max(35, Math.min(100, hit));
  const crit = 10;
  let counter = null;
  if (!opts.noCounter && target.hp > dmg && canAttackFrom(map, target, target.x, target.y, attacker)) {
    const back = forecastAttack(state, target, attacker, { noCounter: true });
    counter = { dmg: Math.max(1, Math.round(back.dmg * 0.6)), hit: back.hit };
  }
  return {
    dmg, hit, crit, counter, flank,
    coverNote: inForest ? 'Forest cover: -20% hit, +1 DEF' : (attackerOnHill ? 'Hill bonus: +10% hit, +1 range' : ''),
    lethal: dmg >= target.hp,
  };
}

// Roll and apply one strike. Returns what happened for animation/log purposes.
export function resolveStrike(state, attacker, target, fc) {
  const roll = state.rng() * 100;
  if (roll >= fc.hit) {
    addFloater(state, target.x, target.y - 0.55, 'MISS', '#cfd8dc');
    logLine(state, `${attacker.name} attacks ${target.name} — miss!`);
    return { hit: false, crit: false, dmg: 0, killed: false };
  }
  const crit = state.rng() * 100 < fc.crit;
  const dmg = crit ? Math.round(fc.dmg * 1.5) : fc.dmg;
  const killed = applyDamage(state, target, dmg, crit ? '#ffd54f' : '#ff8a65', crit);
  logLine(state, `${attacker.name} hits ${target.name} for ${dmg}${crit ? ' (CRIT!)' : ''}.${killed ? ` ${target.name} falls!` : ''}`,
    killed ? 'kill' : '');
  if (attacker.cls === 'wraith' && attacker.alive) {
    const drained = Math.min(4, attacker.maxHp - attacker.hp);
    if (drained > 0) {
      attacker.hp += drained;
      addFloater(state, attacker.x, attacker.y - 0.55, `+${drained}`, '#b39ddb');
    }
  }
  return { hit: true, crit, dmg, killed };
}

export function applyDamage(state, target, dmg, color = '#ff8a65', big = false) {
  target.hp = Math.max(0, target.hp - dmg);
  target.flash = 1;
  addFloater(state, target.x, target.y - 0.55, `-${dmg}`, color, big);
  burst(state, target.x, target.y, '#e64a19', big ? 20 : 12);
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    target.fade = 1;
    if (target.side === 'enemy') state.kills += 1;
    return true;
  }
  return false;
}

export function applyHeal(state, target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  addFloater(state, target.x, target.y - 0.55, `+${healed}`, '#81c784', true);
  burst(state, target.x, target.y, '#66bb6a', 16);
  return healed;
}

// ---- Signature abilities -------------------------------------------------
// Returns the list of units an ability would affect when aimed at (tx, ty),
// or null when that aim is invalid.
export function abilityTargets(state, unit, tx, ty) {
  const ability = CLASSES[unit.cls].ability;
  if (!ability || unit.cooldown > 0) return null;
  const foes = state.units.filter((u) => u.alive && u.side !== unit.side);
  switch (ability.id) {
    case 'cleave': {
      const hit = foes.filter((u) => manhattan(unit.x, unit.y, u.x, u.y) === 1);
      return hit.length ? hit : null;
    }
    case 'piercing': {
      const dx = Math.sign(tx - unit.x), dy = Math.sign(ty - unit.y);
      if ((dx === 0 && dy === 0) || (dx !== 0 && dy !== 0)) return null;
      if (manhattan(unit.x, unit.y, tx, ty) > 4) return null;
      const hit = foes.filter((u) => {
        const stepX = (u.x - unit.x) * dx, stepY = (u.y - unit.y) * dy;
        const along = dx !== 0 ? stepX : stepY;
        const offLine = dx !== 0 ? u.y !== unit.y : u.x !== unit.x;
        return !offLine && along >= 1 && along <= 4;
      });
      return hit.length ? hit : null;
    }
    case 'fireball': {
      if (manhattan(unit.x, unit.y, tx, ty) > 3) return null;
      const hit = foes.filter((u) => Math.abs(u.x - tx) <= 1 && Math.abs(u.y - ty) <= 1);
      return hit.length ? hit : null;
    }
    case 'heal': {
      const ally = state.units.find((u) => u.alive && u.side === unit.side && u.x === tx && u.y === ty);
      if (!ally || manhattan(unit.x, unit.y, tx, ty) > 3) return null;
      if (ally.hp >= ally.maxHp) return null;
      return [ally];
    }
    case 'curse': {
      const foe = foes.find((u) => u.x === tx && u.y === ty);
      if (!foe || manhattan(unit.x, unit.y, tx, ty) > 3) return null;
      return [foe];
    }
    default:
      return null;
  }
}

// Tiles to highlight while aiming an ability at (tx, ty).
export function abilityAreaTiles(state, unit, tx, ty) {
  const ability = CLASSES[unit.cls].ability;
  if (!ability) return [];
  if (ability.id === 'fireball') {
    const tiles = [];
    for (let y = ty - 1; y <= ty + 1; y++)
      for (let x = tx - 1; x <= tx + 1; x++) tiles.push({ x, y });
    return tiles;
  }
  if (ability.id === 'piercing') {
    const dx = Math.sign(tx - unit.x), dy = Math.sign(ty - unit.y);
    if ((dx === 0 && dy === 0) || (dx !== 0 && dy !== 0)) return [];
    return [1, 2, 3, 4].map((s) => ({ x: unit.x + dx * s, y: unit.y + dy * s }));
  }
  if (ability.id === 'cleave') {
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: unit.x + dx, y: unit.y + dy }));
  }
  return [{ x: tx, y: ty }];
}
