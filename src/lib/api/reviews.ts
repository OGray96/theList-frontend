import { api } from './client';
import { Review } from '@/types';

export const reviewsApi = {
  getRecent: (opts: { page?: number; limit?: number; type?: string; criticOnly?: boolean } = {}) => {
    const params = new URLSearchParams();
    if (opts.page) params.set('page', String(opts.page));
    if (opts.limit) params.set('limit', String(opts.limit));
    if (opts.type) params.set('type', opts.type);
    if (opts.criticOnly) params.set('criticOnly', 'true');
    const qs = params.toString();
    return api.get<Review[]>(`/reviews${qs ? `?${qs}` : ''}`);
  },

  getFeed: (opts: { type?: string; page?: number } = {}) => {
    const params = new URLSearchParams();
    if (opts.type) params.set('type', opts.type);
    if (opts.page) params.set('page', String(opts.page));
    const qs = params.toString();
    return api.get<Review[]>(`/reviews/feed${qs ? `?${qs}` : ''}`);
  },

  getOne: (id: string) => api.get<Review>(`/reviews/${id}`),

  create: (data: {
    contentItemId: string;
    body?: string;
    dateReviewed: string;
    position?: number;
  }) => api.post<Review>('/reviews', data),

  update: (id: string, data: { body?: string; dateReviewed?: string }) =>
    api.patch<Review>(`/reviews/${id}`, data),

  delete: (id: string) => api.delete<void>(`/reviews/${id}`),
};
