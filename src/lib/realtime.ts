import { USE_MOCK, WS_BASE } from './config';
import { mockClosedPositions, mockForceSettle, mockSettleDue, mockTick } from './mock';
import type { ConnectionState, Position, Quote, Receipt, Trade } from '../types';

export interface RealtimeHandler {
  onTick?(quote: Quote): void;
  onSettled?(trade: Trade, receipt: Receipt): void;
  onPlaced?(trade: Trade): void;
  onPositionClosed?(position: Position): void;
  onConnection?(state: ConnectionState): void;
}

const handlers = new Set<RealtimeHandler>();
let timer: ReturnType<typeof setInterval> | null = null;
let socket: WebSocket | null = null;
let started = false;
let currentToken = '';
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

export function subscribeRealtime(handler: RealtimeHandler) {
  handlers.add(handler);
  return () => { handlers.delete(handler); };
}

function emit(fn: (h: RealtimeHandler) => void) {
  handlers.forEach((h) => { try { fn(h); } catch { /* one bad subscriber must not break the stream */ } });
}

export function initRealtime(token: string) {
  currentToken = token;
  if (started) return;
  started = true;

  if (USE_MOCK) {
    emit((h) => h.onConnection?.('live'));
    timer = setInterval(() => {
      mockTick().forEach((q) => emit((h) => h.onTick?.(q)));
      mockClosedPositions().forEach((p) => emit((h) => h.onPositionClosed?.(p)));
      mockSettleDue().forEach(({ trade, receipt }) => emit((h) => h.onSettled?.(trade, receipt)));
    }, 1000);
    return;
  }

  connectSocket();
}

function connectSocket() {
  emit((h) => h.onConnection?.('reconnecting'));
  socket = new WebSocket(`${WS_BASE}/realtime?token=${encodeURIComponent(currentToken)}`);

  socket.onopen = () => emit((h) => h.onConnection?.('live'));

  socket.onmessage = (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.e === 'tick') {
        emit((h) => h.onTick?.({ symbol: msg.s, price: msg.p, changePct24h: 0, ts: msg.t }));
      } else if (msg.e === 'candle') {
        // Candles are consumed by the chart bridge in the next milestone.
      } else if (msg.e === 'trade.placed') {
        emit((h) => h.onPlaced?.(msg.trade));
      } else if (msg.e === 'trade.settled') {
        emit((h) => h.onSettled?.(msg.trade, msg.receipt));
      } else if (msg.e === 'position.closed') {
        emit((h) => h.onPositionClosed?.(msg.position));
      }
    } catch { /* ignore malformed frames */ }
  };

  socket.onerror = () => emit((h) => h.onConnection?.('offline'));

  socket.onclose = () => {
    emit((h) => h.onConnection?.('offline'));
    socket = null;
    reconnectTimer = setTimeout(() => {
      started = false;
      initRealtime(currentToken);
    }, 2000);
  };
}

/** Demo-only: instantly expire open trades so the receipt flow can be tested. */
export function forceSettleMock() {
  if (!USE_MOCK) return;
  mockForceSettle().forEach(({ trade, receipt }) => emit((h) => h.onSettled?.(trade, receipt)));
}

export function stopRealtime() {
  if (timer) clearInterval(timer);
  if (reconnectTimer) clearTimeout(reconnectTimer);
  socket?.close();
  timer = null;
  socket = null;
  started = false;
}
