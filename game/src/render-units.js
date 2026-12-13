// Drawing the combatants: one distinct silhouette per class (shield knight,
// hooded archer, tall-hat mage, haloed cleric, cloaked rogue, horned brute,
// spearman, crossbow, hexer, war wolf, caped captain), team base rings,
// HP bars, AP pips and status marks.

import { TILE, BOARD_X, BOARD_Y, SIDE_COLORS } from './config.js';

const PALETTE = {
  knight:   { cloth: '#5b7fa6', trim: '#d9e6f5', skin: '#e8b98d' },
  archer:   { cloth: '#4d7a3a', trim: '#cfe3a8', skin: '#d99e6a' },
  mage:     { cloth: '#6b4fa1', trim: '#ffd166', skin: '#e8b98d' },
  cleric:   { cloth: '#e8e2d0', trim: '#d4a017', skin: '#c98a5a' },
  rogue:    { cloth: '#33333f', trim: '#9be15d', skin: '#d99e6a' },
  brute:    { cloth: '#7a4a2b', trim: '#c9c9c9', skin: '#a8b06a' },
  spearman: { cloth: '#8a3b34', trim: '#e0c9a6', skin: '#e8b98d' },
  crossbow: { cloth: '#5a4632', trim: '#d9b380', skin: '#d99e6a' },
  hexer:    { cloth: '#4a2438', trim: '#ff7ab0', skin: '#d8c8b8' },
  wolf:     { cloth: '#5a5a66', trim: '#c9c9d4', skin: '#8a8a96' },
  captain:  { cloth: '#6e1423', trim: '#ffd166', skin: '#e8b98d' },
};

function body(ctx, cx, cy, s, cloth) {
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(cx - 13 * s, cy + 20 * s);
  ctx.quadraticCurveTo(cx - 11 * s, cy - 6 * s, cx, cy - 10 * s);
  ctx.quadraticCurveTo(cx + 11 * s, cy - 6 * s, cx + 13 * s, cy + 20 * s);
  ctx.closePath();
  ctx.fill();
}

function head(ctx, cx, cy, s, skin) {
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(cx, cy - 16 * s, 8.5 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawFigure(ctx, unit, cx, cy, s) {
  const p = PALETTE[unit.cls];
  const f = unit.face;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(f, 1);
  ctx.translate(-cx, -cy);

  switch (unit.cls) {
    case 'knight': {
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#c9d4e2'; // helm
      ctx.beginPath(); ctx.arc(cx, cy - 18 * s, 9.5 * s, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#3f8cff'; // plume
      ctx.beginPath(); ctx.ellipse(cx - 2 * s, cy - 29 * s, 10 * s, 4 * s, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8fa8c4'; // tower shield
      ctx.beginPath();
      ctx.moveTo(cx + 8 * s, cy - 8 * s); ctx.lineTo(cx + 22 * s, cy - 8 * s);
      ctx.lineTo(cx + 22 * s, cy + 10 * s); ctx.lineTo(cx + 15 * s, cy + 20 * s);
      ctx.lineTo(cx + 8 * s, cy + 10 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(cx + 13.5 * s, cy - 6 * s, 3 * s, 20 * s);
      ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = 3.5 * s; // sword
      ctx.beginPath(); ctx.moveTo(cx - 13 * s, cy + 2 * s); ctx.lineTo(cx - 24 * s, cy - 16 * s); ctx.stroke();
      break;
    }
    case 'archer': {
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#3c5f2c'; // hood
      ctx.beginPath(); ctx.arc(cx, cy - 17 * s, 10.5 * s, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 10 * s, cy - 18 * s); ctx.lineTo(cx, cy - 31 * s); ctx.lineTo(cx + 10 * s, cy - 18 * s); ctx.fill();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.5 * s; // bow
      ctx.beginPath(); ctx.arc(cx + 16 * s, cy - 2 * s, 17 * s, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(cx + 16 * s + Math.cos(-1.25) * 17 * s, cy - 2 * s + Math.sin(-1.25) * 17 * s);
      ctx.lineTo(cx + 16 * s + Math.cos(1.25) * 17 * s, cy - 2 * s + Math.sin(1.25) * 17 * s);
      ctx.stroke();
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 2 * s; // arrow
      ctx.beginPath(); ctx.moveTo(cx + 2 * s, cy - 2 * s); ctx.lineTo(cx + 30 * s, cy - 2 * s); ctx.stroke();
      break;
    }
    case 'mage': {
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#4a3573'; // tall pointed hat
      ctx.beginPath();
      ctx.moveTo(cx - 13 * s, cy - 20 * s); ctx.lineTo(cx + 3 * s, cy - 46 * s); ctx.lineTo(cx + 13 * s, cy - 20 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - 15 * s, cy - 22 * s, 30 * s, 4 * s);
      ctx.fillStyle = '#e8e2d0'; // beard
      ctx.beginPath(); ctx.moveTo(cx - 6 * s, cy - 12 * s); ctx.lineTo(cx + 6 * s, cy - 12 * s); ctx.lineTo(cx, cy + 4 * s); ctx.fill();
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.5 * s; // staff
      ctx.beginPath(); ctx.moveTo(cx + 16 * s, cy + 18 * s); ctx.lineTo(cx + 20 * s, cy - 24 * s); ctx.stroke();
      ctx.fillStyle = '#ff9f43'; // ember orb
      ctx.beginPath(); ctx.arc(cx + 20 * s, cy - 28 * s, 6.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe1b0';
      ctx.beginPath(); ctx.arc(cx + 18 * s, cy - 30 * s, 2.5 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cleric': {
      body(ctx, cx, cy, s, p.cloth);
      ctx.fillStyle = p.trim; ctx.fillRect(cx - 2 * s, cy - 8 * s, 4 * s, 26 * s);
      head(ctx, cx, cy, s, p.skin);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * s; // halo
      ctx.beginPath(); ctx.ellipse(cx, cy - 30 * s, 10 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 3 * s; // mace
      ctx.beginPath(); ctx.moveTo(cx + 13 * s, cy + 6 * s); ctx.lineTo(cx + 22 * s, cy - 10 * s); ctx.stroke();
      ctx.fillStyle = '#d4a017';
      ctx.beginPath(); ctx.arc(cx + 23 * s, cy - 13 * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'rogue': {
      ctx.fillStyle = '#26262f'; // cloak
      ctx.beginPath();
      ctx.moveTo(cx - 16 * s, cy + 20 * s); ctx.quadraticCurveTo(cx - 14 * s, cy - 14 * s, cx, cy - 18 * s);
      ctx.quadraticCurveTo(cx + 12 * s, cy - 12 * s, cx + 11 * s, cy + 20 * s); ctx.closePath(); ctx.fill();
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#1c1c24'; // hood shadow + mask
      ctx.beginPath(); ctx.arc(cx, cy - 18 * s, 10 * s, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 8 * s, cy - 15 * s, 16 * s, 6 * s);
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = 3 * s; // twin daggers
      ctx.beginPath(); ctx.moveTo(cx + 11 * s, cy + 4 * s); ctx.lineTo(cx + 24 * s, cy - 6 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 12 * s, cy + 6 * s); ctx.lineTo(cx - 23 * s, cy - 2 * s); ctx.stroke();
      ctx.fillStyle = '#9be15d';
      ctx.beginPath(); ctx.arc(cx + 24 * s, cy - 6 * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'brute': {
      ctx.fillStyle = p.cloth; // hulking torso
      ctx.beginPath(); ctx.ellipse(cx, cy + 4 * s, 17 * s, 18 * s, 0, 0, Math.PI * 2); ctx.fill();
      head(ctx, cx, cy - 4 * s, s * 1.1, p.skin);
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 4 * s; // horns
      ctx.beginPath(); ctx.arc(cx - 11 * s, cy - 24 * s, 7 * s, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 11 * s, cy - 24 * s, 7 * s, Math.PI * 1.1, Math.PI * 2.1); ctx.stroke();
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4.5 * s; // axe haft
      ctx.beginPath(); ctx.moveTo(cx + 14 * s, cy + 16 * s); ctx.lineTo(cx + 26 * s, cy - 20 * s); ctx.stroke();
      ctx.fillStyle = '#c9d4e2'; // axe head
      ctx.beginPath();
      ctx.moveTo(cx + 26 * s, cy - 26 * s); ctx.quadraticCurveTo(cx + 40 * s, cy - 18 * s, cx + 34 * s, cy - 4 * s);
      ctx.lineTo(cx + 24 * s, cy - 10 * s); ctx.closePath(); ctx.fill();
      break;
    }
    case 'spearman': {
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#a8a8b0'; // kettle helm
      ctx.beginPath(); ctx.arc(cx, cy - 18 * s, 9.5 * s, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 13 * s, cy - 19 * s, 26 * s, 3.5 * s);
      ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3.5 * s; // long spear
      ctx.beginPath(); ctx.moveTo(cx + 10 * s, cy + 18 * s); ctx.lineTo(cx + 26 * s, cy - 34 * s); ctx.stroke();
      ctx.fillStyle = '#dfe6ee';
      ctx.beginPath(); ctx.moveTo(cx + 26 * s, cy - 42 * s); ctx.lineTo(cx + 21 * s, cy - 30 * s); ctx.lineTo(cx + 30 * s, cy - 31 * s); ctx.fill();
      ctx.fillStyle = '#6e3a34'; // round shield
      ctx.beginPath(); ctx.arc(cx - 14 * s, cy + 4 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d4a017';
      ctx.beginPath(); ctx.arc(cx - 14 * s, cy + 4 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'crossbow': {
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#43331f'; // cap
      ctx.beginPath(); ctx.arc(cx, cy - 18 * s, 9.5 * s, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx + 2 * s, cy - 20 * s, 14 * s, 3.5 * s);
      ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 4 * s; // crossbow stock + limbs
      ctx.beginPath(); ctx.moveTo(cx + 2 * s, cy - 2 * s); ctx.lineTo(cx + 30 * s, cy - 2 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 26 * s, cy - 16 * s); ctx.quadraticCurveTo(cx + 34 * s, cy - 2 * s, cx + 26 * s, cy + 12 * s); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.moveTo(cx + 26 * s, cy - 16 * s); ctx.lineTo(cx + 14 * s, cy - 2 * s); ctx.lineTo(cx + 26 * s, cy + 12 * s); ctx.stroke();
      break;
    }
    case 'hexer': {
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#2e1622'; // wide witch hat, bent tip
      ctx.beginPath();
      ctx.moveTo(cx - 12 * s, cy - 20 * s); ctx.lineTo(cx - 2 * s, cy - 42 * s);
      ctx.quadraticCurveTo(cx + 12 * s, cy - 46 * s, cx + 14 * s, cy - 38 * s);
      ctx.lineTo(cx + 10 * s, cy - 20 * s); ctx.closePath(); ctx.fill();
      ctx.fillRect(cx - 17 * s, cy - 22 * s, 34 * s, 4 * s);
      ctx.fillStyle = '#ff7ab0'; // curse orb
      ctx.beginPath(); ctx.arc(cx + 19 * s, cy - 8 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd3e6';
      ctx.beginPath(); ctx.arc(cx + 17 * s, cy - 10 * s, 2.2 * s, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'wolf': {
      ctx.fillStyle = p.cloth; // quadruped body
      ctx.beginPath(); ctx.ellipse(cx - 2 * s, cy + 6 * s, 19 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 16 * s, cy - 2 * s, 9 * s, 0, Math.PI * 2); ctx.fill(); // head
      ctx.beginPath(); // snout
      ctx.moveTo(cx + 20 * s, cy - 6 * s); ctx.lineTo(cx + 32 * s, cy); ctx.lineTo(cx + 20 * s, cy + 4 * s); ctx.fill();
      ctx.beginPath(); // ears
      ctx.moveTo(cx + 10 * s, cy - 9 * s); ctx.lineTo(cx + 13 * s, cy - 19 * s); ctx.lineTo(cx + 17 * s, cy - 10 * s); ctx.fill();
      ctx.strokeStyle = p.cloth; ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; // tail + legs
      ctx.beginPath(); ctx.moveTo(cx - 19 * s, cy + 2 * s); ctx.quadraticCurveTo(cx - 28 * s, cy - 6 * s, cx - 26 * s, cy - 14 * s); ctx.stroke();
      ctx.lineWidth = 4.5 * s;
      for (const lx of [-13, -6, 8, 14]) {
        ctx.beginPath(); ctx.moveTo(cx + lx * s, cy + 12 * s); ctx.lineTo(cx + lx * s, cy + 22 * s); ctx.stroke();
      }
      ctx.fillStyle = '#ff5252'; // eye
      ctx.beginPath(); ctx.arc(cx + 19 * s, cy - 4 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; // fang
      ctx.beginPath(); ctx.moveTo(cx + 27 * s, cy + 1 * s); ctx.lineTo(cx + 29 * s, cy + 6 * s); ctx.lineTo(cx + 25 * s, cy + 3 * s); ctx.fill();
      break;
    }
    case 'captain': {
      ctx.fillStyle = '#4a0e18'; // cape
      ctx.beginPath();
      ctx.moveTo(cx - 6 * s, cy - 14 * s); ctx.quadraticCurveTo(cx - 24 * s, cy + 4 * s, cx - 18 * s, cy + 22 * s);
      ctx.lineTo(cx + 4 * s, cy + 22 * s); ctx.closePath(); ctx.fill();
      body(ctx, cx, cy, s, p.cloth);
      ctx.fillStyle = '#2b2b33'; // black cuirass
      ctx.beginPath(); ctx.ellipse(cx + 2 * s, cy + 2 * s, 10 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
      head(ctx, cx, cy, s, p.skin);
      ctx.fillStyle = '#ffd166'; // crown
      ctx.beginPath();
      ctx.moveTo(cx - 9 * s, cy - 22 * s); ctx.lineTo(cx - 9 * s, cy - 31 * s); ctx.lineTo(cx - 4 * s, cy - 25 * s);
      ctx.lineTo(cx, cy - 33 * s); ctx.lineTo(cx + 4 * s, cy - 25 * s); ctx.lineTo(cx + 9 * s, cy - 31 * s);
      ctx.lineTo(cx + 9 * s, cy - 22 * s); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8eef5'; ctx.lineWidth = 4 * s; // greatsword
      ctx.beginPath(); ctx.moveTo(cx + 14 * s, cy + 14 * s); ctx.lineTo(cx + 28 * s, cy - 20 * s); ctx.stroke();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3 * s;
      ctx.beginPath(); ctx.moveTo(cx + 9 * s, cy + 8 * s); ctx.lineTo(cx + 19 * s, cy + 12 * s); ctx.stroke();
      break;
    }
    default:
      body(ctx, cx, cy, s, p.cloth);
      head(ctx, cx, cy, s, p.skin);
  }
  ctx.restore();
}

export function drawUnits(ctx, state, activeId) {
  const sorted = state.units.filter((u) => u.alive).slice().sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    const cx = BOARD_X + unit.px * TILE + TILE / 2;
    const cy = BOARD_Y + unit.py * TILE + TILE / 2 + 2;
    const colors = SIDE_COLORS[unit.side];
    const isActive = unit.id === activeId && state.phase === 'play';

    // Shadow + team base disc.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 24, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colors.dark;
    ctx.beginPath(); ctx.ellipse(cx, cy + 22, 23, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = isActive ? '#ffd166' : colors.main;
    ctx.lineWidth = isActive ? 4 : 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy + 22, 23, 8.5, 0, 0, Math.PI * 2); ctx.stroke();
    if (isActive) {
      const bob = Math.sin(state.time * 4) * 3;
      ctx.fillStyle = '#ffd166'; // bouncing active marker
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 52 + bob); ctx.lineTo(cx + 8, cy - 52 + bob); ctx.lineTo(cx, cy - 40 + bob);
      ctx.closePath(); ctx.fill();
    }

    const lungeX = unit.lunge > 0 ? unit.face * Math.sin((unit.lunge / 0.28) * Math.PI) * 10 : 0;
    ctx.save();
    if (unit.done && !isActive) ctx.globalAlpha = 0.62;
    drawFigure(ctx, unit, cx + lungeX, cy, 1.1);
    if (unit.flash > 0) {
      ctx.globalAlpha = Math.min(0.65, unit.flash * 1.8);
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.ellipse(cx + lungeX, cy - 4, 20, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Status marks: guard shield, venom drop.
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (unit.guard) {
      ctx.fillStyle = '#bcd9ff';
      ctx.fillText('⛨', cx - 24, cy - 18);
    }
    if (unit.poison > 0) {
      ctx.fillStyle = '#9be15d';
      ctx.fillText('☠', cx + 24, cy - 18);
    }

    // HP bar with numbers.
    const bw = 46;
    const bx = cx - bw / 2;
    const by = cy - 38;
    ctx.fillStyle = 'rgba(10,8,5,0.75)';
    ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, 10);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58c472' : frac > 0.25 ? '#ffb020' : '#ff5252';
    ctx.fillRect(bx, by, bw * frac, 7);
    ctx.font = '800 10.5px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${unit.hp}`, cx, by + 6.5);

    // Name plate (class is in the turn order and unit card; names alone
    // stay readable when units stand shoulder to shoulder).
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = 'rgba(10,8,5,0.8)';
    const label = unit.name;
    ctx.strokeText(label, cx, cy + 37);
    ctx.fillStyle = unit.side === 'player' ? '#d6e9ff' : '#ffd9d9';
    ctx.fillText(label, cx, cy + 37);

    // AP pips for the active unit.
    if (isActive) {
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = i < unit.ap ? '#ffd166' : 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(cx - 8 + i * 16, cy + 46, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
