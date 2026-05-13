import React from 'react';
import { View, Text, TouchableOpacity, SafeAreaView, ImageBackground, StatusBar } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Button from '../../components/ui/Button';

const WelcomeScreen = () => {
  const navigation = useNavigation<any>();

  return (
    <View className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" />
      <SafeAreaView className="flex-1">
        <View className="flex-1 px-8 justify-between py-12">
          <View className="items-center mt-10">
            <View className="w-20 h-20 bg-blue-600 rounded-3xl items-center justify-center shadow-lg shadow-blue-200">
              <Text className="text-white text-4xl font-bold italic">Z</Text>
            </View>
            <Text className="text-4xl font-bold text-gray-900 mt-6 tracking-tight">Zvenue</Text>
            <View className="h-1 w-12 bg-blue-600 mt-2 rounded-full" />
          </View>

          <View>
            <Text className="text-4xl font-bold text-gray-900 leading-[48px]">
              Elevate Your{'\n'}
              <Text className="text-blue-600">Event Experience</Text>
            </Text>
            <Text className="text-gray-500 mt-4 text-lg leading-7">
              Discover and book the most exclusive venues for your unforgettable moments.
            </Text>
          </View>

          <View className="space-y-4">
            <Button 
              title="Get Started" 
              onPress={() => navigation.navigate('Signup')} 
            />
            <Button 
              title="Sign In" 
              variant="outline"
              onPress={() => navigation.navigate('Login')} 
            />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

export default WelcomeScreen;
