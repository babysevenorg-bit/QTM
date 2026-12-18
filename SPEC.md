# qtm — Quantam Trade Dynamics

**Version:** 1.0 (v1 specification)  
**Status:** Approved for build  
**Applies to:** the Vercel/Neon backend, the GLM-built web app, and the React Native Android app.

> This is the single source of truth. Both clients consume the same contract. If a client and this document disagree, this document wins.

---

## 1. Product definition

qtm is a **demo-first, crypto binary-options trading app**. Users get a virtual balance, watch genuine live Binance prices, and take a direction (UP / DOWN) over a fixed 1-minute or 5-minute window. The differentiator is **radical settlement transparency**: every result shows the exact lock price, exact expiry price, UTC time, the Binance candle it came from, and the payout arithmetic.

Real M-Pesa and Binance deposits are **designed for** (ledger entry types already exist) but **not enabled** in v1.

### Locked decisions

| Area | Decision |
| --- | --- |
| Brand | short `qtm`, full **Quantam Trade Dynamics** (keep this spelling) |
| Clients | Expo / React Native (Android-first); Next.js web app by GLM |
| Backend | Vercel (REST + cron-free workers) + Neon Postgres |
| Auth | 6-digit email OTP delivered via Gmail SMTP (Nodemailer) |
| Prices | Binance public WebSocket for display; Binance REST for lock + settlement |
| Realtime | Managed WebSocket provider (default: Ably; Pusher/PartyKit acceptable) |
| Money | Demo-only. Append-only double-entry ledger from day one |
| Assets | `BTCUSDT`, `ETHUSDT`, `SOLUSDT`, `BNBUSDT` |
| Durations | `1m` (60s), `5m` (300s) — **exact `acceptedAt + duration`**, no clock alignment |
| Payout | Flat **85%** profit on win. Win credit = `stake × 1.85` |
| Push rule | Price change within **±0.02%** of lock price = stake refunded |
| Visual | Dark pro terminal — charcoal + cyan/lime |
| v1 edge | Transparent receipts only |

### v1.2 amendment — three trading paths and analysis tools

The Trade screen has a top segmented control with **three modes**:

1. **BINARY** — crypto binary options on BTC/ETH/SOL/BNB with the rules in §2. Payout panel now shows the exact win/loss amounts and breakeven rate (`100 / 1.85 = 54.1%`).
2. **FOREX** — spot-style positions on EUR/USD, GBP/USD, USD/JPY, XAU/USD.
3. **INDICES** — cash-settled index CFDs on US30, NAS100, SPX500, GER40. Same BUY/SELL engine as forex; `pipSize = 0.1` index point, `pipValue = $0.1/lot` (1 full point = $1/lot), spreads 1–2.5 points. Simulated feed, no expiry in the demo, source label `SIMULATED`.

All spot positions support **optional take-profit and stop-loss in pips/points**, entered on the ticket. Levels are converted to absolute prices from the spread-adjusted entry. When a tick reaches a level, the simulator closes the position automatically, credits realised P/L to the demo ledger, and emits `position.closed`. Manual close remains available. Position tickets show TP/SL and the close reason (`manual` / `take_profit` / `stop_loss`).

Shared analysis tools (all modes): timeframes `1s / 5s / 15s / 1m`, EMA(20) and Bollinger(20, 2σ) overlays on the SVG chart, a short-horizon momentum readout from the last 10 ticks (demo analysis only), and an ENTRY line on the chart for the open position. Binary receipts remain the authoritative source-of-truth view.

Reserved position contract (mobile consumes it through the mock adapter):

```
POST /api/positions   { symbol, side: 'buy'|'sell', lots, takeProfitPips?, stopLossPips? } -> { position }
GET  /api/positions   -> { positions }
POST /api/positions/:id/close -> { position }
WS   { e: 'position.closed', position }
```

Position P/L: `pips = (mark - entry) / pipSize`, direction `+1` buy / `−1` sell, `pnl = pips × pipValue(symbol) × lots`. `pipValue` = 10 USD for USD pairs, 9 for JPY, 1 for XAU/USD, 0.1 for indices. Execution price includes half the quoted spread. Real forex/index liquidity or data-provider integration is v2.

### Explicitly out of scope for v1

Real M-Pesa / Binance payouts · KYC · real forex liquidity or synthetic OTC feeds · copy trading · full stats dashboard (win rate, P/L by asset, streaks) · risk guards (daily loss caps, cooldowns) · price alerts · admin panel · push notifications (in-app only).

A simple running P/L figure in the History header is acceptable — it is hygiene, not a stats feature.

---

## 2. Trading rules (authoritative)

All price math is done **on the server**, in this order.

### 2.1 Lock

1. Client posts `{ symbol, direction, stake, duration }`.
2. Server validates auth, asset, stake bounds and available balance.
3. Server calls `GET https://api.binance.com/api/v3/ticker/price?symbol=<SYMBOL>`.
4. `lockPrice = response.price`, `lockedAt = server now (UTC)`.
5. `expiresAt = acceptedAt + (duration === '1m' ? 60_000 : 300_000)`.
6. Trade is written as `status = 'open'` and stake is debited in the same DB transaction.

The price the user *saw* on screen is never the lock price. Latency is never an edge.

### 2.2 Settlement

1. At `expiresAt`, the settlement worker fetches:

   ```
   GET https://api.binance.com/api/v3/klines?symbol=<SYMBOL>&interval=1s&startTime=<floor(expiresAt/1000)*1000>&limit=1
   ```

2. `expiryPrice = kline[4]` (the **close** of that 1-second candle).
3. `deltaPct = (expiryPrice - lockPrice) / lockPrice` (store 8 decimals).
4. Result:

   ```ts
   const PUSH_EPSILON = 0.0002; // 0.02%

   result =
     deltaPct >  PUSH_EPSILON ? 'win'
     : deltaPct < -PUSH_EPSILON ? 'loss'
     : 'push';
   ```

5. Credit:

   | Result | Ledger action | User-facing copy |
   | --- | --- | --- |
   | `win` | `+ stake × 1.85` | `+ $X.XX` |
   | `loss` | nothing | `− $X.XX` |
   | `push` | `+ stake` | `Refunded — price stayed within ±0.02%` |

6. The trade becomes `status = 'settled'` and a `trade.settled` WS event is emitted.

### 2.3 Receipt payload (the differentiator)

Every settled trade must expose this, and both clients must render it:

```
Result: WIN
Lock:     $67,432.15  (binance ticker/price · 12:03:37.142 UTC)
Expiry:   $67,601.80  (binance 1s kline close · 12:04:37 UTC)
Change:   +0.2515%
Payout:   $10.00 × 1.85 = $18.50
Source:   api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1s&startTime=...
Trade ID: qtm_01J8Z... (also shown as short #4821)
Rule:     Within ±0.02% of lock = push (stake refunded)
```

Rules:
- `source.url` is a real, clickable Binance REST URL tied to the exact candle.
- Timestamps always include `UTC` in the UI. Never display local time without the offset.
- Money is always 2 decimals; percentages 3 decimals.
- Payout math is shown as an equation, not just a number.

### 2.4 Retry / failure policy

- If Binance REST fails at settlement, retry with exponential backoff (1s, 2s, 4s, 8s, 16s) for up to ~60s.
- After retries, mark `status = 'settlement_failed'`, **do not credit**, emit a support-ticket flag, and show `Settlement pending — we'll resolve this shortly` in the app. Never guess a price.
- The worker is idempotent: a second pass over the same trade must not double-credit. Unique ledger leg IDs derived from `trade_id + leg_type` enforce this.

---

## 3. Data model (Neon / Postgres)

Use `decimal(18, 8)` for prices and `decimal(18, 2)` for money. Timestamps `timestamptz`.

```sql
users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
)

otp_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts int not null default 0,
  consumed_at timestamptz
)

sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
)

assets (
  symbol text primary key,            -- BTCUSDT
  name text not null,                  -- Bitcoin / Tether
  payout_pct int not null default 85,
  min_stake decimal(18,2) not null default 1.00,
  max_stake decimal(18,2) not null default 1000.00,
  enabled boolean not null default true,
  sort_order int not null default 0
)

trades (
  id uuid primary key default gen_random_uuid(),
  short_id int generated always as identity,  -- shown as #4821
  user_id uuid not null references users(id),
  symbol text not null references assets(symbol),
  direction text not null check (direction in ('up','down')),
  stake decimal(18,2) not null,
  duration text not null check (duration in ('1m','5m')),
  status text not null check (status in ('open','settled','settlement_failed')),

  lock_price decimal(18,8) not null,
  locked_at timestamptz not null,
  accepted_at timestamptz not null,
  expires_at timestamptz not null,

  expiry_price decimal(18,8),
  delta_pct decimal(18,8),
  result text check (result in ('win','loss','push')),
  payout decimal(18,2) not null default 0,

  source_provider text not null default 'binance',
  source_symbol text not null,
  source_interval text not null default '1s',
  source_start_ms bigint,
  source_url text,
  settled_at timestamptz,

  created_at timestamptz not null default now()
)

ledger_entries (
  id text primary key,                 -- deterministic: '<trade_id>:<leg>:<seq>'
  user_id uuid not null references users(id),
  trade_id uuid references trades(id),
  account text not null,               -- user:<id>:cash | system:stake-hold | system:house | system:faucet
  type text not null,                  -- see below
  amount decimal(18,2) not null,       -- signed
  currency text not null default 'DEMO',
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
)
```

Indexes: `trades(user_id, created_at desc)`, `trades(status, expires_at)`, `ledger_entries(user_id, created_at desc)`.

### 3.1 Double-entry legs

| Event | Legs (account : signed amount) | Sum |
| --- | --- | --- |
| Demo grant 10,000 | `system:faucet −10000`, `user:<id>:cash +10000` | 0 |
| Place stake 10 | `user:<id>:cash −10`, `system:stake-hold +10` | 0 |
| Win (payout 18.50) | `system:stake-hold −10`, `system:house −8.50`, `user:<id>:cash +18.50` | 0 |
| Loss | `system:stake-hold −10`, `system:house +10` | 0 |
| Push | `system:stake-hold −10`, `user:<id>:cash +10` | 0 |

Balance = `SUM(amount) WHERE account = 'user:<id>:cash' AND currency = 'DEMO'`.

Future entry types are reserved now: `deposit.mpesa`, `deposit.binance`, `withdrawal.mpesa`, `withdrawal.binance`, `adjustment.manual`.

---

## 4. REST API

Base: `/api`. All endpoints except auth require `Authorization: Bearer <token>`. JSON only.

| Method | Path | Body / Query | Response |
| --- | --- | --- | --- |
| `POST` | `/auth/otp/request` | `{ email }` | `{ sent: true, expiresIn: 300 }` |
| `POST` | `/auth/otp/verify` | `{ email, code }` | `{ token, user }` |
| `POST` | `/auth/logout` | — | `{ ok: true }` |
| `GET` | `/me` | — | `{ user, balance, currency: "DEMO" }` |
| `GET` | `/assets` | — | `{ assets: Asset[] }` |
| `GET` | `/quotes` | `?symbols=BTCUSDT,ETHUSDT` | `{ quotes: Quote[], serverTime }` |
| `POST` | `/trades` | `{ symbol, direction, stake, duration }` | `{ trade: Trade }` (open, with lock price) |
| `GET` | `/trades` | `?limit=30&cursor=<id>&status=all\|open\|settled` | `{ trades: Trade[], nextCursor }` |
| `GET` | `/trades/:id` | — | `{ trade: Trade, receipt: Receipt }` |
| `GET` | `/wallet/ledger` | `?limit=30&cursor=<id>` | `{ entries: LedgerEntry[], nextCursor }` |

### 4.1 Shared TypeScript types

Publish these from the backend repo as `@qtm/types` (or copy verbatim into both clients):

```ts
export type Direction = 'up' | 'down';
export type Duration = '1m' | '5m';
export type Result = 'win' | 'loss' | 'push';
export type TradeStatus = 'open' | 'settled' | 'settlement_failed';

export interface Asset {
  symbol: string;
  name: string;
  payoutPct: number;       // 85
  minStake: number;
  maxStake: number;
  enabled: boolean;
  sortOrder: number;
}

export interface Quote {
  symbol: string;
  price: number;
  changePct24h: number;
  ts: number;              // epoch ms, server clock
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
  rule: 'Within ±0.02% of lock = push (stake refunded)';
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

export interface LedgerEntry {
  id: string;
  type: string;
  account: string;
  amount: number;
  currency: 'DEMO';
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface User { id: string; email: string; createdAt: string }
```

### 4.2 Error format

```json
{ "error": { "code": "INSUFFICIENT_BALANCE", "message": "Not enough demo balance", "details": {} } }
```

Codes: `OTP_INVALID`, `OTP_EXPIRED`, `OTP_RATE_LIMITED`, `UNAUTHORIZED`, `RATE_LIMITED`, `ASSET_NOT_FOUND`, `INVALID_DURATION`, `STAKE_OUT_OF_RANGE`, `INSUFFICIENT_BALANCE`, `TRADE_NOT_FOUND`, `SETTLEMENT_PENDING`, `UPSTREAM_UNAVAILABLE`.

---

## 5. Realtime contract (managed WS)

Single authenticated channel: `WS /realtime?token=<jwt>`. Server sends only ticks for all enabled assets plus trade events belonging to that user.

```ts
type ServerEvent =
  | { e: 'tick';    s: string; p: number; t: number }
  | { e: 'candle';  s: string; i: '1s'; o: number; h: number; l: number; c: number; t: number }
  | { e: 'trade.placed';  trade: Trade }
  | { e: 'trade.settled'; trade: Trade; receipt: Receipt };

type ClientEvent =
  | { e: 'subscribe'; symbols: string[] };
```

Rules:
- Clients must tolerate `tick` bursts (coalesce to one render per animation frame).
- `trade.settled` is authoritative; a client may open the receipt sheet from it without an extra REST call, but should still call `GET /trades/:id` when the user taps the receipt for a fresh copy.
- Reconnect with exponential backoff + jitter; on reconnect, call `GET /quotes` to resync and `GET /trades?status=open` to rebuild the active rail.
- Show a `Reconnecting…` banner; never freeze the last price as if live.

---

## 6. Infrastructure

| Concern | Choice |
| --- | --- |
| REST + OTP | Vercel serverless functions (Node runtime) |
| DB | Neon Postgres, pooled connection via `@neondatabase/serverless` |
| Realtime | Ably (default) — publish from settlement worker + quote bridge |
| Quote bridge | Small always-on process subscribes to Binance combined streams, republishes normalized `tick`/`candle` to Ably |
| Settlement | Small always-on worker polling `trades WHERE status='open' AND expires_at <= now()` every 250ms. **Vercel Cron alone cannot handle arbitrary per-trade expiries.** QStash delayed jobs are an acceptable alternative. |
| Email | Gmail SMTP via Nodemailer (app password in env) |
| Money | None in v1 |

Env vars: `DATABASE_URL`, `JWT_SECRET`, `ABLY_API_KEY`, `BINANCE_REST_BASE`, `BINANCE_WS_BASE`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `OTP_TTL_SECONDS`, `DEMO_GRANT`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`.

### Non-functional requirements

- Settlement must complete within 2s of `expiresAt` under normal conditions.
- OTP: 6 digits, 5-minute TTL, max 5 attempts, 1 send/minute/email.
- Never log full OTP codes or JWTs.
- Every trade mutation is wrapped in a DB transaction.
- Rate limit `POST /trades` to 10/minute/user.

---

## 7. Acceptance criteria for v1

1. A user can request and verify an email OTP and receives 10,000 DEMO.
2. Live prices render from Binance with < 2s perceived latency.
3. A 1m trade locks at a server price, expires exactly 60s later, and settles from the correct 1s kline.
4. WIN / LOSS / PUSH all credit the ledger correctly and never double-credit.
5. The receipt shows lock, expiry, delta, source URL, UTC time, and payout equation on **both** web and mobile.
6. History shows settled trades with running P/L.
7. The app survives WS disconnects and REST failures without losing money state.
