import React, { useEffect } from 'react';
import { Redirect, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '../src/lib/api';
import { subscribeRealtime } from '../src/lib/realtime';
import { useAuthStore } from '../src/store/auth';
import { useQuoteStore } from '../src/store/quotes';
import { useTradeStore } from '../src/store/trades';
import { colors } from '../src/theme';

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export default function RootLayout() {
  const ready = useAuthStore((s) => s.ready);
  const token = useAuthStore((s) => s.token);
  const hydrate = useAuthStore((s) => s.hydrate);

  useEffect(() => { void hydrate(); }, [hydrate]);

  useEffect(() => subscribeRealtime({
    onTick: (q) => useQuoteStore.getState().applyTick(q),
    onConnection: (state) => useQuoteStore.getState().setConnection(state),
    onPlaced: (t) => useTradeStore.getState().addTrade(t),
    onPositionClosed: (p) => {
      useTradeStore.getState().closePosition(p);
      void useAuthStore.getState().refreshBalance();
    },
    onSettled: (t, receipt) => {
      useTradeStore.getState().settleTrade(t, receipt);
      void useAuthStore.getState().refreshBalance();
      void api.trades().then(({ trades }) => {
        useTradeStore.setState({
          open: trades.filter((x) => x.status === 'open'),
          recent: trades.filter((x) => x.status !== 'open'),
        });
      }).catch(() => {});
    },
  }), []);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
      </QueryClientProvider>
      <Redirect href={token ? '/(tabs)/trade' : '/(auth)/sign-in'} />
    </>
  );
}
