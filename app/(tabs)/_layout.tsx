// app/(tabs)/_layout.tsx
import { Ionicons } from "@expo/vector-icons";
import { Tabs, useRouter } from "expo-router";
import { TouchableOpacity, View } from "react-native";
import { useTheme } from "../../contexts/ThemeContext.js";

export default function TabsLayout() {
  const router = useRouter();
  const { colors, themePreference, setTheme } = useTheme();

  const cycleTheme = () => {
    const themes = ["light", "dark", "system"];
    const currentIndex = themes.indexOf(themePreference);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  const getThemeIcon = () => {
    switch (themePreference) {
      case "light": return "sunny";
      case "dark": return "moon";
      case "system": return "phone-portrait";
      default: return "contrast";
    }
  };

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.card, height: 100 },
        headerTintColor: colors.text,
        headerTitleStyle: { fontWeight: "800", fontSize: 22 },
        headerTitleAlign: "left",
        tabBarStyle: { 
          backgroundColor: colors.card, 
          height: 70, 
          paddingBottom: 10,
          paddingTop: 10 
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: { fontSize: 14, fontWeight: "600" },
      }}
    >
      {/* ✅ Dashboard -> Khata */}
      <Tabs.Screen
        name="index"
        options={{
          title: "Udhaar Khata",
          tabBarLabel: "Khata",
          headerRight: () => (
            <View style={{ flexDirection: "row", alignItems: "center", paddingRight: 16 }}>
              <TouchableOpacity onPress={cycleTheme} style={{ padding: 8, backgroundColor: colors.background, borderRadius: 50, marginRight: 8 }}>
                <Ionicons name={getThemeIcon()} size={24} color={colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => router.push("/settings")} style={{ padding: 8, backgroundColor: colors.background, borderRadius: 50 }}>
                <Ionicons name="settings-sharp" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "book" : "book-outline"} color={color} size={28} />
          ),
        }}
      />

      {/* ➕ Add -> Naya Hisaab */}
      <Tabs.Screen
        name="add"
        options={{
          title: "Naya Hisaab",
          tabBarLabel: "Naya Daalein",
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <View style={{
              backgroundColor: focused ? colors.primary : 'transparent',
              padding: 4,
              borderRadius: 50,
              marginTop: -4
            }}>
              <Ionicons name="add-circle" color={focused ? 'white' : color} size={32} />
            </View>
          ),
        }}
      />

      {/* 🧾 Bills -> Kharchay */}
      <Tabs.Screen
        name="bills"
        options={{
          title: "Kharchay",
          tabBarLabel: "Kharchay",
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? "wallet" : "wallet-outline"} color={color} size={28} />
          ),
        }}
        listeners={({ navigation }) => ({
          focus: () => {
            navigation.setOptions({
              headerShown: false,
              contentStyle: { backgroundColor: colors.background },
            });
          },
        })}
      />
    </Tabs>
  );
}