// Combat maths: the hit-chance breakdown the player previews before committing,
// damage resolution, and why a shot missed. Pure logic over game state.

import { CLASSES } from './config.js';
import { terrainAt, terrainLetterAt, unitAt } from './pathfinding.js';
import { addFloater, addLog, burst, killUnit, checkEnd } from './state.js';

/** A target is flanked when another attacker-side unit stands beside it. */
export function isFlanked(state, attacker, defender) {
  return state.units.some((u) =>
    u.alive && u.id !== attacker.id && u.side === attacker.side &&
    Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1);
}

/**
 * The full preview for one attack: hit %, damage band, crit chance and every
 * modifier that produced them, so the HUD can explain the number.
 * opts: {pierce} ignores cover, {venom} adds poison on a hit, {bonusDmg}.
 */
export function attackPreview(state, attacker, defender, opts = {}) {
  const c = CLASSES[attacker.cls];
  const reasons = [];
  let hit = c.ranged ? 82 : 90;
  reasons.push({ label: c.ranged ? 'ranged shot' : 'melee strike', delta: 0, base: hit });

  const cover = opts.pierce ? 0 : terrainAt(defender.x, defender.y).cover;
  if (cover > 0) {
    hit -= cover;
    reasons.push({ label: `${terrainAt(defender.x, defender.y).name.toLowerCase()} cover`, delta: -cover });
  } else if (opts.pierce && terrainAt(defender.x, defender.y).cover > 0) {
    reasons.push({ label: 'piercing — cover ignored', delta: 0 });
  }

  const atkHill = terrainLetterAt(attacker.x, attacker.y) === 'H';
  const defHill = terrainLetterAt(defender.x, defender.y) === 'H';
  if (atkHill && !defHill) { hit += 10; reasons.push({ label: 'high ground', delta: 10 }); }
  if (defHill && !atkHill) { hit -= 10; reasons.push({ label: 'target on high ground', delta: -10 }); }

  const flanked = isFlanked(state, attacker, defender);
  if (flanked) { hit += 15; reasons.push({ label: 'flanked by an ally', delta: 15 }); }

  hit = Math.max(5, Math.min(98, hit));
  let dmg = c.dmg + (opts.bonusDmg || 0) + (flanked ? 2 : 0);
  if (defender.guard) dmg = Math.max(1, dmg - 4);
  const critChance = flanked ? 25 : 10;
  return { hit, dmg, dmgMin: Math.max(1, dmg - 1), dmgMax: dmg + 1, critChance, flanked, reasons };
}

/** The single biggest reason a miss happened, in plain words. */
function missReason(preview, defender) {
  const worst = preview.reasons.filter((r) => r.delta < 0).sort((a, b) => a.delta - b.delta)[0];
  if (worst) return worst.label;
  return CLASSES[defender.cls].speed >= 8 ? 'too quick — dodged' : 'the blow glanced off';
}

/**
 * Resolve one attack. Spends nothing itself — the caller spends the AP.
 * Returns {hit, crit, dmg, killed, missWhy} and writes log/floater feedback.
 */
export function resolveAttack(state, attacker, defender, opts = {}) {
  const preview = attackPreview(state, attacker, defender, opts);
  attacker.lunge = 0.28;
  attacker.face = defender.x >= attacker.x ? 1 : -1;
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > preview.hit) {
    const why = missReason(preview, defender);
    addFloater(state, defender.x, defender.y, `MISS — ${why}`, '#cfd8e3');
    addLog(state, `${attacker.name} misses ${defender.name} (${preview.hit}% — ${why}).`, '#cfd8e3');
    burst(state, defender.x, defender.y, '#cfd8e3', 5);
    return { hit: false, crit: false, dmg: 0, killed: false, missWhy: why, preview };
  }
  const crit = state.rng() * 100 < preview.critChance;
  let dmg = preview.dmg + Math.floor(state.rng() * 3) - 1;
  if (crit) dmg += 4;
  dmg = Math.max(1, dmg);
  defender.hp -= dmg;
  defender.flash = 0.35;
  state.shake = Math.max(state.shake, crit ? 0.35 : 0.18);
  addFloater(state, defender.x, defender.y, crit ? `CRIT -${dmg}` : `-${dmg}`, crit ? '#ffd166' : '#ffffff');
  burst(state, defender.x, defender.y, crit ? '#ffd166' : '#e5484d', crit ? 20 : 12);
  let note = '';
  if (opts.venom && defender.hp > 0) {
    defender.poison = Math.max(defender.poison, 2);
    note = ' Venom takes hold.';
    addFloater(state, defender.x, defender.y - 0.4, 'POISONED', '#9be15d');
  }
  addLog(state, `${attacker.name} hits ${defender.name} for ${dmg}${crit ? ' (critical!)' : ''}.${note}`,
    attacker.side === 'player' ? '#bcd9ff' : '#ffc9c9');
  const killed = defender.hp <= 0;
  if (killed) killUnit(state, defender);
  checkEnd(state);
  return { hit: true, crit, dmg, killed, missWhy: '', preview };
}

/** Ember Nova: fixed damage to every enemy in a 3x3 block around a tile. */
export function resolveNova(state, caster, cx, cy) {
  const victims = [];
  for (let y = cy - 1; y <= cy + 1; y++) {
    for (let x = cx - 1; x <= cx + 1; x++) {
      burst(state, x, y, '#ff9f43', 8);
      const u = unitAt(state, x, y);
      if (u && u.side !== caster.side) victims.push(u);
    }
  }
  state.shake = Math.max(state.shake, 0.4);
  if (!victims.length) {
    addLog(state, `${caster.name}'s Ember Nova scorches empty ground.`, '#ffb37a');
    return victims;
  }
  for (const v of victims) {
    v.hp -= 6;
    v.flash = 0.35;
    addFloater(state, v.x, v.y, 'NOVA -6', '#ffb37a');
    if (v.hp <= 0) killUnit(state, v);
  }
  addLog(state, `${caster.name}'s Ember Nova burns ${victims.map((v) => v.name).join(', ')} for 6.`, '#ffb37a');
  checkEnd(state);
  return victims;
}

export function resolveMend(state, cleric, ally) {
  const healed = Math.min(11, ally.maxHp - ally.hp);
  ally.hp += healed;
  addFloater(state, ally.x, ally.y, `+${healed} HP`, '#7be495');
  burst(state, ally.x, ally.y, '#7be495', 14);
  addLog(state, `${cleric.name} mends ${ally.name} for ${healed} HP.`, '#7be495');
  return healed;
}

export function resolveShieldWall(state, unit) {
  unit.guard = true;
  const sheltered = [unit.name];
  for (const u of state.units) {
    if (u.alive && u.side === unit.side && u.id !== unit.id &&
        Math.abs(u.x - unit.x) + Math.abs(u.y - unit.y) === 1) {
      u.guard = true;
      sheltered.push(u.name);
    }
  }
  addFloater(state, unit.x, unit.y, 'SHIELD WALL', '#bcd9ff');
  burst(state, unit.x, unit.y, '#bcd9ff', 12);
  addLog(state, `${unit.name} raises a Shield Wall over ${sheltered.join(', ')} (-4 damage taken).`, '#bcd9ff');
  return sheltered;
}
