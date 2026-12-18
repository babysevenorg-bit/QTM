# qtm Mobile — development guide

## Run in Expo Go (over the internet)

1. Install **Expo Go** on your Android phone.
2. From this folder:

   ```bash
   npm install
   npm run tunnel
   ```

3. Open the QR code in the terminal with Expo Go. `--tunnel` works over mobile data, not just LAN.

## Trade screen (v1.2)

Three top modes: **BINARY**, **FOREX**, **INDICES**. All use the same chart shell with a market dropdown, timeframe chips (1s/5s/15s/1m), EMA(20) + Bollinger(20,2σ) overlays, and a momentum readout from the last 10 demo ticks.

- **BINARY** — 1M/5M crypto options. The ticket shows win/loss amounts and breakeven (54.1%). Receipts carry the Binance source link.
- **FOREX / INDICES** — BUY/SELL spot positions, lot sizing, optional TP/SL in pips (points for indices), live unrealised P/L, ENTRY line on the chart, position tickets with manual close. TP/SL hit closes automatically on the next tick and credits the demo ledger.
- **History** has separate Binary and Positions books plus combined realized P/L.

Everything outside crypto is labelled **SIMULATED** — no broker or index data provider is connected yet.

## Current mode: simulator

With no `.env` file, the app runs a complete local simulator:

- OTP: any 6 digits.
- 10,000 DEMO balance.
- Live-looking BTC / ETH / SOL / BNB prices ticking every second.
- 1M / 5M trades lock at the current simulated price and settle when the clock runs out.
- Full transparent receipt with lock, expiry, delta, payout equation and source URL.

This is intentional: we can polish the entire UI/UX before the Vercel backend exists.

## Switching to the real backend later

Copy `.env.example` to `.env` and set:

```
EXPO_PUBLIC_API_URL=https://<your-vercel-app>.vercel.app
EXPO_PUBLIC_WS_URL=wss://<your-realtime-endpoint>
```

Restart Expo with `npm run tunnel`. The mock is bypassed automatically and every screen calls the shared API from `SPEC.md`. Nothing else changes.

## Built in this milestone (M0 + M1)

- Expo Router navigation: OTP sign-in → 4 tabs.
- Design tokens from `MOBILE_PLAN.md`.
- Typed API client with Bearer auth and mock adapter.
- Zustand stores for auth, quotes and trades.
- Realtime manager with mock ticker and WebSocket reconnect.
- Trade screen: asset strip, SVG candlestick chart, expiry/stake panel, active-trade rail, countdown rings, receipt sheet.
- History, Wallet and Profile shells wired to the same stores.

## Next milestones

M2: swap the SVG chart for the TradingView WebView chart when the real WS feed is live.
M3–M6: tighten history pagination, wallet ledger polish, haptics/a11y pass, Maestro tests, Android build.

## Notes

- `react-native-mmkv` was deliberately avoided: it needs a native dev build and would break Expo Go. AsyncStorage/SecureStore keep the app Expo-Go compatible.
- The chart is currently native SVG rather than a WebView. It is faster in Expo Go and visually matches the terminal theme; the WebView upgrade is optional once the real feed is connected.
