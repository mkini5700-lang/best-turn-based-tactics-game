// Mouse and keyboard input. All events funnel into the handlers in main.js,
// so scripted play-tests exercise exactly the same code path as a human.
import { TILE, BOARD_X, BOARD_Y, COLS, ROWS } from './maps.js';

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const px = (event.clientX - rect.left) * scaleX;
  const py = (event.clientY - rect.top) * scaleY;
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    handlers.onHover(tileFromEvent(canvas, event));
  });
  canvas.addEventListener('mouseleave', () => handlers.onHover(null));
  canvas.addEventListener('click', (event) => {
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.onTileClick(tile.x, tile.y);
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    handlers.onCancel();
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'Escape') handlers.onCancel();
    else if (key === ' ' || key === 'Enter') { event.preventDefault(); handlers.onConfirmOrEndTurn(); }
    else if (key === 'Tab') { event.preventDefault(); handlers.onCycleUnit(); }
    else if (key === 'm' || key === 'M') handlers.onToggleMute();
    else if (key === 'a' || key === 'A') handlers.onAbilityButton();
    else if (key === 'w' || key === 'W') handlers.onWait();
  });
}
