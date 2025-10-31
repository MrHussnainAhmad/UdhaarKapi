// app/_layout.js
import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { TouchableOpacity } from "react-native";
import { ThemeProvider, useTheme } from "../contexts/ThemeContext";

// Header component with theme toggle
function HeaderWithTheme() {
  const { colors, themePreference, setTheme } = useTheme();

  const cycleTheme = () => {
    const themes = ["light", "dark", "system"];
    const currentIndex = themes.indexOf(themePreference);
    const nextIndex = (currentIndex + 1) % themes.length;
    setTheme(themes[nextIndex]);
  };

  const getThemeIcon = () => {
    switch (themePreference) {
      case "light":
        return "sunny";
      case "dark":
        return "moon";
      case "system":
        return "phone-portrait";
      default:
        return "contrast";
    }
  };

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.card,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontWeight: "600",
        },
        headerRight: () => (
          <TouchableOpacity onPress={cycleTheme} style={{ marginRight: 16 }}>
            <Ionicons name={getThemeIcon()} size={24} color={colors.primary} />
          </TouchableOpacity>
        ),
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="details/[id]"
        options={{
          title: "Contact Details",
          headerRight: () => (
            <TouchableOpacity onPress={cycleTheme} style={{ marginRight: 16 }}>
              <Ionicons
                name={getThemeIcon()}
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <Stack.Screen
        name="details/bill/[id]"
        options={{
          title: "Bill Details",
          headerRight: () => (
            <TouchableOpacity onPress={cycleTheme} style={{ marginRight: 16 }}>
              <Ionicons
                name={getThemeIcon()}
                size={24}
                color={colors.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <StatusBar style="auto" />
      <HeaderWithTheme />
    </ThemeProvider>
  );
}
