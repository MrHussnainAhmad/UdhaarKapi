// app/_layout.tsx
import { Asset } from 'expo-asset';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Font from 'expo-font';
import { Stack } from "expo-router";
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ThemeProvider } from "../contexts/ThemeContext";

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    async function prepare() {
      try {
        // Pre-load splash image and icon fonts to avoid first-render icon flicker.
        const imageAssets = [require('../assets/images/splash-icon.gif')];
        await Promise.all([
          ...imageAssets.map(image => Asset.fromModule(image).downloadAsync()),
          Font.loadAsync(Ionicons.font),
        ]);
      } catch (e) {
        console.warn(e);
      } finally {
        // Tell the application to render
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      // This tells the native splash screen to hide immediately
      await SplashScreen.hideAsync();

      // Wait for exact 4 seconds (4000ms) - No fade animation, just hard cut after delay
      setTimeout(() => {
        setShowSplash(false);
      }, 4000);
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  if (showSplash) {
    return (
      <View style={styles.splashContainer} onLayout={onLayoutRootView}>
        <StatusBar style="light" />
        <Image
          source={require('../assets/images/splash-icon.gif')}
          style={styles.splashImage}
          contentFit="contain"
        />
        {/* Overlay Blend: Semi-transparent black layer to mute GIF artifacts/shining */}
        <View style={styles.overlayBlend} />
      </View>
    );
  }

  return (
    <ThemeProvider>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="details/bill" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen
          name="details"
          options={{ headerShown: false }} // 👈 hides the parent header for all /details pages
        />
      </Stack>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashImage: {
    width: 200, // Adjust size as needed
    height: 200,
  },
  overlayBlend: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'black',
    opacity: 0.5, // Start Stronger blend to mute shining artifacts
  }
});
