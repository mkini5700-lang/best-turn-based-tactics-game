// Right-hand DOM panel: turn banner, unit card, forecast, turn order, log.
import { CLASSES, effectiveAtk } from './units.js';
import { terrainAt } from './maps.js';
import { aliveUnits, selectedUnit } from './state.js';

const el = (id) => document.getElementById(id);
let lastLogLength = -1;

function hpColor(unit) {
  const frac = unit.hp / unit.maxHp;
  return frac > 0.5 ? '#66bb6a' : frac > 0.25 ? '#ffb300' : '#e53935';
}

function unitCardHtml(state, unit) {
  const cls = CLASSES[unit.cls];
  const terrain = terrainAt(state.map, unit.x, unit.y);
  const ability = cls.ability
    ? `<div style="margin-top:6px;font-size:15.5px"><b style="color:#ffe082">★ ${cls.ability.name}</b> ` +
      `${unit.cooldown > 0 ? `(ready in ${unit.cooldown})` : '(READY)'} — ${cls.ability.text}</div>`
    : '';
  const curse = unit.curseTurns > 0 ? ' · <span style="color:#7ee787">☠ Withered (-3 ATK)</span>' : '';
  return `
    <div class="unit-name">${unit.name} <span style="font-size:16px;color:#bfe3e0">· ${unit.label}</span></div>
    <div class="unit-sub">${cls.blurb}</div>
    <div class="hpbar"><div style="width:${(unit.hp / unit.maxHp) * 100}%;background:${hpColor(unit)}"></div></div>
    <div class="stat-row">
      <span>HP <b>${unit.hp}/${unit.maxHp}</b></span>
      <span>ATK <b>${effectiveAtk(unit)}</b></span>
      <span>DEF <b>${unit.def}</b></span>
      <span>MOVE <b>${unit.move}</b></span>
      <span>${cls.weapon} <b>${unit.rangeMin}-${unit.rangeMax}</b></span>
    </div>
    <div style="font-size:15px;color:#bfe3e0;margin-top:4px">Standing on: <b>${terrain.name}</b> — ${terrain.hint}${curse}</div>
    ${ability}`;
}

export function forecastHtml(info) {
  if (!info) {
    return `<h3>Forecast</h3><div class="note">Select a hero, then hover a foe to preview the strike — damage, hit chance, cover and counterattack.</div>`;
  }
  if (info.kind === 'attack') {
    const fc = info.fc;
    const counter = fc.counter
      ? `<div class="warn">Counterattack: ${fc.counter.dmg} dmg at ${fc.counter.hit}% — careful!</div>`
      : `<div class="good">No counterattack.</div>`;
    return `<h3>Attack forecast</h3>
      <div class="big">${info.attacker.name} → ${info.target.name}</div>
      <div>Damage <b>${fc.dmg}</b>${fc.flank ? ' (incl. +3 flank)' : ''} · Hit <b>${fc.hit}%</b> · Crit ${fc.crit}% (×1.5)
      ${fc.lethal ? '<span class="good">· LETHAL if it lands!</span>' : ''}</div>
      ${fc.coverNote ? `<div class="note">${fc.coverNote}</div>` : ''}
      ${counter}
      <div class="note">Click the foe to strike.</div>`;
  }
  if (info.kind === 'ability') {
    const names = info.targets.map((t) => t.name).join(', ');
    return `<h3>${info.ability.name}</h3>
      <div class="big">${info.detail}</div>
      <div>Targets: <b>${names}</b></div>
      <div class="note">Click to unleash · Esc to cancel.</div>`;
  }
  if (info.kind === 'tile') {
    return `<h3>${info.terrain.name}</h3><div>${info.terrain.hint}</div>
      ${info.unit ? `<div class="note">${info.unit.name} (${info.unit.label}) — HP ${info.unit.hp}/${info.unit.maxHp}</div>` : ''}`;
  }
  return `<h3>Forecast</h3><div class="note">${info.text || ''}</div>`;
}

export function updatePanels(state, forecastInfo, muted) {
  const inBattle = state.screen === 'battle';
  const banner = el('turn-banner');
  banner.classList.toggle('enemy', inBattle && state.phase === 'enemy');
  el('turn-label').textContent =
    state.screen === 'title' ? '⚑ Bannerfall Tactics'
    : state.screen === 'victory' ? '🏆 Campaign Won!'
    : state.screen === 'defeat' ? '💀 Campaign Lost'
    : state.phase === 'player' ? '⚑ Your Phase' : '☠ Enemy Phase';
  el('round-label').textContent = inBattle ? `Round ${state.round}` : '';

  el('help').classList.toggle('hidden', state.screen !== 'title');
  const startBtn = el('btn-start');
  startBtn.classList.toggle('hidden', inBattle);
  startBtn.textContent = state.screen === 'title' ? '⚑ Start Campaign' : '⚑ Play Again';

  const unit = selectedUnit(state) || (state.hoverUnitId
    ? state.units.find((u) => u.id === state.hoverUnitId && u.alive) : null);
  const card = el('unit-card');
  if (inBattle && unit) {
    card.classList.remove('hidden');
    card.innerHTML = unitCardHtml(state, unit);
  } else {
    card.classList.add('hidden');
  }

  const forecast = el('forecast');
  forecast.classList.toggle('hidden', !inBattle);
  if (inBattle) forecast.innerHTML = forecastHtml(forecastInfo);

  el('actions').classList.toggle('hidden', !inBattle);
  const sel = selectedUnit(state);
  const abilityBtn = el('btn-ability');
  const ability = sel ? CLASSES[sel.cls].ability : null;
  abilityBtn.disabled = !sel || sel.acted || !ability || sel.cooldown > 0 || state.animating || state.phase !== 'player';
  abilityBtn.textContent = ability
    ? `★ ${ability.name}${sel.cooldown > 0 ? ` (${sel.cooldown})` : ''}`
    : '★ Ability';
  abilityBtn.classList.toggle('armed', state.mode === 'ability');
  el('btn-wait').disabled = !sel || sel.acted || state.animating || state.phase !== 'player';
  el('btn-undo').disabled = !state.undoSnapshot || state.animating || state.phase !== 'player';
  el('btn-end').disabled = !inBattle || state.animating || state.phase !== 'player';
  el('btn-mute').textContent = muted ? '🔇 Muted' : '🔊 Sound';

  const orderCard = el('order-card');
  orderCard.classList.toggle('hidden', !inBattle);
  if (inBattle) {
    const rows = [...aliveUnits(state, 'player'), ...aliveUnits(state, 'enemy')].map((u) => {
      const status = u.side === 'enemy' ? '' : u.acted ? '✓ done' : '● ready';
      const cd = CLASSES[u.cls].ability && u.cooldown > 0 ? ` ★${u.cooldown}` : '';
      return `<div class="order-row ${u.acted && u.side === 'player' ? 'acted' : ''} ${u.side === 'enemy' ? 'foe' : ''}">
        <span>${u.side === 'player' ? '⚑' : '☠'} ${u.name}${cd}</span>
        <span class="hp">${u.hp}/${u.maxHp} ${status}</span></div>`;
    });
    el('turn-order').innerHTML = rows.join('');
  }

  if (state.log.length !== lastLogLength) {
    lastLogLength = state.log.length;
    const log = el('log');
    log.innerHTML = state.log.map((entry) =>
      `<div class="${entry.kind || ''}">${entry.text}</div>`).join('');
    log.scrollTop = log.scrollHeight;
  }
}
