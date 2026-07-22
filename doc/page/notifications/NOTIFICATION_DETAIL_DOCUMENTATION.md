# Notification Detail Screen Documentation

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
import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatDate } from '@/utils';
import { useGetNotification, useMarkNotificationRead } from '@/tanstack/useNotifications';
```

> **Note:** The current screen (`app/(authenticated)/notifications/[id].tsx`) is a placeholder that shows the notification ID from params. This documentation describes the planned full implementation.

## Context and State Management

### Context

#### `TanStack Query`
- **Planned notification hook:** `const { data, isLoading, error } = useGetNotification(notificationId);`
- **Planned mark-read mutation:** `const markRead = useMarkNotificationRead();`

**`useGetNotification` hook (planned in `tanstack/useNotifications.ts`):**
```tsx
export const useGetNotification = (notificationId: string) => {
  return useQuery({
    queryKey: ['notifications', notificationId],
    queryFn: async () => {
      const response = await notificationAPI.getNotification(notificationId);
      return response.data;
    },
    enabled: !!notificationId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

**`useMarkNotificationRead` hook (planned in `tanstack/useNotifications.ts`):**
```tsx
export const useMarkNotificationRead = () => {
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await notificationAPI.markAsRead(notificationId);
      return response.data;
    },
    onSuccess: (_, notificationId) => {
      queryClient.invalidateQueries({ queryKey: ['notifications', notificationId] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'my'] });
    },
  });
};
```

### Form State

#### `notificationId`
- **Route param:** extracted from Expo Router's dynamic segment.
```tsx
const { id: notificationId } = useLocalSearchParams<{ id: string }>();
```

#### `notification`
- **Derived notification object:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const notification = useMemo(() => {
  return data?.data?.notification || data?.notification || data?.data || data || null;
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load notification';
```

## Functions Involved

### `markAsReadOnMount` (useEffect)
**purpose:** Marks the notification as read automatically when the screen mounts, if it is currently unread.

**process:**
1. Runs when `notification` data first becomes available.
2. Checks `notification.isRead === false`.
3. Calls `markRead.mutate(notificationId)`.

**function implementation (planned):**
```tsx
useEffect(() => {
  if (notification && !notification.isRead) {
    markRead.mutate(notificationId);
  }
}, [notification, notificationId]);
```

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

### `handleViewResource()`
**purpose:** Navigates to the linked resource (invoice, payment, project, or message) using `resourceType` and `resourceId` from the notification.

**function implementation (planned):**
```tsx
const handleViewResource = () => {
  if (!notification?.resourceId || !notification?.resourceType) return;
  const routes: Record<string, string> = {
    invoice:  `/(authenticated)/invoices/${notification.resourceId}`,
    payment:  `/(authenticated)/payments/${notification.resourceId}`,
    project:  `/(authenticated)/projects/${notification.resourceId}`,
    message:  `/(authenticated)/contact/messages/${notification.resourceId}`,
  };
  const route = routes[notification.resourceType?.toLowerCase()];
  if (route) router.push(route as any);
};
```

### `InfoRow`
**purpose:** A file-scoped presentational component that renders a labelled row with an icon, label, and value.

**function implementation:**
```tsx
function InfoRow({ label, value, icon, iconColor }: InfoRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-1">
      <View className="flex-row items-center gap-2">
        <MaterialIcons name={icon} size={16} color={iconColor} />
        <Text className="font-inter text-sm text-gray-500 dark:text-gray-400">{label}</Text>
      </View>
      <Text className="text-right font-inter text-sm text-gray-900 dark:text-gray-100">
        {value ?? '—'}
      </Text>
    </View>
  );
}
```

## API Integration

### `GET /api/notifications/:id`

#### Interface
```tsx
// notificationId passed as a URL path segment.
// No request body.
```

#### Payload
```
No payload. notificationId provided via URL path; auth via Authorization header.
```

#### API
```typescript
export const notificationAPI = {
  getNotification: (notificationId: string) =>
    api.get(`/api/notifications/${notificationId}`),
  markAsRead: (notificationId: string) =>
    api.patch(`/api/notifications/${notificationId}/read`),
};
```

#### TanStack Hook
```tsx
export const useGetNotification = (notificationId: string) => {
  return useQuery({
    queryKey: ['notifications', notificationId],
    queryFn: async () => {
      const response = await notificationAPI.getNotification(notificationId);
      return response.data;
    },
    enabled: !!notificationId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useMarkNotificationRead = () => {
  return useMutation({
    mutationFn: async (notificationId: string) => {
      const response = await notificationAPI.markAsRead(notificationId);
      return response.data;
    },
    onSuccess: (_, notificationId) => {
      queryClient.invalidateQueries({ queryKey: ['notifications', notificationId] });
      queryClient.invalidateQueries({ queryKey: ['notifications', 'my'] });
    },
  });
};
```

#### Contract
`data.data.notification`, `data.notification`, `data.data`, or `data` contains the notification object.

#### Response
```json
{
  "success": true,
  "data": {
    "notification": {
      "_id": "string",
      "title": "string",
      "message": "string",
      "type": "payment | invoice | project | message",
      "isRead": false,
      "resourceId": "string",
      "resourceType": "invoice | payment | project | message",
      "createdAt": "string"
    }
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMessage` for display.

### `PATCH /api/notifications/:id/read`
Marks the notification as read. Invalidates both the single notification and the list query.

## UI Structure

> **Current state:** The screen displays a placeholder with the notification ID from route params.

**Planned UI:**
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView`.
- **Header:** notification title (Poppins bold), type `Badge` with icon, created date.
- **Notification Details card:** type (InfoRow), date (InfoRow), read status (InfoRow).
- **Message card:** full notification message body in a `Text` block.
- **Linked Resource card:** shown when `resourceId` and `resourceType` are present; displays the resource type label and a "View [Resource]" `Pressable` button.
- **Full-screen loading:** `Loading` component while `isLoading && !notification`.
- **Error state:** inline `Alert` above sections.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  Notification Title           │
│  [TYPE badge]  📅 Date        │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  Notification Details Card    │
│    Type   PAYMENT             │
│    Date   Jun 15, 2025        │
│    Read   Yes / No            │
├───────────────────────────────┤
│  Message Card                 │
│    Full notification body     │
├───────────────────────────────┤
│  Linked Resource Card         │
│    Invoice INV-2025-001       │
│    [ View Invoice ]           │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  Payment Received                             │
│  [PAYMENT]                    Jun 15, 2025    │
│                                               │
│  Notification Details                         │
│  💡 Type        Payment                       │
│  📅 Date        Jun 15, 2025                 │
│  ✔  Read         Yes                         │
│                                               │
│  Message                                      │
│  Your payment of KES 20,000 for invoice       │
│  INV-2025-001 has been received and           │
│  processed successfully.                      │
│                                               │
│  Linked Resource                              │
│  📄 Invoice  INV-2025-001                     │
│  [ View Invoice ]                             │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no editable form inputs. The only interactive elements are the resource navigation button and the header back control.

### `View Resource Button`
**Purpose**: Navigates to the linked resource (invoice, payment, project, or message).
**Applicable**: Shown only when `notification.resourceId` and `notification.resourceType` are present.

**Input implementation (planned)**:
```tsx
<Pressable
  onPress={handleViewResource}
  className="rounded-xl bg-brand-primary px-4 py-2">
  <Text className="font-inter text-sm font-semibold text-white">
    View {notification.resourceType}
  </Text>
</Pressable>
```

## Error Handling
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component.
- `Loading` component blocks the screen on initial load when no cached notification is available.
- `markAsReadOnMount` only fires when `notification.isRead === false` to avoid redundant PATCH calls.
- `handleViewResource` guards against missing `resourceId`/`resourceType` before navigating.
- Missing fields in the notification object fall back to `'—'` via `InfoRow`.

## Navigation Flow
- Route: `/(authenticated)/notifications/[id]`.
- Entry: notification card press on `/(authenticated)/notifications` list.
- "View [Resource]" button ➞ the relevant resource detail screen.
- Header back button ➞ `/(authenticated)/notifications` list.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add swipe gesture to dismiss/archive notification without opening it.
- Support action buttons embedded in the notification (e.g. "Pay Now" for invoice notifications).
- Add notification grouping by type or date on the detail screen.
- Show a related notifications sidebar panel on larger screens (tablet layout).
- Track notification open analytics to inform which notification types are most engaged.
