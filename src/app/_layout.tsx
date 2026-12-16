import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { DarkTheme, router, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { PreviewStatusBar } from '@/components/preview-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import '@/i18n';
import { PlayerProvider } from '@/audio/player';
import { TiltProvider } from '@/lib/motion';
import { OrientationPolicy } from '@/lib/orientation';
import { NotificationSync } from '@/notifications/sync';
import { WidgetSync } from '@/widgets/sync';
import { SettingsProvider, useSettings } from '@/lib/settings';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.night, card: colors.night, primary: colors.violet, text: colors.text },
};

function useNotificationDeepLinks() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const url = r.notification.request.content.data?.url;
      if (typeof url === 'string') router.push(url as never);
    });
    return () => sub.remove();
  }, []);
}

function Root() {
  const { loaded, prefs } = useSettings();
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  useNotificationDeepLinks();

  const ready = loaded && (fontsLoaded || fontError != null);
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    if (ready && !prefs.safetyAccepted) router.push('/safety');
  }, [ready, prefs.safetyAccepted]);

  if (!ready) return null;
  return (
    <>
      <NotificationSync />
      <OrientationPolicy />
      <WidgetSync />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.night },
          // swipe right from anywhere on the screen to go back (iOS); Android uses the system back gesture
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          animation: 'slide_from_right',
        }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="session" />
        <Stack.Screen name="checkin" />
        <Stack.Screen name="journal/[id]" />
        <Stack.Screen name="safety" options={{ presentation: 'modal', gestureEnabled: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <SettingsProvider>
          <PlayerProvider>
            <TiltProvider>
              <StatusBar style="light" />
              <Root />
              <PreviewStatusBar />
            </TiltProvider>
          </PlayerProvider>
        </SettingsProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
