// Seeded random numbers for Dewloom Almanac (mulberry32): every staged
// screenshot and every deterministic autopilot run uses the same seed, so a
// scene replays exactly the same way every time it is opened.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element from a list with a seeded random function.
export function pickSeeded(random, list) {
  return list[Math.floor(random() * list.length)];
}
