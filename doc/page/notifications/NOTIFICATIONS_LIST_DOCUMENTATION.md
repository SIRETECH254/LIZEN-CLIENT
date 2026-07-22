# Notifications List Screen Documentation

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
import { formatDate } from '@/utils';
import { useGetMyNotifications } from '@/tanstack/useNotifications';
```

> **Note:** The current screen (`app/(authenticated)/notifications/index.tsx`) is a placeholder that shows "Coming soon." This documentation describes the planned full implementation.

## Context and State Management

### Context

#### `TanStack Query`
- **Planned hook:** `const { data, isLoading, error, refetch, isRefetching } = useGetMyNotifications();`

**`useGetMyNotifications` hook (planned in `tanstack/useNotifications.ts`):**
```tsx
export const useGetMyNotifications = () => {
  return useQuery({
    queryKey: ['notifications', 'my'],
    queryFn: async () => {
      const response = await notificationAPI.getMyNotifications();
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `notifications`
- **Derived notifications array:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const notifications = useMemo(() => {
  return data?.data?.notifications || data?.notifications || data?.data || data || [];
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load notifications';
```

## Functions Involved

### `getTypeVariant()`
**purpose:** Maps a notification type string to the corresponding `Badge` variant.

**function implementation (planned):**
```tsx
const getTypeVariant = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'payment':   return 'success';
    case 'invoice':   return 'info';
    case 'project':   return 'warning';
    case 'message':   return 'default';
    default:          return 'default';
  }
};
```

### `getTypeIcon()`
**purpose:** Maps a notification type string to the corresponding `MaterialIcons` icon name.

**function implementation (planned):**
```tsx
const getTypeIcon = (type: string) => {
  switch (type?.toLowerCase()) {
    case 'payment':   return 'payment';
    case 'invoice':   return 'receipt';
    case 'project':   return 'work';
    case 'message':   return 'email';
    default:          return 'notifications';
  }
};
```

### `handleNotificationPress()`
**purpose:** Navigates to the notification detail screen for the selected notification.

**function implementation (planned):**
```tsx
const handleNotificationPress = (notificationId: string) => {
  router.push(`/(authenticated)/notifications/${notificationId}`);
};
```

### `NotificationSkeleton`
**purpose:** A file-scoped component that renders a placeholder card matching the real card layout while data is loading.

**function implementation (planned):**
```tsx
const NotificationSkeleton = () => (
  <View className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <View className="h-5 bg-gray-200 rounded w-1/2 dark:bg-gray-700" />
        <View className="h-5 bg-gray-200 rounded-full w-20 dark:bg-gray-700" />
      </View>
      <View className="h-4 bg-gray-200 rounded w-full dark:bg-gray-700" />
      <View className="h-3 bg-gray-200 rounded w-1/3 dark:bg-gray-700" />
    </View>
  </View>
);
```

## API Integration

### `GET /api/notifications`

#### Interface
```tsx
// No request parameters. Authenticated user derived from Bearer token.
```

#### Payload
```
No payload. Auth via Authorization header; returns notifications for the authenticated user.
```

#### API
```typescript
export const notificationAPI = {
  getMyNotifications: () => api.get('/api/notifications'),
};
```

#### TanStack Hook
```tsx
export const useGetMyNotifications = () => {
  return useQuery({
    queryKey: ['notifications', 'my'],
    queryFn: async () => {
      const response = await notificationAPI.getMyNotifications();
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.notifications`, `data.notifications`, `data.data`, or `data` contains the notifications array.

#### Response
```json
{
  "success": true,
  "data": {
    "notifications": [
      {
        "_id": "string",
        "title": "string",
        "message": "string",
        "type": "payment | invoice | project | message",
        "isRead": false,
        "resourceId": "string",
        "resourceType": "string",
        "createdAt": "string"
      }
    ]
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMessage` for display.

## UI Structure

> **Current state:** The screen displays a "Coming soon" placeholder message.

**Planned UI:**
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView` with `RefreshControl`.
- **Header block:** Poppins bold title "Notifications" and an Inter subtitle.
- **Card list:** each notification renders as a `Pressable` card with unread indicator (bold title or accent border), type `Badge` with icon, notification title, message preview, and created date.
- **Unread indicator:** unread notifications show a filled circle dot on the left edge.
- **Skeleton loading:** 4 `NotificationSkeleton` cards during the initial fetch.
- **Empty state:** centred `MaterialIcons` illustration + "No notifications" message.
- **Error state:** full-width `Alert` component above the card list.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "Notifications" title        │
│  "Stay up to date..." sub     │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  ┌─────────────────────────┐  │
│  │ • Notification Title    │  │
│  │   [PAYMENT badge]  [›]  │  │
│  │   Message preview...    │  │
│  │   📅 Jun 15, 2025       │  │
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
│  Notifications                                │
│  Stay up to date with your activity           │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ • Payment Received             [PAYMENT]│   │
│  │   Your payment of KES 20,000 has...   │    │
│  │   📅 Jun 15, 2025                    [›]│   │
│  └───────────────────────────────────────┘    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │   New Invoice                [INVOICE]│    │
│  │   Invoice INV-2025-003 has been...    │    │
│  │   📅 Jun 10, 2025                   [›]│   │
│  └───────────────────────────────────────┘    │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are card taps and pull-to-refresh only.

### `Notification Card (Pressable)`
**Purpose**: Navigates to the notification detail screen on press and marks the notification as read.
**Applicable**: Each card in the list.

**Input implementation (planned)**:
```tsx
<Pressable
  key={notification._id}
  onPress={() => handleNotificationPress(notification._id)}
  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
  {/* card contents */}
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the notifications list from the API.
**Applicable**: Attached to the `ScrollView` via `RefreshControl`.

**Input implementation (planned)**:
```tsx
<ScrollView
  refreshControl={
    <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
  }>
```

## Error Handling
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component above the list.
- Skeleton cards (4 items) replace the list while `isLoading` is true.
- Empty state renders when loading completes and the array is empty.
- Network failures preserve TanStack Query cache — stale notifications remain visible.

## Navigation Flow
- Route: `/(authenticated)/notifications` (index).
- Entry: sidebar "Notifications" link or header bell icon.
- Pressing a notification card ➞ `/(authenticated)/notifications/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Mark individual notifications as read on press (optimistic update).
- Add "Mark all as read" button in the header.
- Add filter tabs: All / Unread.
- Display a badge count on the sidebar icon for unread notifications.
- Support real-time notification delivery via Socket.IO or push notifications.
- Add deep-linking: tapping a notification navigates directly to the relevant resource (invoice, payment, project).
