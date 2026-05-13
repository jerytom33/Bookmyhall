import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Star, MapPin, Users } from 'lucide-react-native';
import { Venue } from '../../types/venue';

interface VenueCardProps {
  venue: Venue;
  onPress: () => void;
}

const VenueCard: React.FC<VenueCardProps> = ({ venue, onPress }) => {
  const primaryImage = venue.images?.find(img => img.isPrimary)?.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image';

  return (
    <TouchableOpacity 
      activeOpacity={0.9}
      onPress={onPress}
      className="bg-white rounded-3xl mb-6 overflow-hidden shadow-sm border border-gray-100"
    >
      <View className="relative">
        <Image 
          source={{ uri: primaryImage }}
          className="w-full h-56"
          resizeMode="cover"
        />
        <View className="absolute top-4 right-4 bg-white/90 px-3 py-1.5 rounded-full flex-row items-center">
          <Star size={14} color="#f59e0b" fill="#f59e0b" />
          <Text className="ml-1 text-gray-900 font-bold text-xs">4.8</Text>
        </View>
      </View>
      
      <View className="p-5">
        <View className="flex-row justify-between items-start">
          <View className="flex-1">
            <Text className="text-xl font-bold text-gray-900" numberOfLines={1}>
              {venue.name}
            </Text>
            <View className="flex-row items-center mt-1.5">
              <MapPin size={14} color="#6b7280" />
              <Text className="ml-1 text-gray-500 text-sm" numberOfLines={1}>
                {venue.city}, {venue.state}
              </Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-blue-600 font-bold text-lg">${venue.pricePerHour}</Text>
            <Text className="text-gray-400 text-[10px]">per hour</Text>
          </View>
        </View>
        
        <View className="flex-row mt-4 pt-4 border-t border-gray-50 items-center">
          <View className="flex-row items-center mr-4">
            <Users size={14} color="#6b7280" />
            <Text className="ml-1.5 text-gray-600 text-xs font-medium">Up to {venue.capacity}</Text>
          </View>
          <View className="flex-row items-center">
            <View className="w-1 h-1 bg-gray-300 rounded-full mr-4" />
            <Text className="text-gray-600 text-xs font-medium">{venue.amenities.length} Amenities</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default VenueCard;
