// Canvas rendering of the battlefield: terrain, highlights, header, screens.
import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, tileAt } from './maps.js';
import { drawUnit, drawEffects } from './render-units.js';

export const VIEW_W = 812;
export const VIEW_H = 800;

const COLORS = {
  ink: '#21303a', parchment: '#f3e5c3', teal: '#14555a', ember: '#e0642c',
  plainA: '#d8c28c', plainB: '#cdb37e', road: '#b3945f',
  forest: '#5d8a5a', forestDark: '#2f5d3a', hill: '#c2a15e',
  water: '#2e7f86', waterLight: '#57b8bd', rock: '#777d8c', rockDark: '#4c5261',
};

export function tileCenter(x, y) {
  return { cx: BOARD_X + x * TILE + TILE / 2, cy: BOARD_Y + y * TILE + TILE / 2 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTree(ctx, cx, cy, s) {
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(cx - 2.5 * s, cy + 6 * s, 5 * s, 9 * s);
  ctx.fillStyle = COLORS.forestDark;
  for (let i = 0; i < 3; i++) {
    const w = (22 - i * 5) * s, top = cy - (20 - i * 9) * s;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, top + 16 * s);
    ctx.lineTo(cx, top);
    ctx.lineTo(cx + w / 2, top + 16 * s);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTerrainTile(ctx, state, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const tile = tileAt(state.map, x, y);
  const checker = (x + y) % 2 === 0;
  let base = checker ? COLORS.plainA : COLORS.plainB;
  if (tile === 'P') base = COLORS.road;
  if (tile === 'F') base = checker ? '#67965f' : '#5d8a5a';
  if (tile === 'H') base = checker ? '#cbb06e' : COLORS.hill;
  if (tile === 'W') base = COLORS.water;
  if (tile === 'R') base = '#9a8f78';
  ctx.fillStyle = base;
  ctx.fillRect(px, py, TILE, TILE);

  const { cx, cy } = tileCenter(x, y);
  if (tile === 'P') {
    ctx.fillStyle = 'rgba(90,64,32,0.35)';
    for (const [ox, oy] of [[-20, -14], [14, -4], [-8, 16], [22, 22]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, 7, 4, 0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (tile === 'F') {
    drawTree(ctx, cx - 16, cy + 4, 1.05);
    drawTree(ctx, cx + 17, cy - 2, 0.85);
    drawTree(ctx, cx + 2, cy + 18, 0.7);
  } else if (tile === 'H') {
    ctx.fillStyle = '#a9853f';
    ctx.beginPath(); ctx.ellipse(cx, cy + 14, 30, 15, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9bc7a';
    ctx.beginPath(); ctx.ellipse(cx, cy + 10, 21, 12, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = 'rgba(90,64,32,0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(cx - 12, cy - 2); ctx.lineTo(cx, cy - 12); ctx.lineTo(cx + 12, cy - 2); ctx.stroke();
  } else if (tile === 'W') {
    ctx.strokeStyle = COLORS.waterLight;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wy = py + 18 + i * 20;
      const wob = Math.sin(time / 480 + x * 1.7 + i * 2.1) * 5;
      ctx.beginPath();
      ctx.moveTo(px + 10 + wob, wy);
      ctx.quadraticCurveTo(px + 26 + wob, wy - 7, px + 42 + wob, wy);
      ctx.quadraticCurveTo(px + 56 + wob, wy + 6, px + 68 + wob, wy);
      ctx.stroke();
    }
  } else if (tile === 'R') {
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 24); ctx.lineTo(cx - 18, cy - 14); ctx.lineTo(cx + 2, cy - 26);
    ctx.lineTo(cx + 24, cy - 8); ctx.lineTo(cx + 29, cy + 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy + 24); ctx.lineTo(cx - 10, cy - 12); ctx.lineTo(cx + 2, cy - 26);
    ctx.lineTo(cx + 10, cy + 24); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,44,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx + 2, cy - 26); ctx.lineTo(cx - 2, cy); ctx.lineTo(cx + 8, cy + 18); ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(101,124,58,0.5)';
    for (const [ox, oy] of [[-22, 18], [18, -16], [6, 24]]) {
      ctx.fillRect(cx + ox, cy + oy, 2.5, 7);
      ctx.fillRect(cx + ox + 5, cy + oy + 2, 2.5, 6);
    }
  }
  ctx.strokeStyle = 'rgba(62,46,24,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function highlightTile(ctx, x, y, fill, stroke) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  ctx.fillStyle = fill;
  ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 3.5, py + 3.5, TILE - 7, TILE - 7);
  }
}

function drawHeader(ctx, state) {
  ctx.fillStyle = COLORS.teal;
  ctx.fillRect(0, 0, VIEW_W, 94);
  ctx.fillStyle = COLORS.ember;
  ctx.fillRect(0, 94, VIEW_W, 5);
  // Little banner emblem.
  ctx.fillStyle = '#f3e5c3';
  ctx.fillRect(24, 16, 4, 62);
  ctx.fillStyle = COLORS.ember;
  ctx.beginPath();
  ctx.moveTo(28, 18); ctx.lineTo(72, 28); ctx.lineTo(28, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Bannerfall Tactics', 86, 34);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#bfe3e0';
  const sub = state.screen === 'battle'
    ? `${state.map.name}   ·   Round ${state.round}   ·   ${state.phase === 'player' ? 'Your phase' : 'Enemy phase'}`
    : 'A three-battle campaign of bridge, thornwood and ash';
  ctx.fillText(sub, 88, 66);
  if (state.screen === 'battle') {
    const foes = state.units.filter((u) => u.alive && u.side === 'enemy').length;
    const party = state.units.filter((u) => u.alive && u.side === 'player').length;
    ctx.textAlign = 'right';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillStyle = '#ffe082';
    ctx.fillText(`Party ${party}  vs  Foes ${foes}`, VIEW_W - 24, 34);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#bfe3e0';
    ctx.fillText(state.map.objective, VIEW_W - 24, 66);
  }
}

function drawFooter(ctx, state) {
  const y = BOARD_Y + ROWS * TILE + 14;
  ctx.fillStyle = '#21303a';
  ctx.fillRect(0, y - 6, VIEW_W, VIEW_H - y + 6);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 13.5px Georgia, serif';
  const items = [
    ['#5d8a5a', 'Forest: cover'],
    ['#c2a15e', 'Hill: +range'],
    ['#2e7f86', 'River: blocked'],
    ['#777d8c', 'Rock: blocks shots'],
    ['#42a5f5', 'Blue: move'],
    ['#ef5350', 'Red: attack'],
  ];
  let x = 18;
  for (const [color, label] of items) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y + 2, 15, 15, 3); ctx.fill();
    ctx.fillStyle = '#f3e5c3';
    ctx.fillText(label, x + 19, y + 11);
    x += 19 + ctx.measureText(label).width + 13;
  }
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#a9c6c4';
  const hint = state.message || 'Click a hero, then a blue tile to move or a red foe to attack.  Tab: next hero · Space: end turn · Esc: cancel · M: mute';
  ctx.fillText(hint, 22, y + 44);
}

export function drawBattle(ctx, state, view, time) {
  ctx.fillStyle = '#21303a';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawHeader(ctx, state);

  // Board frame.
  ctx.fillStyle = '#3a2c1c';
  roundRect(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 10);
  ctx.fill();

  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, state, x, y, time);

  for (const t of view.attackTiles) highlightTile(ctx, t.x, t.y, 'rgba(239,83,80,0.20)', null);
  for (const t of view.moveTiles) highlightTile(ctx, t.x, t.y, 'rgba(66,165,245,0.40)', 'rgba(21,101,192,0.85)');
  // Foes that can be struck right now get a bold red frame.
  const attackSet = new Set(view.attackTiles.map((t) => `${t.x},${t.y}`));
  for (const unit of state.units) {
    if (unit.alive && unit.side === 'enemy' && attackSet.has(`${unit.x},${unit.y}`)) {
      highlightTile(ctx, unit.x, unit.y, 'rgba(239,83,80,0.28)', 'rgba(183,28,28,0.95)');
    }
  }
  for (const t of view.abilityTiles) highlightTile(ctx, t.x, t.y, 'rgba(255,143,0,0.5)', 'rgba(230,81,0,0.95)');

  // Path preview dots.
  if (view.path && view.path.length) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(21,101,192,0.9)';
    for (const step of view.path) {
      const { cx, cy } = tileCenter(step.x, step.y);
      ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }

  if (view.hover) {
    const px = BOARD_X + view.hover.x * TILE, py = BOARD_Y + view.hover.y * TILE;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }

  const sorted = [...state.units].sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    if (!unit.alive && unit.fade <= 0) continue;
    drawUnit(ctx, state, unit, time);
  }
  drawEffects(ctx, state, time);

  if (state.banner && time < state.bannerUntil) {
    ctx.fillStyle = 'rgba(20,40,46,0.82)';
    roundRect(ctx, VIEW_W / 2 - 240, 330, 480, 84, 14); ctx.fill();
    ctx.strokeStyle = COLORS.ember; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.font = 'bold 38px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(state.banner, VIEW_W / 2, 373);
  }
  drawFooter(ctx, state);
}

export function drawTitle(ctx, state, time) {
  // Backdrop: the first battlefield, dimmed, with the party mustered.
  drawBattle(ctx, state, { moveTiles: [], attackTiles: [], abilityTiles: [], path: null, hover: null }, time);
  ctx.fillStyle = 'rgba(16,32,38,0.72)';
  ctx.fillRect(0, 99, VIEW_W, VIEW_H - 99);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Bannerfall', VIEW_W / 2, 238);
  ctx.fillStyle = '#fff7e0';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Tactics', VIEW_W / 2, 306);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#bfe3e0';
  ctx.fillText('Four heroes. Three battles. One banner that must not fall.', VIEW_W / 2, 362);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#f3e5c3';
  const lines = [
    'Knight cleaves · Archer pierces · Mage burns · Cleric mends',
    'Use forest cover and hills. Check the forecast before you strike.',
    'Press Start Campaign in the panel — or hit Enter.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 432 + i * 34));
  // Animated banner flags.
  for (const fx of [150, VIEW_W - 150]) {
    const wave = Math.sin(time / 300 + fx) * 6;
    ctx.fillStyle = '#f3e5c3';
    ctx.fillRect(fx - 2, 180, 4, 300);
    ctx.fillStyle = COLORS.ember;
    ctx.beginPath();
    ctx.moveTo(fx + 2, 188);
    ctx.quadraticCurveTo(fx + 44, 200 + wave, fx + 82, 214 + wave);
    ctx.quadraticCurveTo(fx + 44, 228 + wave, fx + 2, 240);
    ctx.closePath(); ctx.fill();
  }
}

export function drawEndScreen(ctx, state, time, won, score) {
  drawBattle(ctx, state, { moveTiles: [], attackTiles: [], abilityTiles: [], path: null, hover: null }, time);
  ctx.fillStyle = won ? 'rgba(18,48,40,0.78)' : 'rgba(52,22,22,0.8)';
  ctx.fillRect(0, 99, VIEW_W, VIEW_H - 99);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = won ? '#ffe082' : '#ef9a9a';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(won ? 'The Banner Stands!' : 'The Banner Falls', VIEW_W / 2, 268);
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillStyle = '#f3e5c3';
  ctx.fillText(won
    ? 'Ember Ford, Thornwood and the Ashen Keep are free again.'
    : 'The party is scattered… but banners can be raised anew.', VIEW_W / 2, 330);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#fff7e0';
  ctx.fillText(`Heroes standing: ${score.survivors}/4    Foes felled: ${score.kills}    Rounds fought: ${score.rounds}`, VIEW_W / 2, 410);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#bfe3e0';
  ctx.fillText('Press Play Again in the panel — or hit Enter.', VIEW_W / 2, 472);
}
