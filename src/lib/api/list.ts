import { api } from './client';
import { ListEntry, ContentType } from '@/types';

export const listApi = {
  getUserList: (
    username: string,
    filters: { type?: ContentType; genre?: string; year?: number } = {},
  ) => {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.genre) params.set('genre', filters.genre);
    if (filters.year) params.set('year', String(filters.year));
    const qs = params.toString();
    return api.get<ListEntry[]>(`/list/${username}${qs ? `?${qs}` : ''}`);
  },

  addToList: (contentItemId: string) =>
    api.post<{ id: string }>('/reviews', { contentItemId }),

  reorder: (orderedEntryIds: string[]) =>
    api.patch<void>('/list/reorder', { orderedEntryIds }),

  getHistory: (username: string) =>
    api.get<Array<{
      id: string;
      contentItemId: string;
      contentItem: any;
      fromPosition: number | null;
      toPosition: number | null;
      changedAt: string;
    }>>(`/list/${username}/history`),
};
