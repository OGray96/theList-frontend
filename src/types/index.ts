export enum ContentType {
  MOVIE = 'Movie',
  TV = 'TV',
  VIDEO_GAME = 'VideoGame',
}

export interface Genre {
  id: string;
  name: string;
}

export interface ContentItem {
  id: string;
  title: string;
  type: ContentType;
  releaseYear: number;
  description: string | null;
  coverImageUrl: string | null;
  genres: Genre[];
  createdAt: string;
}

export interface User {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  isAdmin: boolean;
  isCritic: boolean;
  isFeatured: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  body: string;
  dateReviewed: string;
  reviewerId: string;
  reviewer?: User;
  contentItemId: string;
  contentItem: ContentItem;
  listEntry?: ListEntry;
  createdAt: string;
  updatedAt: string;
}

export interface ListEntry {
  id: string;
  position: number;
  userId: string;
  contentItemId: string;
  contentItem: ContentItem;
  review: Review | null;
  createdAt: string;
}
