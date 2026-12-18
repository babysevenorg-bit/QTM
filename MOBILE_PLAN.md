# qtm Mobile — React Native build plan

**Product:** qtm — Quantam Trade Dynamics  
**Target:** Android-first, Expo / React Native, latest stable Expo SDK, TypeScript  
**Contract:** read `SPEC.md` first. Never invent an endpoint or change a result rule.  
**Goal:** one beautiful, fast, trustworthy trading screen that people want to open again.

---

## 1. Principles

1. **The chart and the trade button are the product.** Everything else is support.
2. **Trust is a UI feature.** Show the source, the timestamp, the math. Never hide a loss behind a spinner.
3. **One thumb.** Primary actions live in the bottom 45% of the screen.
4. **No dead ends.** Every state (loading, offline, reconnecting, settlement pending) has visible, honest copy.
5. **Shared language with web.** Same tokens, same labels, same receipt structure as GLM's web app.

### 1.1 Three trading paths and tools (v1.2)

The Trade screen is split by a top segmented control:

- **BINARY** — crypto binary options. Chart first, dropdown market selector, expiry/stake panel, UP/DOWN, active-trade rail, transparent receipt. Payout panel shows win/loss amounts and breakeven rate.
- **FOREX** — demo spot forex. Same chart/market shell, but a BUY/SELL panel with lot sizing, spread/pip-value stats, open-positions rail, live unrealised P/L and a close-position ticket.
- **INDICES** — demo cash-settled index CFDs (US30, NAS100, SPX500, GER40). Same spot engine as forex; point-value stats and no expiry in simulator.

Shared tools: timeframe switcher (1s/5s/15s/1m), EMA(20) and Bollinger(20,2σ) chart overlays, 10-tick momentum readout, ENTRY marker for open spot positions, and optional TP/SL on every spot position with automatic close on hit.

All paths share the same demo balance and ledger. History has separate **Binary** and **Positions** books with a combined realized-P/L header. Position endpoints are reserved in `SPEC.md`; the mobile app currently consumes them through the mock adapter.

---

## 2. Design system

### 2.1 Tokens

```ts
export const colors = {
  bg:        '#0B0F14',
  surface:   '#121820',
  surface2:  '#18212B',
  border:    '#1E2A36',
  text:      '#E6EDF3',
  muted:     '#7D8B99',
  accent:    '#22D3EE',   // cyan — primary actions, links, focus
  accentDim: '#0E7490',
  up:        '#34D399',   // green — UP / win
  upDim:     '#064E3B',
  down:      '#F87171',   // red — DOWN / loss
  downDim:   '#7F1D1D',
  push:      '#FBBF24',   // amber — push / refund
  pushDim:   '#78350F',
};

export const radius = { sm: 8, md: 14, lg: 22, pill: 999 };
export const space  = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
```

Typography: `Inter` for UI, `Space Grotesk` (tabular numerals enabled) for prices and countdowns. Price text must not shift width as digits change — `fontVariant: ['tabular-nums']`.

### 2.2 Global UI rules

- Dark only in v1. No theme switch (Profile shows `Theme: Terminal (dark)` as a static row).
- Minimum tap target 44×44.
- All money formatted `$#,##0.00`. All prices formatted with the asset's precision (BTC 2, ETH 2, SOL 3, BNB 2).
- All timestamps rendered `HH:mm:ss UTC`.
- Haptics: `selection` on chip change, `impact(medium)` on trade placement, `notification(success|warning|error)` on settlement.
- Motion: 180–220ms ease-out. Respect `AccessibilityInfo.isReduceMotionEnabled()`.

---

## 3. Information architecture

Bottom tabs (5 → 4, keep it clean):

| Tab | Icon | Purpose |
| --- | --- | --- |
| Trade | chart-line | The entire trading experience |
| History | clock | Settled + open trades, running P/L |
| Wallet | wallet | Demo balance, ledger, payment placeholders |
| Profile | user | Email, OTP sign-out, notification toggle, app version |

No separate Active Trades tab — the active rail lives inside Trade (and a compact version on History).

---

## 4. Screens

### 4.1 OTP / Auth

- Full-screen `bg`, centered qtm logomark (cyan rounded square with a stylised `q` pulse line), wordmark **qtm** and caption **QUANTAM TRADE DYNAMICS**.
- Email input → `Continue` → 6-box OTP row with autofocus + auto-advance + paste support.
- Resend timer `Resend code in 0:42`.
- Inline errors: invalid code, expired, rate limited. No scary modals for expected errors.
- On verify: save JWT to Expo SecureStore, grant demo balance server-side, navigate to Trade.

### 4.2 Trade (primary screen)

Top → bottom:

1. **Header** — qtm mark · balance pill (`$10,000.00 DEMO`) · connection dot (cyan = live, amber = reconnecting).
2. **Asset strip** — horizontal scroll of chips: symbol, live price, 24h % (green/red). Selected chip gets cyan border + 2px underline. Swipeable.
3. **Chart** — TradingView Lightweight Charts inside a WebView, candles + crosshair + last-price line. Below chart: timeframe label `1s ticks · live`. Initial snapshot from `GET /quotes`; updates from WS `tick`/`candle` via `postMessage`. Coalesce to one update per frame.
4. **Trade panel** (bottom sheet-like surface, always visible):
   - Row: `Expiry` chip group `[1M] [5M]` · payout badge `85% PAYOUT`.
   - Row: stake input with `$` prefix + quick chips `[5] [10] [25] [50]` + `MAX`.
   - Rule line, small muted: `Within ±0.02% of lock = push (stake refunded)`.
   - Two full-width buttons side by side: **UP** (green, arrow ↑) and **DOWN** (red, arrow ↓). Each shows `+$X.XX` payout under the label.
   - Disabled state when balance < stake, WS offline, or trade cooldown.
5. **Active rail** — above tab bar, horizontally scrollable cards: `BTCUSDT · UP · $10` with a countdown ring and current P/L tint. Tap opens the live trade detail (lock price, expiry time, current price, `Settling…`). Collapses to a thin indicator when empty.

**Micro-interactions:** price flash on tick (green/red background fade 300ms), countdown ring drains smoothly, button press scales 0.97, confirmation haptic, a `Trade placed` toast with lock price.

### 4.3 Receipt sheet (the differentiator)

Presented as a snap-point bottom sheet when `trade.settled` arrives (or when tapping a history row). Not a blocking modal — dismissible by swipe.

```
┌─────────────────────────────────────┐
│                                 WIN │  ← huge, up/down/push colored
│              +$8.50                 │  ← tabular, Space Grotesk
│  BTCUSDT · UP · 1M · #4821          │
├─────────────────────────────────────┤
│  Lock      $67,432.15               │
│            ticker/price · 12:03:37 UTC│
│  Expiry    $67,601.80               │
│            1s kline close · 12:04:37 UTC│
│  Change    +0.2515%                 │
├─────────────────────────────────────┤
│  $10.00 × 1.85  =  $18.50 credited  │
│  (includes your $10.00 stake)       │
├─────────────────────────────────────┤
│  🔗 View source candle on Binance ↗ │
│  Rule: within ±0.02% = push/refund  │
│  Trade ID qtm_01J8Z...              │
└─────────────────────────────────────┘
```

For LOSS: show `−$10.00`, expiry, delta, and `Stake not returned — price moved against your direction.`  
For PUSH: amber `PUSH`, `Refunded $10.00`, `Price stayed within ±0.02% of lock.`  
For `settlement_failed`: `Settlement pending — we're verifying the source price. Reference #4821.` No guessed numbers.

### 4.4 History

- Segmented filter `[All] [Open] [Settled]`.
- Header card: `Realized P/L  +$42.30` (running sum of settled payouts − stakes) and `Settled trades 18`.
- Rows: asset + direction badge · stake · result pill · payout · time UTC. Tap → receipt sheet.
- Cursor pagination with `nextCursor`; skeleton rows while loading; empty state with a `Place your first trade` CTA.

### 4.5 Wallet

- Hero card: `DEMO BALANCE` `$10,000.00` with a subtle cyan gradient glow.
- Note: `Practice balance. No real money is involved.`
- Two disabled-but-tappable rows: `M-Pesa deposit — Coming soon` and `Binance deposit — Coming soon`. Tapping opens a small sheet: `We're wiring this up. Join the waitlist?` → email pre-filled from profile (local only in v1, no endpoint needed).
- `Recent ledger` list from `GET /wallet/ledger` with type labels and signed amounts.

### 4.6 Profile

- Email + member since.
- Rows: `Notifications` (local toggle controlling in-app settlement alerts), `Theme — Terminal (dark)`, `Settlement rule — 85% payout · ±0.02% push`.
- `Sign out` (clears SecureStore + caches, returns to OTP).
- Footer: `qtm · Quantam Trade Dynamics · v1.0.0`.

---

## 5. Technical architecture

### 5.1 Folder structure

```
app/
  (auth)/sign-in.tsx
  (tabs)/_layout.tsx
  (tabs)/trade.tsx
  (tabs)/history.tsx
  (tabs)/wallet.tsx
  (tabs)/profile.tsx
  _layout.tsx
components/
  ui/            Button, Chip, Sheet, Pill, Skeleton, Toast
  trade/         AssetStrip, PriceChart, TradePanel, ActiveRail, CountdownRing
  receipt/       ReceiptSheet, SourceLink, PayoutEquation
  wallet/        BalanceCard, LedgerRow, ComingSoonRow
lib/
  api.ts         typed fetch wrapper, Bearer injection, error mapping
  ws.ts          singleton realtime manager, backoff, resync
  chart.ts       tick → lightweight-charts message bridge
  format.ts      money, price, percent, UTC time
  haptics.ts
  settlement.ts  pure UI-side result formatting (never the source of truth)
store/
  auth.ts        token + user (Zustand + SecureStore)
  quotes.ts      latest prices per symbol
  trades.ts      open + recent trades, receipt sheet target
  settings.ts
types.ts         copied verbatim from SPEC.md §4.1
```

### 5.2 State & data

- **Zustand** for client state: auth, quotes map, trades map, active sheet target.
- **TanStack Query** for REST reads (`/assets`, `/quotes`, `/trades`, `/trades/:id`, `/wallet/ledger`) with 15s stale time on assets, 0 on quotes (WS owns live data).
- **Expo SecureStore** for JWT. **MMKV** for non-secret cache (last selected asset, stake, filter).
- **WS manager** (`lib/ws.ts`): one connection, auto-reconnect with backoff + jitter, subscribe to enabled symbols, on reconnect refetch `/quotes` + `/trades?status=open`. Expose `connectionState: 'live' | 'reconnecting' | 'offline'`.
- Place trade = optimistic "Placing…" button state only. **Never** optimistically credit a balance or create a fake trade row — wait for the server's `trade.placed`.

### 5.3 Chart

Use `react-native-webview` hosting a local HTML bundle of `lightweight-charts`. Bridge via `postMessage`:

- RN → WebView: `init(candles)`, `tick({s,p,t})`, `setSymbol(s)`.
- WebView → RN: `ready`, `chartError`.

Fallback if WebView is unavailable on a device: a simple `react-native-svg` sparkline with the same last-price line. Never leave a blank chart area.

### 5.4 Resilience

| Situation | Behaviour |
| --- | --- |
| WS drops | Amber banner `Reconnecting…`; last price greyed with `stale` label; resync on reconnect |
| REST fails on load | Full-screen retry with clear message, cached balances still visible read-only |
| Place trade fails | Toast with mapped error code message; balance unchanged |
| Settlement pending | Grey row in History, no fake result, tap shows pending explanation |
| App backgrounded during trade | On foreground, refetch `/trades?status=open` and `/trades/:id`; local notification not required in v1 |
| Low balance | Quick chips clamp to balance, `MAX` available, UP/DOWN disabled with helper text |

---

## 6. Build milestones

| # | Milestone | Done when |
| --- | --- | --- |
| M0 | Foundation | Expo app boots, tokens, navigation, typed API client, OTP sign-in works |
| M1 | Static Trade screen | Full layout with mocked quotes; design review against tokens |
| M2 | Live data | Binance → Ably → chart ticks, price flash, connection banner |
| M3 | Placement | `POST /trades` works, lock price shown, active rail with countdown |
| M4 | Settlement | `trade.settled` opens receipt with source link and payout equation |
| M5 | History + Wallet | Lists, pagination, running P/L, ledger, coming-soon sheets |
| M6 | Polish & QA | Haptics, a11y, reduce-motion, Android build, Maestro flow tests |

### 6.1 Verification

- Unit test the formatting + result-label logic with Vitest (fixtures for win/loss/push/small-delta).
- Maestro E2E: sign in → place 1m trade → receipt contains source URL and payout equation.
- Manual: kill WS mid-trade, background the app at second 55, re-open, confirm receipt still correct.
- Compare a receipt screenshot with GLM's web receipt side by side — they must read identically.

---

## 7. Explicit non-goals for this codebase

No real payments, no KYC, no stats analytics screen, no risk-limit engine, no price alerts, no forex, no copy trading, no admin tools, no push notifications, no iOS-specific polish before Android is stable.

When v2 arrives, M-Pesa and Binance deposits are just new `ledger_entries.type` values and two new Wallet sheets. The architecture already expects them — do not hardcode `DEMO` into business logic.
