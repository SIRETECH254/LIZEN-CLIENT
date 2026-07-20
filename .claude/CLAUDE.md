# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npx expo start          # Start dev server (scan QR for mobile)
npx expo start --ios    # Run on iOS simulator
npx expo start --android # Run on Android emulator
npx expo start --web    # Run in browser
npm run lint            # Run ESLint
npx tsc --noEmit        # Type-check without building
```

No test suite is configured yet.

## Architecture Overview

This is a **React Native / Expo** client app for SIRE TECH — a B2B SaaS platform where clients manage their projects, invoices, quotations, payments, and notifications. It runs on iOS, Android, and Web from a single codebase.

### Routing

Expo Router (file-based). Two route groups:
- `app/(public)/` — unauthenticated screens (landing, login, register, OTP, password reset)
- `app/(authenticated)/` — protected screens; the `_layout.tsx` enforces the auth guard

Dynamic segments follow Next.js conventions: `[id].tsx`, `reset-password/[token].tsx`.

### State Management (Three Layers)

| Layer | What it owns |
|---|---|
| **Redux + Redux Persist** | Auth state: user object, access/refresh tokens (persisted to AsyncStorage) |
| **AuthContext** (`contexts/AuthContext.tsx`) | Orchestrates auth flows: login, register, OTP verification, password reset, profile update |
| **TanStack Query** (`tanstack/`) | All server state: projects, invoices, quotations, payments, notifications, etc. |

Component-level `useState` handles UI-only state (forms, toggles).

TanStack Query conventions:
- Query keys: `['resource', 'action', params]` — e.g., `['projects', 'client', { page: 1 }]`
- Stale time: 5 min, GC time: 10 min
- Mutations auto-invalidate related queries for cache coherence

### API Layer

`api/config.ts` — Axios instance with two interceptors:
1. **Request:** Attaches `Authorization: Bearer <accessToken>` from AsyncStorage
2. **Response (401):** Auto-refreshes token using `refreshToken`, then retries the original request

`api/index.ts` — Domain API modules: `authAPI`, `projectAPI`, `invoiceAPI`, `quotationAPI`, `paymentAPI`, `contactAPI`, `userAPI`, `serviceAPI`, etc.

Environment variable: `EXPO_PUBLIC_API_URL` (set in `.env`) is the backend base URL.

### Styling

NativeWind (Tailwind CSS for React Native). Brand color tokens:
- `brand-primary` = `#7b1c1c`, `brand-accent` = `#a33c3c`, `brand-soft` = `#d86a6a`, `brand-tint` = `#faeaea`

Fonts: **Poppins** (headings), **Inter** (body). Spacing scale is 4-point (`xs`=4, `sm`=8, `md`=12, `base`=16, `lg`=24, `xl`=32, `2xl`=48, `3xl`=64).

Dark/light mode: use `useColorScheme()` and `useThemeColor()` hooks; avoid hardcoded colors.

### TypeScript

Strict mode. Path alias `@/*` maps to the project root (e.g., `@/components/ui/Badge`).

Typed routes experiment is enabled — use typed `href` objects with Expo Router's `<Link>` and `router.push()`.

### Key Docs

Detailed documentation lives in `/doc/`:
- `FRONTEND_DOCUMENTATION.md` — comprehensive architecture guide
- `API_DOCUMENTATION.md` — all API endpoints
- `AUTH_CONTEXT_DOCUMENTATION.md` — auth flows
- `REDUX_DOCUMENTATION.md` — Redux store and slice patterns
- `TANSTACK_QUERY_DOCUMENTATION.md` — query hooks and mutation patterns
