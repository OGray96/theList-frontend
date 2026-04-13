import { api } from './client';
import { User } from '@/types';

export const usersApi = {
  getProfile: (username: string) =>
    api.get<{ user: User }>(`/users/${username}`),

  getCritics: () => api.get<User[]>('/users/critics'),

  getAll: () => api.get<User[]>('/users'),

  getFeatured: () => api.get<User | null>('/users/featured'),

  setCritic: (username: string, isCritic: boolean) =>
    api.patch<{ user: User }>(`/users/${username}/critic`, { isCritic }),

  setFeatured: (username: string, isFeatured: boolean) =>
    api.patch<{ user: User }>(`/users/${username}/featured`, { isFeatured }),

  follow: (username: string) =>
    api.post<void>(`/users/${username}/follow`, {}),

  unfollow: (username: string) =>
    api.delete<void>(`/users/${username}/follow`),

  getFollowStatus: (username: string) =>
    api.get<{ isFollowing: boolean }>(`/users/${username}/follow-status`),

  getFollowing: (username: string) =>
    api.get<User[]>(`/users/${username}/following`),
};
