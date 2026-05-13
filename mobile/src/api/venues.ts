import apiClient from './apiClient';
import { Venue, Category, Event } from '../types/venue';

export const getVenues = async (params?: any): Promise<{ data: Venue[]; pagination: any }> => {
  try {
    const response = await apiClient.get('/venues', { params });
    return response.data;
  } catch (error) {
    // Return mock data for development if backend is not ready
    return {
      data: [
        {
          id: '1',
          ownerId: 'owner1',
          name: 'The Grand Crystal Ballroom',
          description: 'A luxurious ballroom with crystal chandeliers and a spacious dance floor.',
          address: '123 Elite Ave',
          city: 'Manhattan',
          state: 'NY',
          zipCode: '10001',
          capacity: 500,
          pricePerHour: 450,
          amenities: ['Catering', 'Audio/Visual', 'Parking', 'WiFi'],
          isActive: true,
          images: [{ id: 'img1', venueId: '1', imageUrl: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&q=80&w=1000', isPrimary: 1, createdAt: Date.now() }],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        {
          id: '2',
          ownerId: 'owner2',
          name: 'Skyline Terrace & Lounge',
          description: 'Breathtaking views of the city skyline from our premium rooftop lounge.',
          address: '456 Highview St',
          city: 'Brooklyn',
          state: 'NY',
          zipCode: '11201',
          capacity: 150,
          pricePerHour: 300,
          amenities: ['Bar Service', 'Outdoor Seating', 'Live Music Setup'],
          isActive: true,
          images: [{ id: 'img2', venueId: '2', imageUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&q=80&w=1000', isPrimary: 1, createdAt: Date.now() }],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }
      ],
      pagination: { total: 2, limit: 10, offset: 0, hasMore: false }
    };
  }
};

export const getVenueById = async (id: string): Promise<Venue> => {
  const response = await apiClient.get(`/venues/${id}`);
  // Backend returns venue object directly
  return response.data;
};

export const getCategories = async (): Promise<Category[]> => {
  return [
    { id: '1', name: 'Ballroom' },
    { id: '2', name: 'Rooftop' },
    { id: '3', name: 'Garden' },
    { id: '4', name: 'Hall' },
    { id: '5', name: 'Saloon' },
    { id: '6', name: 'Terrace' },
    { id: '7', name: 'Lounge' },
    { id: '8', name: 'Banquet Hall' },
    { id: '9', name: 'Conference Room' },
    { id: '10', name: 'Private Room' },
  ];
};

export const getEvents = async (params?: any): Promise<Event[]> => {
  try {
    const response = await apiClient.get('/events', { params });
    // Assuming events returns { data: [...], pagination: { ... } } or just array
    // Backend implementation for GET /api/events:
    // return { data: results, pagination: { ... } };
    return response.data.data;
  } catch (error) {
    return [
      {
        id: 'e1',
        venueId: '1',
        organizerId: 'org1',
        title: 'Summer Jazz Night',
        eventType: 'Music',
        startTime: Date.now() + 86400000,
        endTime: Date.now() + 86400000 + 10800000,
        expectedAttendees: 100,
        ticketPrice: 25,
        maxCapacity: 500,
        isPublic: true,
        status: 'published',
        imageUrl: 'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&q=80&w=1000',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    ];
  }
};
