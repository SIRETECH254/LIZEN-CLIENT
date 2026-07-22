# Payments List Screen Documentation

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
import React, { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatCurrency, formatDate } from '@/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile } from '@/tanstack/useUsers';
import { useGetClientPayments, useGetInvoicePayments } from '@/tanstack/usePayments';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on payments list screen:** `const { user } = useAuth();`
- Provides a fallback `user` object when the profile query has not yet resolved.

#### `TanStack Query`
- **Profile hook:** `const { data: profileData } = useGetProfile();`
- **Dual-mode payments hook:** one of the two hooks is activated based on the presence of `invoiceId` query param.
  - `const { data, isLoading, error } = useGetInvoicePayments(invoiceId || '');`
  - `const { data, isLoading, error } = useGetClientPayments(clientId || '');`

**`useGetClientPayments` hook (from `tanstack/usePayments.ts`):**
```tsx
export const useGetClientPayments = (clientId: string) => {
  return useQuery({
    queryKey: ['payments', 'client', clientId],
    queryFn: async () => {
      const response = await paymentAPI.getClientPayments(clientId);
      return response.data;
    },
    enabled: !!clientId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

**`useGetInvoicePayments` hook (from `tanstack/usePayments.ts`):**
```tsx
export const useGetInvoicePayments = (invoiceId: string) => {
  return useQuery({
    queryKey: ['payments', 'invoice', invoiceId],
    queryFn: async () => {
      const response = await paymentAPI.getInvoicePayments(invoiceId);
      return response.data;
    },
    enabled: !!invoiceId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `invoiceId`
- **Optional query param:** present when navigated from an invoice detail screen; triggers invoice-scoped payment query.
```tsx
const { invoiceId } = useLocalSearchParams<{ invoiceId?: string }>();
```

#### `clientId`
- **Derived client ID:** resolved from profile query with auth user fallback; used when `invoiceId` is absent.
```tsx
const clientId = useMemo(() => {
  const profile = profileData?.data?.user;
  return profile?._id || profile?.id || user?._id || user?.id || null;
}, [profileData, user]);
```

#### `payments`
- **Derived payments array:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const payments = useMemo(() => {
  return data?.data?.payments || data?.payments || data?.data || data || [];
}, [data]);
```

#### `screenTitle`
- **Derived screen title:** "Invoice Payments" when in invoice-scoped mode; "All Payments" for client-wide mode.
```tsx
const screenTitle = invoiceId ? 'Invoice Payments' : 'All Payments';
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load payments';
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps a payment status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed': return 'success';
    case 'pending':   return 'warning';
    case 'failed':    return 'error';
    default:          return 'default';
  }
};
```

### `getMethodVariant()`
**purpose:** Maps a payment method string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getMethodVariant = (method: string) => {
  switch (method?.toLowerCase()) {
    case 'mpesa':    return 'info';
    case 'paystack': return 'default';
    default:         return 'default';
  }
};
```

### `getMethodIcon()`
**purpose:** Maps a payment method string to the corresponding `MaterialIcons` icon name.

**function implementation:**
```tsx
const getMethodIcon = (method: string) => {
  switch (method?.toLowerCase()) {
    case 'mpesa':    return 'phone-android';
    case 'paystack': return 'credit-card';
    default:         return 'payment';
  }
};
```

### `handlePaymentPress()`
**purpose:** Navigates to the payment detail screen for the selected payment.

**function implementation:**
```tsx
const handlePaymentPress = (paymentId: string) => {
  router.push(`/(authenticated)/payments/${paymentId}`);
};
```

## API Integration

### Dual-mode: `GET /api/payments?invoiceId=:invoiceId` or `GET /api/payments?clientId=:clientId`

#### Interface
```tsx
// Dual-mode: one of clientId or invoiceId is provided as a query param.
// No request body.
```

#### Payload
```
No payload. clientId or invoiceId provided via query parameter; auth via Authorization header.
```

#### API
```typescript
export const paymentAPI = {
  getClientPayments: (clientId: string) =>
    api.get(`/api/payments`, { params: { clientId } }),
  getInvoicePayments: (invoiceId: string) =>
    api.get(`/api/payments`, { params: { invoiceId } }),
};
```

#### TanStack Hook
```tsx
export const useGetClientPayments = (clientId: string) => {
  return useQuery({
    queryKey: ['payments', 'client', clientId],
    queryFn: async () => {
      const response = await paymentAPI.getClientPayments(clientId);
      return response.data;
    },
    enabled: !!clientId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useGetInvoicePayments = (invoiceId: string) => {
  return useQuery({
    queryKey: ['payments', 'invoice', invoiceId],
    queryFn: async () => {
      const response = await paymentAPI.getInvoicePayments(invoiceId);
      return response.data;
    },
    enabled: !!invoiceId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.payments`, `data.payments`, `data.data`, or `data` contains the payments array (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "_id": "string",
        "paymentNumber": "string",
        "status": "pending | completed | failed",
        "method": "mpesa | paystack",
        "amount": 0,
        "createdAt": "string",
        "invoice": {
          "_id": "string",
          "invoiceNumber": "string"
        }
      }
    ]
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMessage` for display. Each query is guarded by `enabled: !!clientId` or `enabled: !!invoiceId`.

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView`.
- **Header block:** Poppins bold dynamic title ("Invoice Payments" or "All Payments") and Inter subtitle.
- **Loading:** full-screen `Loading` component while `isLoading` is true (no skeleton cards).
- **Card list:** each payment renders as a `Pressable` card with status `Badge`, method `Badge` (with icon), amount (`formatCurrency` in KES), and created date.
- **Empty state:** centred `MaterialIcons` illustration + "No payments found" message.
- **Error state:** full-width `Alert` component above the card list.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "All Payments" title         │
│  "View your payment..." sub   │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  ┌─────────────────────────┐  │
│  │ PAY-001           [›]   │  │
│  │ [COMPLETED] [M-PESA]    │  │
│  │ Amount        KES x,xxx │  │
│  │ 📅 Jun 1, 2025          │  │
│  └─────────────────────────┘  │
│  (card repeated per item)     │
├───────────────────────────────┤
│  Empty state (if no data)     │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  All Payments                                 │
│  View your payment history                    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ PAY-2025-001                      [›] │    │
│  │ [COMPLETED]  [M-PESA 📱]             │    │
│  │ Amount                  KES 20,000   │    │
│  │ 📅 Jun 1, 2025                       │    │
│  └───────────────────────────────────────┘    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ PAY-2025-002                      [›] │    │
│  │ [PENDING]  [PAYSTACK 💳]              │    │
│  │ Amount                  KES 15,000   │    │
│  └───────────────────────────────────────┘    │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are card taps only.

### `Payment Card (Pressable)`
**Purpose**: Navigates to the payment detail screen on press.
**Applicable**: Each card in the list.

**Input implementation**:
```tsx
<Pressable
  key={payment._id}
  onPress={() => handlePaymentPress(payment._id)}
  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
  {/* card contents */}
</Pressable>
```

## Error Handling
- Full-screen `Loading` component replaces the list while `isLoading` is true.
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component.
- Empty state renders when loading completes and the payments array is empty.
- Dual-mode query switching is handled by enabling exactly one hook based on `invoiceId` presence.

## Navigation Flow
- Route: `/(authenticated)/payments` (index).
- Entry (client-wide mode): sidebar "Payments" link or header navigation.
- Entry (invoice-scoped mode): invoice detail screen with `?invoiceId=...` query param.
- Pressing a payment card ➞ `/(authenticated)/payments/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add search functionality to filter by payment number or invoice number.
- Add status and method filter chips.
- Add date range filter for payment history.
- Add a summary banner showing total payments made in the current period.
- Support pull-to-refresh with `RefreshControl`.
