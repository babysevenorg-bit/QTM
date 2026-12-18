export type Direction = 'up' | 'down';
export type Duration = '1m' | '5m';
export type Result = 'win' | 'loss' | 'push';
export type TradeStatus = 'open' | 'settled' | 'settlement_failed';
export type ConnectionState = 'live' | 'reconnecting' | 'offline';

export type AssetKind = 'crypto' | 'forex' | 'index';
export type Timeframe = '1s' | '5s' | '15s' | '1m';

export interface Asset {
  symbol: string;
  name: string;
  payoutPct: number;
  minStake: number;
  maxStake: number;
  enabled: boolean;
  sortOrder: number;
  kind: AssetKind;
  digits: number;
  pipSize: number;
  spreadPips: number;
}

export interface Quote {
  symbol: string;
  price: number;
  changePct24h: number;
  ts: number;
}

export interface Trade {
  id: string;
  shortId: number;
  user_id: string;
  symbol: string;
  direction: Direction;
  stake: number;
  duration: Duration;
  status: TradeStatus;
  lockPrice: number;
  lockedAt: string;
  acceptedAt: string;
  expiresAt: string;
  expiryPrice: number | null;
  deltaPct: number | null;
  result: Result | null;
  payout: number;
  settledAt: string | null;
}

export interface Receipt {
  result: Result;
  lockPrice: number;
  expiryPrice: number;
  deltaPct: number;
  stake: number;
  payout: number;
  rule: string;
  source: {
    provider: 'binance';
    symbol: string;
    interval: '1s';
    startTimeMs: number;
    url: string;
    observedAt: string;
  };
  tradeId: string;
  shortId: number;
}

export type Side = 'buy' | 'sell';

export interface Position {
  id: string;
  shortId: number;
  symbol: string;
  side: Side;
  lots: number;
  entryPrice: number;
  openedAt: string;
  exitPrice: number | null;
  closedAt: string | null;
  pnl: number;
  status: 'open' | 'closed';
  takeProfit: number | null;
  stopLoss: number | null;
  autoClosed: boolean;
  closeReason: 'manual' | 'take_profit' | 'stop_loss' | null;
}

export interface LedgerEntry {
  id: string;
  type: string;
  account: string;
  amount: number;
  currency: 'DEMO';
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface OtpRequestResponse { sent: boolean; expiresIn: number }
export interface OtpVerifyResponse { token: string; user: User }
export interface MeResponse { user: User; balance: number; currency: 'DEMO' }
export interface AssetsResponse { assets: Asset[] }
export interface QuotesResponse { quotes: Quote[]; serverTime: number }
export interface PlaceTradeInput {
  symbol: string;
  direction: Direction;
  stake: number;
  duration: Duration;
}
export interface PlaceTradeResponse { trade: Trade }
export interface TradesResponse { trades: Trade[]; nextCursor: string | null }
export interface TradeResponse { trade: Trade; receipt: Receipt }
export interface LedgerResponse { entries: LedgerEntry[]; nextCursor: string | null }
export interface PlacePositionInput {
  symbol: string;
  side: Side;
  lots: number;
  takeProfitPips?: number | null;
  stopLossPips?: number | null;
}
export interface PlacePositionResponse { position: Position }
export interface PositionsResponse { positions: Position[] }
export interface ClosePositionResponse { position: Position }

export interface Api {
  requestOtp(email: string): Promise<OtpRequestResponse>;
  verifyOtp(email: string, code: string): Promise<OtpVerifyResponse>;
  me(): Promise<MeResponse>;
  assets(): Promise<AssetsResponse>;
  quotes(): Promise<QuotesResponse>;
  placeTrade(input: PlaceTradeInput): Promise<PlaceTradeResponse>;
  trades(): Promise<TradesResponse>;
  trade(id: string): Promise<TradeResponse>;
  ledger(): Promise<LedgerResponse>;
  placePosition(input: PlacePositionInput): Promise<PlacePositionResponse>;
  positions(): Promise<PositionsResponse>;
  closePosition(id: string): Promise<ClosePositionResponse>;
}
