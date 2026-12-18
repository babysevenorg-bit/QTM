# GLM hand-off prompt — web app + backend

Copy everything in the fenced block below and paste it to GLM. It is self-contained, but it also tells GLM to read `SPEC.md` in the same folder as the authoritative contract.

```text
You are building the WEB client and the BACKEND for a product called qtm — short for Quantam Trade Dynamics (keep this exact spelling: "Quantam", not "Quantum"). A separate team is simultaneously building the React Native Android app against the same API. Your job is to make the shared contract real and to ship a polished web experience. Do not invent endpoints, do not change trading rules, and do not add v2 features.

FIRST ACTION
Read SPEC.md in the working directory. It is the single source of truth for the data model, REST contract, WebSocket events, settlement algorithm, error codes and scope. If anything below conflicts with SPEC.md, SPEC.md wins — tell me about the conflict rather than silently picking one.

YOUR SCOPE
1. Backend: Next.js 15 App Router route handlers on Vercel, Neon Postgres via @neondatabase/serverless (or Drizzle), JWT sessions in httpOnly cookies AND Bearer support for the mobile client, 6-digit email OTP via Gmail SMTP + Nodemailer, Binance REST for lock/expiry prices, Binance combined WebSocket stream bridged into a managed realtime channel (Ably by default; Pusher/PartyKit acceptable), and a settlement worker.
2. Web client: Next.js App Router + TypeScript + Tailwind, dark "pro terminal" theme, responsive desktop-first but usable on mobile browsers.

CRITICAL TRADING RULES (implement exactly, server-side only)
- On POST /api/trades: validate asset, direction, stake bounds, balance. Then call Binance GET /api/v3/ticker/price?symbol=SYMBOL. lockPrice = response.price. acceptedAt = server now UTC. expiresAt = acceptedAt + 60s for "1m" or + 300s for "5m" (exact duration, never clock-aligned). Debit the stake and insert the open trade in ONE transaction. Never trust a client-supplied timestamp or price.
- On settlement: fetch Binance GET /api/v3/klines?symbol=SYMBOL&interval=1s&startTime=floor(expiresAt/1000)*1000&limit=1. expiryPrice = kline[4] (close). deltaPct = (expiryPrice - lockPrice) / lockPrice.
- result: win if deltaPct > 0.0002, loss if deltaPct < -0.0002, otherwise push. PUSH_EPSILON = 0.0002 (0.02%).
- Win credit = stake * 1.85 (85% profit, stake included). Push = refund full stake. Loss = no credit.
- Use append-only double-entry ledger rows exactly as specified in SPEC.md section 3.1. Deterministic leg IDs make settlement idempotent — a retry must NEVER double-credit.
- If Binance fails at settlement, retry with backoff up to ~60s, then mark status settlement_failed and credit nothing. Never invent a price.
- The settlement worker must be an always-on process (Fly.io/Railway) polling open trades due by expires_at every 250ms, OR QStash delayed jobs keyed to trade id. Vercel Cron alone is NOT acceptable because expiries are per-trade, not clock-aligned. Include the worker in the repo with a README on how to run it.

RESERVED SPOT POSITIONS CONTRACT (v1.2 — mobile already has demo UI for FOREX and INDICES)
- The mobile app has FOREX (EUR/USD, GBP/USD, USD/JPY, XAU/USD) and INDICES (US30, NAS100, SPX500, GER40) modes with clearly-labelled simulated prices. Add these endpoints to the shared contract; they may return simulated data until a real provider is wired: POST /api/positions {symbol, side:'buy'|'sell', lots, takeProfitPips?, stopLossPips?}, GET /api/positions, POST /api/positions/:id/close.
- Positions carry takeProfit, stopLoss, autoClosed, closeReason ('manual'|'take_profit'|'stop_loss'). When a price tick reaches a level, close automatically at the execution price, credit realised P/L once (ledger type position.take_profit / position.stop_loss), and emit position.closed.
- P/L demo formula: pips = (mark-entry)/pipSize, direction +1 buy / -1 sell, pnl = pips * pipValue(symbol) * lots. pipValue: 10 USD for USD pairs, 9 for JPY, 1 for XAU/USD, 0.1 for indices (pipSize 0.1 index point). Execution price includes half the quoted spread.
- All spot tickets must label the source as SIMULATED, never binance. Do not add real broker integrations or KYC in v1.

REALTIME
- Single authenticated channel WS /realtime?token=... emitting exactly: tick {e,s,p,t}, candle {e,s,i,o,h,l,c,t}, trade.placed {trade}, trade.settled {trade, receipt}, position.closed {position}.
- Server publishes only user's own trade events plus ticks for enabled assets. Never leak other users' trades.
- Clients reconnect with backoff and resync via GET /api/quotes and GET /api/trades?status=open.

WEB APP SCREENS
1. Sign-in: email input → 6-box OTP (auto-advance, paste support, resend countdown). On verify, grant 10,000 DEMO once.
2. Trade (primary): header with logo "qtm" + wordmark "QUANTAM TRADE DYNAMICS", demo balance pill, live connection dot. Horizontal asset chip strip with live prices and 24h %. Large candlestick chart using TradingView Lightweight Charts, fed by the realtime channel, with crosshair and last-price line. Trade panel: [1M][5M] expiry chips, "85% PAYOUT" badge, stake input + quick chips 5/10/25/50/MAX, muted rule line "Within ±0.02% of lock = push (stake refunded)", two large buttons UP (green, ↑) and DOWN (red, ↓) each showing the payout. Active trades rail with live countdown and P/L tint.
3. Receipt panel (THE DIFFERENTIATOR — do not skimp): on trade.settled, show a slide-up panel with result hero (WIN/LOSS/PUSH), payout, asset/direction/duration/short id, Lock price + source "binance ticker/price · HH:mm:ss.SSS UTC", Expiry price + source "binance 1s kline close · HH:mm:ss UTC", change %, the payout equation "$10.00 × 1.85 = $18.50 credited", a clickable "View source candle on Binance" link using receipt.source.url, the push rule line, and the trade id. Money to 2 decimals, percentages to 3 decimals, all times labelled UTC. Render the same structure as a full page at /trades/[id] so the link is shareable.
4. History: filters All/Open/Settled, header with realized P/L and settled count, paginated rows, tap opens receipt.
5. Wallet: demo balance hero, note "Practice balance. No real money is involved.", two coming-soon rows for M-Pesa and Binance deposits, recent ledger list.
6. Settings/profile: email, sign out, static display of payout and push rules, version.

VISUAL SYSTEM
bg #0B0F14 · surface #121820 · surface2 #18212B · border #1E2A36 · text #E6EDF3 · muted #7D8B99 · accent cyan #22D3EE · up #34D399 · down #F87171 · push amber #FBBF24. Radius 8/14/22/999. Inter for UI, tabular numerals for all numbers. Smooth 180-220ms transitions. Focus rings visible. Keyboard accessible. Responsive down to 375px.

DO NOT BUILD (v2 only)
Real M-Pesa or Binance payouts, KYC, forex or synthetic OTC assets, copy trading, stats/analytics dashboard, risk-limit engine, price alerts, admin panel, push notifications. M-Pesa/Binance deposit rows are placeholders only — no payment provider SDKs.

DELIVERABLES
- Repo with backend route handlers, shared types file matching SPEC.md section 4.1 verbatim, DB migrations, Ably quote bridge, settlement worker, and the Next.js pages above.
- README with: the env var list below, a "Deploy to Vercel" section, a "Deploy the worker + quote bridge" section, and a "Connect the mobile app" section.
- env vars to document: DATABASE_URL, JWT_SECRET, ABLY_API_KEY, BINANCE_REST_BASE, BINANCE_WS_BASE, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, OTP_TTL_SECONDS, DEMO_GRANT, NEXT_PUBLIC_API_URL, NEXT_PUBLIC_WS_URL.
- .env.example with every key above and safe placeholder values. Never a real secret.
- .gitignore covering node_modules, .next, .env, .env.local, .vercel, dist, logs.
- vercel.json only if genuinely needed; framework preset is Next.js.
- A short "Mobile parity checklist" confirming the receipts, labels, tokens and error messages match what the React Native app will render.

CORS + MOBILE CLIENT
- Every API route handler must send CORS headers so the future React Native app can call the deployed Vercel URL with a Bearer token: Access-Control-Allow-Origin: *, Access-Control-Allow-Methods: GET,POST,PATCH,OPTIONS, Access-Control-Allow-Headers: Authorization,Content-Type. Handle OPTIONS preflight on all API routes.
- Do not rely on cookie-only auth for the mobile client — Bearer tokens must work on every endpoint.
- No hard-coded localhost URLs anywhere. Use NEXT_PUBLIC_API_URL with a same-origin "/api" default for the web app.

GITHUB + VERCEL HANDOFF (do this last, before reporting back)
1. Initialise git if needed, verify .gitignore is correct, and commit all work with meaningful commit messages. Never commit .env, tokens, app passwords or real credentials — placeholders only.
2. Create and push a GitHub repository named `qtm-web` using gh CLI, for example: `gh repo create qtm-web --private --source=. --push`. If gh is missing or unauthenticated, do NOT stall — leave the repo clean and committed locally, and give me the exact commands to create and push it myself.
3. Verify with `git status` and `git log -1`, and report the repository URL and commit SHA.
4. Make the repo deployable to Vercel as-is: `npm run build` passes, no hard-coded URLs, all config via env vars, DATABASE_URL uses the pooled Neon connection string.
5. IMPORTANT: only the Next.js web app + API routes go to Vercel. The settlement worker and the Binance→Ably quote bridge are long-running processes and must be deployed separately (Fly.io/Railway, or QStash delayed jobs for settlement). Put their exact run/deploy commands in the README and state this clearly in your final message, so I do not expect trades to settle from Vercel alone.
6. In your final message give me: GitHub repo URL, commit SHA, how to deploy to Vercel (framework preset + which env vars to set), and the commands to run the worker and quote bridge. I will deploy to Vercel and then send you the Vercel URL to use as the backend base URL for the mobile app.

ACCEPTANCE TESTS
- OTP request/verify works and a new user gets exactly 10,000 DEMO once.
- Place a 1m BTCUSDT trade: lock price comes from server-side ticker/price, expiresAt is exactly acceptedAt+60s, and the active rail counts down.
- Force fixtures for win, loss, push and settlement_failed and screenshot the receipt for each. The receipt must show the source URL and the payout equation.
- Run two settlements against the same trade concurrently: balance changes once only.
- Web receipt and the mobile receipt spec in MOBILE_PLAN.md read identically.
- `npm run build` passes, `git status` is clean, and the pushed commit is confirmed on GitHub.

When you are done, tell me which files you created, the GitHub URL + commit SHA, and anything you could not implement because of missing credentials or provider accounts. Do not ask me for secrets in chat — put placeholders in .env.example.
```

---

## Notes for you (not for GLM)

- GLM owns the backend, so the mobile app is a pure consumer. If you'd rather a different AI own the backend, say so and I'll rewrite the prompt as web-only.
- Ably is the default realtime pick; if GLM argues for Pusher or PartyKit, that's fine as long as the event shapes in `SPEC.md §5` stay identical.
- The settlement worker is the one piece that cannot live purely on Vercel serverless. If GLM tries to use Vercel Cron for per-trade expiries, push back.
- After GLM pushes to GitHub, you deploy that repo to Vercel and send me the Vercel URL. I'll wire the mobile app to `https://<your-vercel-url>/api` via an env var — no code changes needed, just the URL.
- Remember: Vercel runs the web app + API. The settlement worker and quote bridge still need to run somewhere always-on, or trades will sit forever as `open`. GLM's README must say exactly how.
