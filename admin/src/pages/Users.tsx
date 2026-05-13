import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../api/apiClient';
import { User } from '../types';
import { 
  Search, 
  User as UserIcon, 
  Mail, 
  Phone, 
  Shield, 
  MoreVertical,
  Calendar
} from 'lucide-react';
import { useState } from 'react';

const Users = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const { data: usersData, isLoading } = useQuery({
    queryKey: ['users', searchTerm, roleFilter],
    queryFn: async () => {
      const response = await apiClient.get('/users', { 
        params: { 
          search: searchTerm,
          role: roleFilter 
        } 
      });
      return response.data;
    }
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }: { id: string, role: string }) => {
      await apiClient.put(`/users/${id}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      alert('User role updated');
    }
  });

  const handleRoleChange = (id: string, newRole: string) => {
    if (window.confirm(`Change user role to ${newRole}?`)) {
      updateRoleMutation.mutate({ id, role: newRole });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Users</h2>
        <p className="text-slate-500">Manage user accounts and permissions.</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute inset-y-0 left-3 flex items-center pointer-events-none w-5 h-5 text-slate-400 my-auto" />
          <input
            type="text"
            placeholder="Search by name, email or phone..."
            value={searchTerm}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full pl-10 pr-3 py-2.5 border border-slate-200 rounded-xl bg-slate-50 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 text-sm"
          />
        </div>
        <select 
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-slate-50 border border-slate-200 text-slate-600 text-sm rounded-xl focus:ring-primary-500 focus:border-primary-500 block p-2.5 outline-none"
        >
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="venue_owner">Venue Owner</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full py-20 text-center text-slate-500">Loading users...</div>
        ) : usersData?.data.length === 0 ? (
          <div className="col-span-full py-20 text-center text-slate-500">No users found</div>
        ) : (
          usersData?.data.map((user: User) => (
            <div key={user.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-lg">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex items-center gap-1">
                   <span className={`
                     px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider
                     ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 
                       user.role === 'venue_owner' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'}
                   `}>
                     {user.role}
                   </span>
                   <div className="relative group">
                     <button className="p-1 hover:bg-slate-50 rounded text-slate-400"><MoreVertical className="w-4 h-4" /></button>
                     <div className="absolute right-0 top-full mt-1 hidden group-hover:block bg-white shadow-xl border border-gray-100 rounded-lg py-2 w-36 z-10">
                        <button 
                          onClick={() => handleRoleChange(user.id, 'customer')}
                          className="w-full text-left px-4 py-2 text-xs hover:bg-slate-50 text-slate-700"
                        >Make Customer</button>
                        <button 
                          onClick={() => handleRoleChange(user.id, 'venue_owner')}
                          className="w-full text-left px-4 py-2 text-xs hover:bg-slate-50 text-slate-700"
                        >Make Venue Owner</button>
                        <button 
                          onClick={() => handleRoleChange(user.id, 'admin')}
                          className="w-full text-left px-4 py-2 text-xs hover:bg-slate-50 text-slate-700"
                        >Make Admin</button>
                     </div>
                   </div>
                </div>
              </div>
              
              <h3 className="font-bold text-slate-800 text-lg mb-1">{user.name}</h3>
              
              <div className="space-y-2 mt-4">
                <div className="flex items-center text-slate-500 text-sm">
                  <Mail className="w-4 h-4 mr-2" />
                  {user.email}
                </div>
                {user.phone && (
                  <div className="flex items-center text-slate-500 text-sm">
                    <Phone className="w-4 h-4 mr-2" />
                    {user.phone}
                  </div>
                )}
                <div className="flex items-center text-slate-500 text-sm">
                  <Calendar className="w-4 h-4 mr-2" />
                  Joined {new Date(user.createdAt).toLocaleDateString()}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-gray-50 flex justify-between items-center">
                 <button className="text-xs font-bold text-primary-600 hover:underline">View History</button>
                 <div className="flex items-center text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                    <Shield className="w-3 h-3 mr-1" /> Verified
                 </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Users;
