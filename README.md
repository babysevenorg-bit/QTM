# QTM (Quantam Trades Mobile)

Expo / React Native mobile app (Expo Router + TypeScript).

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ (LTS recommended)
- npm (comes with Node.js)
- [Expo Go](https://expo.dev/go) on your Android/iOS device (for device testing)

## Setup (Windows / macOS / Linux)

```bash
npm install
```

> **Switching OS / copied the folder?** Do **not** copy `node_modules` between machines. Delete it and run `npm install` again on the new machine.

## Run

```bash
npm run start      # start Expo dev server
npm run tunnel     # start with tunnel (works across networks / mobile data)
npm run android    # open on Android
npm run ios        # open on iOS (macOS only)
npm run web        # run in browser
```

On Windows, run these in PowerShell, Command Prompt, or Git Bash.

## Environment

The app runs in a built-in simulator when no `.env` is present (no backend needed).

To connect a real backend, copy `.env.example` to `.env` and set:

```env
EXPO_PUBLIC_API_URL=https://your-app.vercel.app
EXPO_PUBLIC_WS_URL=wss://your-realtime-endpoint
```

Then restart Expo.

## Project docs

- [MOBILE_README.md](./MOBILE_README.md) — development notes / milestones
- [MOBILE_PLAN.md](./MOBILE_PLAN.md) — mobile plan
- [SPEC.md](./SPEC.md) — API/spec reference
