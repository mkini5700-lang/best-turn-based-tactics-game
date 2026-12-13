// Enemy decision-making: score every (destination, target) pair and take the best.
// Priorities: secure kills, expected damage, hunt healers/casters, use forest
// cover, keep ranged units out of melee reach, flank with skirmishers.
import { tileAt } from './maps.js';
import { reachableTiles, canAttackFrom, manhattan, pathTo } from './pathfinding.js';
import { forecastAttack, abilityTargets } from './combat.js';
import { CLASSES } from './units.js';

const TARGET_VALUE = { cleric: 14, mage: 11, archer: 8, knight: 2 };

function destinationBonus(state, unit, x, y) {
  let bonus = 0;
  const tile = tileAt(state.map, x, y);
  if (tile === 'F') bonus += 5; // forest cover
  if (tile === 'H' && unit.rangeMax > 1) bonus += 5; // hill for ranged
  if (unit.rangeMax > 1) {
    // Casters keep their distance from player melee threats.
    const nearestThreat = Math.min(...state.units
      .filter((u) => u.alive && u.side === 'player')
      .map((u) => manhattan(x, y, u.x, u.y)));
    if (nearestThreat <= 1) bonus -= 16;
    else if (nearestThreat === 2) bonus -= 5;
  }
  return bonus;
}

// Plan one enemy activation. Returns { path, target|null, useCurse }.
export function planEnemyMove(state, unit) {
  const reach = reachableTiles(state.map, state.units, unit);
  const players = state.units.filter((u) => u.alive && u.side === 'player');
  let best = null;

  for (const stop of reach.stops.values()) {
    const destBonus = destinationBonus(state, unit, stop.x, stop.y);
    for (const target of players) {
      if (!canAttackFrom(state.map, unit, stop.x, stop.y, target)) continue;
      const ghost = { ...unit, x: stop.x, y: stop.y };
      const fc = forecastAttack(state, ghost, target);
      let score = fc.dmg * (fc.hit / 100) * 3 + destBonus;
      score += TARGET_VALUE[target.cls] || 0;
      score += (1 - target.hp / target.maxHp) * 12; // finish the wounded
      if (fc.lethal && fc.hit >= 60) score += 40; // secure the kill
      if (fc.counter) score -= fc.counter.dmg * (fc.counter.hit / 100) * 1.6;
      if (unit.cls === 'skirmisher' && fc.flank) score += 8;
      score -= stop.cost * 0.4;
      if (!best || score > best.score) {
        best = { score, dest: stop, target, useCurse: false };
      }
    }
    // Hexers may curse the hardest hitter instead of attacking.
    if (unit.cls === 'hexer' && unit.cooldown === 0) {
      for (const target of players) {
        if (target.curseTurns > 0) continue;
        if (manhattan(stop.x, stop.y, target.x, target.y) > 3) continue;
        const score = 16 + (TARGET_VALUE[target.cls] || 0) + destBonus;
        if (!best || score > best.score) {
          best = { score, dest: stop, target, useCurse: true };
        }
      }
    }
  }

  if (best) {
    return { path: pathTo(reach, unit, best.dest.x, best.dest.y) || [], target: best.target, useCurse: best.useCurse };
  }

  // No attack available: advance toward the nearest player, preferring cover.
  let bestAdvance = null;
  for (const stop of reach.stops.values()) {
    const nearest = Math.min(...players.map((p) => manhattan(stop.x, stop.y, p.x, p.y)));
    const score = -nearest * 10 + destinationBonus(state, unit, stop.x, stop.y) - stop.cost * 0.3;
    if (!bestAdvance || score > bestAdvance.score) bestAdvance = { score, dest: stop };
  }
  if (!bestAdvance) return { path: [], target: null, useCurse: false };
  return {
    path: pathTo(reach, unit, bestAdvance.dest.x, bestAdvance.dest.y) || [],
    target: null,
    useCurse: false,
  };
}

export function abilityReady(unit) {
  const ability = CLASSES[unit.cls].ability;
  return Boolean(ability) && unit.cooldown === 0;
}

export { abilityTargets };
