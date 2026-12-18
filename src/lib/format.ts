import { PRICE_DP } from './assets';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function money(n: number): string {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function signedMoney(n: number): string {
  return `${n >= 0 ? '+' : '−'}${money(Math.abs(n))}`;
}

export function price(symbol: string, n: number): string {
  const dp = PRICE_DP[symbol] ?? 2;
  return n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

export function pct(n: number): string {
  return `${n >= 0 ? '+' : '−'}${(Math.abs(n) * 100).toFixed(3)}%`;
}

export function utc(input: string | number, withMs = false): string {
  const d = new Date(input);
  return d.toISOString().slice(11, withMs ? 23 : 19) + ' UTC';
}

export function dateUtc(input: string | number): string {
  return new Date(input).toISOString().slice(0, 10);
}

export const shortId = (n: number) => `#${n}`;
