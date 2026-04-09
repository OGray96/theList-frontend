import { api } from './client';
import { ContentItem, ContentType } from '@/types';

export interface ExternalResult {
  title: string;
  type: ContentType;
  releaseYear: number | null;
  genres: string[];
  coverImageUrl: string | null;
  description: string | null;
  externalId: string;
}

export const contentApi = {
  search: (params: {
    search?: string;
    type?: ContentType;
    genre?: string;
    year?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.type) qs.set('type', params.type);
    if (params.genre) qs.set('genre', params.genre);
    if (params.year) qs.set('year', String(params.year));
    return api.get<ContentItem[]>(`/content?${qs.toString()}`);
  },

  searchExternal: (q: string, type: ContentType) =>
    api.get<ExternalResult[]>(
      `/content/search-external?q=${encodeURIComponent(q)}&type=${type}`,
    ),

  getOne: (id: string) => api.get<ContentItem>(`/content/${id}`),

  getStats: (id: string) =>
    api.get<{
      contentItem: ContentItem;
      stats: { min: number; max: number; median: number; reviewCount: number };
      entries: any[];
    }>(`/content/${id}/stats`),

  create: (data: {
    title: string;
    type: ContentType;
    releaseYear: number;
    description?: string;
    coverImageUrl?: string;
    genres?: string[];
  }) => api.post<ContentItem>('/content', data),

  update: (id: string, data: Partial<{
    title: string;
    type: ContentType;
    releaseYear: number;
    description: string;
    coverImageUrl: string;
    genres: string[];
  }>) => api.patch<ContentItem>(`/content/${id}`, data),

  updateGenres: (id: string, genres: string[]) =>
    api.patch<ContentItem>(`/content/${id}/genres`, { genres }),

  delete: (id: string) => api.delete<void>(`/content/${id}`),
};
