# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Table of Contents
- [Architecture Overview](#architecture-overview)
- [Routing](#routing)
- [State Management](#state-management)
- [API Layer](#api-layer)
- [Styling](#styling)
- [TypeScript](#typescript)
- [Key Docs](#key-docs)
- [Commands](#commands)

---

## Architecture Overview

This is a **React Native / Expo** client app for **LIZEN** — a tech business that provides the following services:

- Website development
- Mobile and desktop app development
- Embedded systems development
- Tech consultancy
- AI automation solutions

### What This App Does

The client app is the **client-facing side** of Lizen's operations. It gives Lizen's clients a dedicated portal to:

- **View services** offered by Lizen
- **View their projects** — track progress and view details of work Lizen is handling for them
- **View quotations** sent to them and accept or reject them
- **View invoices** sent to them and make payments
- **Reach out** to Lizen via the contact/messages system
- **Request quotations** for new work

The app runs on **iOS**, **Android**, and **Web** from a single codebase. It is a core part of how Lizen operates — keeping clients informed, reducing back-and-forth communication, and centralising project and billing management on the client side.

---

## Routing

Expo Router (file-based routing). Two route groups:

| Group | Purpose |
|---|---|
| `app/(public)/` | Unauthenticated screens: landing, login, register, OTP, password reset |
| `app/(authenticated)/` | Protected screens; `_layout.tsx` enforces the auth guard |

Dynamic segments follow Next.js conventions:
- `[id].tsx` — single resource detail
- `reset-password/[token].tsx` — token-based flows

---

## State Management

All data access goes through one of the three state management layers below. **No API module should ever be called directly from a component** — always go through the appropriate layer.

| Layer | Responsibility |
|---|---|
| **Redux + Redux Persist** | Stores the authenticated user object and access/refresh tokens. Persisted to AsyncStorage so the session survives app restarts. |
| **AuthContext** (`contexts/AuthContext.tsx`) | Handles all authentication flows — login, register, OTP verification, password reset, profile update, and logout. Components call `useAuth()` to trigger these flows. |
| **TanStack Query** (`tanstack/`) | Handles all CRUD operations for every resource — projects, invoices, quotations, payments, messages, notifications, etc. All reads (queries) and writes (mutations) go through TanStack hooks. |
| **Component `useState`** | UI-only state: form fields, toggles, visibility flags. Never used for server data. |

### Redux — User & Token Store

- Auth slice lives in `store/authSlice.ts`
- Actions: `loginStart`, `loginSuccess`, `loginFailure`, `logout`, `updateUser`
- Tokens and user object are persisted to `AsyncStorage` via `redux-persist`
- **Only** holds the authenticated user object and tokens — nothing else

### AuthContext — Auth Flows

- `useAuth()` exposes: `user`, `login`, `register`, `verifyOTP`, `resendOTP`, `forgotPassword`, `resetPassword`, `updateProfile`, `logout`
- Internally calls `authAPI` and dispatches Redux actions — components never touch the API or Redux directly for auth
- Provides the Redux user object as a fallback while TanStack Query resolves the fresh profile

### TanStack Query — All CRUD Operations

- Every resource read and write in the app goes through a TanStack Query hook in `tanstack/`
- **Query keys:** `['resource', 'action', params]` — e.g., `['projects', 'client', clientId]`
- **Stale time:** 5 minutes | **GC time:** 10 minutes
- **Mutations** auto-invalidate related queries to keep the cache coherent after writes
- Hooks internally call the relevant API module — components never import or call API modules directly

---

## API Layer

### Configuration

`api/config.ts` — Axios instance with two interceptors:

| Interceptor | Behaviour |
|---|---|
| **Request** | Attaches `Authorization: Bearer <accessToken>` from AsyncStorage |
| **Response (401)** | Auto-refreshes token using `refreshToken`, then retries the original request |

Environment variable: `EXPO_PUBLIC_API_URL` (set in `.env`) is the backend base URL.

### Domain Modules

`api/index.ts` exports the following API modules:

| Module | Covers |
|---|---|
| `authAPI` | Login, register, OTP, password reset |
| `userAPI` | Profile get/update, change password |
| `projectAPI` | Project list, detail, attachments |
| `invoiceAPI` | Invoice list, detail, PDF generation |
| `quotationAPI` | Quotation list, detail, accept/reject, PDF |
| `paymentAPI` | Payment list, detail, initiate, M-Pesa status |
| `contactAPI` | Messages list and detail |
| `notificationAPI` | Notifications list and detail |
| `serviceAPI` | Services list |

---

## Styling

**Engine:** NativeWind (Tailwind CSS for React Native).  
**Design tokens source:** `constants/theme.ts` — exports `BrandColors`, `Typography`, `Spacing`, `Fonts`, and `Colors`. Use these when writing JS/TS style objects; use the Tailwind token names below when writing `className` strings.  
**Global utility classes:** `global.css` — defines reusable component-scoped classes (buttons, forms, badges, inputs). Prefer these over inline Tailwind strings for shared UI patterns.

---

### Brand Color Tokens

| Tailwind Token | Hex | `theme.ts` key | Use |
|---|---|---|---|
| `brand-primary` | `#7b1c1c` | `BrandColors.primary` | Primary buttons, active icons, links |
| `brand-accent` | `#a33c3c` | `BrandColors.accent` | Hover / pressed states, error labels |
| `brand-soft` | `#d86a6a` | `BrandColors.soft` | Secondary highlights, info tags |
| `brand-tint` | `#faeaea` | `BrandColors.lightTint` | Card backgrounds, avatar fallbacks |

---

### Typography

| Font | Tailwind class | `theme.ts` key | Usage |
|---|---|---|---|
| **Poppins** | `font-poppins` | `Typography.h1 / h2 / h3` | Headings, screen titles |
| **Inter** | `font-inter` | `Typography.body / small / caption` | Body text, labels, form inputs |

---

### Spacing Scale (4-point)

| Token | Value | `theme.ts` key |
|---|---|---|
| `xs` | 4 px | `Spacing.xs` |
| `sm` | 8 px | `Spacing.sm` |
| `md` | 12 px | `Spacing.md` |
| `base` | 16 px | `Spacing.base` |
| `lg` | 24 px | `Spacing.lg` |
| `xl` | 32 px | `Spacing.xl` |
| `2xl` | 48 px | `Spacing['2xl']` |
| `3xl` | 64 px | `Spacing['3xl']` |

---

### Badge Component (`components/ui/Badge.tsx`)

The `<Badge>` component is the standard way to render status labels across **all** resource screens (projects, invoices, payments, quotations, contact messages, profile). It accepts a `variant` prop and maps to global CSS utility classes defined in `global.css`.

| `variant` | Global CSS class | Background | Text color | Typical use |
|---|---|---|---|---|
| `success` | `badge-success` | `emerald-100` | `emerald-700` | Completed, Paid, Accepted |
| `error` | `badge-error` | `brand-accent/10` | `brand-accent` | Failed, Rejected, Overdue |
| `warning` | *(inline)* | `yellow-100` | `yellow-700` | Pending, In Review |
| `info` | *(inline)* | `brand-tint` | `black` | Informational, Draft |
| `default` | *(inline)* | `gray-200` | `gray-700` | Neutral / unknown state |

**Sizes:** `sm` | `md` (default) | `lg`  
**Usage example:**
```tsx
<Badge variant="success">Completed</Badge>
<Badge variant="error" size="sm">Rejected</Badge>
<Badge variant="warning" icon={<Icon />}>Pending</Badge>
```

The `badge-success` and `badge-error` variants are defined in `global.css` under `@layer components`. `warning`, `info`, and `default` use inline Tailwind classes inside the component.

---

### Global CSS Utility Classes (`global.css`)

Key reusable classes — prefer these over repeating Tailwind strings:

| Class | Purpose |
|---|---|
| `.form-label` | Form field labels |
| `.form-input` | Standard text inputs (with dark mode) |
| `.form-input-disabled` | Disabled input state |
| `.input-search` | Search bar with left-icon spacing |
| `.input-select` | Picker / select wrapper |
| `.btn-primary` | Filled primary action button |
| `.btn-secondary` | Outlined secondary button |
| `.btn-ghost` | Transparent button with border |
| `.btn-text-primary` / `.btn-text-secondary` | Button label text |
| `.form-message-error` | Inline error message block |
| `.form-message-success` | Inline success message block |
| `.form-message-info` | Inline info message block |
| `.badge-soft` | Brand-tinted soft badge (non-semantic) |
| `.badge-success` | Green success badge |
| `.badge-error` | Red error badge |
| `.active-nav-link` | Animated top/bottom underline nav link (web) |

---

### Dark / Light Mode

- Use `useColorScheme()` and `useThemeColor()` hooks.
- Use Tailwind `dark:` variants on all colour classes.
- **Never** hardcode colours — always use tokens or dark-mode variants.

---

## TypeScript

- **Strict mode** is enabled across the project.
- Path alias `@/*` maps to the project root — e.g., `@/components/ui/Badge`.
- Typed routes experiment is enabled — use typed `href` objects with Expo Router's `<Link>` and `router.push()`.

---

## Key Docs

Detailed documentation lives in `/doc/`:

| File | Contents |
|---|---|
| `FRONTEND_DOCUMENTATION.md` | Comprehensive architecture guide |
| `API_DOCUMENTATION.md` | All API endpoints |
| `AUTH_CONTEXT_DOCUMENTATION.md` | Auth flows |
| `REDUX_DOCUMENTATION.md` | Redux store and slice patterns |
| `TANSTACK_QUERY_DOCUMENTATION.md` | Query hooks and mutation patterns |

### Screen Documentation (`/doc/page/`)

| Folder | Screens Documented |
|---|---|
| `auth/` | Login, Forgot Password, Reset Password, Verify OTP |
| `profile/` | Profile Overview, Edit Profile, Change Password |
| `project/` | Projects List, Project Detail, Attach Assets |
| `invoice/` | Invoices List, Invoice Detail |
| `payments/` | Payments List, Payment Detail, Initiate Payment, Payment Status |
| `quatation/` | Quotations List, Quotation Detail |
| `contact/` | Messages List, Message Detail |
| `notifications/` | Notifications List, Notification Detail |

---

## Commands

| Command | Description |
|---|---|
| `npx expo start` | Start dev server (scan QR for mobile) |
| `npx expo start --ios` | Run on iOS simulator |
| `npx expo start --android` | Run on Android emulator |
| `npx expo start --web` | Run in browser |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check without building |

> No test suite is configured yet.
