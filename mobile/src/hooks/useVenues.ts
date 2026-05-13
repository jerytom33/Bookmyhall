import { useQuery } from '@tanstack/react-query';
import { getVenues, getVenueById, getCategories, getEvents } from '../api/venues';

export const useVenues = (params?: any) => {
  return useQuery({
    queryKey: ['venues', params],
    queryFn: () => getVenues(params),
  });
};

export const useVenue = (id: string) => {
  return useQuery({
    queryKey: ['venue', id],
    queryFn: () => getVenueById(id),
    enabled: !!id,
  });
};

export const useCategories = () => {
  return useQuery({
    queryKey: ['categories'],
    queryFn: getCategories,
  });
};

export const useEvents = () => {
  return useQuery({
    queryKey: ['events'],
    queryFn: getEvents,
  });
};
