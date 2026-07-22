# Payment Status Screen Documentation

## Table of Contents
- [Imports](#imports)
- [Context and State Management](#context-and-state-management)
- [Form State](#form-state)
- [Functions Involved](#functions-involved)
- [API Integration](#api-integration)
- [UI Structure](#ui-structure)
- [Planned Layout](#planned-layout)
- [Sketch Wireframe](#sketch-wireframe)
- [Form Inputs](#form-inputs)
- [Error Handling](#error-handling)
- [Navigation Flow](#navigation-flow)
- [Future Enhancements](#future-enhancements)

## Imports
```tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { io, Socket } from 'socket.io-client';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/Badge';
import { useQueryMpesaStatus } from '@/tanstack/usePayments';
```

## Context and State Management

### Context

#### `TanStack Query`
- **M-Pesa fallback query:** `const { refetch: refetchMpesaStatus } = useQueryMpesaStatus(checkoutId || '');`

**`useQueryMpesaStatus` hook (from `tanstack/usePayments.ts`):**
```tsx
export const useQueryMpesaStatus = (checkoutId: string) => {
  return useQuery({
    queryKey: ['payments', 'mpesa-status', checkoutId],
    queryFn: async () => {
      const response = await paymentAPI.queryMpesaStatus(checkoutId);
      return response.data;
    },
    enabled: false, // triggered manually via refetch()
  });
};
```

### Form State

#### `paymentId`
- **Query param:** the ID of the payment created by the initiate screen.
```tsx
const { paymentId, checkoutId } = useLocalSearchParams<{ paymentId: string; checkoutId?: string }>();
```

#### `socketConnected`
- **Socket connection flag:** `true` when the Socket.IO client has emitted the `'connect'` event.
```tsx
const [socketConnected, setSocketConnected] = useState(false);
```

#### `socketError`
- **Socket error message:** string or null; set when the `'connect_error'` event fires.
```tsx
const [socketError, setSocketError] = useState<string | null>(null);
```

#### `socketStatus`
- **Real-time payment status:** one of `'processing' | 'completed' | 'failed' | 'cancelled'`; updated by Socket.IO events.
```tsx
const [socketStatus, setSocketStatus] = useState<PaymentStatus>('processing');
```

#### `isFallbackActive`
- **Fallback mode flag:** `true` after the 60-second `FALLBACK_TIMEOUT` fires; triggers `useQueryMpesaStatus` refetch.
```tsx
const [isFallbackActive, setIsFallbackActive] = useState(false);
```

#### Refs
- `socketRef` — holds the active `Socket` instance for cleanup on unmount.
- `timeoutRef` — holds the `setTimeout` handle for the 60-second fallback timeout.
- `pollingActiveRef` — boolean ref that guards against state updates after unmount.
- `pollingIntervalRef` — holds the `setInterval` handle if periodic polling is used post-fallback.

```tsx
const socketRef = useRef<Socket | null>(null);
const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
const pollingActiveRef = useRef(false);
const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
```

## Functions Involved

### `clearPaymentTimers()`
**purpose:** Disconnects the Socket.IO socket and clears all pending timers. Called on screen unmount and after terminal payment states.

**function implementation:**
```tsx
const clearPaymentTimers = useCallback(() => {
  if (socketRef.current) {
    socketRef.current.disconnect();
    socketRef.current = null;
  }
  if (timeoutRef.current) {
    clearTimeout(timeoutRef.current);
    timeoutRef.current = null;
  }
  if (pollingIntervalRef.current) {
    clearInterval(pollingIntervalRef.current);
    pollingIntervalRef.current = null;
  }
  pollingActiveRef.current = false;
}, []);
```

### `handleMpesaCallback()` (Socket.IO event handler)
**purpose:** Parses M-Pesa STK push result codes from the `'callback.received'` socket event and maps them to `socketStatus`.

**M-Pesa result code mapping:**

| Code | Meaning | `socketStatus` |
|------|---------|----------------|
| 0 | Success | `'completed'` |
| 1 | Insufficient balance | `'failed'` |
| 1032 | User cancelled | `'cancelled'` |
| 1037 | STK push timeout | `'failed'` |
| 2001 | Wrong PIN | `'failed'` |
| 1019 | Transaction expired | `'failed'` |
| 1025 | Invalid phone number | `'failed'` |
| 1050 | Too many attempts | `'failed'` |
| 9999 | Still processing | stays `'processing'` |

**function implementation:**
```tsx
const handleMpesaCallback = useCallback((data: any) => {
  const resultCode = data?.ResultCode ?? data?.resultCode;
  if (resultCode === 0) {
    setSocketStatus('completed');
    clearPaymentTimers();
  } else if (resultCode === 9999) {
    // still processing — no state change
  } else if (resultCode === 1032) {
    setSocketStatus('cancelled');
    clearPaymentTimers();
  } else {
    setSocketStatus('failed');
    clearPaymentTimers();
  }
}, [clearPaymentTimers]);
```

### `handlePaymentUpdated()` (Socket.IO event handler)
**purpose:** Handles the generic `'payment.updated'` socket event for both M-Pesa and Paystack.

**function implementation:**
```tsx
const handlePaymentUpdated = useCallback((data: any) => {
  const status = data?.status?.toLowerCase();
  if (status === 'completed' || status === 'paid') {
    setSocketStatus('completed');
    clearPaymentTimers();
  } else if (status === 'failed') {
    setSocketStatus('failed');
    clearPaymentTimers();
  }
}, [clearPaymentTimers]);
```

### `startFallbackTimer()` (M-Pesa only)
**purpose:** Starts the 60-second fallback timeout; on expiry, sets `isFallbackActive` and triggers `refetchMpesaStatus` to query Safaricom directly.

**function implementation:**
```tsx
const startFallbackTimer = useCallback(() => {
  timeoutRef.current = setTimeout(async () => {
    if (pollingActiveRef.current) return;
    setIsFallbackActive(true);
    await refetchMpesaStatus();
  }, FALLBACK_TIMEOUT); // FALLBACK_TIMEOUT = 60_000 ms
}, [refetchMpesaStatus]);
```

### `initSocket()` (useEffect)
**purpose:** Creates the Socket.IO connection, registers payment-room events, and starts the fallback timer (M-Pesa only).

**process:**
1. Creates `io(API_BASE_URL, { transports: ['websocket'] })`.
2. On `'connect'`: sets `socketConnected = true`; emits `'join-payment-room'` with `{ paymentId }`.
3. On `'connect_error'`: sets `socketError`.
4. On `'callback.received'`: calls `handleMpesaCallback` (M-Pesa only).
5. On `'payment.updated'`: calls `handlePaymentUpdated`.
6. If M-Pesa (`checkoutId` present): calls `startFallbackTimer`.
7. Stores socket in `socketRef`; returns cleanup that calls `clearPaymentTimers`.

### `statusVariantMap`
**purpose:** A lookup object that maps `socketStatus` values to display label, `Badge` variant, and icon name.

**function implementation:**
```tsx
const statusVariantMap: Record<PaymentStatus, { label: string; variant: BadgeVariant; icon: string }> = {
  processing: { label: 'Processing',  variant: 'warning', icon: 'hourglass-empty' },
  completed:  { label: 'Completed',   variant: 'success', icon: 'check-circle'    },
  failed:     { label: 'Failed',      variant: 'error',   icon: 'cancel'          },
  cancelled:  { label: 'Cancelled',   variant: 'default', icon: 'block'           },
};
```

### `handleViewDetails()`
**purpose:** Navigates to the payment detail screen after a terminal status.

**function implementation:**
```tsx
const handleViewDetails = () => {
  router.push(`/(authenticated)/payments/${paymentId}`);
};
```

### `handleRetry()`
**purpose:** Navigates back to the payment initiate screen with the same `invoiceId`.

**function implementation:**
```tsx
const handleRetry = () => {
  router.replace(`/(authenticated)/payments/initiate?invoiceId=${invoiceId}`);
};
```

## API Integration

### Socket.IO — Real-time payment events

#### Interface
```tsx
// Socket.IO client connects to API_BASE_URL with WebSocket transport.
// Emits 'join-payment-room' immediately after connection.
// Listens to: 'callback.received', 'payment.updated'.
```

#### Payload (emit)
```json
{ "paymentId": "string" }
```

#### API
```typescript
import { io } from 'socket.io-client';
const socket = io(process.env.EXPO_PUBLIC_API_URL, { transports: ['websocket'] });
socket.emit('join-payment-room', { paymentId });
```

#### TanStack Hook (M-Pesa fallback)
```tsx
export const useQueryMpesaStatus = (checkoutId: string) => {
  return useQuery({
    queryKey: ['payments', 'mpesa-status', checkoutId],
    queryFn: async () => {
      const response = await paymentAPI.queryMpesaStatus(checkoutId);
      return response.data;
    },
    enabled: false,
  });
};
```

#### Contract
Socket events carry a `data` object with `status` and (for M-Pesa) `ResultCode` fields. The TanStack fallback query calls `GET /api/payments/mpesa/status/:checkoutId` after 60 s.

#### Response (socket events)
```json
// callback.received (M-Pesa)
{
  "ResultCode": 0,
  "ResultDesc": "string",
  "paymentId": "string"
}

// payment.updated (both methods)
{
  "paymentId": "string",
  "status": "completed | failed | pending"
}
```

#### Token Handling
The Socket.IO connection is authenticated via the room join (`paymentId`). REST fallback uses the Axios interceptor's `Authorization: Bearer <accessToken>` header.

#### Error Handling
Socket `'connect_error'` sets `socketError` for display. The 60-second fallback ensures the status screen never gets stuck on `'processing'` indefinitely.

## UI Structure
- **Screen shell:** `ThemedView` centred layout with `bg-slate-50 dark:bg-gray-950`.
- **Status icon:** large animated `MaterialIcons` icon driven by `statusVariantMap[socketStatus].icon`.
- **Status badge:** `Badge` component with `statusVariantMap[socketStatus].variant` and label.
- **Connection Status card (M-Pesa only):** shows `socketConnected` state and `socketError` if present.
- **Processing message:** visible while `socketStatus === 'processing'`; advises the user to check their phone for the M-Pesa STK prompt.
- **Fallback notice:** shown when `isFallbackActive`; informs the user that the system is checking with Safaricom directly.
- **Action buttons:**
  - `'completed'` → "View Payment Details" button.
  - `'failed'` or `'cancelled'` → "Try Again" button + "View Details" button.
  - `'processing'` → no action buttons (waiting state).
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  [Large Status Icon]          │
│  [STATUS badge]               │
│  Status message               │
│                               │
│  Connection Status (M-Pesa)   │
│    Socket: Connected          │
│                               │
│  Fallback notice (if active)  │
│                               │
│  [ View Details ]  (complete) │
│  [ Try Again ]     (failed)   │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│                  ⏳                           │
│              [PROCESSING]                     │
│                                               │
│   Check your phone for the M-Pesa prompt      │
│   and enter your PIN to complete payment.     │
│                                               │
│  Connection Status                            │
│  🟢 Socket Connected                          │
│                                               │
│   ─────────────────────────────────────       │
│                                               │
│               ✅                              │
│           [COMPLETED]                         │
│                                               │
│         [ View Payment Details ]              │
│                                               │
│   ─────────────────────────────────────       │
│                                               │
│               ❌                              │
│             [FAILED]                          │
│                                               │
│    [ Try Again ]    [ View Details ]          │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen has no form inputs — it is a real-time status display. Interactive elements are action buttons only.

### `View Payment Details Button`
**Purpose**: Navigates to the payment detail screen after a successful payment.
**Applicable**: Shown only when `socketStatus === 'completed'`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleViewDetails}
  className="btn btn-primary">
  <Text className="btn-text btn-text-primary">View Payment Details</Text>
</Pressable>
```

### `Try Again Button`
**Purpose**: Returns to the payment initiate screen to retry the payment.
**Applicable**: Shown when `socketStatus === 'failed'` or `'cancelled'`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleRetry}
  className="btn btn-secondary">
  <Text className="btn-text">Try Again</Text>
</Pressable>
```

## Error Handling
- Socket `'connect_error'` is stored in `socketError` and displayed in the Connection Status card.
- M-Pesa result codes are parsed on `'callback.received'`; unrecognised codes default to `'failed'`.
- The 60-second `FALLBACK_TIMEOUT` triggers `useQueryMpesaStatus` to query Safaricom's API directly, preventing an infinite processing state.
- `clearPaymentTimers` is called on every terminal status and on component unmount to prevent memory leaks from dangling sockets and timers.
- `pollingActiveRef` prevents state updates after the component has unmounted.
- The status screen uses `router.replace` (not `push`) so the user cannot back-navigate into the processing state.

## Navigation Flow
- Route: `/(authenticated)/payments/status`.
- Entry: `router.replace` from `/(authenticated)/payments/initiate` after successful payment initiation.
- "View Payment Details" ➞ `/(authenticated)/payments/[paymentId]`.
- "Try Again" ➞ `router.replace` to `/(authenticated)/payments/initiate?invoiceId=...`.
- No back navigation (screen entered via `router.replace`).
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add haptic feedback on payment completion or failure.
- Show a countdown timer during the processing state indicating how long to wait before the fallback triggers.
- Support Paystack webhook events via Socket.IO for real-time Paystack status (currently relies on `payment.updated`).
- Add push notification on payment completion so users can navigate away and still be alerted.
- Persist the last known payment status to AsyncStorage for recovery after app backgrounding.
