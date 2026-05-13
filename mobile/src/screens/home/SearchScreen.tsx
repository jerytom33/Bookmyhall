import React, { useState } from 'react';
import { View, Text, SafeAreaView, TextInput, TouchableOpacity, ScrollView, FlatList } from 'react-native';
import { Search as SearchIcon, ArrowLeft, SlidersHorizontal, MapPin, Calendar, Users, X } from 'lucide-react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useVenues, useCategories } from '../../hooks/useVenues';
import VenueCard from '../../components/shared/VenueCard';

const SearchScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(!!route.params?.category);
  const [selectedCategory, setSelectedCategory] = useState(route.params?.category || 'All');
  
  const { data: venuesData, isLoading } = useVenues({ 
    search: searchQuery,
    venueType: selectedCategory === 'All' ? undefined : selectedCategory
  });

  const { data: categoriesData } = useCategories();
  const categories = ['All', ...(categoriesData?.map(c => c.name) || [])];

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="px-6 py-4 flex-row items-center">
        <TouchableOpacity 
          onPress={() => navigation.goBack()}
          className="mr-4 p-2 rounded-full bg-gray-50"
        >
          <ArrowLeft size={24} color="#1f2937" />
        </TouchableOpacity>
        
        <View className="flex-1 bg-gray-50 border border-gray-100 rounded-2xl px-4 py-2 flex-row items-center">
          <SearchIcon size={20} color="#9ca3af" />
          <TextInput
            placeholder="Search venues..."
            className="ml-3 flex-1 text-gray-900 text-base py-2"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={18} color="#9ca3af" />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity 
          onPress={() => setShowFilters(!showFilters)}
          className={`ml-3 p-3 rounded-2xl ${showFilters ? 'bg-blue-600' : 'bg-gray-50'}`}
        >
          <SlidersHorizontal size={20} color={showFilters ? 'white' : '#1f2937'} />
        </TouchableOpacity>
      </View>

      {showFilters && (
        <View className="bg-gray-50 border-b border-gray-100 px-6 py-4">
          <Text className="text-gray-900 font-bold mb-3">Quick Filters</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setSelectedCategory(cat)}
                className={`mr-2 px-5 py-2.5 rounded-full border ${
                  selectedCategory === cat 
                    ? 'bg-blue-600 border-blue-600' 
                    : 'bg-white border-gray-200'
                }`}
              >
                <Text className={`font-semibold ${
                  selectedCategory === cat ? 'text-white' : 'text-gray-600'
                }`}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          
          <View className="flex-row mt-4 space-x-2">
             <TouchableOpacity className="flex-1 bg-white border border-gray-200 p-3 rounded-xl flex-row items-center justify-center">
                <Calendar size={16} color="#6b7280" />
                <Text className="ml-2 text-gray-600 font-medium">Date</Text>
             </TouchableOpacity>
             <TouchableOpacity className="flex-1 bg-white border border-gray-200 p-3 rounded-xl flex-row items-center justify-center">
                <Users size={16} color="#6b7280" />
                <Text className="ml-2 text-gray-600 font-medium">Capacity</Text>
             </TouchableOpacity>
             <TouchableOpacity className="flex-1 bg-white border border-gray-200 p-3 rounded-xl flex-row items-center justify-center">
                <MapPin size={16} color="#6b7280" />
                <Text className="ml-2 text-gray-600 font-medium">Radius</Text>
             </TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList
        data={venuesData?.data}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 24 }}
        renderItem={({ item }) => (
          <VenueCard 
            venue={item} 
            onPress={() => navigation.navigate('VenueDetails', { id: item.id })}
          />
        )}
        ListHeaderComponent={() => (
          <Text className="text-gray-500 mb-4">
            {venuesData?.data.length || 0} venues found
          </Text>
        )}
        ListEmptyComponent={() => (
          <View className="items-center justify-center mt-20">
            <Text className="text-gray-400 text-lg">No venues found</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
};

export default SearchScreen;
