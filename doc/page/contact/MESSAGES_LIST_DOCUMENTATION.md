# Messages List Screen Documentation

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
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatDate } from '@/utils';
import { useGetMyMessages } from '@/tanstack/useContact';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Hook usage on messages list screen:** `const { data, isLoading, error } = useGetMyMessages();`

**`useGetMyMessages` hook (from `tanstack/useContact.ts`):**
```tsx
export const useGetMyMessages = () => {
  return useQuery({
    queryKey: ['messages', 'my'],
    queryFn: async () => {
      const response = await contactAPI.getMyMessages();
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `messages`
- **Derived messages array:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const messages = useMemo(() => {
  return data?.data?.messages || data?.messages || data?.data || data || [];
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load messages';
```

## Functions Involved

### `getMessageStatus()`
**purpose:** Determines the read/unread/archived status of a message from multiple possible API response shapes.

**process:**
1. Checks `message.status` field directly ('read', 'unread', 'archived').
2. Falls back to `message.isRead` boolean or the presence of `message.readAt` timestamp.
3. Defaults to `'unread'` if none of the above signals are present.

**function implementation:**
```tsx
const getMessageStatus = (message: any): 'read' | 'unread' | 'archived' => {
  if (message.status === 'archived') return 'archived';
  if (message.status === 'read' || message.isRead === true || message.readAt) return 'read';
  if (message.status === 'unread' || message.isRead === false) return 'unread';
  return 'unread';
};
```

### `getStatusVariant()`
**purpose:** Maps a message status to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status) {
    case 'read':     return 'success';
    case 'unread':   return 'warning';
    case 'archived': return 'default';
    default:         return 'default';
  }
};
```

### `getStatusIcon()`
**purpose:** Maps a message status to the corresponding `MaterialIcons` icon name.

**function implementation:**
```tsx
const getStatusIcon = (status: string) => {
  switch (status) {
    case 'read':     return 'mark-email-read';
    case 'unread':   return 'mark-email-unread';
    case 'archived': return 'archive';
    default:         return 'email';
  }
};
```

### `handleMessagePress()`
**purpose:** Navigates to the message detail screen for the selected message.

**function implementation:**
```tsx
const handleMessagePress = (messageId: string) => {
  router.push(`/(authenticated)/contact/messages/${messageId}`);
};
```

### `truncatePreview()`
**purpose:** Truncates the message body to 120 characters for the list preview.

**function implementation:**
```tsx
const truncatePreview = (text: string, maxLength = 120): string => {
  if (!text) return '';
  return text.length > maxLength ? `${text.substring(0, maxLength)}...` : text;
};
```

## API Integration

### `GET /api/contact/messages` (or `/api/messages`)

#### Interface
```tsx
// No request parameters. Authenticated user derived from Bearer token.
```

#### Payload
```
No payload. Auth via Authorization header; returns messages belonging to the authenticated user.
```

#### API
```typescript
export const contactAPI = {
  getMyMessages: () => api.get('/api/contact/messages'),
};
```

#### TanStack Hook
```tsx
export const useGetMyMessages = () => {
  return useQuery({
    queryKey: ['messages', 'my'],
    queryFn: async () => {
      const response = await contactAPI.getMyMessages();
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.messages`, `data.messages`, `data.data`, or `data` contains the messages array (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "_id": "string",
        "subject": "string",
        "message": "string",
        "status": "read | unread | archived",
        "isRead": true,
        "readAt": "string",
        "createdAt": "string",
        "sender": {
          "firstName": "string",
          "lastName": "string",
          "email": "string"
        }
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
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView`.
- **Header block:** Poppins bold title "Messages" and an Inter subtitle.
- **Loading:** full-screen `Loading` component while `isLoading` is true (no skeleton cards).
- **Card list:** each message renders as a `Pressable` card with `rounded-2xl border border-gray-200 bg-white shadow-sm` styling.
- **Card contents:** subject, sender name + email, 120-character preview of the message body, status `Badge` with icon, created date (`formatDate`).
- **Unread indicator:** unread cards use a slightly bolder subject line or a left border accent to distinguish them visually.
- **Empty state:** centred `MaterialIcons` illustration + "No messages found" message.
- **Error state:** full-width `Alert` component above the card list.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "Messages" title             │
│  "Your support messages" sub  │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  ┌─────────────────────────┐  │
│  │ Subject line       [›]  │  │
│  │ Sender: John Doe        │  │
│  │ john@example.com        │  │
│  │ Message preview text... │  │
│  │ [UNREAD badge]  📅 date │  │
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
│  Messages                                     │
│  View your support messages                   │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ Project Enquiry                   [›] │    │
│  │ John Doe  •  john@example.com         │    │
│  │ Hello, I would like to enquire...     │    │
│  │ [UNREAD]              📅 Jun 15, 2025 │    │
│  └───────────────────────────────────────┘    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ Invoice Clarification             [›] │    │
│  │ Support Team  •  support@sire.co.ke   │    │
│  │ Thank you for reaching out, we...     │    │
│  │ [READ]                📅 Jun 10, 2025 │    │
│  └───────────────────────────────────────┘    │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are card taps only.

### `Message Card (Pressable)`
**Purpose**: Navigates to the message detail screen on press.
**Applicable**: Each card in the list.

**Input implementation**:
```tsx
<Pressable
  key={message._id}
  onPress={() => handleMessagePress(message._id)}
  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
  {/* card contents */}
</Pressable>
```

## Error Handling
- Full-screen `Loading` component replaces the list while `isLoading` is true.
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component.
- `getMessageStatus` uses multiple shape checks to handle API response inconsistencies gracefully.
- Empty state renders when loading completes and the messages array is empty.

## Navigation Flow
- Route: `/(authenticated)/contact/messages` (index).
- Entry: sidebar "Messages" link or "Contact" navigation group.
- Pressing a message card ➞ `/(authenticated)/contact/messages/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add pull-to-refresh with `RefreshControl`.
- Add a "Compose New Message" button to initiate a support ticket from the list screen.
- Add filter tabs: All / Unread / Read / Archived.
- Mark messages as read automatically when opened (optimistic update).
- Add unread count badge on the sidebar icon.
