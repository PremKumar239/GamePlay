import { describe, expect, it } from 'vitest';
import { brandBannerSlideAt, categoryBannerPhase, pickRandomBannerIndex } from '@/lib/category-banner-sequence';

const group = {
  console: 'console',
  games: 'games',
  controllers: 'controllers',
  randomPool: ['gift', 'collection', 'ps4'],
};

describe('Category banner sequence', () => {
  it('keeps console, games, and controllers together before a random banner', () => {
    expect(categoryBannerPhase(0)).toBe('console');
    expect(categoryBannerPhase(1)).toBe('games');
    expect(categoryBannerPhase(2)).toBe('controllers');
    expect(categoryBannerPhase(3)).toBe('random');
    expect(categoryBannerPhase(4)).toBe('console');
  });

  it('plays the first three brand banners in order without a random interruption', () => {
    expect(brandBannerSlideAt(group, 0, 2)).toBe('console');
    expect(brandBannerSlideAt(group, 1, 2)).toBe('games');
    expect(brandBannerSlideAt(group, 2, 2)).toBe('controllers');
    expect(brandBannerSlideAt(group, 3, 2)).toBe('ps4');
    expect(brandBannerSlideAt(group, 4, 0)).toBe('console');
  });

  it('picks a random pool index inside the available banners', () => {
    expect(pickRandomBannerIndex(3, () => 0)).toBe(0);
    expect(pickRandomBannerIndex(3, () => 0.99)).toBe(2);
    expect(pickRandomBannerIndex(0, () => 0.5)).toBe(0);
  });
});
