const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const wsUrl = process.env.EXPO_PUBLIC_WS_URL?.trim();

/** With no API URL configured we run a complete in-app simulator. */
export const USE_MOCK = !apiUrl;
export const API_BASE = apiUrl ?? '';
export const WS_BASE = wsUrl ?? apiUrl?.replace(/^http/, 'ws') ?? '';
export const DEMO_GRANT = 10_000;
export const PUSH_EPSILON = 0.0002;
export const PAYOUT_MULTIPLIER = 1.85;
