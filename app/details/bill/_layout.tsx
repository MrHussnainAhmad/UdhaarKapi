// app/details/bill/_layout.tsx
import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { TouchableOpacity } from 'react-native';
import { useTheme } from '../../../contexts/ThemeContext';

export default function BillLayout() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.card,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 22,
        },
        contentStyle: {
          backgroundColor: colors.background,
        },
        // This fixes the back button issue explicitly
        headerLeft: () => (
          <TouchableOpacity 
            onPress={() => router.back()} 
            style={{ marginRight: 15, marginLeft: -10, padding: 5 }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={28} color={colors.text} />
          </TouchableOpacity>
        ),
      }}
    >
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Bill Ki Tafseel',
        }}
      />
    </Stack>
  );
}