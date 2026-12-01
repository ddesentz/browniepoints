import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export function Screen({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <SafeAreaView className="flex-1 bg-cocoa-50 dark:bg-cocoa-900" edges={['top', 'left', 'right']}>
      <View className="flex-1 px-4 pt-2">
        {title ? (
          <Text className="mb-4 text-3xl font-bold text-cocoa-800 dark:text-cocoa-100">
            {title}
          </Text>
        ) : null}
        {children}
      </View>
    </SafeAreaView>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  testID?: string;
};

const variants = {
  primary: 'bg-cocoa-600',
  secondary: 'bg-cocoa-200',
  danger: 'bg-rose-200',
} as const;

const labelVariants = {
  primary: 'text-white',
  secondary: 'text-cocoa-800',
  danger: 'text-rose-900',
} as const;

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  testID,
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      testID={testID}
      disabled={disabled || loading}
      onPress={onPress}
      className={`items-center rounded-xl px-4 py-3 ${variants[variant]} ${disabled ? 'opacity-50' : ''}`}
    >
      {loading ? (
        <ActivityIndicator />
      ) : (
        <Text className={`font-semibold ${labelVariants[variant]}`}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Centered({ children }: { children: ReactNode }) {
  return <View className="flex-1 items-center justify-center p-6">{children}</View>;
}

export function Muted({ children }: { children: ReactNode }) {
  return <Text className="text-cocoa-400">{children}</Text>;
}

export function Brownies({ amount }: { amount: number }) {
  return (
    <Text className="font-semibold text-cocoa-600 dark:text-cocoa-200">
      {amount} {Math.abs(amount) === 1 ? 'brownie' : 'brownies'}
    </Text>
  );
}
