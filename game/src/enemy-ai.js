// Enemy brain: for one activation, weigh every reachable tile against every
// target it could then hit, and pick the plan with the best expected outcome.
// Pure planning — main.js animates and resolves the chosen plan.

import { CLASSES } from './config.js';
import { reachableTiles, terrainAt, manhattan, canAttack } from './pathfinding.js';
import { attackPreview } from './combat.js';
import { aliveUnits } from './state.js';

/**
 * Score a hypothetical: stand on (x,y), optionally attack `target`.
 * Expected damage dominates; kills, cover and high ground help; standing
 * next to several heroes or far from the fight hurts.
 */
function scorePlan(state, unit, x, y, target) {
  let score = terrainAt(x, y).cover * 0.35; // forest and ruins are shelter
  const heroes = aliveUnits(state, 'player');
  const nearest = Math.min(...heroes.map((h) => manhattan(x, y, h.x, h.y)));
  score -= nearest * 1.6; // close with the enemy
  const adjacentHeroes = heroes.filter((h) => manhattan(x, y, h.x, h.y) === 1).length;
  if (CLASSES[unit.cls].ranged) score -= adjacentHeroes * 9; // shooters hate company
  else score += adjacentHeroes * 2; // melee units want contact
  if (target) {
    const ghost = { ...unit, x, y };
    const preview = attackPreview(state, ghost, target);
    const expected = (preview.hit / 100) * preview.dmg;
    score += expected * 4;
    if (preview.dmg >= target.hp) score += 26; // finish the wounded
    if (target.cls === 'cleric' || target.cls === 'mage') score += 5; // hunt the soft centre
    score += (1 - target.hp / target.maxHp) * 6;
  }
  return score;
}

/**
 * Plan one enemy activation with 2 AP.
 * Returns {path, target, ability} — path may be just the start tile,
 * target may be null (advance or guard instead), ability names a special
 * the AI chose ('nova' with novaTile, or 'guard').
 */
export function planEnemyActivation(state, unit) {
  const heroes = aliveUnits(state, 'player');
  const reach = reachableTiles(state, unit);

  // Hexers love a clustered target: nova when two or more heroes share a 3x3.
  if (unit.cls === 'hexer' && unit.cooldown === 0) {
    for (const hero of heroes) {
      if (manhattan(unit.x, unit.y, hero.x, hero.y) > 3) continue;
      const caught = heroes.filter((h) => Math.abs(h.x - hero.x) <= 1 && Math.abs(h.y - hero.y) <= 1);
      if (caught.length >= 2) {
        return { path: [{ x: unit.x, y: unit.y }], target: null, ability: 'nova', novaTile: { x: hero.x, y: hero.y } };
      }
    }
  }

  let best = null;
  for (const node of reach.values()) {
    const ghost = { ...unit, x: node.x, y: node.y };
    const targets = heroes.filter((h) => canAttack(state, ghost, h).ok);
    if (!targets.length) {
      const score = scorePlan(state, unit, node.x, node.y, null);
      if (!best || score > best.score) best = { score, path: node.path, target: null };
    }
    for (const target of targets) {
      const score = scorePlan(state, unit, node.x, node.y, target);
      if (!best || score > best.score) best = { score, path: node.path, target };
    }
  }

  // A wounded captain with nobody in reach digs in behind his shield.
  if (best && !best.target && unit.hp <= unit.maxHp * 0.4 &&
      (unit.cls === 'captain' || unit.cls === 'brute') && unit.cooldown === 0) {
    return { path: best.path, target: null, ability: 'guard' };
  }
  // Crossbows pierce when cover would otherwise spoil the shot.
  if (best && best.target && unit.cls === 'crossbow' && unit.cooldown === 0 &&
      terrainAt(best.target.x, best.target.y).cover > 0) {
    return { path: best.path, target: best.target, ability: 'pierce' };
  }
  return { path: best.path, target: best.target, ability: null };
}
