import React from 'react';
import { View, TextInput, Text, TextInputProps } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  className?: string;
}

const Input: React.FC<InputProps> = ({ label, error, className = '', ...props }) => {
  return (
    <View className={`mb-4 ${className}`}>
      {label && <Text className="text-gray-700 font-medium mb-2 ml-1">{label}</Text>}
      <View 
        className={`bg-gray-50 border rounded-2xl px-4 py-3.5 ${
          error ? 'border-red-500' : 'border-gray-200'
        }`}
      >
        <TextInput
          placeholderTextColor="#9ca3af"
          className="text-gray-900 text-base"
          {...props}
        />
      </View>
      {error && <Text className="text-red-500 text-sm mt-1 ml-1">{error}</Text>}
    </View>
  );
};

export default Input;
