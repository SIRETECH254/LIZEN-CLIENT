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
**Tailwind config:** `tailwind.config.js` — single source of truth for all custom tokens (colors, fonts, font sizes, spacing, border radius, shadows). All brand tokens, typography scale, and spacing scale defined here are what NativeWind compiles into utility classes. Read this file before adding or auditing any `className` string.  
**Design tokens source:** `constants/theme.ts` — exports `BrandColors`, `Typography`, `Spacing`, `Fonts`, and `Colors`. Use these when writing JS/TS style objects; use the Tailwind token names below when writing `className` strings. Token values in `theme.ts` mirror those in `tailwind.config.js` — keep them in sync.  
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

### StatusBadge Component (`components/ui/StatusBadge.tsx`) — Primary Badge for All Screens

`<StatusBadge>` is the **primary badge component** used across all authenticated screens. It derives its own colour, icon, and label text from the `type` and `status` props — no helper functions or manual variant mapping needed.

**Props:**
- `status: string | boolean` — the raw status value from the API (or a boolean for on/off states)
- `type?: string` — the domain type key that determines icon + colour logic
- `className?: string` — optional extra class

**Supported `type` values and where they're used:**

| `type` | Screens | Status values handled |
|---|---|---|
| `project-status` | projects list + detail, milestone chips | `PENDING`, `IN_PROGRESS`, `ON_HOLD`, `COMPLETED`, `CANCELLED` |
| `priority-status` | projects list + detail | `URGENT`, `HIGH`, `MEDIUM`, `LOW` |
| `invoice-status` | invoices list + detail | `DRAFT`, `SENT`, `PENDING`, `PAID`, `PARTIALLY_PAID`, `OVERDUE`, `CANCELLED` |
| `payment-status` | invoice detail (payment history) | `UNPAID`, `PENDING`, `PROCESSING`, `PAID`, `COMPLETED`, `PARTIALLY_REFUNDED`, `REFUNDED`, `FAILED`, `CANCELLED` |
| `quotation-status` | quotations list + detail | `DRAFT`, `PENDING`, `SENT`, `ACCEPTED`, `REJECTED`, `CONVERTED` |
| `contact-status` | messages list + detail | `UNREAD`, `READ`, `REPLIED`, `ARCHIVED` |
| `user-status` | profile | boolean — `true` → Active, `false` → Inactive |
| `verification-status` | profile | boolean — `true` → Verified, `false` → Unverified |
| `user-role` | profile | `SUPER_ADMIN`, `ADMIN`, `FINANCE`, `PROJECT_MANAGER`, `STAFF`, `CLIENT` |
| `notification-category` | notifications (future) | `GENERAL`, `PROJECT`, `INVOICE`, `PAYMENT`, `QUOTATION` |

**Usage examples:**
```tsx
<StatusBadge status={project.status} type="project-status" />
<StatusBadge status={project.priority} type="priority-status" />
<StatusBadge status={invoice.status} type="invoice-status" />
<StatusBadge status={profile?.isActive ?? false} type="user-status" />
<StatusBadge status={profile?.emailVerified ?? false} type="verification-status" />
<StatusBadge status={rolesDisplay} type="user-role" />
```

StatusBadge is a **default export**: `import StatusBadge from '@/components/ui/StatusBadge'`.

---

### Badge Component (`components/ui/Badge.tsx`) — Semantic / Label Badges

`<Badge>` is used for **non-status labels** where StatusBadge's domain types don't apply — e.g. service name chips in the project detail screen.

| `variant` | Global CSS class | Background | Text color | Typical use |
|---|---|---|---|---|
| `success` | `badge-success` | `emerald-100` | `emerald-700` | Generic success |
| `error` | `badge-error` | `brand-accent/10` | `brand-accent` | Generic error |
| `warning` | *(inline)* | `yellow-100` | `yellow-700` | Generic warning |
| `info` | *(inline)* | `brand-tint` | `black` | Labels, tags |
| `default` | *(inline)* | `gray-200` | `gray-700` | Neutral |

**Sizes:** `sm` | `md` (default) | `lg`

> **Rule:** prefer `StatusBadge` for any status field that has an API-backed enum. Use `Badge` only for free-form labels (service names, categories without a type mapping).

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

### Documentation Update Rule

> **Every time a page changes — imports, state, functions, API calls, UI structure, navigation — its `/doc/page/` documentation file must be updated in the same task.**  
> Treat the doc file as part of the screen, not a separate artifact. A code change without a doc update is incomplete.

---

### Page Documentation Template

All screen docs follow this structure (based on `doc/page/auth/LOGIN_DOCUMENTATION.md`). Use it when writing a new doc or auditing an existing one.

```
# <Screen Name> Documentation

## Table of Contents
- [Imports](#imports)
- [Context and State Management](#context-and-state-management)
- [Form State](#form-state)              ← omit if screen has no form
- [Functions Involved](#functions-involved)
- [API Integration](#api-integration)
- [UI Structure](#ui-structure)
- [Planned Layout](#planned-layout)
- [Sketch Wireframe](#sketch-wireframe)
- [Form Inputs](#form-inputs)           ← omit if screen has no form
- [Error Handling](#error-handling)
- [Navigation Flow](#navigation-flow)
- [Future Enhancements](#future-enhancements)

---

## Imports
​```tsx
// Full import block copied from the screen file
​```

---

## Context and State Management

### Context
List each context hook used. For each one:
- Hook call signature
- Which values/functions are destructured and why

### TanStack Query
List each query/mutation hook. For each one:
- Hook name + source file
- Query key
- What data it returns / what side effect it triggers

### Redux
List any Redux selectors used directly (rare — most Redux access goes through AuthContext).

---

## Form State
*(Skip this section if the screen has no form.)*

For each `useState` field:
- **Field name** — type and purpose
​```tsx
const [fieldName, setFieldName] = useState<Type>(initialValue)
​```

---

## Functions Involved

For each handler / derived value:
### `functionName()`
**Purpose:** one-sentence description.
**Process:**
1. Step 1
2. Step 2
**Implementation:**
​```tsx
// function body
​```

---

## API Integration


For each endpoint called:
### `METHOD /path`
**Interface** — TypeScript type for the payload  
**Payload** — JSON example  
**Response** — JSON example with all fields  
**Contract** — which key in `data` holds the payload  
**Error handling** — how API errors surface

---

## UI Structure
Describe the shell layout: scroll container, keyboard-avoiding behaviour, safe-area handling, skeleton states, empty states, error banners.

---

## Planned Layout
ASCII box diagram of the visual stack (top → bottom).
​```
┌──────────────────┐
│  Section label   │
├──────────────────┤
│  Another section │
└──────────────────┘
​```

---

## Sketch Wireframe
More detailed ASCII wireframe showing actual content (labels, inputs, buttons).

---

## Form Inputs
*(Skip this section if the screen has no form.)*

For each interactive input:
### `Field Label`
**Purpose:** what value it captures.  
**Config:** relevant props (keyboardType, autoCapitalize, secureTextEntry, etc.).  
**Implementation:**
​```tsx
// JSX block
​```

---

## Error Handling
- How API errors reach the UI (context, TanStack `error`, local state).
- What the user sees (banner, inline message, toast).
- Client-side validation rules.
- How errors clear (on input change, on retry, on navigation).

---

## Navigation Flow
- Route path for this screen.
- How the user arrives here (from which screens / conditions).
- Where successful actions navigate to.
- Secondary / back navigation.

---

## Future Enhancements
Bullet list of known gaps, planned improvements, or deferred features.
```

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
