import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/apiClient';
import { 
  Users, 
  MapPin, 
  CalendarCheck, 
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';

const Dashboard = () => {
  // In a real app, we'd have a stats endpoint. 
  // For now we'll fetch counts from individual endpoints if they exist or use mock.
  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      // Mocking stats for the UI
      return {
        totalVenues: 12,
        totalBookings: 48,
        totalUsers: 156,
        totalRevenue: 24500,
        recentBookings: [
          { id: '1', user: 'John Doe', venue: 'Grand Ballroom', status: 'confirmed', amount: 1200, date: '2026-05-06' },
          { id: '2', user: 'Jane Smith', venue: 'Rooftop Lounge', status: 'pending', amount: 800, date: '2026-05-07' },
          { id: '3', user: 'Mike Johnson', venue: 'Garden Villa', status: 'confirmed', amount: 1500, date: '2026-05-05' },
        ]
      };
    }
  });

  const cards = [
    { name: 'Total Users', value: stats?.totalUsers, icon: Users, color: 'bg-blue-500', change: '+12%', trend: 'up' },
    { name: 'Total Venues', value: stats?.totalVenues, icon: MapPin, color: 'bg-purple-500', change: '+2', trend: 'up' },
    { name: 'Total Bookings', value: stats?.totalBookings, icon: CalendarCheck, color: 'bg-green-500', change: '+18%', trend: 'up' },
    { name: 'Total Revenue', value: `$${stats?.totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'bg-amber-500', change: '+24%', trend: 'up' },
  ];

  if (isLoading) return <div className="flex justify-center py-20">Loading dashboard...</div>;

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Overview</h2>
          <p className="text-slate-500">Welcome back to the Zvenue admin dashboard.</p>
        </div>
        <div className="bg-white px-4 py-2 rounded-lg shadow-sm border border-gray-200 flex items-center text-sm font-medium text-slate-600">
          <TrendingUp className="w-4 h-4 mr-2 text-green-500" />
          Platform is performing well
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card) => (
          <div key={card.name} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center">
            <div className={`${card.color} p-4 rounded-xl mr-5 shadow-lg shadow-${card.color.split('-')[1]}-200`}>
              <card.icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{card.name}</p>
              <div className="flex items-baseline">
                <h3 className="text-2xl font-bold text-slate-800">{card.value}</h3>
                <span className={`ml-2 text-xs font-bold flex items-center ${card.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                  {card.trend === 'up' ? <ArrowUpRight className="w-3 h-3 mr-0.5" /> : <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                  {card.change}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-slate-800">Recent Bookings</h3>
            <button className="text-primary-600 text-sm font-bold hover:underline">View all</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-3 font-semibold">User</th>
                  <th className="px-6 py-3 font-semibold">Venue</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold">Amount</th>
                  <th className="px-6 py-3 font-semibold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {stats?.recentBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{booking.user}</div>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{booking.venue}</td>
                    <td className="px-6 py-4">
                      <span className={`
                        px-2.5 py-0.5 rounded-full text-xs font-bold
                        ${booking.status === 'confirmed' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}
                      `}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-700">${booking.amount}</td>
                    <td className="px-6 py-4 text-slate-500 text-sm text-right">{booking.date}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-slate-800 mb-6">Popular Venue Categories</h3>
          <div className="space-y-6">
            {[
              { name: 'Ballroom', share: 45, color: 'bg-blue-500' },
              { name: 'Rooftop', share: 25, color: 'bg-purple-500' },
              { name: 'Banquet Hall', share: 20, color: 'bg-green-500' },
              { name: 'Conference Room', share: 10, color: 'bg-amber-500' },
            ].map((cat) => (
              <div key={cat.name}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-medium text-slate-700">{cat.name}</span>
                  <span className="font-bold text-slate-500">{cat.share}%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full ${cat.color}`} style={{ width: `${cat.share}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
