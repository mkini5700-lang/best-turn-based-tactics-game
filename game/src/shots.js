// Screenshot staging (?shot=1..4): real battle states reached by placing the
// actual units mid-campaign, then letting the normal renderer draw them.
import { startBattle, logLine } from './state.js';

function place(state, cls, x, y, hp = null) {
  const unit = state.units.find((u) => u.cls === cls && u.alive && u.px === u.x && !u._placed);
  const target = unit || state.units.find((u) => u.cls === cls);
  target.x = x; target.y = y; target.px = x; target.py = y;
  if (hp != null) target.hp = hp;
  target._placed = true;
  return target;
}

function clearPlaced(state) {
  for (const u of state.units) delete u._placed;
}

export function applyShot(state, shot) {
  if (shot === 2) {
    // Title screen over the mustered party at Ember Ford.
    startBattle(state, 0);
    state.screen = 'title';
    state.log = [{ text: 'The banner is raised. Three battles await.', kind: 'head' }];
    return;
  }
  if (shot === 1) {
    // Cover: mid-battle at the bridge, archer selected, forecast on the brute.
    startBattle(state, 0);
    state.round = 3;
    const archer = place(state, 'archer', 4, 2, 17);
    place(state, 'knight', 4, 3, 26);
    place(state, 'mage', 3, 3, 20);
    place(state, 'cleric', 3, 5, 24);
    const brute = place(state, 'brute', 6, 3, 24);
    place(state, 'skirmisher', 7, 2, 22);
    place(state, 'hexer', 8, 5, 20);
    place(state, 'skirmisher', 7, 6, 15);
    clearPlaced(state);
    state.selectedId = archer.id;
    state.hover = { x: brute.x, y: brute.y };
    state.hoverUnitId = brute.id;
    state.message = 'Wren has the brute in her sights — check the forecast, then click to loose!';
    logLine(state, 'Ser Aldric holds the bridgehead.');
    logLine(state, 'Wren draws her bow from the treeline…');
    return;
  }
  if (shot === 3) {
    // Thornwood: mage aiming a Fireball at a clustered coven.
    startBattle(state, 1);
    state.round = 4;
    const mage = place(state, 'mage', 5, 4, 16);
    place(state, 'knight', 4, 4, 29);
    place(state, 'archer', 3, 3, 22);
    place(state, 'cleric', 4, 5, 21);
    const brute = place(state, 'brute', 8, 4, 30);
    place(state, 'hexer', 7, 4, 20);
    place(state, 'skirmisher', 8, 5, 22);
    place(state, 'hexer', 9, 2, 14);
    place(state, 'skirmisher', 7, 7, 22);
    clearPlaced(state);
    state.selectedId = mage.id;
    state.mode = 'ability';
    state.hover = { x: brute.x, y: brute.y };
    state.hoverUnitId = brute.id;
    state.message = 'Fireball! The 3x3 blast catches brute, hexer and skirmisher together.';
    logLine(state, 'The coven clusters in the hollow — a mage\'s dream.');
    return;
  }
  if (shot === 4) {
    // Campaign victory after the Ashen Keep.
    startBattle(state, 2);
    state.round = 6;
    state.totalRounds = 13;
    state.kills = 15;
    place(state, 'knight', 6, 3, 18);
    place(state, 'archer', 5, 4, 14);
    place(state, 'mage', 5, 3, 11);
    place(state, 'cleric', 6, 4, 19);
    for (const foe of state.units.filter((u) => u.side === 'enemy')) {
      foe.alive = false; foe.hp = 0; foe.fade = 0;
    }
    clearPlaced(state);
    state.screen = 'victory';
    state.log = [
      { text: 'The last wraith unravels into ash.', kind: 'kill' },
      { text: '🏆 Campaign complete — the banner stands!', kind: 'head' },
    ];
  }
}
