import { ASSETS, assetFor } from './assets';
import { PUSH_EPSILON, PAYOUT_MULTIPLIER } from './config';
import { executionPrice, positionPnl } from './forex';
import { round2 } from './format';
import type {
  Api, Asset, LedgerEntry, Quote, Receipt, Trade, User, Position,
  PlaceTradeInput, PlacePositionInput,
} from '../types';

const BASE_PRICES: Record<string, number> = {
  BTCUSDT: 67432.15,
  ETHUSDT: 3521.44,
  SOLUSDT: 172.83,
  BNBUSDT: 597.21,
  EURUSD: 1.08421,
  GBPUSD: 1.27134,
  USDJPY: 151.382,
  XAUUSD: 2348.61,
  US30: 42318.5,
  NAS100: 19842.7,
  SPX500: 5817.9,
  GER40: 18926.3,
};
const CHANGE_24H: Record<string, number> = {
  BTCUSDT: 0.0184, ETHUSDT: -0.0072, SOLUSDT: 0.0431, BNBUSDT: 0.0056,
  EURUSD: 0.0021, GBPUSD: -0.0014, USDJPY: 0.0033, XAUUSD: 0.0068,
  US30: 0.0042, NAS100: 0.0071, SPX500: 0.0055, GER40: -0.0028,
};
const DP: Record<string, number> = {
  BTCUSDT: 2, ETHUSDT: 2, SOLUSDT: 3, BNBUSDT: 2,
  EURUSD: 5, GBPUSD: 5, USDJPY: 3, XAUUSD: 2,
  US30: 1, NAS100: 1, SPX500: 1, GER40: 1,
};

let prices: Record<string, number> = { ...BASE_PRICES };
let balance = 10_000;
let sequence = 4820;
let positionSequence = 7310;
const trades: Trade[] = [];
const positions: Position[] = [];
const ledger: LedgerEntry[] = [];
const closedQueue: Position[] = [];

const user: User = {
  id: 'mock-user',
  email: 'demo@qtm.app',
  createdAt: new Date().toISOString(),
};

function roundTo(n: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

function leg(tradeId: string | undefined, account: string, type: string, amount: number, seq: number) {
  ledger.unshift({
    id: `${tradeId ?? 'grant'}:${type}:${seq}`,
    type,
    account,
    amount: round2(amount),
    currency: 'DEMO',
    metadata: {},
    createdAt: new Date().toISOString(),
  });
}

function snapshot(): Quote[] {
  const now = Date.now();
  return ASSETS.map((a) => ({
    symbol: a.symbol,
    price: prices[a.symbol],
    changePct24h: CHANGE_24H[a.symbol] ?? 0,
    ts: now,
  }));
}

function receiptFor(t: Trade): Receipt {
  const start = Math.floor(Date.parse(t.expiresAt) / 1000) * 1000;
  return {
    result: t.result ?? 'push',
    lockPrice: t.lockPrice,
    expiryPrice: t.expiryPrice ?? t.lockPrice,
    deltaPct: t.deltaPct ?? 0,
    stake: t.stake,
    payout: t.payout,
    rule: 'Within ±0.02% of lock = push (stake refunded)',
    source: {
      provider: 'binance',
      symbol: t.symbol,
      interval: '1s',
      startTimeMs: start,
      url: `https://api.binance.com/api/v3/klines?symbol=${t.symbol}&interval=1s&startTime=${start}&limit=1`,
      observedAt: t.settledAt ?? new Date().toISOString(),
    },
    tradeId: t.id,
    shortId: t.shortId,
  };
}

function requireOk(condition: boolean, code: string, message: string) {
  if (!condition) throw Object.assign(new Error(message), { code });
}

export const mockApi: Api = {
  async requestOtp(_email: string) {
    return { sent: true, expiresIn: 300 };
  },

  async verifyOtp(_email: string, code: string) {
    requireOk(code.length === 6, 'OTP_INVALID', 'Enter the 6-digit code');
    return { token: 'mock-token', user };
  },

  async me() {
    return { user, balance, currency: 'DEMO' as const };
  },

  async assets() {
    return { assets: ASSETS as Asset[] };
  },

  async quotes() {
    return { quotes: snapshot(), serverTime: Date.now() };
  },

  async placeTrade(input: PlaceTradeInput) {
    requireOk(input.stake >= 1 && input.stake <= 1000, 'STAKE_OUT_OF_RANGE', 'Stake must be between $1 and $1,000');
    requireOk(input.stake <= balance, 'INSUFFICIENT_BALANCE', 'Not enough demo balance');
    const now = Date.now();
    const durationMs = input.duration === '1m' ? 60_000 : 300_000;
    const id = `qtm_mock_${++sequence}`;
    const trade: Trade = {
      id,
      shortId: sequence,
      user_id: user.id,
      symbol: input.symbol,
      direction: input.direction,
      stake: input.stake,
      duration: input.duration,
      status: 'open',
      lockPrice: prices[input.symbol],
      lockedAt: new Date(now).toISOString(),
      acceptedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + durationMs).toISOString(),
      expiryPrice: null,
      deltaPct: null,
      result: null,
      payout: 0,
      settledAt: null,
    };
    trades.unshift(trade);
    balance = round2(balance - input.stake);
    leg(trade.id, `user:${user.id}:cash`, 'trade.stake', -input.stake, 1);
    return { trade: { ...trade } };
  },

  async trades() {
    return { trades: trades.map((t) => ({ ...t })), nextCursor: null };
  },

  async trade(id: string) {
    const t = trades.find((x) => x.id === id);
    requireOk(!!t, 'TRADE_NOT_FOUND', 'Trade not found');
    return { trade: { ...t! }, receipt: receiptFor(t!) };
  },

  async ledger() {
    return { entries: ledger.map((e) => ({ ...e })), nextCursor: null };
  },

  async placePosition(input: PlacePositionInput) {
    const asset = assetFor(input.symbol);
    requireOk(asset?.kind === 'forex' || asset?.kind === 'index', 'ASSET_NOT_FOUND', 'Market not found');
    requireOk(input.lots >= 0.01 && input.lots <= 10, 'INVALID_LOTS', 'Size must be between 0.01 and 10');
    const entry = executionPrice(input.symbol, prices[input.symbol], input.side);
    const dir = input.side === 'buy' ? 1 : -1;
    const toPrice = (pips?: number | null) =>
      pips && pips > 0 ? roundTo(entry + dir * pips * asset!.pipSize, DP[input.symbol] ?? 2) : null;
    const position: Position = {
      id: `qtm_fp_${++positionSequence}`,
      shortId: positionSequence,
      symbol: input.symbol,
      side: input.side,
      lots: input.lots,
      entryPrice: entry,
      openedAt: new Date().toISOString(),
      exitPrice: null,
      closedAt: null,
      pnl: 0,
      status: 'open',
      takeProfit: toPrice(input.takeProfitPips),
      stopLoss: toPrice(input.stopLossPips),
      autoClosed: false,
      closeReason: null,
    };
    positions.unshift(position);
    return { position: { ...position } };
  },

  async positions() {
    return { positions: positions.map((p) => ({ ...p })) };
  },

  async closePosition(id: string) {
    const p = positions.find((x) => x.id === id);
    requireOk(!!p && p.status === 'open', 'POSITION_NOT_FOUND', 'Position not found');
    closePositionAt(p!, 'manual');
    return { position: { ...p! } };
  },
};

/** Drains positions closed by TP/SL during the last price tick. */
export function mockClosedPositions(): Position[] {
  return closedQueue.splice(0, closedQueue.length);
}

function closePositionAt(p: Position, reason: NonNullable<Position['closeReason']>) {
  const exit = executionPrice(p.symbol, prices[p.symbol], p.side === 'buy' ? 'sell' : 'buy');
  p.exitPrice = exit;
  p.closedAt = new Date().toISOString();
  p.pnl = positionPnl(p, exit);
  p.status = 'closed';
  p.closeReason = reason;
  p.autoClosed = reason !== 'manual';
  balance = round2(balance + p.pnl);
  leg(p.id, `user:${user.id}:cash`, `position.${reason}`, p.pnl, 1);
  closedQueue.push({ ...p });
}

/** Advance all mock prices one step. Used by the local realtime simulator. */
export function mockTick(): Quote[] {
  for (const a of ASSETS) {
    const volatility = a.kind === 'index'
      ? 0.00022
      : a.kind === 'forex'
        ? (a.symbol === 'XAUUSD' ? 0.00035 : 0.00012)
        : 0.0011;
    const drift = (Math.random() - 0.5) * volatility;
    const next = prices[a.symbol] * (1 + drift);
    prices[a.symbol] = roundTo(Math.max(next, 0.0001), DP[a.symbol] ?? 2);
  }

  for (const p of positions) {
    if (p.status !== 'open') continue;
    const mark = prices[p.symbol];
    const hitTp = p.takeProfit !== null && (p.side === 'buy' ? mark >= p.takeProfit : mark <= p.takeProfit);
    const hitSl = p.stopLoss !== null && (p.side === 'buy' ? mark <= p.stopLoss : mark >= p.stopLoss);
    if (hitTp) closePositionAt(p, 'take_profit');
    else if (hitSl) closePositionAt(p, 'stop_loss');
  }

  return snapshot();
}

/** Testing helper: pull all open trades' expiry into the past, then settle them. */
export function mockForceSettle(): Array<{ trade: Trade; receipt: Receipt }> {
  const now = new Date(Date.now() - 1000).toISOString();
  trades.forEach((t) => {
    if (t.status === 'open') t.expiresAt = now;
  });
  return mockSettleDue();
}

/** Settle every trade whose clock has run out, using the latest simulated price. */
export function mockSettleDue(): Array<{ trade: Trade; receipt: Receipt }> {
  const due = trades.filter((t) => t.status === 'open' && Date.parse(t.expiresAt) <= Date.now());
  return due.map((t) => {
    const expiryPrice = prices[t.symbol];
    const deltaPct = (expiryPrice - t.lockPrice) / t.lockPrice;
    const result = deltaPct > PUSH_EPSILON ? 'win' : deltaPct < -PUSH_EPSILON ? 'loss' : 'push';
    const payout = result === 'win'
      ? round2(t.stake * PAYOUT_MULTIPLIER)
      : result === 'push' ? t.stake : 0;

    t.status = 'settled';
    t.expiryPrice = expiryPrice;
    t.deltaPct = deltaPct;
    t.result = result;
    t.payout = payout;
    t.settledAt = new Date().toISOString();

    balance = round2(balance + payout);
    const cash = `user:${user.id}:cash`;
    leg(t.id, 'system:stake-hold', 'trade.release', -t.stake, 1);
    if (result === 'win') {
      leg(t.id, 'system:house', 'trade.payout', -(payout - t.stake), 2);
      leg(t.id, cash, 'trade.payout', payout, 3);
    } else if (result === 'push') {
      leg(t.id, cash, 'trade.refund', t.stake, 3);
    } else {
      leg(t.id, 'system:house', 'trade.loss', t.stake, 2);
    }
    return { trade: { ...t }, receipt: receiptFor(t) };
  });
}
