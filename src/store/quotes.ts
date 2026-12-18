import { create } from 'zustand';
import type { ConnectionState, Quote } from '../types';

interface QuoteState {
  quotes: Record<string, Quote>;
  history: Record<string, number[]>;
  connection: ConnectionState;
  applyTick(q: Quote): void;
  applyQuotes(list: Quote[]): void;
  setConnection(state: ConnectionState): void;
}

export const useQuoteStore = create<QuoteState>((set) => ({
  quotes: {},
  history: {},
  connection: 'reconnecting',

  applyTick: (q) => set((s) => ({
    quotes: { ...s.quotes, [q.symbol]: q },
    history: {
      ...s.history,
      [q.symbol]: [...(s.history[q.symbol] ?? []), q.price].slice(-60),
    },
  })),

  applyQuotes: (list) => set((s) => {
    const next = { ...s.quotes };
    list.forEach((q) => { next[q.symbol] = q; });
    return { quotes: next };
  }),

  setConnection: (connection) => set({ connection }),
}));

/** Short-horizon price momentum over the last N ticks (demo analysis tool). */
export function momentum(symbol: string, lookback = 10): number | null {
  const { history } = useQuoteStore.getState();
  const series = history[symbol] ?? [];
  if (series.length < 2) return null;
  const from = series[Math.max(0, series.length - 1 - lookback)];
  const to = series[series.length - 1];
  return from === 0 ? null : (to - from) / from;
}
