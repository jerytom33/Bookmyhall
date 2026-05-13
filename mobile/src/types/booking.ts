import { Venue, Event } from './venue';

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
  venue?: Venue;
  event?: Event;
  createdAt: number;
  updatedAt: number;
}
