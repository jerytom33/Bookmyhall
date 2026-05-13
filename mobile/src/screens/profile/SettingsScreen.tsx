import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Bell, Shield, Eye, HelpCircle, Info, LogOut } from 'lucide-react-native';
import { useAuthStore } from '../../store/useAuthStore';

const SettingsScreen = () => {
  const navigation = useNavigation<any>();
  const { logout } = useAuthStore();
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [biometrics, setBiometrics] = useState(true);

  const SettingItem = ({ icon, title, subtitle, value, onValueChange, type = 'link' }: any) => (
    <View className="flex-row items-center justify-between py-5 border-b border-gray-50">
      <View className="flex-row items-center flex-1">
        <View className="w-10 h-10 rounded-2xl bg-gray-50 items-center justify-center mr-4 border border-gray-100">
          {icon}
        </View>
        <View className="flex-1">
          <Text className="text-gray-900 font-bold text-base">{title}</Text>
          {subtitle && <Text className="text-gray-400 text-xs mt-0.5">{subtitle}</Text>}
        </View>
      </View>
      {type === 'switch' ? (
        <Switch
          trackColor={{ false: '#f3f4f6', true: '#dbeafe' }}
          thumbColor={value ? '#2563eb' : '#9ca3af'}
          onValueChange={onValueChange}
          value={value}
        />
      ) : (
        <View className="w-8 h-8 items-center justify-center">
          <Text className="text-gray-300">›</Text>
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
        <Text className="text-2xl font-bold text-gray-900">Settings</Text>
      </View>

      <ScrollView className="flex-1 px-6" showsVerticalScrollIndicator={false}>
        <View className="mt-8">
          <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 ml-1">Preferences</Text>
          <SettingItem 
            icon={<Bell size={20} color="#6366f1" />}
            title="Push Notifications"
            subtitle="Get alerts about your bookings"
            type="switch"
            value={notifications}
            onValueChange={setNotifications}
          />
          <SettingItem 
            icon={<Eye size={20} color="#10b981" />}
            title="Dark Mode"
            subtitle="Easier on your eyes"
            type="switch"
            value={darkMode}
            onValueChange={setDarkMode}
          />
        </View>

        <View className="mt-10">
          <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 ml-1">Security</Text>
          <TouchableOpacity onPress={() => navigation.navigate('ChangePassword')}>
            <SettingItem 
              icon={<Shield size={20} color="#f59e0b" />}
              title="Change Password"
              subtitle="Update your security credentials"
            />
          </TouchableOpacity>
          <SettingItem 
            icon={<Shield size={20} color="#10b981" />}
            title="Biometric Login"
            subtitle="Use FaceID or Fingerprint"
            type="switch"
            value={biometrics}
            onValueChange={setBiometrics}
          />
          <SettingItem 
            icon={<Info size={20} color="#3b82f6" />}
            title="Privacy Policy"
          />
        </View>

        <View className="mt-10 mb-12">
          <Text className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 ml-1">Support</Text>
          <SettingItem 
            icon={<HelpCircle size={20} color="#ef4444" />}
            title="Help Center"
          />
          <SettingItem 
            icon={<Info size={20} color="#6b7280" />}
            title="App Version"
            subtitle="1.0.0 (Build 42)"
          />
        </View>

        <View className="mt-4 mb-12">
          <TouchableOpacity 
            onPress={() => {
              logout();
              navigation.replace('Welcome');
            }}
            className="flex-row items-center justify-center py-4 bg-red-50 rounded-2xl border border-red-100"
          >
            <LogOut size={20} color="#ef4444" />
            <Text className="text-red-500 font-bold ml-2">Log Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default SettingsScreen;
