// Campaign and battle state. Pure data + transitions; rendering lives elsewhere.
import { MAPS } from './maps.js';
import { PARTY_ORDER, makeUnit } from './units.js';
import { createRng } from './random.js';

export function createState(seed) {
  return {
    seed,
    rng: createRng(seed),
    screen: 'title', // title | battle | victory | defeat
    battleIndex: 0,
    map: MAPS[0],
    units: [],
    round: 1,
    phase: 'player', // player | enemy
    selectedId: null,
    mode: 'idle', // idle | ability (targeting signature ability)
    hover: null, // {x, y}
    undoSnapshot: null, // {unitId, x, y} before a move that has not acted yet
    animating: false,
    floaters: [], // floating damage/heal numbers
    projectiles: [],
    particles: [],
    log: [],
    kills: 0,
    totalRounds: 0,
    banner: '',
    bannerUntil: 0,
    message: '',
  };
}

export function logLine(state, text, kind = '') {
  state.log.push({ text, kind });
  if (state.log.length > 80) state.log.splice(0, state.log.length - 80);
}

export function aliveUnits(state, side) {
  return state.units.filter((u) => u.alive && (!side || u.side === side));
}

export function selectedUnit(state) {
  return state.units.find((u) => u.id === state.selectedId && u.alive) || null;
}

// Start a battle. Party HP carries over between battles (partially restored).
export function startBattle(state, battleIndex, carryHp = null) {
  const map = MAPS[battleIndex];
  state.battleIndex = battleIndex;
  state.map = map;
  state.screen = 'battle';
  state.round = 1;
  state.phase = 'player';
  state.selectedId = null;
  state.mode = 'idle';
  state.hover = null;
  state.undoSnapshot = null;
  state.animating = false;
  state.floaters = [];
  state.projectiles = [];
  state.particles = [];

  const party = PARTY_ORDER.map((cls, i) => {
    const [x, y] = map.party[i];
    const unit = makeUnit(cls, 'player', x, y);
    if (carryHp && carryHp[cls] != null) {
      // Survivors recover half their missing HP; the fallen return at 40%.
      const before = carryHp[cls];
      unit.hp = before > 0
        ? Math.min(unit.maxHp, before + Math.ceil((unit.maxHp - before) / 2))
        : Math.ceil(unit.maxHp * 0.4);
    }
    return unit;
  });

  const counts = {};
  const foes = map.foes.map((f) => {
    counts[f.cls] = (counts[f.cls] || 0) + 1;
    return makeUnit(f.cls, 'enemy', f.x, f.y, ` ${counts[f.cls]}`);
  });

  state.units = [...party, ...foes];
  logLine(state, `— ${map.name} —`, 'head');
  logLine(state, map.intro);
  logLine(state, `Objective: ${map.objective}. Your move, commander.`, 'head');
}

export function partyHpSnapshot(state) {
  const snap = {};
  for (const u of state.units) {
    if (u.side === 'player') snap[u.cls] = u.alive ? u.hp : 0;
  }
  return snap;
}

export function checkBattleEnd(state) {
  if (state.screen !== 'battle') return null;
  if (aliveUnits(state, 'enemy').length === 0) return 'won';
  if (aliveUnits(state, 'player').length === 0) return 'lost';
  return null;
}

export function scoreLine(state) {
  const survivors = aliveUnits(state, 'player').length;
  return { survivors, kills: state.kills, rounds: state.totalRounds + state.round };
}
