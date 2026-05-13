import apiClient from './apiClient';
import { AuthResponse, User } from '../types/auth';

export const login = async (data: any): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/login', data);
  // Backend returns AuthResponse directly
  return response.data;
};

export const register = async (data: any): Promise<AuthResponse> => {
  const response = await apiClient.post<AuthResponse>('/auth/register', data);
  // Backend returns AuthResponse directly
  return response.data;
};

export const getMe = async (): Promise<User> => {
  const response = await apiClient.get<User>('/auth/me');
  // Backend returns User directly
  return response.data;
};

export const updateProfile = async (id: string, data: any): Promise<User> => {
  const response = await apiClient.put(`/users/${id}`, data);
  return response.data.user;
};
