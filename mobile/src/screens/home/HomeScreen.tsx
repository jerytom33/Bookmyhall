import React from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { Search, Bell, MapPin, SlidersHorizontal, Calendar, User } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import { useVenues, useCategories, useEvents } from '../../hooks/useVenues';
import VenueCard from '../../components/shared/VenueCard';
import { useAuthStore } from '../../store/useAuthStore';

const HomeScreen = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const { data: venuesData, isLoading: venuesLoading } = useVenues();
  const { data: categories } = useCategories();
  const { data: events } = useEvents();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 py-4 flex-row justify-between items-center">
        <View>
          <Text className="text-gray-500 text-sm font-medium">Location</Text>
          <View className="flex-row items-center mt-0.5">
            <MapPin size={16} color="#2563eb" fill="#2563eb" />
            <Text className="ml-1 text-gray-900 font-bold text-base">New York, USA</Text>
          </View>
        </View>
        <View className="flex-row items-center">
          <TouchableOpacity 
            onPress={() => navigation.navigate('Profile')}
            className="w-12 h-12 rounded-full border border-gray-100 items-center justify-center mr-3"
          >
            <User size={24} color="#1f2937" />
          </TouchableOpacity>
          <TouchableOpacity className="w-12 h-12 rounded-full border border-gray-100 items-center justify-center">
            <Bell size={24} color="#1f2937" />
            <View className="absolute top-3 right-3 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        <View className="px-6 mt-4">
          <Text className="text-3xl font-bold text-gray-900 leading-tight">
            Hello, {user?.name || 'Guest'}{'\n'}
            Find your <Text className="text-blue-600">Perfect Venue</Text>
          </Text>

          <TouchableOpacity 
            onPress={() => navigation.navigate('Search')}
            className="mt-6 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-4 flex-row items-center"
          >
            <Search size={20} color="#9ca3af" />
            <Text className="ml-3 text-gray-400 flex-1">Search venues, locations...</Text>
            <View className="bg-blue-600 p-2 rounded-xl">
              <SlidersHorizontal size={18} color="white" />
            </View>
          </TouchableOpacity>
        </View>

        <View className="mt-8">
          <View className="flex-row justify-between items-center px-6 mb-4">
            <Text className="text-xl font-bold text-gray-900">Categories</Text>
            <TouchableOpacity>
              <Text className="text-blue-600 font-semibold">See all</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={{ paddingLeft: 24, paddingRight: 12 }}
          >
            {categories?.map((category) => (
              <TouchableOpacity 
                key={category.id}
                onPress={() => navigation.navigate('Search', { category: category.name })}
                className="mr-3 bg-gray-50 px-6 py-3.5 rounded-2xl border border-gray-100"
              >
                <Text className="text-gray-700 font-semibold">{category.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View className="mt-8">
          <View className="flex-row justify-between items-center px-6 mb-4">
            <Text className="text-xl font-bold text-gray-900">Trending Events</Text>
            <TouchableOpacity>
              <Text className="text-blue-600 font-semibold">See all</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={{ paddingLeft: 24, paddingRight: 12 }}
          >
            {events?.map((event) => (
              <TouchableOpacity 
                key={event.id}
                className="mr-4 bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm w-72"
              >
                <Image source={{ uri: event.imageUrl }} className="w-full h-40" />
                <View className="p-4">
                   <View className="flex-row justify-between items-center">
                      <View className="bg-blue-50 px-3 py-1 rounded-full">
                         <Text className="text-blue-600 text-[10px] font-bold uppercase">{event.eventType}</Text>
                      </View>
                      <Text className="text-gray-900 font-bold">${event.ticketPrice}</Text>
                   </View>
                   <Text className="text-lg font-bold text-gray-900 mt-2" numberOfLines={1}>{event.title}</Text>
                   <View className="flex-row items-center mt-1">
                      <Calendar size={14} color="#6b7280" />
                      <Text className="ml-1.5 text-gray-500 text-xs">{new Date(event.startTime).toLocaleDateString()}</Text>
                   </View>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View className="mt-8 px-6 pb-10">
          <View className="flex-row justify-between items-center mb-6">
            <Text className="text-xl font-bold text-gray-900">Featured Venues</Text>
            <TouchableOpacity>
              <Text className="text-blue-600 font-semibold">See all</Text>
            </TouchableOpacity>
          </View>

          {venuesLoading ? (
            <ActivityIndicator size="large" color="#2563eb" className="mt-10" />
          ) : (
            venuesData?.data.map((venue) => (
              <VenueCard 
                key={venue.id} 
                venue={venue} 
                onPress={() => navigation.navigate('VenueDetails', { id: venue.id })}
              />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HomeScreen;
