import { create } from 'zustand';
import { api } from '../lib/api';
import type { Position, Receipt, Trade } from '../types';

interface TradeState {
  open: Trade[];
  recent: Trade[];
  receipts: Record<string, Receipt>;
  receiptTargetId: string | null;
  positions: Position[];
  positionTicketId: string | null;
  hydrated: boolean;
  hydrate(): Promise<void>;
  addTrade(t: Trade): void;
  settleTrade(t: Trade, receipt: Receipt): void;
  setReceiptTarget(id: string | null): void;
  addPosition(p: Position): void;
  closePosition(p: Position): void;
  setPositionTicket(id: string | null): void;
}

export const useTradeStore = create<TradeState>((set) => ({
  open: [],
  recent: [],
  receipts: {},
  receiptTargetId: null,
  positions: [],
  positionTicketId: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const [tradesRes, positionsRes] = await Promise.all([api.trades(), api.positions()]);
      set({
        open: tradesRes.trades.filter((t) => t.status === 'open'),
        recent: tradesRes.trades.filter((t) => t.status !== 'open'),
        positions: positionsRes.positions,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  addTrade: (t) => set((s) => ({ open: [t, ...s.open] })),

  settleTrade: (t, receipt) => set((s) => ({
    open: s.open.filter((x) => x.id !== t.id),
    recent: [t, ...s.recent.filter((x) => x.id !== t.id)],
    receipts: { ...s.receipts, [t.id]: receipt },
  })),

  setReceiptTarget: (id) => set({ receiptTargetId: id }),

  addPosition: (p) => set((s) => ({ positions: [p, ...s.positions] })),

  closePosition: (p) => set((s) => ({
    positions: s.positions.map((x) => (x.id === p.id ? p : x)),
  })),

  setPositionTicket: (id) => set({ positionTicketId: id }),
}));
