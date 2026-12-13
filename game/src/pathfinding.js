// Movement ranges (Dijkstra over terrain costs), path reconstruction, line of sight.
import { COLS, ROWS, terrainAt, tileAt } from './maps.js';

export const key = (x, y) => `${x},${y}`;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

function enterCost(map, unit, x, y) {
  const t = terrainAt(map, x, y);
  if (t.blocks) return Infinity;
  if (unit.cls === 'wraith') return 1; // wraiths drift over rough ground
  return t.cost;
}

// All tiles the unit can end its move on, with cost and parent for path preview.
// Friendly units may be passed through; enemies block. Occupied tiles are not stops.
export function reachableTiles(map, units, unit) {
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const parent = new Map();
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = enterCost(map, unit, nx, ny);
      if (!Number.isFinite(step)) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const total = cur.cost + step;
      if (total > unit.move) continue;
      if (total < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), total);
        parent.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, cost: total });
      }
    }
  }
  const stops = new Map();
  for (const [k, cost] of dist) {
    const [x, y] = k.split(',').map(Number);
    if (x === unit.x && y === unit.y) { stops.set(k, { x, y, cost }); continue; }
    if (unitAt(units, x, y)) continue; // cannot stop on an occupied tile
    stops.set(k, { x, y, cost });
  }
  return { stops, parent, dist };
}

export function pathTo(reach, unit, tx, ty) {
  const path = [];
  let cur = key(tx, ty);
  const start = key(unit.x, unit.y);
  if (!reach.dist.has(cur)) return null;
  while (cur !== start) {
    const [x, y] = cur.split(',').map(Number);
    path.unshift({ x, y });
    cur = reach.parent.get(cur);
    if (!cur) return null;
  }
  return path;
}

// Bresenham line; rock tiles between the endpoints block shots.
export function hasLineOfSight(map, ax, ay, bx, by) {
  let x = ax, y = ay;
  const dx = Math.abs(bx - ax), dy = Math.abs(by - ay);
  const sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
  let err = dx - dy;
  while (!(x === bx && y === by)) {
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
    if (x === bx && y === by) break;
    if (tileAt(map, x, y) === 'R') return false;
  }
  return true;
}

// Effective weapon range, including the hill bonus for ranged weapons.
export function weaponRange(map, unit, fromX = unit.x, fromY = unit.y) {
  const onHill = tileAt(map, fromX, fromY) === 'H';
  const bonus = onHill && unit.rangeMax > 1 ? 1 : 0;
  return { min: unit.rangeMin, max: unit.rangeMax + bonus };
}

export function canAttackFrom(map, attacker, fromX, fromY, target) {
  const d = manhattan(fromX, fromY, target.x, target.y);
  const r = weaponRange(map, attacker, fromX, fromY);
  if (d < r.min || d > r.max) return false;
  if (d > 1 && !hasLineOfSight(map, fromX, fromY, target.x, target.y)) return false;
  return true;
}

// Tiles an attacker could strike from its current position (for the red overlay).
export function attackTiles(map, unit) {
  const tiles = [];
  const r = weaponRange(map, unit);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = manhattan(unit.x, unit.y, x, y);
      if (d < r.min || d > r.max) continue;
      if (d > 1 && !hasLineOfSight(map, unit.x, unit.y, x, y)) continue;
      tiles.push({ x, y });
    }
  }
  return tiles;
}
