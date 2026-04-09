import { api } from './client';
import { User } from '@/types';

export const authApi = {
  register: (data: {
    username: string;
    email: string;
    password: string;
  }) => api.post<{ user: User }>('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post<{ user: User }>('/auth/login', data),

  logout: () => api.post<void>('/auth/logout', {}),

  me: () => api.get<{ user: User }>('/auth/me'),
};
