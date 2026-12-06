import React, { useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthProvider } from '../hooks/useAuth';
import { LeoProvider } from '../components/mascot/LeoCharacter';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { PushTokenSync } from '../components/PushTokenSync';
import { COLORS } from '../lib/constants';
import { isDark } from '../lib/theme';
import { fetchUpdateInBackground } from '../lib/otaUpdates';

// Map notification data `route` or `type` to an Expo Router path
function resolveRoute(data: Record<string, any>): string | null {
  if (data?.route) return data.route as string;

  switch (data?.type) {
    case 'streak_warning':
    case 'daily_reminder':
    case 'daily_fallback':
    case 'leo_rolling_nudge':
      return '/(tabs)/home';
    case 'leaderboard':
      return '/friends';
    case 'news':
      return '/(tabs)/roadmap';
    case 'achievement':
      return '/achievements';
    case 'investment':
      return '/investment-lab';
    default:
      if (data?.marketId) return `/(tabs)/home`;
      return null;
  }
}

export default function RootLayout() {
  const notificationResponseListener = useRef<{ remove: () => void } | null>(null);

  // Retired Practice-shortcuts preference: clear it once on app start so it does not linger.
  useEffect(() => {
    AsyncStorage.multiRemove(['@marketlingo/practice_shortcuts', '@marketlingo/practice_shortcuts_v2']).catch(() => {});
  }, []);

  // Load the native notifications bridge only after the first screen can mount.
  // A stale native archive must never be able to terminate the app at startup.
  useEffect(() => {
    let active = true;

    const connectNotifications = async () => {
      try {
        const Notifications = await import('expo-notifications');
        if (!active) return;

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldPlaySound: true,
            shouldSetBadge: false,
            shouldShowBanner: true,
            shouldShowList: true,
          }),
        });

        const clearBadge = () => {
          Notifications.setBadgeCountAsync(0).catch(() => {});
          Notifications.dismissAllNotificationsAsync().catch(() => {});
        };
        clearBadge();

        notificationResponseListener.current =
          Notifications.addNotificationResponseReceivedListener((response) => {
            const data = (response.notification.request.content.data || {}) as Record<string, any>;
            const target = resolveRoute(data);
            if (target) setTimeout(() => router.push(target as any), 300);
          });
      } catch {
        // Server reminders still work; a missing native bridge must not block launch.
      }
    };

    void connectNotifications();
    return () => {
      active = false;
      notificationResponseListener.current?.remove();
      notificationResponseListener.current = null;
    };
  }, []);

  // Over-the-air updates: download in the background on return to the app; they apply on the next launch.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void fetchUpdateInBackground();
    });
    return () => sub.remove();
  }, []);

  // Keep the iOS app icon free of any badge count (we never use badges).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      void import('expo-notifications')
        .then((Notifications) => Promise.allSettled([
          Notifications.setBadgeCountAsync(0),
          Notifications.dismissAllNotificationsAsync(),
        ]))
        .catch(() => {});
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <AuthProvider>
            <LeoProvider>
              <PushTokenSync />
              <StatusBar style={isDark ? 'light' : 'dark'} />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: COLORS.bg0 },
                  animation: 'slide_from_right',
                }}
              >
                <Stack.Screen name="index" />
                <Stack.Screen name="auth" />
                <Stack.Screen name="demo" options={{ gestureEnabled: false }} />
                <Stack.Screen name="onboarding/welcome" options={{ gestureEnabled: false }} />
                <Stack.Screen name="onboarding/index" />
                <Stack.Screen name="onboarding/goal" options={{ gestureEnabled: false }} />
                <Stack.Screen name="onboarding/familiarity" options={{ gestureEnabled: false }} />
                <Stack.Screen name="daily-leo" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="(tabs)" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="notes" />
                <Stack.Screen name="deliverable" options={{ animation: 'fade' }} />
                <Stack.Screen name="focus" />
                <Stack.Screen name="streak-rescue" />
                <Stack.Screen name="arena" options={{ animation: 'fade', gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="weekly-case" options={{ animation: 'fade', gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="review" options={{ animation: 'fade', gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="deep-case" options={{ animation: 'fade', gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="trainer" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="games" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="drills" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="summaries" />
                <Stack.Screen name="achievements" />
                <Stack.Screen name="collection" />
                <Stack.Screen name="leaderboard" />
                <Stack.Screen name="settings" />
                <Stack.Screen name="interview-lab" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="leo-call" options={{ animation: 'fade', gestureEnabled: false }} />
                <Stack.Screen name="investment-lab" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="investment-module" options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
                <Stack.Screen name="investment-certificate" />
                <Stack.Screen name="investment-watchlist" />
                <Stack.Screen name="regulatory-hub" />
                <Stack.Screen name="passport" />
                <Stack.Screen name="certificate" />
                <Stack.Screen name="friends" />
                <Stack.Screen name="wardrobe" />
                <Stack.Screen name="shop-item" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="shop-freeze" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="shop-repair" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="shop-boost" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="advent" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="shop-perk" options={{ animation: 'slide_from_bottom' }} />
                <Stack.Screen name="shop-collection" />
                <Stack.Screen name="legal" />
                <Stack.Screen name="seminars" />
                <Stack.Screen name="seminar-detail" />
              </Stack>
            </LeoProvider>
          </AuthProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
