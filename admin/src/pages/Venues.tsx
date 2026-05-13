import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/apiClient';
import { Venue } from '../types';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  ExternalLink,
  MapPin,
  Users
} from 'lucide-react';
import { useState } from 'react';

const Venues = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);

  const { data: venuesData, isLoading } = useQuery({
    queryKey: ['venues', searchTerm],
    queryFn: async () => {
      const response = await apiClient.get('/venues', { params: { search: searchTerm } });
      return response.data; // { data: Venue[], pagination: ... }
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/venues/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      alert('Venue deleted successfully');
    }
  });

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this venue?')) {
      deleteMutation.mutate(id);
    }
  };

  const openEditModal = (venue: Venue) => {
    setEditingVenue(venue);
    setIsModalOpen(true);
  };

  const openCreateModal = () => {
    setEditingVenue(null);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Venues</h2>
          <p className="text-slate-500">Manage all registered venues on the platform.</p>
        </div>
        <button 
          onClick={openCreateModal}
          className="inline-flex items-center px-4 py-2.5 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors shadow-lg shadow-primary-200"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Venue
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute inset-y-0 left-3 flex items-center pointer-events-none w-5 h-5 text-slate-400 my-auto" />
          <input
            type="text"
            placeholder="Search by name, city or description..."
            value={searchTerm}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl leading-5 bg-slate-50 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all text-sm"
          />
        </div>
        <div className="flex gap-2">
           <select className="bg-slate-50 border border-slate-200 text-slate-600 text-sm rounded-xl focus:ring-primary-500 focus:border-primary-500 block p-2.5 outline-none">
             <option value="">All Categories</option>
             <option value="Ballroom">Ballroom</option>
             <option value="Rooftop">Rooftop</option>
             <option value="Garden">Garden</option>
             <option value="Hall">Hall</option>
             <option value="Saloon">Saloon</option>
             <option value="Terrace">Terrace</option>
             <option value="Lounge">Lounge</option>
             <option value="Banquet Hall">Banquet Hall</option>
             <option value="Conference Room">Conference Room</option>
             <option value="Private Room">Private Room</option>
           </select>
           <select className="bg-slate-50 border border-slate-200 text-slate-600 text-sm rounded-xl focus:ring-primary-500 focus:border-primary-500 block p-2.5 outline-none">
             <option value="">All Status</option>
             <option value="active">Active</option>
             <option value="inactive">Inactive</option>
           </select>
        </div>
      </div>

      {/* Venues Table/Grid */}
      {isLoading ? (
        <div className="flex justify-center py-20 text-slate-500 font-medium">Loading venues...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {venuesData?.data.map((venue: Venue) => (
            <div key={venue.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group hover:shadow-md transition-all">
              <div className="relative h-48 bg-slate-200">
                {venue.images?.[0] ? (
                  <img 
                    src={venue.images[0].imageUrl} 
                    alt={venue.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-400">
                    <MapPin className="w-12 h-12" />
                  </div>
                )}
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={() => openEditModal(venue)}
                    className="p-2 bg-white rounded-lg text-slate-600 hover:text-primary-600 shadow-sm"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDelete(venue.id)}
                    className="p-2 bg-white rounded-lg text-slate-600 hover:text-red-600 shadow-sm"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="absolute bottom-4 left-4">
                   <span className={`
                     px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider
                     ${venue.isActive ? 'bg-green-500 text-white' : 'bg-slate-500 text-white'}
                   `}>
                     {venue.isActive ? 'Active' : 'Inactive'}
                   </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-slate-800 line-clamp-1">{venue.name}</h3>
                  <span className="text-primary-600 font-bold text-sm">${venue.pricePerHour}/hr</span>
                </div>
                <div className="flex items-center text-slate-500 text-sm mb-1">
                  <MapPin className="w-4 h-4 mr-1" />
                  <span className="truncate">{venue.city}, {venue.state}</span>
                </div>
                <div className="text-xs font-bold text-primary-600 mb-4 uppercase tracking-wider">
                  {venue.venueType}
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                   <div className="flex items-center text-slate-600 text-xs font-medium">
                     <Users className="w-4 h-4 mr-1 text-slate-400" />
                     Up to {venue.capacity}
                   </div>
                   <button className="text-primary-600 text-xs font-bold flex items-center hover:underline">
                     Details <ExternalLink className="w-3 h-3 ml-1" />
                   </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Placeholder - In a real app we'd have a separate component */}
      {isModalOpen && (
        <VenueModal 
          venue={editingVenue} 
          onClose={() => setIsModalOpen(false)} 
          onSuccess={() => {
            setIsModalOpen(false);
            queryClient.invalidateQueries({ queryKey: ['venues'] });
          }}
        />
      )}
    </div>
  );
};

// Simplified Modal Component for the sake of completion
const VenueModal = ({ venue, onClose, onSuccess }: { venue: Venue | null, onClose: () => void, onSuccess: () => void }) => {
  const [formData, setFormData] = useState({
    name: venue?.name || '',
    description: venue?.description || '',
    address: venue?.address || '',
    city: venue?.city || '',
    state: venue?.state || '',
    zipCode: venue?.zipCode || '',
    capacity: venue?.capacity || 0,
    pricePerHour: venue?.pricePerHour || 0,
    isActive: venue?.isActive ?? true,
    venueType: venue?.venueType || 'Ballroom',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (venue) {
        return apiClient.put(`/venues/${venue.id}`, data);
      } else {
        return apiClient.post('/venues', data);
      }
    },
    onSuccess: () => {
      alert(`Venue ${venue ? 'updated' : 'created'} successfully`);
      onSuccess();
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-800">{venue ? 'Edit Venue' : 'Create New Venue'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><Plus className="w-6 h-6 rotate-45" /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 overflow-auto p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-1">Venue Name</label>
              <input 
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-1">Description</label>
              <textarea 
                rows={3}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Venue Type</label>
              <select 
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                value={formData.venueType}
                onChange={e => setFormData({...formData, venueType: e.target.value})}
              >
                <option>Ballroom</option>
                <option>Rooftop</option>
                <option>Garden</option>
                <option>Hall</option>
                <option>Saloon</option>
                <option>Terrace</option>
                <option>Lounge</option>
                <option>Banquet Hall</option>
                <option>Conference Room</option>
                <option>Private Room</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Price Per Hour ($)</label>
              <input 
                type="number"
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.pricePerHour}
                onChange={e => setFormData({...formData, pricePerHour: Number(e.target.value)})}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Capacity</label>
              <input 
                type="number"
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.capacity}
                onChange={e => setFormData({...formData, capacity: Number(e.target.value)})}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Zip Code</label>
              <input 
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.zipCode}
                onChange={e => setFormData({...formData, zipCode: e.target.value})}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-1">Address</label>
              <input 
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.address}
                onChange={e => setFormData({...formData, address: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">City</label>
              <input 
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.city}
                onChange={e => setFormData({...formData, city: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">State</label>
              <input 
                required
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.state}
                onChange={e => setFormData({...formData, state: e.target.value})}
              />
            </div>
            <div className="col-span-2 flex items-center">
               <input 
                 type="checkbox"
                 id="isActive"
                 className="w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500"
                 checked={formData.isActive}
                 onChange={e => setFormData({...formData, isActive: e.target.checked})}
               />
               <label htmlFor="isActive" className="ml-2 text-sm font-bold text-slate-700">Active and visible on platform</label>
            </div>
          </div>
        </form>
        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3 bg-slate-50">
          <button onClick={onClose} className="px-4 py-2 text-slate-600 font-bold hover:text-slate-800 transition-colors">Cancel</button>
          <button 
            onClick={handleSubmit}
            disabled={mutation.isPending}
            className="px-6 py-2 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors disabled:opacity-50 shadow-lg shadow-primary-200"
          >
            {mutation.isPending ? 'Saving...' : venue ? 'Update Venue' : 'Create Venue'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Venues;
