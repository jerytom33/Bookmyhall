import React, { useState } from 'react';
import { View, Text, SafeAreaView, FlatList, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Calendar, Clock, MapPin, ChevronRight, XCircle } from 'lucide-react-native';
import { useBookings, useCancelBooking } from '../../hooks/useBookings';
import { Booking } from '../../types/booking';

const BookingsHistoryScreen = () => {
  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const { data: bookingsData, isLoading } = useBookings();
  const cancelMutation = useCancelBooking();

  const filteredBookings = bookingsData?.data.filter(b => {
    if (activeTab === 'upcoming') {
      return b.status === 'pending' || b.status === 'confirmed';
    } else {
      return b.status === 'completed' || b.status === 'cancelled';
    }
  }) || [];

  const handleCancelBooking = (bookingId: string) => {
    Alert.alert(
      'Cancel Booking',
      'Are you sure you want to cancel this booking? This action cannot be undone.',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Cancel', 
          style: 'destructive',
          onPress: () => {
            cancelMutation.mutate(bookingId, {
              onSuccess: () => {
                Alert.alert('Success', 'Booking cancelled successfully');
              },
              onError: (error: any) => {
                Alert.alert('Error', error.response?.data?.message || 'Failed to cancel booking');
              }
            });
          }
        },
      ]
    );
  };

  const renderBookingItem = ({ item }: { item: Booking }) => (
    <View 
      className="bg-white border border-gray-100 rounded-3xl p-4 mb-4 shadow-sm"
    >
      <TouchableOpacity 
        className="flex-row items-center"
        onPress={() => {}}
      >
        <Image 
          source={{ uri: item.venue?.images?.[0]?.imageUrl || 'https://via.placeholder.com/150' }} 
          className="w-20 h-20 rounded-2xl" 
        />
        <View className="ml-4 flex-1">
          <View className="flex-row justify-between items-start">
             <Text className="text-gray-900 font-bold text-lg flex-1" numberOfLines={1}>{item.venue?.name}</Text>
             <View className={`px-2 py-1 rounded-lg ml-2 ${
                item.status === 'confirmed' ? 'bg-green-50' : 
                item.status === 'pending' ? 'bg-yellow-50' : 
                item.status === 'completed' ? 'bg-blue-50' : 'bg-red-50'
             }`}>
                <Text className={`text-[10px] font-bold uppercase ${
                  item.status === 'confirmed' ? 'text-green-600' : 
                  item.status === 'pending' ? 'text-yellow-600' : 
                  item.status === 'completed' ? 'text-blue-600' : 'text-red-600'
                }`}>{item.status}</Text>
             </View>
          </View>
          
          <View className="flex-row items-center mt-1">
            <Calendar size={12} color="#6b7280" />
            <Text className="ml-1.5 text-gray-500 text-xs">{new Date(item.startTime).toLocaleDateString()}</Text>
            <View className="w-1 h-1 bg-gray-300 rounded-full mx-2" />
            <Clock size={12} color="#6b7280" />
            <Text className="ml-1.5 text-gray-500 text-xs">{item.totalHours}h</Text>
          </View>
          
          <View className="flex-row items-center mt-1">
            <MapPin size={12} color="#6b7280" />
            <Text className="ml-1.5 text-gray-500 text-xs" numberOfLines={1}>{item.venue?.city}, {item.venue?.state}</Text>
          </View>

          <View className="mt-2 flex-row justify-between items-center">
             <Text className="text-blue-600 font-bold">${item.totalAmount}</Text>
             <ChevronRight size={16} color="#9ca3af" />
          </View>
        </View>
      </TouchableOpacity>

      {activeTab === 'upcoming' && (item.status === 'pending' || item.status === 'confirmed') && (
        <View className="mt-4 pt-4 border-t border-gray-50 flex-row justify-end">
          <TouchableOpacity 
            onPress={() => handleCancelBooking(item.id)}
            className="flex-row items-center px-4 py-2 rounded-xl bg-red-50"
          >
            <XCircle size={14} color="#ef4444" />
            <Text className="ml-2 text-red-500 font-bold text-xs">Cancel Booking</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 py-4 flex-row items-center border-b border-gray-50">
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          className="mr-4 p-2 rounded-full bg-gray-50"
        >
          <ArrowLeft size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-gray-900">My Bookings</Text>
      </View>

      <View className="flex-row px-6 mt-6 mb-6">
        <TouchableOpacity 
          onPress={() => setActiveTab('upcoming')}
          className={`flex-1 py-3 rounded-2xl items-center mr-2 border ${
            activeTab === 'upcoming' ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-100'
          }`}
        >
          <Text className={`font-bold ${activeTab === 'upcoming' ? 'text-white' : 'text-gray-500'}`}>Upcoming</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => setActiveTab('past')}
          className={`flex-1 py-3 rounded-2xl items-center ml-2 border ${
            activeTab === 'past' ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-100'
          }`}
        >
          <Text className={`font-bold ${activeTab === 'past' ? 'text-white' : 'text-gray-500'}`}>Past</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color="#2563eb" className="mt-10" />
      ) : (
        <FlatList
          data={filteredBookings}
          renderItem={renderBookingItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}
          ListEmptyComponent={() => (
            <View className="items-center justify-center mt-20">
              <Text className="text-gray-400 text-lg">No {activeTab} bookings</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
};

export default BookingsHistoryScreen;
