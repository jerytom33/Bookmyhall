import React from 'react';
import { View, Text, SafeAreaView, ScrollView, Image, TouchableOpacity, Dimensions, FlatList } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { ArrowLeft, Heart, Star, MapPin, Users, Wifi, Car, Utensils, Music, Share2, Info } from 'lucide-react-native';
import { useVenue } from '../../hooks/useVenues';
import Button from '../../components/ui/Button';

const { width } = Dimensions.get('window');

const VenueDetailsScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { id } = route.params;
  const { data: venue, isLoading } = useVenue(id);

  if (isLoading || !venue) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <Text className="text-gray-400">Loading details...</Text>
      </View>
    );
  }

  const amenitiesMap: Record<string, any> = {
    'WiFi': <Wifi size={18} color="#2563eb" />,
    'Parking': <Car size={18} color="#2563eb" />,
    'Catering': <Utensils size={18} color="#2563eb" />,
    'Audio/Visual': <Music size={18} color="#2563eb" />,
  };

  return (
    <View className="flex-1 bg-white">
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Image Gallery */}
        <View className="relative">
          <ScrollView 
            horizontal 
            pagingEnabled 
            showsHorizontalScrollIndicator={false}
          >
            {venue.images.map((img, index) => (
              <Image 
                key={index}
                source={{ uri: img.imageUrl }}
                className="h-[400px]"
                style={{ width }}
                resizeMode="cover"
              />
            ))}
          </ScrollView>

          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            className="absolute top-12 left-6 w-12 h-12 rounded-full bg-white/90 items-center justify-center"
          >
            <ArrowLeft size={24} color="#1f2937" />
          </TouchableOpacity>

          <View className="absolute top-12 right-6 flex-row">
            <TouchableOpacity className="w-12 h-12 rounded-full bg-white/90 items-center justify-center mr-3">
              <Share2 size={22} color="#1f2937" />
            </TouchableOpacity>
            <TouchableOpacity className="w-12 h-12 rounded-full bg-white/90 items-center justify-center">
              <Heart size={22} color="#ef4444" />
            </TouchableOpacity>
          </View>

          <View className="absolute bottom-6 right-6 bg-black/60 px-3 py-1 rounded-full">
            <Text className="text-white text-xs font-bold">1 / {venue.images.length}</Text>
          </View>
        </View>

        <View className="px-6 py-8">
          <View className="flex-row justify-between items-start">
            <View className="flex-1">
              <Text className="text-3xl font-bold text-gray-900 leading-tight">{venue.name}</Text>
              <View className="flex-row items-center mt-2">
                <MapPin size={16} color="#6b7280" />
                <Text className="ml-1.5 text-gray-500">{venue.address}, {venue.city}</Text>
              </View>
            </View>
            <View className="bg-blue-50 px-4 py-2 rounded-2xl items-center">
              <View className="flex-row items-center">
                <Star size={16} color="#f59e0b" fill="#f59e0b" />
                <Text className="ml-1 text-blue-600 font-bold">4.8</Text>
              </View>
              <Text className="text-blue-600/60 text-[10px] font-medium">128 Reviews</Text>
            </View>
          </View>

          <View className="flex-row mt-8 py-6 border-y border-gray-100 justify-between">
            <View className="items-center flex-1">
              <View className="bg-gray-50 p-3 rounded-2xl">
                <Users size={20} color="#1f2937" />
              </View>
              <Text className="mt-2 text-gray-900 font-bold">{venue.capacity}</Text>
              <Text className="text-gray-400 text-[10px] uppercase tracking-wider">Capacity</Text>
            </View>
            <View className="items-center flex-1 border-x border-gray-100">
               <View className="bg-gray-50 p-3 rounded-2xl">
                <Info size={20} color="#1f2937" />
              </View>
              <Text className="mt-2 text-gray-900 font-bold">Premium</Text>
              <Text className="text-gray-400 text-[10px] uppercase tracking-wider">Type</Text>
            </View>
            <View className="items-center flex-1">
               <View className="bg-gray-50 p-3 rounded-2xl">
                <Star size={20} color="#1f2937" />
              </View>
              <Text className="mt-2 text-gray-900 font-bold">Verified</Text>
              <Text className="text-gray-400 text-[10px] uppercase tracking-wider">Status</Text>
            </View>
          </View>

          <View className="mt-8">
            <Text className="text-xl font-bold text-gray-900">About Venue</Text>
            <Text className="mt-3 text-gray-500 leading-6 text-base">
              {venue.description || "No description provided for this venue. This is a premium space designed for unforgettable experiences, featuring state-of-the-art facilities and a sophisticated atmosphere."}
            </Text>
          </View>

          <View className="mt-8">
            <Text className="text-xl font-bold text-gray-900">Amenities</Text>
            <View className="flex-row flex-wrap mt-4">
              {venue.amenities.map((amenity, index) => (
                <View key={index} className="flex-row items-center bg-gray-50 px-4 py-3 rounded-2xl mr-3 mb-3 border border-gray-100">
                  {amenitiesMap[amenity] || <Info size={18} color="#2563eb" />}
                  <Text className="ml-2.5 text-gray-700 font-medium">{amenity}</Text>
                </View>
              ))}
            </View>
          </View>

          <View className="mt-8">
            <Text className="text-xl font-bold text-gray-900 mb-4">Location</Text>
            <View className="bg-gray-100 h-48 rounded-3xl items-center justify-center border border-gray-200">
               <MapPin size={32} color="#9ca3af" />
               <Text className="mt-2 text-gray-400 font-medium">Map Placeholder</Text>
            </View>
          </View>

          <View className="mt-8 pb-32">
             <View className="flex-row justify-between items-center mb-4">
                <Text className="text-xl font-bold text-gray-900">Reviews</Text>
                <TouchableOpacity>
                   <Text className="text-blue-600 font-semibold">View All</Text>
                </TouchableOpacity>
             </View>
             
             <View className="bg-gray-50 p-5 rounded-3xl border border-gray-100">
                <View className="flex-row items-center mb-3">
                   <View className="w-10 h-10 rounded-full bg-blue-100 items-center justify-center">
                      <Text className="text-blue-600 font-bold">JD</Text>
                   </View>
                   <View className="ml-3 flex-1">
                      <Text className="text-gray-900 font-bold">John Doe</Text>
                      <Text className="text-gray-400 text-xs">2 days ago</Text>
                   </View>
                   <View className="flex-row">
                      {[1,2,3,4,5].map(s => <Star key={s} size={12} color="#f59e0b" fill="#f59e0b" />)}
                   </View>
                </View>
                <Text className="text-gray-600 leading-5">
                   The venue was absolutely stunning. The lighting and acoustics were perfect for our event. Highly recommend!
                </Text>
             </View>
          </View>
        </View>
      </ScrollView>

      {/* Booking Bar */}
      <View className="absolute bottom-0 w-full bg-white border-t border-gray-100 px-6 py-6 pb-10 flex-row items-center justify-between">
        <View>
          <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider">Total Price</Text>
          <View className="flex-row items-baseline mt-1">
            <Text className="text-blue-600 text-3xl font-bold">${venue.pricePerHour}</Text>
            <Text className="text-gray-400 ml-1 font-medium">/ hr</Text>
          </View>
        </View>
        <Button 
          title="Book Now" 
          className="px-10" 
          onPress={() => navigation.navigate('BookingFlow', { venueId: venue.id })}
        />
      </View>
    </View>
  );
};

export default VenueDetailsScreen;
