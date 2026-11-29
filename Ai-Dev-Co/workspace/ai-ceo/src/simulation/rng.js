// Seeded integer PRNG. The state carries its own seed, so a replay of the same
// commands from the same state always produces the same world (GDD §19.3).

/** Advance the state's seed and return a float in [0, 1). */
export function random(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0;
  return s.seed / 4294967296;
}

/** Float in [min, max). */
export const between = (s, min, max) => min + random(s) * (max - min);

/** Integer in [min, max] inclusive. */
export const intBetween = (s, min, max) => Math.floor(min + random(s) * (max - min + 1));

/** Probability test. */
export const chance = (s, probability) => random(s) < probability;

/** Deterministic element pick. */
export const pick = (s, list) => list[Math.min(list.length - 1, Math.floor(random(s) * list.length))];

/** Weighted pick from [{ weight, ...rest }]. */
export function weighted(s, list) {
  const total = list.reduce((a, item) => a + (item.weight || 1), 0);
  let roll = random(s) * total;
  for (const item of list) { roll -= (item.weight || 1); if (roll <= 0) return item; }
  return list[list.length - 1];
}

/** Approximate normal noise, centred on 0. */
export const noise = (s, spread = 1) => (random(s) + random(s) + random(s) - 1.5) * spread;
