import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';

interface ButtonProps {
  onPress: () => void;
  title: string;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'outline';
  className?: string;
}

const Button: React.FC<ButtonProps> = ({ onPress, title, loading, variant = 'primary', className = '' }) => {
  const getVariantClasses = () => {
    switch (variant) {
      case 'secondary':
        return 'bg-gray-100';
      case 'outline':
        return 'border border-blue-600 bg-transparent';
      default:
        return 'bg-blue-600';
    }
  };

  const getTextClasses = () => {
    switch (variant) {
      case 'secondary':
        return 'text-gray-800';
      case 'outline':
        return 'text-blue-600';
      default:
        return 'text-white';
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={loading}
      className={`py-4 rounded-2xl items-center justify-center ${getVariantClasses()} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? 'white' : '#2563eb'} />
      ) : (
        <Text className={`text-lg font-semibold ${getTextClasses()}`}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

export default Button;
