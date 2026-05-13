export interface Venue {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  latitude?: number;
  longitude?: number;
  capacity: number;
  pricePerHour: number;
  amenities: string[];
  rules?: string;
  isActive: boolean;
  images: VenueImage[];
  createdAt: number;
  updatedAt: number;
}

export interface VenueImage {
  id: string;
  venueId: string;
  imageUrl: string;
  isPrimary: number; // integer 0 or 1 in DB
  createdAt: number;
}

export interface Category {
  id: string;
  name: string;
  icon?: string;
}

export interface Event {
  id: string;
  venueId: string;
  organizerId: string;
  title: string;
  description?: string;
  eventType: string;
  startTime: number;
  endTime: number;
  expectedAttendees: number;
  ticketPrice: number;
  maxCapacity: number;
  isPublic: boolean;
  status: 'draft' | 'published' | 'cancelled' | 'completed';
  imageUrl?: string;
  createdAt: number;
  updatedAt: number;
}
