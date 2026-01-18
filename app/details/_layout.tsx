// app/details/_layout.tsx
import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../contexts/ThemeContext';

export default function DetailsLayout() {
  const { colors } = useTheme();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Stack
          screenOptions={{
            headerShown: true,
            headerStyle: {
              backgroundColor: colors.card,
            },
            headerTintColor: colors.text,
            headerTitleStyle: {
              fontWeight: 'bold',
              fontSize: 20,
            },
            contentStyle: {
              backgroundColor: colors.background,
            },
            headerBackTitle: "Wapis", // Back button text
          }}
        >
          {/* Default for /details/[id] */}
          <Stack.Screen
            name="[id]"
            options={{
              title: 'Khata Tafseel', // Changed from Details
            }}
          />

          {/* Subfolder route /details/bill/[id] will use its own layout */}
          <Stack.Screen
            name="bill"
            options={{
              headerShown: false, // delegate to bill/_layout.tsx
            }}
          />
        </Stack>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
});