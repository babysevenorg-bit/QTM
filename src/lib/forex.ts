import { assetFor, pipValue } from './assets';
import { round2 } from './format';
import type { Position, Side } from '../types';

/** Price the user actually gets: mid ± half the quoted spread. */
export function executionPrice(symbol: string, mid: number, side: Side): number {
  const asset = assetFor(symbol);
  if (!asset) return mid;
  const half = (asset.spreadPips * asset.pipSize) / 2;
  return round2to(mid + (side === 'buy' ? half : -half), asset.digits);
}

function round2to(n: number, dp: number): number {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

/** Unrealised/realised P/L in USD for a demo forex position. */
export function positionPnl(position: Position, markPrice: number): number {
  const asset = assetFor(position.symbol);
  if (!asset) return 0;
  const pips = (markPrice - position.entryPrice) / asset.pipSize;
  const direction = position.side === 'buy' ? 1 : -1;
  return round2(pips * pipValue(position.symbol) * position.lots * direction);
}

export function pipsBetween(symbol: string, a: number, b: number): number {
  const asset = assetFor(symbol);
  if (!asset) return 0;
  return (b - a) / asset.pipSize;
}
