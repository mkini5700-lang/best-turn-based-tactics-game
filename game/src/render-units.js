// Hand-drawn canvas sprites: a distinct silhouette per class, HP bars,
// team rings, floating numbers, projectiles and particles.
import { TILE, BOARD_X, BOARD_Y } from './maps.js';
import { CLASSES } from './units.js';

const SKIN = '#f2c79b';
const PALETTES = {
  knight: { body: '#8fa3b8', trim: '#e0642c', dark: '#54677c' },
  archer: { body: '#4a7c59', trim: '#d9bc7a', dark: '#2f5d3a' },
  mage: { body: '#6a4a9e', trim: '#ffb74d', dark: '#452a70' },
  cleric: { body: '#f3e5c3', trim: '#e0a92c', dark: '#c9b48a' },
  brute: { body: '#6d4c41', trim: '#37474f', dark: '#3e2723' },
  skirmisher: { body: '#37474f', trim: '#b0bec5', dark: '#212c33' },
  hexer: { body: '#3d2c54', trim: '#7ee787', dark: '#241838' },
  wraith: { body: '#b8d4e3', trim: '#5e8ca8', dark: '#7fa8bf' },
};

function bodyTrapezoid(ctx, cx, baseY, wTop, wBottom, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - wTop / 2, baseY - h);
  ctx.lineTo(cx + wTop / 2, baseY - h);
  ctx.lineTo(cx + wBottom / 2, baseY);
  ctx.lineTo(cx - wBottom / 2, baseY);
  ctx.closePath();
  ctx.fill();
}

function head(ctx, cx, cy, r = 10) {
  ctx.fillStyle = SKIN;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
}

function drawGear(ctx, unit, cx, baseY, p, bob) {
  const shoulderY = baseY - 34 + bob;
  switch (unit.cls) {
    case 'knight': {
      // Helm with plume, shield, sword.
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath(); ctx.arc(cx, baseY - 46 + bob, 12, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 12, baseY - 46 + bob, 24, 8);
      ctx.fillStyle = p.trim;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 60 + bob);
      ctx.quadraticCurveTo(cx + 16, baseY - 56 + bob, cx + 14, baseY - 42 + bob);
      ctx.quadraticCurveTo(cx + 6, baseY - 50 + bob, cx, baseY - 50 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#78909c';
      ctx.beginPath();
      ctx.moveTo(cx - 24, shoulderY); ctx.lineTo(cx - 8, shoulderY);
      ctx.lineTo(cx - 9, baseY - 6); ctx.lineTo(cx - 16, baseY + 2); ctx.lineTo(cx - 23, baseY - 6);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = p.trim; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 16, shoulderY + 8); ctx.lineTo(cx + 28, shoulderY - 14); ctx.stroke();
      break;
    }
    case 'archer': {
      // Hood and bow.
      ctx.fillStyle = p.dark;
      ctx.beginPath(); ctx.arc(cx, baseY - 44 + bob, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 13, baseY - 44 + bob); ctx.lineTo(cx + 13, baseY - 44 + bob);
      ctx.lineTo(cx + 8, baseY - 32 + bob); ctx.lineTo(cx - 8, baseY - 32 + bob);
      ctx.closePath(); ctx.fill();
      head(ctx, cx, baseY - 44 + bob, 8); // face inside the hood
      ctx.fillStyle = '#3e2723';
      ctx.beginPath(); ctx.arc(cx - 3, baseY - 45 + bob, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 3, baseY - 45 + bob, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx + 18, shoulderY + 4, 17, -Math.PI * 0.62, Math.PI * 0.62); ctx.stroke();
      ctx.strokeStyle = '#f3e5c3'; ctx.lineWidth = 1.6;
      const bx = cx + 18 + Math.cos(Math.PI * 0.62) * 17;
      ctx.beginPath();
      ctx.moveTo(bx, shoulderY + 4 - Math.sin(Math.PI * 0.62) * 17);
      ctx.lineTo(bx, shoulderY + 4 + Math.sin(Math.PI * 0.62) * 17);
      ctx.stroke();
      break;
    }
    case 'mage': {
      // Pointed hat and orb staff.
      ctx.fillStyle = p.dark;
      ctx.beginPath();
      ctx.moveTo(cx - 16, baseY - 48 + bob);
      ctx.quadraticCurveTo(cx - 2, baseY - 66 + bob, cx + 12, baseY - 78 + bob);
      ctx.quadraticCurveTo(cx + 6, baseY - 60 + bob, cx + 16, baseY - 48 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = p.trim;
      ctx.fillRect(cx - 17, baseY - 50 + bob, 34, 5);
      ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 20, baseY + 2); ctx.lineTo(cx + 20, shoulderY - 16); ctx.stroke();
      ctx.fillStyle = '#ff8f00';
      ctx.beginPath(); ctx.arc(cx + 20, shoulderY - 22, 7.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe082';
      ctx.beginPath(); ctx.arc(cx + 18, shoulderY - 24, 3, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'cleric': {
      // Halo, veil, cross staff.
      ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.ellipse(cx, baseY - 60 + bob, 11, 4, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#fff8e1';
      ctx.beginPath(); ctx.arc(cx, baseY - 44 + bob, 12.5, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#8d6e00'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 20, baseY + 2); ctx.lineTo(cx + 20, shoulderY - 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 12, shoulderY - 14); ctx.lineTo(cx + 28, shoulderY - 14); ctx.stroke();
      ctx.fillStyle = p.trim;
      ctx.fillRect(cx - 3, shoulderY + 2, 6, 16);
      ctx.fillRect(cx - 7, shoulderY + 6, 14, 5);
      break;
    }
    case 'brute': {
      // Horned helm and maul.
      ctx.fillStyle = '#455a64';
      ctx.beginPath(); ctx.arc(cx, baseY - 46 + bob, 13, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 11, baseY - 52 + bob); ctx.quadraticCurveTo(cx - 24, baseY - 58 + bob, cx - 25, baseY - 44 + bob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 11, baseY - 52 + bob); ctx.quadraticCurveTo(cx + 24, baseY - 58 + bob, cx + 25, baseY - 44 + bob); ctx.stroke();
      ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx + 18, shoulderY + 12); ctx.lineTo(cx + 27, shoulderY - 12); ctx.stroke();
      ctx.fillStyle = '#78909c';
      ctx.fillRect(cx + 18, shoulderY - 24, 19, 14);
      break;
    }
    case 'skirmisher': {
      // Mask, hood, twin daggers.
      ctx.fillStyle = p.dark;
      ctx.beginPath(); ctx.arc(cx, baseY - 44 + bob, 13, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
      ctx.fillStyle = '#b71c1c';
      ctx.fillRect(cx - 9, baseY - 42 + bob, 18, 7);
      ctx.strokeStyle = '#eceff1'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 16, shoulderY + 10); ctx.lineTo(cx - 27, shoulderY + 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 16, shoulderY + 10); ctx.lineTo(cx + 27, shoulderY + 22); ctx.stroke();
      break;
    }
    case 'hexer': {
      // Tall hood and green orb.
      ctx.fillStyle = p.dark;
      ctx.beginPath();
      ctx.moveTo(cx - 14, baseY - 38 + bob);
      ctx.quadraticCurveTo(cx - 10, baseY - 72 + bob, cx + 4, baseY - 76 + bob);
      ctx.quadraticCurveTo(cx + 14, baseY - 64 + bob, cx + 14, baseY - 38 + bob);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0d0a14';
      ctx.beginPath(); ctx.arc(cx, baseY - 44 + bob, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.trim;
      ctx.beginPath(); ctx.arc(cx - 3.5, baseY - 45 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 3.5, baseY - 45 + bob, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2c2138'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 20, baseY + 2); ctx.lineTo(cx + 20, shoulderY - 14); ctx.stroke();
      ctx.fillStyle = p.trim;
      ctx.beginPath(); ctx.arc(cx + 20, shoulderY - 20, 6.5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'wraith': {
      ctx.fillStyle = '#10222e';
      ctx.beginPath(); ctx.arc(cx - 4, baseY - 46 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 4, baseY - 46 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(94,140,168,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - 14, shoulderY + 6); ctx.quadraticCurveTo(cx - 26, shoulderY + 14, cx - 24, shoulderY + 26); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 14, shoulderY + 6); ctx.quadraticCurveTo(cx + 26, shoulderY + 14, cx + 24, shoulderY + 26); ctx.stroke();
      break;
    }
    default:
      break;
  }
}

export function drawUnit(ctx, state, unit, time) {
  const cx = BOARD_X + unit.px * TILE + TILE / 2 + (unit.lungeX || 0);
  const baseY = BOARD_Y + unit.py * TILE + TILE - 10 + (unit.lungeY || 0);
  const p = PALETTES[unit.cls];
  const bob = unit.alive ? Math.sin(time / 420 + unit.id * 1.7) * 1.6 : 0;
  const isSelected = state.selectedId === unit.id;

  ctx.save();
  ctx.globalAlpha = unit.alive ? 1 : Math.max(0, unit.fade);

  // Shadow + team ring.
  ctx.fillStyle = 'rgba(30,24,12,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, baseY + 4, 24, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#ffd54f' : '#e53935';
  ctx.lineWidth = isSelected ? 5 : 3.5;
  ctx.beginPath(); ctx.ellipse(cx, baseY + 4, 27, 9, 0, 0, Math.PI * 2); ctx.stroke();
  if (isSelected) {
    const pulse = 30 + Math.sin(time / 180) * 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, baseY + 4, pulse, pulse * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
  }

  if (unit.cls === 'wraith') {
    // Translucent ghost body with a wavy hem.
    ctx.globalAlpha *= 0.88;
    ctx.fillStyle = p.body;
    ctx.beginPath();
    ctx.moveTo(cx - 17, baseY);
    ctx.lineTo(cx - 15, baseY - 38 + bob);
    ctx.quadraticCurveTo(cx, baseY - 62 + bob, cx + 15, baseY - 38 + bob);
    ctx.lineTo(cx + 17, baseY);
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(cx + 12 - i * 8, baseY - 8, cx + 8 - i * 8, baseY);
    }
    ctx.closePath(); ctx.fill();
  } else {
    const bulky = unit.cls === 'brute';
    bodyTrapezoid(ctx, cx, baseY, bulky ? 34 : 26, bulky ? 46 : 38, 40, p.body);
    ctx.fillStyle = p.trim;
    ctx.fillRect(cx - (bulky ? 19 : 15), baseY - 18, bulky ? 38 : 30, 5); // belt/sash
    head(ctx, cx, baseY - 46 + bob, bulky ? 11.5 : 10.5);
  }
  drawGear(ctx, unit, cx, baseY, p, bob);

  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash) * (unit.alive ? 1 : Math.max(0, unit.fade));
    ctx.fillStyle = '#ff1744';
    ctx.beginPath(); ctx.arc(cx, baseY - 30, 27, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = unit.alive ? 1 : Math.max(0, unit.fade);
  }

  if (unit.alive) {
    // HP bar with numbers.
    const barW = 52, barX = cx - barW / 2, barY = baseY - 82;
    ctx.fillStyle = 'rgba(18,26,32,0.85)';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, 13);
    const frac = unit.hp / unit.maxHp;
    ctx.fillStyle = frac > 0.5 ? '#66bb6a' : frac > 0.25 ? '#ffb300' : '#e53935';
    ctx.fillRect(barX, barY, barW * frac, 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10.5px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${unit.hp}/${unit.maxHp}`, cx, barY + 5);

    if (unit.acted && unit.side === 'player') {
      ctx.fillStyle = 'rgba(30,40,48,0.45)';
      ctx.beginPath(); ctx.arc(cx, baseY - 30, 28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a5d6a7';
      ctx.font = 'bold 22px Verdana, sans-serif';
      ctx.fillText('✓', cx + 22, baseY - 58);
    }
    const ability = CLASSES[unit.cls].ability;
    if (ability && unit.cooldown === 0 && !unit.acted && unit.side === 'player') {
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 16px Verdana, sans-serif';
      ctx.fillText('★', cx - 24, baseY - 58);
    }
    if (unit.curseTurns > 0) {
      ctx.fillStyle = '#7ee787';
      ctx.font = 'bold 13px Verdana, sans-serif';
      ctx.fillText('☠', cx + 24, baseY - 72);
    }
  }
  ctx.restore();
}

export function drawEffects(ctx, state, time) {
  for (const proj of state.projectiles) {
    const t = Math.min(1, (time - proj.born) / proj.life);
    const gx = proj.fromX + (proj.toX - proj.fromX) * t;
    const gy = proj.fromY + (proj.toY - proj.fromY) * t - Math.sin(t * Math.PI) * 0.35;
    const cx = BOARD_X + gx * TILE + TILE / 2;
    const cy = BOARD_Y + gy * TILE + TILE / 2 - 18;
    ctx.fillStyle = proj.color;
    ctx.beginPath(); ctx.arc(cx, cy, proj.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(cx - 2, cy - 2, proj.size * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  for (const particle of state.particles) {
    const t = (time - particle.born) / particle.life;
    if (t > 1) continue;
    const gx = particle.x + particle.vx * t * 0.9;
    const gy = particle.y + particle.vy * t * 0.9 + t * t * 0.5;
    ctx.globalAlpha = 1 - t;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(BOARD_X + gx * TILE + TILE / 2, BOARD_Y + gy * TILE + TILE / 2 - 14, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const floater of state.floaters) {
    const t = (time - floater.born) / floater.life;
    if (t > 1) continue;
    const cx = BOARD_X + floater.x * TILE + TILE / 2;
    const cy = BOARD_Y + floater.y * TILE + TILE / 2 - t * 44;
    ctx.globalAlpha = t < 0.75 ? 1 : 1 - (t - 0.75) / 0.25;
    ctx.font = `bold ${floater.big ? 30 : 23}px Verdana, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20,26,32,0.9)';
    ctx.strokeText(floater.text, cx, cy);
    ctx.fillStyle = floater.color;
    ctx.fillText(floater.text, cx, cy);
  }
  ctx.globalAlpha = 1;
}
