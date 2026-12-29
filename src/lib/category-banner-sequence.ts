export const CATEGORY_BANNER_INTERVAL_MS = 3000;
export const CATEGORY_BANNER_PHASES = ['console', 'games', 'controllers', 'random'] as const;

export type CategoryBannerPhase = (typeof CATEGORY_BANNER_PHASES)[number];

export function categoryBannerPhase(tick: number): CategoryBannerPhase {
  const index = ((tick % CATEGORY_BANNER_PHASES.length) + CATEGORY_BANNER_PHASES.length) % CATEGORY_BANNER_PHASES.length;
  return CATEGORY_BANNER_PHASES[index]!;
}

export function pickRandomBannerIndex(length: number, random: () => number = Math.random): number {
  if (length <= 0) return 0;
  return Math.floor(random() * length);
}

export function brandBannerSlideAt<T>(
  sequence: { console: T; games: T; controllers: T; randomPool: readonly T[] },
  tick: number,
  randomIndex: number,
): T {
  const phase = categoryBannerPhase(tick);
  if (phase === 'console') return sequence.console;
  if (phase === 'games') return sequence.games;
  if (phase === 'controllers') return sequence.controllers;
  if (!sequence.randomPool.length) return sequence.console;
  return sequence.randomPool[randomIndex % sequence.randomPool.length]!;
}
