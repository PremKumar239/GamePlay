import promoPs5Lifestyle from '@/assets/promo/promo-ps5-lifestyle.jpg';
import promoPlaystationCollection from '@/assets/promo/promo-playstation-collection.jpg';
import promoPs4Consoles from '@/assets/promo/promo-ps4-consoles.jpg';
import promoPlaystationGames from '@/assets/promo/promo-playstation-games.jpg';
import promoXboxSeries from '@/assets/promo/promo-xbox-series.jpg';
import promoXboxSeriesX from '@/assets/promo/promo-xbox-series-x.jpg';
import promoXboxCollection from '@/assets/promo/promo-xbox-collection.jpg';
import promoXboxPower from '@/assets/promo/promo-xbox-power.jpg';
import promoDualsense from '@/assets/promo/promo-dualsense.jpg';
import promoXboxControllers from '@/assets/promo/promo-xbox-controllers.jpg';
import promoPs4Controllers from '@/assets/promo/promo-ps4-controllers.jpg';
import promoNintendoSwitch from '@/assets/promo/promo-nintendo-switch.jpg';
import promoNintendoGames from '@/assets/promo/promo-nintendo-games.jpg';
import promoNintendoControllers from '@/assets/promo/promo-nintendo-controllers.jpg';
import promoGiftCards from '@/assets/promo/promo-gift-cards.jpg';
import promoMetaQuest from '@/assets/promo/promo-meta-quest.jpg';
import promoMetaGames from '@/assets/promo/promo-meta-games.jpg';
import promoMetaControllers from '@/assets/promo/promo-meta-controllers.jpg';
import promoXboxGames from '@/assets/promo/promo-xbox-games.jpg';
import promoPlaystationGamesLifestyle from '@/assets/promo/promo-playstation-games-lifestyle.jpg';
import promoXboxControllersLifestyle from '@/assets/promo/promo-xbox-controllers-lifestyle.jpg';
import promoXboxGamesLifestyle from '@/assets/promo/promo-xbox-games-lifestyle.jpg';

export type CategoryBannerSlide = {
  image: string;
  alt: string;
  category: string;
  sub?: string;
};

export type BrandBannerGroup = {
  brand: string;
  console: CategoryBannerSlide;
  games: CategoryBannerSlide;
  controllers: CategoryBannerSlide;
  randomPool: readonly CategoryBannerSlide[];
};

const playstationConsole: CategoryBannerSlide = { image: promoPs5Lifestyle, alt: 'PlayStation 5 consoles, controllers and games', category: 'PlayStation', sub: 'Consoles' };
const playstationGames: CategoryBannerSlide = { image: promoXboxControllers, alt: 'PlayStation games — action, adventure and sports', category: 'PlayStation', sub: 'Games' };
const playstationControllers: CategoryBannerSlide = { image: promoPlaystationGames, alt: 'PlayStation 5 DualSense controllers', category: 'PlayStation', sub: 'Controllers' };
const xboxConsole: CategoryBannerSlide = { image: promoXboxSeriesX, alt: 'Xbox Series X and S next-gen consoles', category: 'Xbox', sub: 'Consoles' };
const xboxGames: CategoryBannerSlide = { image: promoXboxGamesLifestyle, alt: 'Xbox games — latest releases and classics', category: 'Xbox' };
const xboxControllers: CategoryBannerSlide = { image: promoXboxControllersLifestyle, alt: 'Xbox wireless controllers', category: 'Xbox', sub: 'Controllers' };
const nintendoConsole: CategoryBannerSlide = { image: promoNintendoSwitch, alt: 'Nintendo Switch consoles and games', category: 'Nintendo', sub: 'Consoles' };
const nintendoGames: CategoryBannerSlide = { image: promoNintendoGames, alt: 'Nintendo games — action, adventure and party', category: 'Nintendo', sub: 'Games' };
const nintendoControllers: CategoryBannerSlide = { image: promoNintendoControllers, alt: 'Nintendo Joy-Con and Pro controllers', category: 'Nintendo', sub: 'Controllers' };
const metaConsole: CategoryBannerSlide = { image: promoMetaQuest, alt: 'Meta Quest and smart glasses', category: 'Meta', sub: 'Consoles' };
const metaGames: CategoryBannerSlide = { image: promoMetaGames, alt: 'Meta Quest virtual reality titles', category: 'Meta', sub: 'Games' };
const metaControllers: CategoryBannerSlide = { image: promoMetaControllers, alt: 'Meta Quest Touch controllers', category: 'Meta', sub: 'Accessories' };

export const categoryBannerRandomPool: readonly CategoryBannerSlide[] = [
  playstationConsole,
  playstationGames,
  playstationControllers,
  xboxConsole,
  xboxGames,
  xboxControllers,
  nintendoConsole,
  nintendoGames,
  nintendoControllers,
  metaConsole,
  metaGames,
  metaControllers,
  { image: promoPlaystationCollection, alt: 'PlayStation collection — consoles, controllers and games', category: 'PlayStation' },
  { image: promoPs4Consoles, alt: 'PlayStation 4 Slim and Pro consoles', category: 'PlayStation', sub: 'Consoles' },
  { image: promoGiftCards, alt: 'PlayStation 5 next-gen consoles', category: 'PlayStation', sub: 'Consoles' },
  { image: promoXboxPower, alt: 'PlayStation games — action, adventure and sports', category: 'PlayStation', sub: 'Games' },
  { image: promoPs4Controllers, alt: 'PlayStation 4 DualShock 4 controllers', category: 'PlayStation', sub: 'Controllers' },
  { image: promoXboxSeries, alt: 'Xbox Series X and S consoles', category: 'Xbox', sub: 'Consoles' },
  { image: promoXboxCollection, alt: 'Xbox collection — consoles, controllers and games', category: 'Xbox' },
  { image: promoDualsense, alt: 'Xbox games and Game Pass titles', category: 'Xbox' },
  { image: promoPlaystationGamesLifestyle, alt: 'Xbox wireless controllers', category: 'Xbox', sub: 'Controllers' },
  { image: promoXboxGames, alt: 'Digital gift cards — Steam, PSN, Xbox and Nintendo', category: 'Gift Cards' },
];

export const categoryBrandBanners: readonly BrandBannerGroup[] = [
  { brand: 'PlayStation', console: playstationConsole, games: playstationGames, controllers: playstationControllers, randomPool: categoryBannerRandomPool },
  { brand: 'Xbox', console: xboxConsole, games: xboxGames, controllers: xboxControllers, randomPool: categoryBannerRandomPool },
  { brand: 'Nintendo', console: nintendoConsole, games: nintendoGames, controllers: nintendoControllers, randomPool: categoryBannerRandomPool },
  { brand: 'Meta', console: metaConsole, games: metaGames, controllers: metaControllers, randomPool: categoryBannerRandomPool },
];

export function brandBannerSlides(group: BrandBannerGroup): CategoryBannerSlide[] {
  const seen = new Set<string>();
  const slides: CategoryBannerSlide[] = [];
  for (const slide of [group.console, group.games, group.controllers, ...group.randomPool]) {
    if (seen.has(slide.image)) continue;
    seen.add(slide.image);
    slides.push(slide);
  }
  return slides;
}
