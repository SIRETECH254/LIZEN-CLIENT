# Invoices List Screen Documentation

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
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { ThemedView } from '@/components/themed-view';
import { formatCurrency, formatDate } from '@/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile } from '@/tanstack/useUsers';
import { useGetClientInvoices } from '@/tanstack/useInvoices';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on invoices list screen:** `const { user } = useAuth();`
- Provides a fallback `user` object when the profile query has not yet resolved.

#### `TanStack Query`
- **Profile hook:** `const { data: profileData } = useGetProfile();`
- **Invoices hook:** `const { data, isLoading, error, refetch, isRefetching } = useGetClientInvoices(clientId || '');`

**`useGetClientInvoices` hook (from `tanstack/useInvoices.ts`):**
```tsx
export const useGetClientInvoices = (clientId: string) => {
  return useQuery({
    queryKey: ['invoices', 'client', clientId],
    queryFn: async () => {
      const response = await invoiceAPI.getClientInvoices(clientId);
      return response.data;
    },
    enabled: !!clientId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `clientId`
- **Derived client ID:** resolved from profile query with auth user fallback. Passed as the query argument to `useGetClientInvoices`.
```tsx
const clientId = useMemo(() => {
  const profile = profileData?.data?.user;
  return profile?._id || profile?.id || user?._id || user?.id || null;
}, [profileData, user]);
```

#### `invoices`
- **Derived invoices array:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const invoices = useMemo(() => {
  return data?.data?.invoices || data?.invoices || data?.data || data || [];
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load invoices';
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps an invoice status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'paid':           return 'success';
    case 'sent':           return 'info';
    case 'partially_paid': return 'warning';
    case 'overdue':        return 'error';
    case 'draft':
    case 'cancelled':
    default:               return 'default';
  }
};
```

### `getStatusIcon()`
**purpose:** Maps an invoice status string to the corresponding `MaterialIcons` icon name.

**function implementation:**
```tsx
const getStatusIcon = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'paid':           return 'check-circle';
    case 'sent':           return 'send';
    case 'partially_paid': return 'remove-circle';
    case 'overdue':        return 'error';
    case 'draft':          return 'draft';
    case 'cancelled':      return 'cancel';
    default:               return 'receipt';
  }
};
```

### `getStatusColor()`
**purpose:** Maps an invoice status string to the icon hex colour used inside the `Badge`.

**function implementation:**
```tsx
const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'paid':           return '#059669';
    case 'sent':           return '#2563eb';
    case 'partially_paid': return '#f59e0b';
    case 'overdue':        return '#dc2626';
    case 'draft':
    case 'cancelled':
    default:               return '#6b7280';
  }
};
```

### `handleInvoicePress()`
**purpose:** Navigates to the invoice detail screen for the selected invoice.

**function implementation:**
```tsx
const handleInvoicePress = (invoiceId: string) => {
  router.push(`/(authenticated)/invoices/${invoiceId}`);
};
```

### `InvoiceSkeleton`
**purpose:** A file-scoped component that renders a placeholder card matching the real card layout while data is loading.

**function implementation:**
```tsx
const InvoiceSkeleton = () => (
  <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
    <View className="gap-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <View className="h-6 bg-gray-200 rounded mb-2 w-3/4 dark:bg-gray-700" />
          <View className="h-4 bg-gray-200 rounded w-2/3 dark:bg-gray-700" />
        </View>
        <View className="w-6 h-6 bg-gray-200 rounded dark:bg-gray-700" />
      </View>
      <View className="flex-row items-center gap-2">
        <View className="h-6 bg-gray-200 rounded-full w-24 dark:bg-gray-700" />
      </View>
      <View className="flex-row items-center justify-between">
        <View className="h-4 bg-gray-200 rounded w-20 dark:bg-gray-700" />
        <View className="h-5 bg-gray-200 rounded w-24 dark:bg-gray-700" />
      </View>
      <View className="flex-row items-center gap-4">
        <View className="h-3 bg-gray-200 rounded w-32 dark:bg-gray-700" />
        <View className="h-3 bg-gray-200 rounded w-28 dark:bg-gray-700" />
      </View>
    </View>
  </View>
);
```

## API Integration

### `GET /api/invoices?clientId=:clientId`

#### Interface
```tsx
// clientId passed as a query argument to useGetClientInvoices(clientId)
// No request body.
```

#### Payload
```
No payload. clientId provided via query parameter; auth via Authorization header.
```

#### API
```typescript
export const invoiceAPI = {
  getClientInvoices: (clientId: string) =>
    api.get(`/api/invoices`, { params: { clientId } }),
};
```

#### TanStack Hook
```tsx
export const useGetClientInvoices = (clientId: string) => {
  return useQuery({
    queryKey: ['invoices', 'client', clientId],
    queryFn: async () => {
      const response = await invoiceAPI.getClientInvoices(clientId);
      return response.data;
    },
    enabled: !!clientId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.invoices`, `data.invoices`, `data.data`, or `data` contains the invoices array (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "invoices": [
      {
        "_id": "string",
        "invoiceNumber": "string",
        "status": "draft | sent | paid | partially_paid | overdue | cancelled",
        "totalAmount": 0,
        "paidAmount": 0,
        "dueDate": "string",
        "createdAt": "string",
        "project": {
          "title": "string"
        }
      }
    ]
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMessage` for display. The query only runs when `clientId` is non-empty (`enabled: !!clientId`).

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView` with `RefreshControl`.
- **Header block:** Poppins bold title "My Invoices" and an Inter subtitle.
- **Card list:** each invoice renders as a `Pressable` card with `rounded-2xl border border-gray-200 bg-white shadow-sm` styling.
- **Card contents:** invoice number, project name (optional), status `Badge` with icon, total amount (`formatCurrency` in KES), paid amount row (only shown when `paidAmount > 0`), due date, created date.
- **Skeleton loading:** 4 `InvoiceSkeleton` cards during the initial fetch.
- **Empty state:** centred `MaterialIcons` illustration + "No invoices found" message.
- **Error state:** full-width `Alert` component above the card list.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "My Invoices" title          │
│  "View and manage..." sub     │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  ┌─────────────────────────┐  │
│  │ Invoice #001      [›]   │  │
│  │ Project Name            │  │
│  │ [SENT badge]            │  │
│  │ Total Amount  KES x,xxx │  │
│  │ Paid  KES x,xxx         │  │
│  │ 📅 Due: Aug 1 2025      │  │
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
│  My Invoices                                  │
│  View and manage your invoices                │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ INV-2025-001                      [›] │    │
│  │ Website Redesign                      │    │
│  │ [SENT]                                │    │
│  │ Total Amount          KES 45,000      │    │
│  │ 📅 Due: Aug 1, 2025                  │    │
│  │ 🕐 Created Jun 15, 2025             │    │
│  └───────────────────────────────────────┘    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ INV-2025-002                      [›] │    │
│  │ [PARTIALLY PAID]                      │    │
│  │ Total Amount          KES 30,000      │    │
│  │ Paid                  KES 15,000      │    │
│  └───────────────────────────────────────┘    │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are card taps and pull-to-refresh only.

### `Invoice Card (Pressable)`
**Purpose**: Navigates to the invoice detail screen on press.
**Applicable**: Each card in the list; disabled during loading.

**Input implementation**:
```tsx
<Pressable
  key={invoiceId}
  onPress={() => handleInvoicePress(invoiceId)}
  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
  {/* card contents */}
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the invoices list from the API.
**Applicable**: Attached to the `ScrollView` via `RefreshControl`.

**Input implementation**:
```tsx
<ScrollView
  refreshControl={
    <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
  }>
```

## Error Handling
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component above the list.
- Skeleton cards (4 items) replace the list while `isLoading` is true and the array is empty.
- Empty state renders when loading completes and the array is still empty (no invoices).
- Network failures preserve the TanStack Query cache — stale data remains visible until a fresh response arrives.
- The query is blocked (`enabled: !!clientId`) until `clientId` resolves, preventing a premature fetch with an empty ID.

## Navigation Flow
- Route: `/(authenticated)/invoices` (index).
- Entry: sidebar "Invoices" link or header navigation.
- Pressing an invoice card ➞ `/(authenticated)/invoices/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add search functionality to filter invoices by number or project name.
- Add status filter chips (paid, sent, overdue, etc.).
- Add sort options (by date, amount, or status).
- Display a summary banner showing total outstanding balance across all invoices.
- Support pagination or infinite scroll for large invoice histories.
