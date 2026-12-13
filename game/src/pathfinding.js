// Board geometry: terrain lookup, movement reach (Dijkstra over terrain costs),
// attack reach, and line of sight. Pure logic, no rendering.

import { COLS, ROWS, MAP_ROWS, TERRAIN, CLASSES } from './config.js';

export const tileKey = (x, y) => `${x},${y}`;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const terrainLetterAt = (x, y) => (inBounds(x, y) ? MAP_ROWS[y][x] : 'W');
export const terrainAt = (x, y) => TERRAIN[terrainLetterAt(x, y)];
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

/**
 * Every tile a unit can move to with one move action, honouring terrain costs
 * (forest, hills and ruins cost 2) and blocked tiles. Returns a Map of
 * "x,y" -> {x, y, cost, path:[{x,y}...]} including the unit's own tile at cost 0.
 */
export function reachableTiles(state, unit) {
  const budget = CLASSES[unit.cls].move;
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  best.set(tileKey(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (best.get(tileKey(cur.x, cur.y)).cost < cur.cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const terrain = terrainAt(nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.id !== unit.id) continue; // nobody shares a tile
      const cost = cur.cost + terrain.moveCost;
      if (cost > budget) continue;
      const key = tileKey(nx, ny);
      const known = best.get(key);
      if (!known || cost < known.cost) {
        const node = { x: nx, y: ny, cost, path: [...cur.path, { x: nx, y: ny }] };
        best.set(key, node);
        queue.push(node);
      }
    }
  }
  return best;
}

/** Effective attack range: standing on a hill extends a ranged weapon by 1. */
export function effectiveRange(unit) {
  const c = CLASSES[unit.cls];
  const hillBonus = c.ranged && terrainLetterAt(unit.x, unit.y) === 'H' ? 1 : 0;
  return c.range + hillBonus;
}

/** Ruins between shooter and target block the shot; forest only gives cover. */
export function hasLineOfSight(ax, ay, bx, by) {
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.round(ax + (bx - ax) * t);
    const y = Math.round(ay + (by - ay) * t);
    if ((x === ax && y === ay) || (x === bx && y === by)) continue;
    if (terrainLetterAt(x, y) === 'R') return false;
  }
  return true;
}

/**
 * Can `attacker` hit `defender` from where it stands?
 * Returns {ok, reason} — the reason is shown to the player verbatim.
 */
export function canAttack(state, attacker, defender) {
  if (!attacker.alive || !defender.alive) return { ok: false, reason: 'already fallen' };
  if (attacker.side === defender.side) return { ok: false, reason: 'same side' };
  const c = CLASSES[attacker.cls];
  const dist = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  if (dist > effectiveRange(attacker)) return { ok: false, reason: `out of range (${dist} > ${effectiveRange(attacker)})` };
  if (dist < c.minRange) return { ok: false, reason: `too close — ${c.label} needs range ${c.minRange}+` };
  if (c.ranged && !hasLineOfSight(attacker.x, attacker.y, defender.x, defender.y)) {
    return { ok: false, reason: 'ruins block the shot' };
  }
  return { ok: true, reason: '' };
}

/** All living enemies the unit could attack right now, without moving. */
export function attackableTargets(state, unit) {
  return state.units.filter((u) => u.alive && u.side !== unit.side && canAttack(state, unit, u).ok);
}

/** Tiles within a radius of a point (for area abilities and overlays). */
export function tilesInRadius(cx, cy, radius) {
  const out = [];
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (inBounds(x, y) && manhattan(cx, cy, x, y) <= radius) out.push({ x, y });
    }
  }
  return out;
}
