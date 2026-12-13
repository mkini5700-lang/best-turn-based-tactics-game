// Deterministic seeded RNG (mulberry32) so battles and staging are reproducible.
export function createRng(seed) {
  let a = (seed >>> 0) || 1;
  return function nextRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw !== 0 ? raw : 20261214;
}

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = Number(params.get('shot'));
  return Number.isInteger(raw) && raw >= 1 && raw <= 4 ? raw : 0;
}

export function fastFromUrl() {
  return new URLSearchParams(window.location.search).get('fast') === '1';
}
