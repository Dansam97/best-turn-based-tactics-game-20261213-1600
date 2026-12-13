// Mouse and keyboard input, translated into board tiles and named actions.
// main.js supplies the handlers; this file owns the DOM listeners.

import { VIEW_W, VIEW_H, TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './config.js';

/** Convert a pointer event to logical 1280x720 coordinates (canvas is letterboxed). */
export function pointerToLogical(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW_W, rect.height / VIEW_H);
  const offsetX = (rect.width - VIEW_W * scale) / 2;
  const offsetY = (rect.height - VIEW_H * scale) / 2;
  return {
    x: (event.clientX - rect.left - offsetX) / scale,
    y: (event.clientY - rect.top - offsetY) / scale,
  };
}

/** Board tile under a logical point, or null when off the board. */
export function tileAtPoint(x, y) {
  const tx = Math.floor((x - BOARD_X) / TILE);
  const ty = Math.floor((y - BOARD_Y) / TILE);
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return null;
  return { x: tx, y: ty };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    const p = pointerToLogical(canvas, event);
    handlers.onHover(p, tileAtPoint(p.x, p.y));
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = pointerToLogical(canvas, event);
    handlers.onClick(p, tileAtPoint(p.x, p.y));
  });
  canvas.addEventListener('pointerleave', () => handlers.onHover(null, null));
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ') { event.preventDefault(); handlers.onAction('end'); }
    else if (key === 'enter') { event.preventDefault(); handlers.onAction('confirm'); }
    else if (key === '1' || key === 'q') handlers.onAction('ability');
    else if (key === 'u') handlers.onAction('undo');
    else if (key === 'h') handlers.onAction('help');
    else if (key === 'r') handlers.onAction('restart');
    else if (key === 'm') handlers.onAction('mute');
    else if (key === 'escape') handlers.onAction('cancel');
    else if (key.startsWith('arrow')) {
      event.preventDefault();
      handlers.onCursor(key.slice(5)); // up/down/left/right tile cursor
    }
  });
}
