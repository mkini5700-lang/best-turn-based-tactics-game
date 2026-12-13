// Unit class definitions: stats, weapons and signature abilities.
export const CLASSES = {
  knight: {
    label: 'Knight', name: 'Ser Aldric', hp: 34, atk: 11, def: 4, move: 4,
    rangeMin: 1, rangeMax: 1, weapon: 'Longsword',
    ability: { id: 'cleave', name: 'Cleave', cooldown: 3, power: 8,
      text: 'Hit every adjacent enemy for 8 damage. No counterattack.' },
    blurb: 'Armored front line. Holds bridges and chokes.',
  },
  archer: {
    label: 'Archer', name: 'Wren', hp: 22, atk: 10, def: 1, move: 4,
    rangeMin: 2, rangeMax: 3, weapon: 'Longbow',
    ability: { id: 'piercing', name: 'Piercing Shot', cooldown: 3, power: 9,
      text: 'Arrow flies in a straight line up to 4 tiles, hitting every enemy in it. Ignores forest cover.' },
    blurb: 'Long range. Deadly from a hill (+1 range).',
  },
  mage: {
    label: 'Mage', name: 'Ilya', hp: 20, atk: 12, def: 0, move: 3,
    rangeMin: 1, rangeMax: 3, weapon: 'Ember Bolt',
    ability: { id: 'fireball', name: 'Fireball', cooldown: 3, power: 9,
      text: 'Blast a 3x3 area within 3 tiles for 9 damage to every enemy inside. Allies are spared.' },
    blurb: 'Fragile artillery. Fireball breaks clustered foes.',
  },
  cleric: {
    label: 'Cleric', name: 'Sister Mira', hp: 24, atk: 7, def: 2, move: 4,
    rangeMin: 1, rangeMax: 2, weapon: 'Smite',
    ability: { id: 'heal', name: 'Mend', cooldown: 2, power: 13,
      text: 'Restore 13 HP to an ally within 3 tiles (or herself).' },
    blurb: 'Healer first, smiter second. Keep her alive.',
  },
  brute: {
    label: 'Brute', name: 'Brute', hp: 36, atk: 12, def: 3, move: 3,
    rangeMin: 1, rangeMax: 1, weapon: 'Maul',
    ability: null, blurb: 'Slow, tanky, hits like a falling gate.',
  },
  skirmisher: {
    label: 'Skirmisher', name: 'Skirmisher', hp: 22, atk: 9, def: 1, move: 5,
    rangeMin: 1, rangeMax: 1, weapon: 'Twin Knives',
    ability: null, blurb: 'Fast flanker. +3 damage when an ally stands beside its target.',
  },
  hexer: {
    label: 'Hexer', name: 'Hexer', hp: 20, atk: 10, def: 0, move: 3,
    rangeMin: 2, rangeMax: 3, weapon: 'Hex Bolt',
    ability: { id: 'curse', name: 'Wither', cooldown: 3, power: 3,
      text: 'Curse: target loses 3 ATK for 2 rounds.' },
    blurb: 'Ranged caster. Withers your strongest hitter.',
  },
  wraith: {
    label: 'Wraith', name: 'Wraith', hp: 24, atk: 11, def: 1, move: 5,
    rangeMin: 1, rangeMax: 1, weapon: 'Soul Rend',
    ability: null, blurb: 'Drifts over any terrain and drains life with each hit.',
  },
};

export const PARTY_ORDER = ['knight', 'archer', 'mage', 'cleric'];

let nextId = 1;
export function makeUnit(cls, side, x, y, nameSuffix = '') {
  const c = CLASSES[cls];
  return {
    id: nextId++, cls, side, x, y,
    name: c.name + nameSuffix,
    label: c.label,
    hp: c.hp, maxHp: c.hp, atk: c.atk, def: c.def, move: c.move,
    rangeMin: c.rangeMin, rangeMax: c.rangeMax,
    acted: false, hasMoved: false, alive: true,
    cooldown: 0, curseTurns: 0,
    px: x, py: y, flash: 0, fade: 1, lungeX: 0, lungeY: 0,
  };
}

export function effectiveAtk(unit) {
  return Math.max(1, unit.atk - (unit.curseTurns > 0 ? 3 : 0));
}
