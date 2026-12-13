// Drawing the battlefield: terrain tiles, movement/attack overlays, path preview,
// particles and floating combat text. Units live in render-units.js.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y } from './config.js';
import { terrainLetterAt, tileKey } from './pathfinding.js';

export const tileCenterX = (tx) => BOARD_X + tx * TILE + TILE / 2;
export const tileCenterY = (ty) => BOARD_Y + ty * TILE + TILE / 2;

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Deterministic per-tile speckle so terrain texture never flickers. */
function speckle(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

function drawTree(ctx, cx, cy, s, tone) {
  ctx.fillStyle = '#4a3520';
  ctx.fillRect(cx - 2 * s, cy + 6 * s, 4 * s, 9 * s);
  ctx.fillStyle = tone;
  for (const [ox, oy, r] of [[0, -8, 13], [-9, 2, 10], [9, 2, 10], [0, 4, 11]]) {
    ctx.beginPath();
    ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,220,0.16)';
  ctx.beginPath();
  ctx.arc(cx - 4 * s, cy - 11 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawTile(ctx, x, y, time) {
  const px = BOARD_X + x * TILE;
  const py = BOARD_Y + y * TILE;
  const letter = terrainLetterAt(x, y);
  const rand = speckle(x * 31 + y * 57 + 7);
  const checker = (x + y) % 2 === 0;

  if (letter === 'W') {
    const grad = ctx.createLinearGradient(px, py, px, py + TILE);
    grad.addColorStop(0, '#2e6da8');
    grad.addColorStop(1, '#1d4e7d');
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(190,225,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 20 + Math.sin(time * 2 + x + i * 2) * 2;
      ctx.beginPath();
      ctx.moveTo(px + 8 + rand() * 10, wy);
      ctx.quadraticCurveTo(px + TILE / 2, wy - 5, px + TILE - 8 - rand() * 10, wy);
      ctx.stroke();
    }
  } else if (letter === 'B') {
    ctx.fillStyle = '#2e6da8';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#8a6238';
    ctx.fillRect(px, py + 6, TILE, TILE - 12);
    ctx.fillStyle = '#a87c48';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3 + i * 17, py + 8, 13, TILE - 16);
    ctx.fillStyle = '#5d4022';
    ctx.fillRect(px, py + 4, TILE, 5);
    ctx.fillRect(px, py + TILE - 9, TILE, 5);
  } else {
    const base = letter === 'F' ? (checker ? '#3d6034' : '#37592f')
      : letter === 'H' ? (checker ? '#9a8552' : '#8f7a4b')
      : letter === 'R' ? (checker ? '#7d7a6e' : '#736f62')
      : (checker ? '#6d8a4a' : '#648244');
    ctx.fillStyle = base;
    ctx.fillRect(px, py, TILE, TILE);
    // Grass / dirt speckle.
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,230,0.07)' : 'rgba(20,30,10,0.10)';
      ctx.fillRect(px + rand() * (TILE - 6), py + rand() * (TILE - 4), 5, 3);
    }
    if (letter === 'F') {
      drawTree(ctx, px + 20, py + 26, 0.95, '#2c4f27');
      drawTree(ctx, px + 48, py + 42, 0.8, '#35602e');
      drawTree(ctx, px + 44, py + 16, 0.62, '#2c4f27');
    } else if (letter === 'H') {
      ctx.strokeStyle = 'rgba(70,52,24,0.55)';
      ctx.lineWidth = 2.5;
      for (const r of [26, 17, 9]) {
        ctx.beginPath();
        ctx.ellipse(px + TILE / 2, py + TILE / 2 + 6, r, r * 0.55, 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,240,200,0.20)';
      ctx.beginPath();
      ctx.ellipse(px + TILE / 2, py + TILE / 2 - 4, 13, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (letter === 'R') {
      ctx.fillStyle = '#9a968a';
      ctx.fillRect(px + 8, py + 14, 12, 38); // broken column
      ctx.fillRect(px + 5, py + 9, 18, 7);
      ctx.fillStyle = '#868276';
      ctx.fillRect(px + 38, py + 34, 22, 12);
      ctx.fillRect(px + 44, py + 22, 12, 14);
      ctx.fillStyle = '#a8a496';
      ctx.fillRect(px + 26, py + 50, 14, 8);
      ctx.strokeStyle = 'rgba(40,38,30,0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 8, py + 14, 12, 38);
    }
  }
  ctx.strokeStyle = 'rgba(24,20,12,0.38)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

export function drawBoard(ctx, state, ui) {
  // Board frame.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#241a10';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 12);
  ctx.fill();
  ctx.restore();

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTile(ctx, x, y, state.time);
  }

  // Movement reach: translucent cyan wash with a centre dot — board stays readable.
  if (ui.reachable) {
    for (const node of ui.reachable.values()) {
      if (node.cost === 0) continue;
      const px = BOARD_X + node.x * TILE;
      const py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(64,196,255,0.30)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(140,225,255,0.85)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
      ctx.fillStyle = 'rgba(220,245,255,0.9)';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Area-ability footprint under the cursor.
  if (ui.abilityArea) {
    for (const t of ui.abilityArea) {
      const px = BOARD_X + t.x * TILE;
      const py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = 'rgba(255,130,40,0.38)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(255,180,90,0.95)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }

  // Path preview to the hovered reachable tile.
  if (ui.hoverPath && ui.hoverPath.length > 1) {
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.setLineDash([2, 9]);
    ctx.beginPath();
    ui.hoverPath.forEach((p, i) => {
      const cx = tileCenterX(p.x);
      const cy = tileCenterY(p.y);
      if (i === 0) ctx.moveTo(cx, cy); else ctx.lineTo(cx, cy);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const end = ui.hoverPath[ui.hoverPath.length - 1];
    ctx.fillStyle = '#ffe27a';
    ctx.beginPath();
    ctx.arc(tileCenterX(end.x), tileCenterY(end.y), 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Attackable enemies get a pulsing red ring; the hovered one a white ring.
  if (ui.targetIds) {
    for (const unit of state.units) {
      if (!unit.alive || !ui.targetIds.has(unit.id)) continue;
      const cx = tileCenterX(unit.x);
      const cy = tileCenterY(unit.y);
      const pulse = 27 + Math.sin(state.time * 5) * 2.5;
      ctx.strokeStyle = ui.hover && ui.hover.x === unit.x && ui.hover.y === unit.y ? '#ffffff' : '#ff5252';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, pulse, 0, Math.PI * 2);
      ctx.stroke();
      // Crosshair ticks.
      ctx.beginPath();
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        ctx.moveTo(cx + dx * (pulse + 2), cy + 4 + dy * (pulse + 2));
        ctx.lineTo(cx + dx * (pulse + 8), cy + 4 + dy * (pulse + 8));
      }
      ctx.stroke();
    }
  }

  // Hovered tile outline.
  if (ui.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(BOARD_X + ui.hover.x * TILE + 1.5, BOARD_Y + ui.hover.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
}

export function drawEffects(ctx, state) {
  for (const p of state.particles) {
    const alpha = Math.max(0, 1 - p.t / p.life);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(BOARD_X + p.x * TILE, BOARD_Y + p.y * TILE, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const rise = f.t * 34;
    const alpha = f.t < 1.1 ? 1 : Math.max(0, 1 - (f.t - 1.1) / 0.5);
    ctx.globalAlpha = alpha;
    ctx.font = '800 19px system-ui, sans-serif';
    const cx = tileCenterX(f.x);
    const cy = BOARD_Y + f.y * TILE + 6 - rise;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,8,5,0.85)';
    ctx.strokeText(f.text, cx, cy);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, cx, cy);
  }
  ctx.globalAlpha = 1;
}

export { tileKey };
