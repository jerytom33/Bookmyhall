import React, { useState } from 'react';
import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { X, Calendar, Clock, ChevronRight, CreditCard, CheckCircle, Info } from 'lucide-react-native';
import { useVenue } from '../../hooks/useVenues';
import Button from '../../components/ui/Button';

const BookingFlowScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { venueId } = route.params;
  const { data: venue } = useVenue(venueId);
  
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState('Oct 24, 2026');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [duration, setDuration] = useState(4); // hours
  
  const addOnsList = [
    { id: '1', name: 'Premium Catering', price: 500, description: 'Full buffet with drinks' },
    { id: '2', name: 'Professional Photography', price: 300, description: '4 hours session' },
    { id: '3', name: 'Live DJ Performance', price: 400, description: 'Premium sound system' },
  ];
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);

  const totalPrice = (venue?.pricePerHour || 0) * duration + 
    selectedAddOns.reduce((acc, id) => acc + (addOnsList.find(a => a.id === id)?.price || 0), 0);

  const handleNext = () => {
    if (step < 3) setStep(step + 1);
    else handleCompleteBooking();
  };

  const handleCompleteBooking = () => {
    // Mock booking creation
    setStep(4);
  };

  const toggleAddOn = (id: string) => {
    if (selectedAddOns.includes(id)) {
      setSelectedAddOns(selectedAddOns.filter(i => i !== id));
    } else {
      setSelectedAddOns([...selectedAddOns, id]);
    }
  };

  const renderStep = () => {
    switch(step) {
      case 1:
        return (
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900 mb-6">Select Date & Time</Text>
            
            <View className="bg-gray-50 p-5 rounded-3xl mb-4 border border-gray-100">
               <View className="flex-row items-center mb-4">
                  <View className="bg-blue-100 p-2.5 rounded-xl">
                     <Calendar size={20} color="#2563eb" />
                  </View>
                  <View className="ml-4 flex-1">
                     <Text className="text-gray-400 text-xs font-bold uppercase">Date</Text>
                     <Text className="text-gray-900 font-bold text-lg">{selectedDate}</Text>
                  </View>
                  <TouchableOpacity>
                     <Text className="text-blue-600 font-bold">Change</Text>
                  </TouchableOpacity>
               </View>

               <View className="flex-row items-center mb-4">
                  <View className="bg-blue-100 p-2.5 rounded-xl">
                     <Clock size={20} color="#2563eb" />
                  </View>
                  <View className="ml-4 flex-1">
                     <Text className="text-gray-400 text-xs font-bold uppercase">Start Time</Text>
                     <Text className="text-gray-900 font-bold text-lg">{startTime}</Text>
                  </View>
                  <TouchableOpacity>
                     <Text className="text-blue-600 font-bold">Change</Text>
                  </TouchableOpacity>
               </View>

               <View className="flex-row items-center">
                  <View className="bg-blue-100 p-2.5 rounded-xl">
                     <Clock size={20} color="#2563eb" />
                  </View>
                  <View className="ml-4 flex-1">
                     <Text className="text-gray-400 text-xs font-bold uppercase">Duration</Text>
                     <Text className="text-gray-900 font-bold text-lg">{duration} Hours</Text>
                  </View>
                  <View className="flex-row items-center bg-white rounded-xl border border-gray-200">
                     <TouchableOpacity onPress={() => setDuration(Math.max(1, duration - 1))} className="p-2 px-3">
                        <Text className="text-gray-900 font-bold text-lg">-</Text>
                     </TouchableOpacity>
                     <Text className="text-gray-900 font-bold px-2">{duration}</Text>
                     <TouchableOpacity onPress={() => setDuration(duration + 1)} className="p-2 px-3">
                        <Text className="text-gray-900 font-bold text-lg">+</Text>
                     </TouchableOpacity>
                  </View>
               </View>
            </View>

            <View className="mt-4 p-4 bg-blue-50 rounded-2xl flex-row items-start border border-blue-100">
               <Info size={18} color="#2563eb" />
               <Text className="ml-3 text-blue-800 text-sm flex-1">
                  Bookings are subject to venue owner approval. You won't be charged until the booking is confirmed.
               </Text>
            </View>
          </View>
        );
      case 2:
        return (
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900 mb-2">Enhance Your Event</Text>
            <Text className="text-gray-500 mb-8">Add services to make your experience special.</Text>
            
            {addOnsList.map((addon) => (
              <TouchableOpacity 
                key={addon.id}
                onPress={() => toggleAddOn(addon.id)}
                className={`p-5 rounded-3xl mb-4 border flex-row items-center justify-between ${
                  selectedAddOns.includes(addon.id) ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-100'
                }`}
              >
                <View className="flex-1 pr-4">
                  <Text className="text-gray-900 font-bold text-lg">{addon.name}</Text>
                  <Text className="text-gray-500 text-sm mt-1">{addon.description}</Text>
                  <Text className="text-blue-600 font-bold mt-2">+${addon.price}</Text>
                </View>
                <View className={`w-8 h-8 rounded-full items-center justify-center border ${
                  selectedAddOns.includes(addon.id) ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'
                }`}>
                  {selectedAddOns.includes(addon.id) && <CheckCircle size={16} color="white" />}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        );
      case 3:
        return (
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-900 mb-6">Booking Summary</Text>
            
            <View className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm mb-6">
               <View className="flex-row items-center mb-6">
                  <Image
                    source={{ uri: venue?.images?.[0]?.imageUrl || 'https://via.placeholder.com/150' }}
                    className="w-20 h-20 rounded-2xl"
                  />
                  <View className="ml-4 flex-1">
                     <Text className="text-gray-900 font-bold text-xl" numberOfLines={1}>{venue?.name}</Text>
                     <View className="flex-row items-center mt-1">
                        <Calendar size={12} color="#6b7280" />
                        <Text className="ml-1 text-gray-500 text-xs">{selectedDate}</Text>
                     </View>
                     <View className="flex-row items-center mt-1">
                        <Clock size={12} color="#6b7280" />
                        <Text className="ml-1 text-gray-500 text-xs">{startTime} • {duration} hours</Text>
                     </View>
                  </View>
                  </View>

                  <View className="border-t border-gray-100 pt-6 space-y-4">
                  <View className="flex-row justify-between">
                     <Text className="text-gray-500">Venue Base Price</Text>
                     <Text className="text-gray-900 font-bold">${venue?.pricePerHour} x {duration}</Text>
                  </View>
                  {selectedAddOns.map(id => {
                    const addon = addOnsList.find(a => a.id === id);
                    return (
                      <View key={id} className="flex-row justify-between">
                        <Text className="text-gray-500">{addon?.name}</Text>
                        <Text className="text-gray-900 font-bold">${addon?.price}</Text>
                      </View>
                    );
                  })}
                  <View className="flex-row justify-between pt-4 border-t border-gray-100">
                     <Text className="text-gray-900 font-bold text-xl">Total</Text>
                     <Text className="text-blue-600 font-bold text-2xl">${totalPrice}</Text>
                  </View>
               </View>
            </View>

            <Text className="text-xl font-bold text-gray-900 mb-4">Payment Method</Text>
            <TouchableOpacity className="bg-gray-50 border border-gray-100 p-5 rounded-3xl flex-row items-center justify-between">
               <View className="flex-row items-center">
                  <View className="bg-white p-2 rounded-xl border border-gray-100">
                     <CreditCard size={20} color="#1f2937" />
                  </View>
                  <Text className="ml-4 text-gray-900 font-bold text-lg">•••• •••• •••• 4242</Text>
               </View>
               <ChevronRight size={20} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        );
      case 4:
        return (
          <View className="flex-1 items-center justify-center py-10">
            <View className="w-24 h-24 bg-green-100 rounded-full items-center justify-center mb-8">
               <CheckCircle size={48} color="#22c55e" />
            </View>
            <Text className="text-3xl font-bold text-gray-900 text-center">Booking Request Sent!</Text>
            <Text className="text-gray-500 text-center mt-4 text-lg px-8 leading-7">
               Your booking request for <Text className="font-bold text-gray-900">{venue?.name}</Text> has been sent to the owner. We'll notify you once they confirm.
            </Text>
            
            <View className="mt-12 w-full space-y-4">
               <Button 
                title="View Bookings" 
                onPress={() => navigation.navigate('Home')} // Should go to Bookings tab later
               />
               <Button 
                title="Back to Home" 
                variant="outline"
                onPress={() => navigation.navigate('Home')} 
               />
            </View>
          </View>
        );
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <View className="flex-1">
        {/* Header */}
        {step < 4 && (
          <View className="px-6 py-4 flex-row justify-between items-center border-b border-gray-50">
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <X size={24} color="#1f2937" />
            </TouchableOpacity>
            <View className="flex-row">
              {[1, 2, 3].map((s) => (
                <View 
                  key={s} 
                  className={`h-1.5 w-8 rounded-full ml-1.5 ${
                    step >= s ? 'bg-blue-600' : 'bg-gray-100'
                  }`} 
                />
              ))}
            </View>
            <View className="w-6" /> {/* Placeholder for balance */}
          </View>
        )}

        <ScrollView className="flex-1 px-6 py-8" showsVerticalScrollIndicator={false}>
          {renderStep()}
        </ScrollView>

        {step < 4 && (
          <View className="p-6 border-t border-gray-100 flex-row items-center justify-between">
            <View>
               <Text className="text-gray-400 text-xs font-bold uppercase">Estimated Total</Text>
               <Text className="text-gray-900 font-bold text-2xl">${totalPrice}</Text>
            </View>
            <Button 
              title={step === 3 ? "Complete Booking" : "Continue"} 
              className="px-8"
              onPress={handleNext}
            />
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

export default BookingFlowScreen;
