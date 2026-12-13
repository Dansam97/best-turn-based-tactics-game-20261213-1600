// Game state: building a fresh battle, the initiative turn order, and round flow.
// Pure logic — no canvas, no DOM — so it can be exercised headlessly.

import { CLASSES, ROSTER, MAX_ROUNDS } from './config.js';

/** Small deterministic PRNG so a seed always replays the same battle. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeUnit(entry, id) {
  const c = CLASSES[entry.cls];
  return {
    id,
    name: entry.name,
    cls: entry.cls,
    side: entry.side,
    x: entry.x,
    y: entry.y,
    px: entry.x, // pixel-space position for movement animation, in tile units
    py: entry.y,
    hp: c.hp,
    maxHp: c.hp,
    ap: 0,
    cooldown: 0,
    guard: false,
    poison: 0,
    done: false,
    alive: true,
    flash: 0, // red hit-flash timer, seconds
    lunge: 0, // attack lunge timer, seconds
    face: entry.side === 'player' ? 1 : -1,
  };
}

export function createGame(seed = 7) {
  const units = ROSTER.map((entry, i) => makeUnit(entry, i));
  const state = {
    seed,
    rng: mulberry32(seed),
    units,
    round: 1,
    order: [],
    activeIndex: 0,
    phase: 'play', // 'play' | 'won' | 'lost'
    mode: 'move', // 'move' | 'ability' — what the next board click means
    log: [],
    floaters: [], // floating combat text {x,y,text,color,t}
    particles: [], // {x,y,vx,vy,t,life,color,size}
    banner: null, // {text, sub, t}
    shake: 0,
    undo: null, // snapshot before the active hero's last move
    kills: 0,
    time: 0,
  };
  beginRound(state);
  addLog(state, 'The Ashen Company holds the far bank. Rout them — every last one.');
  addLog(state, 'Click a blue tile to move. Click a red-ringed enemy to attack. Space ends a turn.');
  return state;
}

export function addLog(state, text, color = '#e8dcc3') {
  state.log.push({ text, color });
  if (state.log.length > 40) state.log.shift();
}

export function aliveUnits(state, side) {
  return state.units.filter((u) => u.alive && (!side || u.side === side));
}

export function activeUnit(state) {
  const id = state.order[state.activeIndex];
  return state.units.find((u) => u.id === id) || null;
}

/** Initiative: fastest first; ties keep roster order. Rebuilt every round. */
export function buildTurnOrder(state) {
  return aliveUnits(state)
    .slice()
    .sort((a, b) => CLASSES[b.cls].speed - CLASSES[a.cls].speed || a.id - b.id)
    .map((u) => u.id);
}

export function beginRound(state) {
  for (const u of state.units) {
    u.done = false;
    u.ap = 0;
    if (u.cooldown > 0) u.cooldown -= 1;
  }
  state.order = buildTurnOrder(state);
  state.activeIndex = 0;
  startActivation(state);
}

/**
 * Start the current unit's activation: 2 AP, guard expires, poison ticks.
 * Returns log lines the caller may announce; death by poison is handled here.
 */
export function startActivation(state) {
  const unit = activeUnit(state);
  if (!unit) return;
  unit.ap = 2;
  unit.guard = false;
  state.mode = 'move';
  state.undo = null;
  if (unit.poison > 0 && unit.alive) {
    unit.poison -= 1;
    unit.hp -= 3;
    unit.flash = 0.35;
    addFloater(state, unit.x, unit.y, 'VENOM -3', '#9be15d');
    addLog(state, `${unit.name} suffers 3 venom damage.`, '#9be15d');
    if (unit.hp <= 0) killUnit(state, unit, 'venom');
  }
  checkEnd(state);
}

export function killUnit(state, unit, cause = 'battle') {
  if (!unit.alive) return;
  unit.alive = false;
  unit.hp = 0;
  unit.ap = 0;
  if (unit.side === 'enemy') state.kills += 1;
  addFloater(state, unit.x, unit.y, 'FALLEN', unit.side === 'enemy' ? '#ffd166' : '#ff8a8a');
  addLog(state, `${unit.name} has fallen${cause === 'venom' ? ' to venom' : ''}.`,
    unit.side === 'enemy' ? '#ffd166' : '#ff8a8a');
  burst(state, unit.x, unit.y, unit.side === 'enemy' ? '#e5484d' : '#3f8cff', 22);
}

/** Advance to the next living unit in the order, or roll into a new round. */
export function advanceTurn(state) {
  const current = activeUnit(state);
  if (current) {
    current.done = true;
    current.ap = 0;
  }
  if (checkEnd(state)) return;
  let next = state.activeIndex + 1;
  while (next < state.order.length) {
    const unit = state.units.find((u) => u.id === state.order[next]);
    if (unit && unit.alive) break;
    next += 1;
  }
  if (next >= state.order.length) {
    state.round += 1;
    if (state.round > MAX_ROUNDS) {
      state.phase = 'lost';
      state.banner = { text: 'THE BANNER FALLS', sub: `Night came on round ${MAX_ROUNDS} with the company unrouted. Press R to try again.`, t: 999 };
      return;
    }
    addLog(state, `— Round ${state.round} —`, '#ffd166');
    state.banner = { text: `ROUND ${state.round}`, sub: 'Fastest units act first — watch the turn order.', t: 1.6 };
    beginRound(state);
    return;
  }
  state.activeIndex = next;
  startActivation(state);
  // Poison may have killed the unit we just activated: keep moving.
  const now = activeUnit(state);
  if (now && !now.alive && state.phase === 'play') advanceTurn(state);
}

export function checkEnd(state) {
  if (state.phase !== 'play') return true;
  if (aliveUnits(state, 'enemy').length === 0) {
    state.phase = 'won';
    state.banner = { text: 'VICTORY — THE BANK IS OURS', sub: `The Ashen Company is routed in round ${state.round}. Press R to play again.`, t: 999 };
    return true;
  }
  if (aliveUnits(state, 'player').length === 0) {
    state.phase = 'lost';
    state.banner = { text: 'THE BANNER FALLS', sub: 'No hero remains standing. Press R to try again.', t: 999 };
    return true;
  }
  return false;
}

export function addFloater(state, tx, ty, text, color) {
  state.floaters.push({ x: tx, y: ty, text, color, t: 0 });
}

export function burst(state, tx, ty, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const angle = state.rng() * Math.PI * 2;
    const speed = 0.6 + state.rng() * 2.2;
    state.particles.push({
      x: tx + 0.5, y: ty + 0.5,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.8,
      t: 0, life: 0.45 + state.rng() * 0.5, color, size: 2 + state.rng() * 3,
    });
  }
}
