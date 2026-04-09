import { ContentType } from '@/types';

export const GENRES_BY_TYPE: Record<ContentType | 'shared', string[]> = {
  shared: [
    'Action',
    'Adventure',
    'Animation',
    'Comedy',
    'Crime',
    'Documentary',
    'Drama',
    'Fantasy',
    'Horror',
    'Musical',
    'Mystery',
    'Romance',
    'Sci-Fi',
    'Thriller',
    'Western',
    'Anime',
  ],
  [ContentType.MOVIE]: ['Biopic', 'Noir', 'Short Film', 'Silent'],
  [ContentType.TV]: [
    'Mini-Series',
    'Reality',
    'Talk Show',
    'Soap Opera',
    'Docuseries',
    'Limited Series',
  ],
  [ContentType.VIDEO_GAME]: [
    'RPG',
    'Strategy',
    'Sports',
    'Simulation',
    'Puzzle',
    'Platformer',
    'Fighting',
    'Shooter',
    'Stealth',
    'Survival',
    'Open World',
    'Indie',
  ],
};

export function getGenresForType(type: ContentType): string[] {
  return [...GENRES_BY_TYPE.shared, ...(GENRES_BY_TYPE[type] ?? [])].sort();
}
