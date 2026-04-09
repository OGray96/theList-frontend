import { api } from './client';
import { User } from '@/types';

export const usersApi = {
  getProfile: (username: string) =>
    api.get<{ user: User }>(`/users/${username}`),

  getCritics: () => api.get<User[]>('/users/critics'),

  getAll: () => api.get<User[]>('/users'),

  setCritic: (username: string, isCritic: boolean) =>
    api.patch<{ user: User }>(`/users/${username}/critic`, { isCritic }),

  follow: (username: string) =>
    api.post<void>(`/users/${username}/follow`, {}),

  unfollow: (username: string) =>
    api.delete<void>(`/users/${username}/follow`),

  getFollowStatus: (username: string) =>
    api.get<{ isFollowing: boolean }>(`/users/${username}/follow-status`),

  getFollowing: (username: string) =>
    api.get<User[]>(`/users/${username}/following`),
};
