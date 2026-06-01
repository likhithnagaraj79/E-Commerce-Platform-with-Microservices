import api from './api';
import { AuthResponse } from '../types';

export const authService = {
  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/api/v1/auth/register', data);
    return res.data;
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/api/v1/auth/login', { email, password });
    return res.data;
  },

  async logout(userId: string): Promise<void> {
    await api.post('/api/v1/auth/logout', null, {
      headers: { 'X-User-Id': userId },
    });
    localStorage.clear();
  },

  async refreshToken(refreshToken: string): Promise<AuthResponse> {
    const res = await api.post<AuthResponse>('/api/v1/auth/refresh', { refreshToken });
    return res.data;
  },
};
