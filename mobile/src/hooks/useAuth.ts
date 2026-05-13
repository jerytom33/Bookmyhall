import { useMutation, useQuery } from '@tanstack/react-query';
import { login, register, getMe } from '../api/auth';
import { useAuthStore } from '../store/useAuthStore';
import { AuthResponse } from '../types/auth';

export const useLogin = () => {
  const { setAccessToken, setRefreshToken, setUser } = useAuthStore();

  return useMutation({
    mutationFn: login,
    onSuccess: (data: AuthResponse) => {
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      setUser(data.user);
    },
  });
};

export const useRegister = () => {
  const { setAccessToken, setRefreshToken, setUser } = useAuthStore();

  return useMutation({
    mutationFn: register,
    onSuccess: (data: AuthResponse) => {
      setAccessToken(data.accessToken);
      setRefreshToken(data.refreshToken);
      setUser(data.user);
    },
  });
};

export const useMe = () => {
  const { accessToken, setUser } = useAuthStore();

  return useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    enabled: !!accessToken,
  });
};
