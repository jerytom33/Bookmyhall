import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/apiClient';
import { Booking } from '../types';
import { 
  Search, 
  Calendar,
  Clock,
  User,
  MapPin,
  CheckCircle2,
  XCircle,
  Eye
} from 'lucide-react';
import { useState } from 'react';

const Bookings = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['bookings', searchTerm, statusFilter],
    queryFn: async () => {
      const response = await apiClient.get('/bookings', { 
        params: { 
          search: searchTerm,
          status: statusFilter 
        } 
      });
      return response.data;
    }
  });

  const confirmMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.post(`/bookings/${id}/confirm`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      alert('Booking confirmed');
    }
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/bookings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      alert('Booking cancelled');
    }
  });

  const handleConfirm = (id: string) => {
    if (window.confirm('Confirm this booking?')) {
      confirmMutation.mutate(id);
    }
  };

  const handleCancel = (id: string) => {
    if (window.confirm('Cancel this booking?')) {
      cancelMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Bookings</h2>
        <p className="text-slate-500">Monitor and manage venue reservations.</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute inset-y-0 left-3 flex items-center pointer-events-none w-5 h-5 text-slate-400 my-auto" />
          <input
            type="text"
            placeholder="Search by user or venue..."
            value={searchTerm}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
          />
        </div>
        <select 
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-slate-600 text-sm rounded-xl focus:ring-primary-500 focus:border-primary-500 block p-2.5 outline-none"
        >
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Bookings List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Booking ID</th>
                <th className="px-6 py-4 font-semibold">Customer</th>
                <th className="px-6 py-4 font-semibold">Venue</th>
                <th className="px-6 py-4 font-semibold">Date & Time</th>
                <th className="px-6 py-4 font-semibold">Amount</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-500">Loading bookings...</td>
                </tr>
              ) : bookingsData?.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-slate-500">No bookings found</td>
                </tr>
              ) : (
                bookingsData?.data.map((booking: Booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-xs font-mono text-slate-400 uppercase">
                      #{booking.id.substring(0, 8)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                         <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center mr-3">
                           <User className="w-4 h-4 text-slate-400" />
                         </div>
                         <div className="text-sm font-bold text-slate-800">{booking.user?.name || 'Unknown'}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="text-sm font-medium text-slate-700">{booking.venue?.name}</div>
                       <div className="text-xs text-slate-400 flex items-center mt-0.5">
                         <MapPin className="w-3 h-3 mr-1" /> {booking.venue?.city}
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="text-sm text-slate-700 flex items-center">
                         <Calendar className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                         {new Date(booking.startTime).toLocaleDateString()}
                       </div>
                       <div className="text-xs text-slate-400 flex items-center mt-1">
                         <Clock className="w-3.5 h-3.5 mr-1.5 text-slate-400" />
                         {new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({booking.totalHours}h)
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="text-sm font-bold text-slate-800">${booking.totalAmount}</div>
                       <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{booking.paymentStatus}</div>
                    </td>
                    <td className="px-6 py-4">
                       <span className={`
                         px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider
                         ${booking.status === 'confirmed' ? 'bg-green-100 text-green-700' : 
                           booking.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                           booking.status === 'completed' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'}
                       `}>
                         {booking.status}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <div className="flex items-center justify-end gap-2">
                          <button className="p-2 text-slate-400 hover:text-primary-600 hover:bg-slate-50 rounded-lg transition-colors" title="View Details">
                             <Eye className="w-5 h-5" />
                          </button>
                          {booking.status === 'pending' && (
                            <>
                              <button 
                                onClick={() => handleConfirm(booking.id)}
                                className="p-2 text-slate-400 hover:text-green-600 hover:bg-slate-50 rounded-lg transition-colors" 
                                title="Confirm Booking"
                              >
                                 <CheckCircle2 className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => handleCancel(booking.id)}
                                className="p-2 text-slate-400 hover:text-red-600 hover:bg-slate-50 rounded-lg transition-colors" 
                                title="Cancel Booking"
                              >
                                 <XCircle className="w-5 h-5" />
                              </button>
                            </>
                          )}
                       </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Bookings;
