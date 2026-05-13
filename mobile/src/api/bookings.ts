import apiClient from './apiClient';
import { Booking } from '../types/booking';

export const getBookings = async (params?: any): Promise<{ data: Booking[]; pagination: any }> => {
  try {
    const response = await apiClient.get('/bookings', { params });
    // Assuming backend returns { data: [...], pagination: { ... } } for list
    // Backend implementation: return { data: results, pagination: { ... } };
    return response.data;
  } catch (error) {
    return { data: [], pagination: { total: 0, limit: 20, offset: 0, hasMore: false } };
  }
};

export const getBookingById = async (id: string): Promise<Booking> => {
  const response = await apiClient.get(`/bookings/${id}`);
  return response.data;
};

export const createBooking = async (data: any): Promise<Booking> => {
  const response = await apiClient.post('/bookings', data);
  return response.data;
};

export const cancelBooking = async (id: string): Promise<void> => {
  await apiClient.delete(`/bookings/${id}`);
};
