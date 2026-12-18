import type { Asset, AssetKind } from '../types';

export type MarketMode = 'binary' | 'forex' | 'indices';

export const BINARY_ASSETS: Asset[] = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', payoutPct: 85, minStake: 1, maxStake: 1000, enabled: true, sortOrder: 0, kind: 'crypto', digits: 2, pipSize: 0.01, spreadPips: 0 },
  { symbol: 'ETHUSDT', name: 'Ethereum', payoutPct: 85, minStake: 1, maxStake: 1000, enabled: true, sortOrder: 1, kind: 'crypto', digits: 2, pipSize: 0.01, spreadPips: 0 },
  { symbol: 'SOLUSDT', name: 'Solana', payoutPct: 85, minStake: 1, maxStake: 1000, enabled: true, sortOrder: 2, kind: 'crypto', digits: 3, pipSize: 0.001, spreadPips: 0 },
  { symbol: 'BNBUSDT', name: 'BNB', payoutPct: 85, minStake: 1, maxStake: 1000, enabled: true, sortOrder: 3, kind: 'crypto', digits: 2, pipSize: 0.01, spreadPips: 0 },
];

export const FOREX_ASSETS: Asset[] = [
  { symbol: 'EURUSD', name: 'Euro / US Dollar', payoutPct: 0, minStake: 0.01, maxStake: 10, enabled: true, sortOrder: 0, kind: 'forex', digits: 5, pipSize: 0.0001, spreadPips: 1.2 },
  { symbol: 'GBPUSD', name: 'Pound / US Dollar', payoutPct: 0, minStake: 0.01, maxStake: 10, enabled: true, sortOrder: 1, kind: 'forex', digits: 5, pipSize: 0.0001, spreadPips: 1.6 },
  { symbol: 'USDJPY', name: 'US Dollar / Yen', payoutPct: 0, minStake: 0.01, maxStake: 10, enabled: true, sortOrder: 2, kind: 'forex', digits: 3, pipSize: 0.01, spreadPips: 1.4 },
  { symbol: 'XAUUSD', name: 'Gold / US Dollar', payoutPct: 0, minStake: 0.01, maxStake: 10, enabled: true, sortOrder: 3, kind: 'forex', digits: 2, pipSize: 0.01, spreadPips: 3.5 },
];

/** Cash-settled index CFDs. Pip here = 0.1 index point (1 point = 10 pips = $1/lot). */
export const INDEX_ASSETS: Asset[] = [
  { symbol: 'US30', name: 'Dow Jones Industrial Average', payoutPct: 0, minStake: 0.1, maxStake: 10, enabled: true, sortOrder: 0, kind: 'index', digits: 1, pipSize: 0.1, spreadPips: 20 },
  { symbol: 'NAS100', name: 'Nasdaq 100 Index', payoutPct: 0, minStake: 0.1, maxStake: 10, enabled: true, sortOrder: 1, kind: 'index', digits: 1, pipSize: 0.1, spreadPips: 15 },
  { symbol: 'SPX500', name: 'S&P 500 Index', payoutPct: 0, minStake: 0.1, maxStake: 10, enabled: true, sortOrder: 2, kind: 'index', digits: 1, pipSize: 0.1, spreadPips: 10 },
  { symbol: 'GER40', name: 'Germany 40 Index', payoutPct: 0, minStake: 0.1, maxStake: 10, enabled: true, sortOrder: 3, kind: 'index', digits: 1, pipSize: 0.1, spreadPips: 25 },
];

export const ASSETS = [...BINARY_ASSETS, ...FOREX_ASSETS, ...INDEX_ASSETS];

export function assetsFor(kind: AssetKind): Asset[] {
  if (kind === 'forex') return FOREX_ASSETS;
  if (kind === 'index') return INDEX_ASSETS;
  return BINARY_ASSETS;
}

export function assetsForMode(mode: MarketMode): Asset[] {
  if (mode === 'indices') return INDEX_ASSETS;
  if (mode === 'forex') return FOREX_ASSETS;
  return BINARY_ASSETS;
}

export function assetFor(symbol: string): Asset | undefined {
  return ASSETS.find((a) => a.symbol === symbol);
}

export const PRICE_DP: Record<string, number> = Object.fromEntries(
  ASSETS.map((a) => [a.symbol, a.digits]),
);

export function shortSymbol(symbol: string): string {
  if (symbol.endsWith('USDT')) return symbol.replace(/USDT$/, '');
  if (symbol.length === 6) return `${symbol.slice(0, 3)}/${symbol.slice(3)}`;
  return symbol;
}

export function pairLabel(symbol: string): string {
  return symbol.endsWith('USDT') ? `${shortSymbol(symbol)}/USDT` : shortSymbol(symbol);
}

/** Approximate USD value of one pip for one lot in demo mode. */
export function pipValue(symbol: string): number {
  if (symbol === 'XAUUSD') return 1;
  if (symbol.includes('JPY')) return 9;
  if (assetFor(symbol)?.kind === 'index') return 0.1;
  return 10;
}

export function isSimulated(symbol: string): boolean {
  return assetFor(symbol)?.kind !== 'crypto';
}

export function pipUnit(symbol: string): string {
  return assetFor(symbol)?.kind === 'index' ? 'pt' : 'pip';
}
