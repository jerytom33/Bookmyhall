import React from 'react';
import { View, Text, SafeAreaView, ScrollView, TouchableOpacity, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { User, Settings as SettingsIcon, Calendar, ChevronRight, Camera, LogOut } from 'lucide-react-native';
import { useAuthStore } from '../../store/useAuthStore';

const ProfileScreen = () => {
  const navigation = useNavigation<any>();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigation.replace('Welcome');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        <View className="px-6 pt-10 pb-8 items-center border-b border-gray-50">
          <View className="relative">
            <View className="w-32 h-32 rounded-full bg-blue-50 items-center justify-center border-4 border-white shadow-sm overflow-hidden">
               {user?.avatarUrl ? (
                  <Image source={{ uri: user.avatarUrl }} className="w-full h-full" />
               ) : (
                  <Text className="text-blue-600 text-4xl font-bold">
                    {user?.name?.split(' ').map((n: string) => n[0]).join('') || 'U'}
                  </Text>
               )}
            </View>
            <TouchableOpacity className="absolute bottom-1 right-1 bg-blue-600 p-2.5 rounded-full border-4 border-white">
               <Camera size={16} color="white" />
            </TouchableOpacity>
          </View>
          
          <Text className="text-2xl font-bold text-gray-900 mt-4">{user?.name || 'User Name'}</Text>
          <Text className="text-gray-500 font-medium">{user?.email || 'user@example.com'}</Text>
          
          <TouchableOpacity 
            onPress={() => navigation.navigate('EditProfile')}
            className="mt-6 bg-blue-600 px-8 py-3 rounded-2xl shadow-sm shadow-blue-200"
          >
             <Text className="text-white font-bold">Edit Profile</Text>
          </TouchableOpacity>
        </View>

        <View className="px-6 py-8">
          <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-4 ml-1">Quick Actions</Text>
          
          <TouchableOpacity 
            onPress={() => navigation.navigate('BookingsHistory')}
            className="flex-row items-center justify-between py-5 mb-4 bg-gray-50 px-5 rounded-3xl border border-gray-100"
          >
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-2xl bg-blue-100 items-center justify-center mr-4">
                <Calendar size={20} color="#2563eb" />
              </View>
              <Text className="text-gray-900 font-bold text-base">My Bookings</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => navigation.navigate('Settings')}
            className="flex-row items-center justify-between py-5 bg-gray-50 px-5 rounded-3xl border border-gray-100"
          >
            <View className="flex-row items-center">
              <View className="w-10 h-10 rounded-2xl bg-gray-200 items-center justify-center mr-4">
                <SettingsIcon size={20} color="#1f2937" />
              </View>
              <Text className="text-gray-900 font-bold text-base">Settings</Text>
            </View>
            <ChevronRight size={18} color="#9ca3af" />
          </TouchableOpacity>

          <View className="mt-10">
            <TouchableOpacity 
              onPress={handleLogout}
              className="flex-row items-center justify-center py-4 bg-red-50 rounded-2xl border border-red-100"
            >
              <LogOut size={20} color="#ef4444" />
              <Text className="text-red-500 font-bold ml-2">Log Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;
