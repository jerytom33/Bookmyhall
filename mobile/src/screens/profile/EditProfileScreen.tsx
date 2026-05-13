import React from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ArrowLeft, Camera } from 'lucide-react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { updateProfile } from '../../api/auth';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const EditProfileScreen = () => {
  const navigation = useNavigation<any>();
  const { user, setUser } = useAuthStore();

  const { control, handleSubmit, formState: { errors } } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: ProfileFormValues) => updateProfile(user?.id || '', data),
    onSuccess: (updatedUser) => {
      setUser(updatedUser);
      Alert.alert('Success', 'Profile updated successfully');
      navigation.goBack();
    },
    onError: (error: any) => {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
    }
  });

  const onSubmit = (data: ProfileFormValues) => {
    mutation.mutate(data);
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <View className="px-6 py-4 flex-row items-center border-b border-gray-50">
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            className="mr-4 p-2 rounded-full bg-gray-50"
          >
            <ArrowLeft size={24} color="#1f2937" />
          </TouchableOpacity>
          <Text className="text-2xl font-bold text-gray-900">Edit Profile</Text>
        </View>

        <ScrollView className="flex-1 px-6 pt-8" showsVerticalScrollIndicator={false}>
          <View className="items-center mb-10">
            <View className="relative">
              <View className="w-32 h-32 rounded-full bg-blue-50 items-center justify-center border-4 border-white shadow-sm overflow-hidden">
                <Text className="text-blue-600 text-4xl font-bold">
                  {user?.name?.split(' ').map((n: string) => n[0]).join('') || 'U'}
                </Text>
              </View>
              <TouchableOpacity className="absolute bottom-1 right-1 bg-blue-600 p-2.5 rounded-full border-4 border-white">
                <Camera size={16} color="white" />
              </TouchableOpacity>
            </View>
            <Text className="text-blue-600 font-bold mt-4">Change Photo</Text>
          </View>

          <View className="space-y-2">
            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Full Name"
                  placeholder="John Doe"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.name?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Email Address"
                  placeholder="name@example.com"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.email?.message}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <Input
                  label="Phone Number"
                  placeholder="+1 234 567 890"
                  onBlur={onBlur}
                  onChangeText={onChange}
                  value={value}
                  error={errors.phone?.message}
                  keyboardType="phone-pad"
                />
              )}
            />
          </View>

          <Button 
            title="Save Changes" 
            onPress={handleSubmit(onSubmit)} 
            loading={mutation.isPending}
            className="mt-10 mb-10"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default EditProfileScreen;
