# Quotations List Screen Documentation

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
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatCurrency, formatDate } from '@/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile } from '@/tanstack/useUsers';
import { useGetClientQuotations } from '@/tanstack/useQuotations';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on quotations list screen:** `const { user } = useAuth();`
- Provides a fallback `user` object when the profile query has not yet resolved.

#### `TanStack Query`
- **Profile hook:** `const { data: profileData } = useGetProfile();`
- **Quotations hook:** `const { data, isLoading, error, refetch, isRefetching } = useGetClientQuotations(clientId || '');`

**`useGetClientQuotations` hook (from `tanstack/useQuotations.ts`):**
```tsx
export const useGetClientQuotations = (clientId: string) => {
  return useQuery({
    queryKey: ['quotations', 'client', clientId],
    queryFn: async () => {
      const response = await quotationAPI.getClientQuotations(clientId);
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
- **Derived client ID:** resolved from the profile query with an auth user fallback. Passed as the query argument to `useGetClientQuotations`.
```tsx
const clientId = useMemo(() => {
  const profile = profileData?.data?.user;
  return profile?._id || profile?.id || user?._id || user?.id || null;
}, [profileData, user]);
```

#### `quotations`
- **Derived quotations array:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const quotations = useMemo(() => {
  return data?.data?.quotations || data?.quotations || data?.data || data || [];
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load quotations';
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps a quotation status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'accepted':  return 'success';
    case 'sent':      return 'info';
    case 'pending':   return 'warning';
    case 'rejected':  return 'error';
    case 'converted':
    case 'draft':
    default:          return 'default';
  }
};
```

### `getStatusIcon()`
**purpose:** Maps a quotation status string to the corresponding `MaterialIcons` icon name.

**function implementation:**
```tsx
const getStatusIcon = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'accepted':  return 'check-circle';
    case 'sent':      return 'send';
    case 'pending':   return 'hourglass-empty';
    case 'rejected':  return 'cancel';
    case 'converted': return 'transform';
    case 'draft':     return 'draft';
    default:          return 'description';
  }
};
```

### `getStatusColor()`
**purpose:** Maps a quotation status string to the icon hex colour used inside the `Badge`.

**function implementation:**
```tsx
const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'accepted':  return '#059669';
    case 'sent':      return '#2563eb';
    case 'pending':   return '#f59e0b';
    case 'rejected':  return '#dc2626';
    case 'converted':
    case 'draft':
    default:          return '#6b7280';
  }
};
```

### `handleQuotationPress()`
**purpose:** Navigates to the quotation detail screen for the selected quotation.

**function implementation:**
```tsx
const handleQuotationPress = (quotationId: string) => {
  router.push(`/(authenticated)/quotations/${quotationId}`);
};
```

### `QuotationSkeleton`
**purpose:** A file-scoped component that renders a placeholder card matching the real card layout while data is loading.

**function implementation:**
```tsx
const QuotationSkeleton = () => (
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

### `GET /api/quotations?clientId=:clientId`

#### Interface
```tsx
// clientId passed as a query argument to useGetClientQuotations(clientId)
// No request body.
```

#### Payload
```
No payload. clientId provided via query parameter; auth via Authorization header.
```

#### API
```typescript
export const quotationAPI = {
  getClientQuotations: (clientId: string) =>
    api.get(`/api/quotations`, { params: { clientId } }),
}
```

#### TanStack Hook
```tsx
export const useGetClientQuotations = (clientId: string) => {
  return useQuery({
    queryKey: ['quotations', 'client', clientId],
    queryFn: async () => {
      const response = await quotationAPI.getClientQuotations(clientId);
      return response.data;
    },
    enabled: !!clientId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.quotations`, `data.quotations`, `data.data`, or `data` contains the quotations array (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "quotations": [
      {
        "_id": "string",
        "quotationNumber": "string",
        "status": "draft | pending | sent | accepted | rejected | converted",
        "total": 0,
        "validUntil": "string",
        "createdAt": "string",
        "project": {
          "title": "string",
          "name": "string"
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
- **Header block:** Poppins bold title "My Quotations" and an Inter subtitle.
- **Card list:** each quotation renders as a `Pressable` card with `rounded-2xl border border-gray-200 bg-white shadow-sm` styling.
- **Card contents:** quotation number, project name (optional), status `Badge` with icon, total amount (`formatCurrency` in KES), valid-until and created dates.
- **Skeleton loading:** 4 `QuotationSkeleton` cards during the initial fetch.
- **Empty state:** centred `MaterialIcons` illustration + "No quotations found" message.
- **Error state:** full-width `Alert` component above the card list.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "My Quotations" title        │
│  "View and manage..." sub     │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  ┌─────────────────────────┐  │
│  │ Quotation #001    [›]   │  │
│  │ Project Name            │  │
│  │ [PENDING badge]         │  │
│  │ Total Amount  KES x,xxx │  │
│  │ 📅 Valid until ...      │  │
│  │ 🕐 Created ...          │  │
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
│  My Quotations                                │
│  View and manage your quotations              │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ QUO-2025-001                      [›] │    │
│  │ Project Alpha                         │    │
│  │ [PENDING]                             │    │
│  │ Total Amount          KES 45,000      │    │
│  │ 📅 Valid until: Aug 1 2025           │    │
│  │ 🕐 Created Jun 15 2025              │    │
│  └───────────────────────────────────────┘    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ QUO-2025-002                      [›] │    │
│  │ [ACCEPTED]                            │    │
│  │ Total Amount          KES 12,500      │    │
│  └───────────────────────────────────────┘    │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are card taps and pull-to-refresh only.

### `Quotation Card (Pressable)`
**Purpose**: Navigates to the quotation detail screen on press.
**Applicable**: Each card in the list; disabled during loading.

**Input implementation**:
```tsx
<Pressable
  key={quotationId}
  onPress={() => handleQuotationPress(quotationId)}
  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
  {/* card contents */}
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the quotations list from the API.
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
- Empty state renders when loading completes and the array is still empty (no quotations).
- Network failures preserve the TanStack Query cache — stale data remains visible until a fresh response arrives.
- The query is blocked (`enabled: !!clientId`) until `clientId` resolves, preventing a premature fetch with an empty ID.

## Navigation Flow
- Route: `/(authenticated)/quotations` (index).
- Entry: sidebar "Quotations" link or header navigation.
- Pressing a quotation card ➞ `/(authenticated)/quotations/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add search functionality to filter quotations by number or project name.
- Add status filter chips (pending, sent, accepted, rejected).
- Add sort options (by date, amount, or status).
- Display a badge count on the sidebar icon for pending/sent quotations.
- Support pagination or infinite scroll for large quotation histories.
