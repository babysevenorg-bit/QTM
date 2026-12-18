import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { api, setApiToken } from '../lib/api';
import { initRealtime, stopRealtime } from '../lib/realtime';
import type { User } from '../types';

const TOKEN_KEY = 'qtm_token';

interface AuthState {
  token: string | null;
  user: User | null;
  balance: number;
  ready: boolean;
  hydrate(): Promise<void>;
  signIn(token: string, user: User): Promise<void>;
  signOut(): Promise<void>;
  refreshBalance(): Promise<void>;
  setBalance(n: number): void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  balance: 0,
  ready: false,

  hydrate: async () => {
    try {
      const saved = await SecureStore.getItemAsync(TOKEN_KEY);
      if (!saved) { set({ ready: true }); return; }
      setApiToken(saved);
      const me = await api.me();
      set({ token: saved, user: me.user, balance: me.balance, ready: true });
      initRealtime(saved);
    } catch {
      await get().signOut();
      set({ ready: true });
    }
  },

  signIn: async (token, user) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setApiToken(token);
    const me = await api.me();
    set({ token, user: me.user, balance: me.balance, ready: true });
    initRealtime(token);
  },

  signOut: async () => {
    try { await SecureStore.deleteItemAsync(TOKEN_KEY); } catch { /* ignore */ }
    setApiToken(null);
    stopRealtime();
    set({ token: null, user: null, balance: 0, ready: true });
  },

  refreshBalance: async () => {
    try {
      const me = await api.me();
      set({ balance: me.balance });
    } catch { /* keep last known balance */ }
  },

  setBalance: (n) => set({ balance: n }),
}));
