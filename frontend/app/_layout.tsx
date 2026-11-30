import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../src/contexts/AuthContext';
import { ThemeProvider, useTheme } from '../src/theme/ThemeContext';
import StripeWrapper from '../src/components/StripeWrapper';
import '../src/i18n';

// Screens that only make sense for an admin. The API already rejects other
// roles (401), but without this a tenant could open them by URL or deep link
// and see an empty admin panel.
const ADMIN_TABS = new Set(['dashboard', 'messages', 'finances']);

function AdminRouteGuard() {
  const { user, isLoading } = useAuth();
  const segments = useSegments() as string[];
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    const [first, second] = segments;
    const isAdminRoute =
      (typeof first === 'string' && first.startsWith('admin-')) ||
      (first === '(tabs)' && ADMIN_TABS.has(second));
    if (isAdminRoute && user?.role !== 'admin') {
      router.replace(user ? '/(tabs)' : '/(auth)/login');
    }
  }, [segments, user, isLoading, router]);

  return null;
}

function ThemedStack() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <AdminRouteGuard />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="market-detail" options={{ headerShown: false }} />
        <Stack.Screen name="maintenance" />
        <Stack.Screen name="pay" />
        <Stack.Screen name="onboarding" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="add-property" options={{ headerShown: false }} />
        <Stack.Screen name="my-listings" options={{ headerShown: false }} />
        <Stack.Screen name="owner-dashboard" options={{ headerShown: false }} />
        <Stack.Screen name="admin-dashboard" options={{ headerShown: false }} />
        <Stack.Screen name="signing-center" options={{ headerShown: false }} />
        <Stack.Screen name="property-detail" options={{ headerShown: false }} />
        <Stack.Screen name="documents" />
        <Stack.Screen name="emergency" />
        <Stack.Screen name="legal" />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="chat" options={{ headerShown: false }} />
        <Stack.Screen name="payment-methods" options={{ headerShown: false }} />
        <Stack.Screen name="edit-profile" options={{ headerShown: false }} />
        <Stack.Screen name="forgot-password" options={{ headerShown: false }} />
        <Stack.Screen name="change-password" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <StripeWrapper>
        <AuthProvider>
          <ThemedStack />
        </AuthProvider>
      </StripeWrapper>
    </ThemeProvider>
  );
}
