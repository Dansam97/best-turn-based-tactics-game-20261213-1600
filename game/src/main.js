// Ashen Banner — entry point. Owns the canvas, the frame loop, player actions,
// enemy activation playback, and the damage-preview text. Rules live in
// state/pathfinding/combat/enemy-ai; drawing lives in the render-* modules.

import { VIEW_W, VIEW_H, CLASSES } from './config.js';
import { createGame, activeUnit, advanceTurn, addLog } from './state.js';
import { reachableTiles, attackableTargets, canAttack, unitAt, manhattan, tileKey } from './pathfinding.js';
import { attackPreview, resolveAttack, resolveNova, resolveMend, resolveShieldWall } from './combat.js';
import { planEnemyActivation } from './enemy-ai.js';
import { drawBoard, drawEffects } from './render-board.js';
import { drawUnits } from './render-units.js';
import { drawHud, drawOverlays, ABILITY_BTN, END_BTN } from './render-hud.js';
import { attachInput } from './input.js';
import { initAudio, toggleMute, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed')) || 7;

let state = createGame(seed);
let generation = 0; // bumped on restart so stale enemy playback stops
const ui = { hover: null, help: false, busy: false, mode: 'move', hint: '', preview: null };
if (shotName) {
  const staged = applyShot(state, shotName);
  ui.hover = staged.hover;
  ui.mode = state.mode;
}

const tweens = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function tween(duration, apply) {
  return new Promise((resolve) => {
    tweens.push({ t: 0, duration, apply, resolve });
  });
}

async function animatePath(unit, path) {
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1];
    const to = path[i];
    unit.face = to.x >= from.x ? 1 : unit.face;
    if (to.x < from.x) unit.face = -1;
    await tween(0.11, (k) => {
      unit.px = from.x + (to.x - from.x) * k;
      unit.py = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 0.08;
    });
    unit.x = to.x;
    unit.y = to.y;
    unit.px = to.x;
    unit.py = to.y;
  }
}

function announce() {
  const active = activeUnit(state);
  statusEl.textContent = state.phase !== 'play'
    ? state.banner.text
    : `${active.name}, ${CLASSES[active.cls].label}, ${active.ap} action points. Round ${state.round}.`;
}

function isPlayerTurn() {
  const active = activeUnit(state);
  return state.phase === 'play' && active && active.side === 'player' && !ui.busy && !shotName;
}

/** Everything the renderers need this frame, derived from state + hover. */
function deriveUi() {
  const active = activeUnit(state);
  ui.mode = state.mode;
  ui.reachable = null;
  ui.targetIds = null;
  ui.hoverPath = null;
  ui.abilityArea = null;
  ui.preview = null;
  ui.hint = '';
  if (!active || state.phase !== 'play') return active;

  const playerActs = active.side === 'player' && !ui.busy;
  if (playerActs && active.ap > 0 && state.mode === 'move') {
    ui.reachable = reachableTiles(state, active);
    ui.targetIds = new Set(attackableTargets(state, active).map((u) => u.id));
    if (ui.hover) {
      const node = ui.reachable.get(tileKey(ui.hover.x, ui.hover.y));
      if (node && node.cost > 0) ui.hoverPath = node.path;
    }
  }
  if (playerActs && active.ap > 0 && state.mode === 'ability') {
    if (active.cls === 'mage' && ui.hover) {
      ui.abilityArea = [];
      for (let y = ui.hover.y - 1; y <= ui.hover.y + 1; y++) {
        for (let x = ui.hover.x - 1; x <= ui.hover.x + 1; x++) {
          if (x >= 0 && y >= 0 && x < 12 && y < 8) ui.abilityArea.push({ x, y });
        }
      }
    } else if (active.cls === 'archer' || active.cls === 'rogue') {
      ui.targetIds = new Set(attackableTargets(state, active).map((u) => u.id));
    }
  }

  // Damage / effect preview for whatever is hovered.
  if (ui.hover && active.side === 'player') {
    const hovered = unitAt(state, ui.hover.x, ui.hover.y);
    if (state.mode === 'ability' && active.cls === 'mage') {
      const dist = manhattan(active.x, active.y, ui.hover.x, ui.hover.y);
      const caught = state.units.filter((u) => u.alive && u.side === 'enemy' &&
        Math.abs(u.x - ui.hover.x) <= 1 && Math.abs(u.y - ui.hover.y) <= 1);
      ui.preview = dist > 3
        ? { heading: 'EMBER NOVA', big: 'OUT OF RANGE', detail: `Range 3 — that tile is ${dist} away.`, blocked: true }
        : { heading: 'EMBER NOVA PREVIEW', big: `6 DMG · ${caught.length} ${caught.length === 1 ? 'enemy' : 'enemies'} caught`,
            detail: caught.length ? caught.map((u) => u.name).join(', ') + ' — click to blast.' : 'No enemy in the 3x3. Click anyway to scorch it.' };
    } else if (state.mode === 'ability' && active.cls === 'cleric' && hovered && hovered.side === 'player') {
      const dist = manhattan(active.x, active.y, hovered.x, hovered.y);
      ui.preview = dist > 3
        ? { heading: 'MEND', big: 'OUT OF RANGE', detail: `Range 3 — ${hovered.name} is ${dist} away.`, blocked: true }
        : { heading: `MEND ${hovered.name.toUpperCase()}`, big: `+${Math.min(11, hovered.maxHp - hovered.hp)} HP`,
            detail: `${hovered.hp}/${hovered.maxHp} HP now — click to heal.` };
    } else if (hovered && hovered.side === 'enemy') {
      const opts = state.mode === 'ability'
        ? { pierce: active.cls === 'archer', venom: active.cls === 'rogue' }
        : {};
      const check = canAttack(state, active, hovered);
      if (!check.ok) {
        ui.preview = {
          heading: `${hovered.name.toUpperCase()} · ${CLASSES[hovered.cls].label.toUpperCase()} · ${hovered.hp} HP`,
          big: 'CANNOT ATTACK', detail: `${active.name}: ${check.reason}. Move first, or pick another target.`, blocked: true,
        };
      } else {
        const p = attackPreview(state, active, hovered, opts);
        const mods = p.reasons.filter((r) => r.delta !== 0)
          .map((r) => `${r.delta > 0 ? '+' : ''}${r.delta} ${r.label}`).join(' · ');
        ui.preview = {
          heading: `${active.name.toUpperCase()} → ${hovered.name.toUpperCase()} (${hovered.hp} HP)${opts.pierce ? ' · PIERCING' : ''}${opts.venom ? ' · VENOM' : ''}`,
          big: `HIT ${p.hit}% · DMG ${p.dmgMin}-${p.dmgMax} · CRIT ${p.critChance}%`,
          detail: mods || 'Clean shot — no cover, no flank. Click to attack.',
        };
      }
    } else if (hovered && hovered.side === 'player' && hovered.id !== active.id) {
      ui.hint = `${hovered.name} · ${CLASSES[hovered.cls].label} · ${hovered.hp}/${hovered.maxHp} HP — acts later in the order.`;
    }
  }
  if (!ui.preview && !ui.hint && active.side === 'player' && state.phase === 'play') {
    ui.hint = ui.busy ? 'The enemy is acting…'
      : state.mode === 'ability' ? `${CLASSES[active.cls].ability}: click a target. Esc cancels.`
      : active.ap > 0 ? 'Blue tiles: move (1 AP). Red rings: attack (1 AP). Hover to preview.'
      : 'No AP left.';
  }
  if (active.side === 'enemy' && state.phase === 'play') {
    ui.hint = `${active.name} is acting for the Ashen Company…`;
  }
  return active;
}

async function finishActivation(gen) {
  await sleep(420);
  if (gen !== generation) return;
  if (state.phase !== 'play') { endOfBattle(); return; }
  advanceTurn(state);
  announce();
  maybeRunEnemy(gen);
}

function endOfBattle() {
  ui.busy = false;
  if (state.phase === 'won') sfx.win();
  if (state.phase === 'lost') sfx.lose();
  announce();
}

async function afterPlayerAction(gen) {
  const active = activeUnit(state);
  if (state.phase !== 'play') { await sleep(500); if (gen === generation) endOfBattle(); return; }
  if (active && active.ap <= 0) {
    ui.busy = true;
    await finishActivation(gen);
    ui.busy = false;
    maybeRunEnemy(gen);
  }
}

async function playerMove(node) {
  const gen = generation;
  const active = activeUnit(state);
  state.undo = { unitId: active.id, x: active.x, y: active.y, ap: active.ap };
  active.ap -= 1;
  ui.busy = true;
  sfx.move();
  await animatePath(active, node.path);
  if (gen !== generation) return;
  ui.busy = false;
  addLog(state, `${active.name} moves to ${node.x + 1},${node.y + 1}. ${active.ap} AP left.`);
  announce();
  afterPlayerAction(gen);
}

async function playerAttack(target, opts = {}) {
  const gen = generation;
  const active = activeUnit(state);
  active.ap -= 1;
  state.undo = null;
  if (opts.ability) { active.cooldown = 3; state.mode = 'move'; }
  ui.busy = true;
  if (CLASSES[active.cls].ranged) sfx.shoot(); else sfx.swing();
  const result = resolveAttack(state, active, target, opts);
  if (result.hit) { if (result.crit) sfx.crit(); else sfx.hit(); if (result.killed) sfx.fallen(); }
  else sfx.miss();
  await sleep(480);
  if (gen !== generation) return;
  ui.busy = false;
  announce();
  afterPlayerAction(gen);
}

async function playerAbilityAt(tile) {
  const gen = generation;
  const active = activeUnit(state);
  const hovered = unitAt(state, tile.x, tile.y);
  if (active.cls === 'mage') {
    if (manhattan(active.x, active.y, tile.x, tile.y) > 3) { ui.hint = 'Ember Nova range is 3.'; return; }
    active.ap -= 1; active.cooldown = 3; state.mode = 'move'; state.undo = null;
    ui.busy = true;
    sfx.nova();
    resolveNova(state, active, tile.x, tile.y);
    await sleep(520);
  } else if (active.cls === 'cleric') {
    if (!hovered || hovered.side !== 'player' || manhattan(active.x, active.y, hovered.x, hovered.y) > 3) return;
    active.ap -= 1; active.cooldown = 3; state.mode = 'move'; state.undo = null;
    ui.busy = true;
    sfx.heal();
    resolveMend(state, active, hovered);
    await sleep(420);
  } else if (active.cls === 'archer' || active.cls === 'rogue') {
    if (!hovered || hovered.side !== 'enemy' || !canAttack(state, active, hovered).ok) return;
    await playerAttack(hovered, { ability: true, pierce: active.cls === 'archer', venom: active.cls === 'rogue' });
    return;
  } else {
    return;
  }
  if (gen !== generation) return;
  ui.busy = false;
  announce();
  afterPlayerAction(gen);
}

function startAbility() {
  if (!isPlayerTurn()) return;
  const active = activeUnit(state);
  if (active.ap <= 0 || active.cooldown > 0) { sfx.miss(); return; }
  if (active.cls === 'knight') {
    const gen = generation;
    active.ap -= 1;
    active.cooldown = 3;
    state.undo = null;
    sfx.guard();
    resolveShieldWall(state, active);
    announce();
    afterPlayerAction(gen);
    return;
  }
  state.mode = state.mode === 'ability' ? 'move' : 'ability';
  sfx.select();
}

async function runEnemyActivation(gen) {
  const unit = activeUnit(state);
  if (!unit || unit.side !== 'enemy' || state.phase !== 'play') return;
  ui.busy = true;
  await sleep(550);
  if (gen !== generation || state.phase !== 'play') { ui.busy = false; return; }
  const plan = planEnemyActivation(state, unit);
  if (plan.path.length > 1) {
    unit.ap -= 1;
    sfx.move();
    await animatePath(unit, plan.path);
    if (gen !== generation) return;
    await sleep(220);
  }
  if (state.phase === 'play' && unit.alive && unit.ap > 0) {
    if (plan.ability === 'nova' && plan.novaTile) {
      unit.ap -= 1; unit.cooldown = 3;
      sfx.nova();
      resolveNova(state, unit, plan.novaTile.x, plan.novaTile.y);
    } else if (plan.ability === 'guard') {
      unit.ap -= 1; unit.cooldown = 3;
      sfx.guard();
      resolveShieldWall(state, unit);
    } else if (plan.target && plan.target.alive && canAttack(state, unit, plan.target).ok) {
      unit.ap -= 1;
      if (plan.ability === 'pierce') unit.cooldown = 3;
      if (CLASSES[unit.cls].ranged) sfx.shoot(); else sfx.swing();
      const result = resolveAttack(state, unit, plan.target, { pierce: plan.ability === 'pierce' });
      if (result.hit) { if (result.crit) sfx.crit(); else sfx.hit(); if (result.killed) sfx.fallen(); }
      else sfx.miss();
    } else if (unit.ap > 0 && plan.path.length === 1) {
      addLog(state, `${unit.name} holds position, watching the bridge.`, '#cbbd9d');
    }
  }
  await sleep(520);
  if (gen !== generation) return;
  ui.busy = false;
  if (state.phase !== 'play') { endOfBattle(); return; }
  advanceTurn(state);
  announce();
  maybeRunEnemy(gen);
}

function maybeRunEnemy(gen = generation) {
  if (shotName || state.phase !== 'play' || ui.busy) return;
  const active = activeUnit(state);
  if (active && active.side === 'enemy') runEnemyActivation(gen);
  else if (active) sfx.turn();
}

function onClick(point, tile) {
  initAudio();
  if (ui.help) { ui.help = false; return; }
  if (!isPlayerTurn()) return;
  const active = activeUnit(state);
  const inBtn = (b) => point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h;
  if (inBtn(ABILITY_BTN)) { startAbility(); return; }
  if (inBtn(END_BTN)) { endPlayerActivation(); return; }
  if (!tile || active.ap <= 0) return;

  if (state.mode === 'ability') { playerAbilityAt(tile); return; }
  const clicked = unitAt(state, tile.x, tile.y);
  if (clicked && clicked.side === 'enemy' && canAttack(state, active, clicked).ok) {
    playerAttack(clicked);
    return;
  }
  const node = reachableTiles(state, active).get(tileKey(tile.x, tile.y));
  if (node && node.cost > 0) { playerMove(node); return; }
  if (clicked && clicked.id === active.id) sfx.select();
}

function endPlayerActivation() {
  if (!isPlayerTurn()) return;
  const gen = generation;
  state.mode = 'move';
  ui.busy = true;
  finishActivation(gen).then(() => { ui.busy = false; maybeRunEnemy(gen); });
}

function onAction(action) {
  initAudio();
  if (action === 'help') ui.help = !ui.help;
  else if (action === 'mute') addLog(state, toggleMute() ? 'Sound off.' : 'Sound on.');
  else if (action === 'restart') {
    generation += 1;
    state = createGame(seed);
    ui.busy = false;
    ui.help = false;
    ui.hover = null;
    tweens.length = 0;
    announce();
    maybeRunEnemy(generation);
  } else if (action === 'cancel') {
    state.mode = 'move';
    ui.help = false;
  } else if (action === 'ability') startAbility();
  else if (action === 'confirm') {
    // Keyboard play: arrows move the tile cursor, Enter clicks that tile.
    if (ui.hover) onClick({ x: 0, y: 0 }, ui.hover);
  } else if (action === 'end') endPlayerActivation();
  else if (action === 'undo') {
    if (!isPlayerTurn() || !state.undo) return;
    const active = activeUnit(state);
    if (state.undo.unitId !== active.id) return;
    active.x = state.undo.x; active.y = state.undo.y;
    active.px = active.x; active.py = active.y;
    active.ap = state.undo.ap;
    state.undo = null;
    sfx.select();
    addLog(state, `${active.name} steps back — move undone.`);
    announce();
  }
}

attachInput(canvas, {
  onHover: (point, tile) => { ui.hover = tile; },
  onClick,
  onAction,
  onCursor: (dir) => {
    const cur = ui.hover || { x: 5, y: 3 };
    const next = { ...cur };
    if (dir === 'up') next.y -= 1;
    if (dir === 'down') next.y += 1;
    if (dir === 'left') next.x -= 1;
    if (dir === 'right') next.x += 1;
    next.x = Math.max(0, Math.min(11, next.x));
    next.y = Math.max(0, Math.min(7, next.y));
    ui.hover = next;
  },
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  if (state.banner && state.banner.t < 900) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  state.shake = Math.max(0, state.shake - dt);
  for (const u of state.units) {
    u.flash = Math.max(0, u.flash - dt);
    u.lunge = Math.max(0, u.lunge - dt);
  }
  for (const f of state.floaters) f.t += dt;
  state.floaters = state.floaters.filter((f) => f.t < 1.6);
  for (const p of state.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 2.4 * dt;
  }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    const k = Math.min(1, tw.t / tw.duration);
    tw.apply(k);
    if (k >= 1) { tweens.splice(i, 1); tw.resolve(); }
  }

  const scale = Math.min(canvas.width / VIEW_W, canvas.height / VIEW_H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120d09';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW_W * scale) / 2, (canvas.height - VIEW_H * scale) / 2);
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);
  }
  const active = deriveUi();
  drawHud(ctx, state, ui, active);
  drawBoard(ctx, state, ui);
  drawUnits(ctx, state, active ? active.id : -1);
  drawEffects(ctx, state);
  drawOverlays(ctx, state, ui);
  requestAnimationFrame(frame);
}

announce();
requestAnimationFrame(frame);
maybeRunEnemy(generation);
