// The frame around the battle: title/objective bar, the initiative turn-order
// panel, the active unit's card with ability/end buttons, the damage-preview
// strip, the battle log, banners and the help overlay.

import { VIEW_W, VIEW_H, PANEL_X, PANEL_W, CLASSES, SIDE_COLORS, MAX_ROUNDS } from './config.js';
import { roundRect } from './render-board.js';
import { aliveUnits } from './state.js';
import { terrainAt } from './pathfinding.js';

export const ABILITY_BTN = { x: PANEL_X + 16, y: 548, w: 252, h: 52 };
export const END_BTN = { x: PANEL_X + 280, y: 548, w: 128, h: 52 };

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(34,26,18,0.94)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(212,175,105,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#241b12');
  grad.addColorStop(0.55, '#1a140e');
  grad.addColorStop(1, '#120d09');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Faint banner stripes at the edges.
  ctx.fillStyle = 'rgba(212,175,105,0.06)';
  for (let i = 0; i < 9; i++) ctx.fillRect(0, i * 88 + 20, VIEW_W, 2);
  void state;
}

function drawTopBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 34px Georgia, serif';
  ctx.fillText('⚑ ASHEN BANNER', 20, 44);
  ctx.fillStyle = '#e8dcc3';
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillText('Turn-based tactics — rout the Ashen Company on the far bank', 330, 42);

  const enemies = aliveUnits(state, 'enemy').length;
  const heroes = aliveUnits(state, 'player').length;
  ctx.textAlign = 'right';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`ROUND ${state.round} / ${MAX_ROUNDS}`, VIEW_W - 20, 32);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#bcd9ff';
  ctx.fillText(`Heroes ${heroes}`, VIEW_W - 150, 56);
  ctx.fillStyle = '#ffc9c9';
  ctx.fillText(`Enemies ${enemies}`, VIEW_W - 20, 56);
  ctx.fillStyle = '#cbbd9d';
  ctx.font = '600 13.5px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Objective: defeat every enemy before nightfall. Forest & ruins give cover; hills give range; flank for +15% hit.', 20, 68);
}

function drawTurnOrder(ctx, state, activeId) {
  panelBox(ctx, PANEL_X, 84, PANEL_W, 316);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 18px system-ui, sans-serif';
  ctx.fillText('TURN ORDER', PANEL_X + 16, 110);
  ctx.fillStyle = '#cbbd9d';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('fastest first · 2 AP each', PANEL_X + PANEL_W - 16, 110);
  ctx.textAlign = 'left';

  let y = 120;
  for (const id of state.order) {
    const unit = state.units.find((u) => u.id === id);
    const isActive = unit.id === activeId && state.phase === 'play';
    const rowH = 24.5;
    if (isActive) {
      ctx.fillStyle = 'rgba(255,209,102,0.20)';
      roundRect(ctx, PANEL_X + 8, y, PANEL_W - 16, rowH, 6);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    const colors = SIDE_COLORS[unit.side];
    ctx.globalAlpha = !unit.alive ? 0.35 : unit.done && !isActive ? 0.55 : 1;
    ctx.fillStyle = colors.main;
    ctx.beginPath();
    ctx.arc(PANEL_X + 26, y + rowH / 2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CLASSES[unit.cls].label[0], PANEL_X + 26, y + rowH / 2 + 3.5);
    ctx.textAlign = 'left';
    ctx.font = isActive ? '800 15.5px system-ui, sans-serif' : '600 15px system-ui, sans-serif';
    ctx.fillStyle = unit.side === 'player' ? '#d6e9ff' : '#ffd9d9';
    const status = !unit.alive ? ' ✝' : isActive ? ' ▶ ACTING' : unit.done ? ' ✓' : '';
    ctx.fillText(`${unit.name} · ${CLASSES[unit.cls].label}${status}`, PANEL_X + 44, y + rowH / 2 + 5.5);
    // Mini HP bar on the right of the row.
    const bw = 74;
    const bx = PANEL_X + PANEL_W - 16 - bw;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(bx, y + 7, bw, 10);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58c472' : frac > 0.25 ? '#ffb020' : '#ff5252';
    ctx.fillRect(bx, y + 7, bw * frac, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.max(0, unit.hp)}/${unit.maxHp}`, bx + bw / 2, y + 15.5);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    y += rowH + 1.2;
  }
}

function drawUnitCard(ctx, state, unit, ui) {
  panelBox(ctx, PANEL_X, 408, PANEL_W, 220);
  if (!unit) return;
  const c = CLASSES[unit.cls];
  const colors = SIDE_COLORS[unit.side];
  ctx.textAlign = 'left';
  ctx.fillStyle = colors.main;
  roundRect(ctx, PANEL_X + 16, 422, 14, 44, 4);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 23px Georgia, serif';
  ctx.fillText(`${unit.name}`, PANEL_X + 42, 444);
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillStyle = '#cbbd9d';
  const terrain = terrainAt(unit.x, unit.y);
  ctx.fillText(`${c.label} · on ${terrain.name} (${terrain.blurb})`, PANEL_X + 42, 464);

  // Stat chips: HP, MOVE, RANGE, DMG, AP.
  const chips = [
    ['HP', `${Math.max(0, unit.hp)}/${unit.maxHp}`],
    ['MOVE', `${c.move}`],
    ['RANGE', c.minRange > 1 ? `${c.minRange}-${c.range}` : `${c.range}`],
    ['DMG', `${c.dmg}`],
    ['AP', unit.side === 'player' && state.phase === 'play' ? `${unit.ap}/2` : '—'],
  ];
  let cx = PANEL_X + 16;
  for (const [label, value] of chips) {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    roundRect(ctx, cx, 478, 74, 46, 8);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbbd9d';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(label, cx + 37, 494);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText(value, cx + 37, 516);
    cx += 82;
  }
  ctx.textAlign = 'left';

  const isPlayerTurn = unit.side === 'player' && state.phase === 'play' && !ui.busy;
  // Ability button.
  const abilityReady = isPlayerTurn && unit.ap > 0 && unit.cooldown === 0;
  ctx.fillStyle = ui.mode === 'ability' ? '#b45309' : abilityReady ? '#7c4a12' : 'rgba(255,255,255,0.07)';
  roundRect(ctx, ABILITY_BTN.x, ABILITY_BTN.y, ABILITY_BTN.w, ABILITY_BTN.h, 10);
  ctx.fill();
  ctx.strokeStyle = abilityReady || ui.mode === 'ability' ? '#ffb020' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = abilityReady || ui.mode === 'ability' ? '#ffffff' : '#8a7f68';
  ctx.font = '800 17px system-ui, sans-serif';
  const cd = unit.cooldown > 0 ? ` (ready in ${unit.cooldown})` : '';
  ctx.fillText(`✦ ${c.ability}${cd}  [1]`, ABILITY_BTN.x + 14, ABILITY_BTN.y + 24);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillStyle = abilityReady || ui.mode === 'ability' ? '#ffe1b0' : '#776c55';
  const abilityLine = ui.mode === 'ability' ? 'Now click a target tile / unit. Esc cancels.'
    : c.abilityText.length > 38 ? `${c.abilityText.slice(0, 37)}…` : c.abilityText;
  ctx.fillText(abilityLine, ABILITY_BTN.x + 14, ABILITY_BTN.y + 42);

  // End activation button.
  ctx.fillStyle = isPlayerTurn ? '#2456a6' : 'rgba(255,255,255,0.07)';
  roundRect(ctx, END_BTN.x, END_BTN.y, END_BTN.w, END_BTN.h, 10);
  ctx.fill();
  ctx.strokeStyle = isPlayerTurn ? '#7ab5ff' : 'rgba(255,255,255,0.18)';
  ctx.stroke();
  ctx.fillStyle = isPlayerTurn ? '#ffffff' : '#8a7f68';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('END TURN', END_BTN.x + END_BTN.w / 2, END_BTN.y + 24);
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('[Space]', END_BTN.x + END_BTN.w / 2, END_BTN.y + 42);
  ctx.textAlign = 'left';
}

function drawPreviewStrip(ctx, state, ui) {
  panelBox(ctx, PANEL_X, 638, PANEL_W, 74);
  ctx.textAlign = 'left';
  if (ui.preview) {
    const p = ui.preview;
    ctx.fillStyle = p.blocked ? '#ff8a8a' : '#ffd166';
    ctx.font = '800 16.5px system-ui, sans-serif';
    ctx.fillText(p.heading, PANEL_X + 14, 662);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 21px system-ui, sans-serif';
    ctx.fillText(p.big, PANEL_X + 14, 690);
    ctx.fillStyle = '#cbbd9d';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(p.detail, PANEL_X + 14, 708);
  } else {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 15.5px system-ui, sans-serif';
    ctx.fillText('DAMAGE PREVIEW', PANEL_X + 14, 662);
    ctx.fillStyle = '#e8dcc3';
    ctx.font = '600 14.5px system-ui, sans-serif';
    ctx.fillText(ui.hint || 'Hover an enemy to preview hit chance and damage.', PANEL_X + 14, 686);
    ctx.fillStyle = '#9a8c6d';
    ctx.font = '600 12.5px system-ui, sans-serif';
    ctx.fillText('Keys: 1 ability · Space end · U undo move · H help · R restart · M mute', PANEL_X + 14, 706);
  }
  void state;
}

function drawLog(ctx, state) {
  panelBox(ctx, 18, 638, 816, 74);
  ctx.textAlign = 'left';
  ctx.font = '600 14.5px system-ui, sans-serif';
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 34, 662 + i * 21);
  });
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const b = state.banner;
  const alpha = b.t > 900 ? 1 : Math.min(1, b.t / 0.4, 1);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(12,9,6,0.72)';
  ctx.fillRect(0, 268, 834, 150);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 268, 834, 3);
  ctx.fillRect(0, 415, 834, 3);
  ctx.textAlign = 'center';
  ctx.font = '800 46px Georgia, serif';
  ctx.fillStyle = state.phase === 'lost' ? '#ff8a8a' : '#ffd166';
  ctx.fillText(b.text, 417, 340);
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillStyle = '#f2e8d5';
  ctx.fillText(b.sub, 417, 376);
  ctx.restore();
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(10,8,5,0.88)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panelBox(ctx, 290, 90, 700, 540);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 32px Georgia, serif';
  ctx.fillText('How to play Ashen Banner', 330, 148);
  const lines = [
    'Units act in initiative order (right panel), fastest first. Each activation',
    'has 2 AP: move (cyan tiles), attack (red-ringed enemies), use an ability,',
    'or move twice to dash. Space ends the activation early.',
    '',
    'Terrain matters: forest and ruins give cover (-20% / -15% to be hit),',
    'hills give +10% hit and +1 range, the river can only be crossed at the',
    'bridge, and ruins block shots entirely. Standing beside an ally who is',
    'also beside your target flanks it: +15% hit, +2 damage, more crits.',
    '',
    'Hover any enemy to preview hit chance, damage and every modifier before',
    'you commit. A miss tells you why — cover, high ground, or a dodge.',
    '',
    'Abilities (key 1, 3-round cooldown): Knight Shield Wall shelters allies,',
    'Archer Piercing Shot ignores cover, Mage Ember Nova blasts 3x3, Cleric',
    'Mend heals 11, Rogue Venom Strike poisons for 2 turns.',
    '',
    'Rout all six of the Ashen Company before round 15. If every hero falls,',
    'the banner falls. U undoes a move, R restarts, M mutes, H closes this.',
  ];
  ctx.font = '600 16.5px system-ui, sans-serif';
  ctx.fillStyle = '#f2e8d5';
  lines.forEach((line, i) => ctx.fillText(line, 330, 188 + i * 24));
}

export function drawHud(ctx, state, ui, active) {
  drawBackground(ctx, state);
  drawTopBar(ctx, state);
  drawTurnOrder(ctx, state, active ? active.id : -1);
  drawUnitCard(ctx, state, active, ui);
  drawPreviewStrip(ctx, state, ui);
  drawLog(ctx, state);
}

export function drawOverlays(ctx, state, ui) {
  drawBanner(ctx, state);
  if (ui.help) drawHelp(ctx);
}
