export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: 'customer' | 'venue_owner' | 'admin';
  avatarUrl?: string;
  createdAt: number;
  updatedAt: number;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}
