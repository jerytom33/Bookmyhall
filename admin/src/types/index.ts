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
  amenities: string[]; // JSON array in DB, parsed in API
  rules?: string;
  venueType?: string; // New field mentioned in task
  isActive: boolean;
  images: VenueImage[];
  createdAt: number;
  updatedAt: number;
}

export interface VenueImage {
  id: string;
  venueId: string;
  imageUrl: string;
  isPrimary: number;
  createdAt: number;
}

export interface Booking {
  id: string;
  eventId?: string;
  userId: string;
  venueId: string;
  bookingType: 'hourly' | 'full_event';
  startTime: number;
  endTime: number;
  totalHours: number;
  hourlyRate: number;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  notes?: string;
  createdAt: number;
  updatedAt: number;
  venue?: Venue;
  user?: User;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface DashboardStats {
  totalVenues: number;
  totalBookings: number;
  totalUsers: number;
  totalRevenue: number;
}
