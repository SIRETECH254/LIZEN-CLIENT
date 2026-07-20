# Message Detail Screen Documentation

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
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatDate } from '@/utils';
import { useGetMessage } from '@/tanstack/useContact';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Hook usage on message detail screen:** `const { data, isLoading, error } = useGetMessage(messageId);`

**`useGetMessage` hook (from `tanstack/useContact.ts`):**
```tsx
export const useGetMessage = (messageId: string) => {
  return useQuery({
    queryKey: ['messages', messageId],
    queryFn: async () => {
      const response = await contactAPI.getMessage(messageId);
      return response.data;
    },
    enabled: !!messageId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `messageId`
- **Route param:** extracted from Expo Router's dynamic segment.
```tsx
const { id: messageId } = useLocalSearchParams<{ id: string }>();
```

#### `message`
- **Derived message object:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const message = useMemo(() => {
  return data?.data?.message || data?.message || data?.data || data || null;
}, [data]);
```

#### `replies`
- **Derived replies array:** extracted from multiple possible API response field names.
```tsx
const replies = useMemo(() => {
  if (!message) return [];
  return (
    message.replies ||
    message.reply ||
    message.responses ||
    message.response ||
    message.adminReply ||
    []
  );
}, [message]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load message';
```

## Functions Involved

### `normalizeReply()`
**purpose:** Handles the case where a reply may be a plain string (legacy) or an object (current API shape), and normalises it to a consistent object.

**function implementation:**
```tsx
const normalizeReply = (reply: any) => {
  if (typeof reply === 'string') {
    return { content: reply, author: 'Support', createdAt: null };
  }
  return {
    content: reply?.content || reply?.message || reply?.text || reply,
    author:  reply?.author || reply?.sender?.firstName || 'Support',
    createdAt: reply?.createdAt || null,
  };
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

### `GET /api/contact/:id` (or `/api/messages/:id`)

#### Interface
```tsx
// messageId passed as a URL path segment.
// No request body.
```

#### Payload
```
No payload. messageId provided via URL path; auth via Authorization header.
```

#### API
```typescript
export const contactAPI = {
  getMessage: (messageId: string) => api.get(`/api/contact/${messageId}`),
};
```

#### TanStack Hook
```tsx
export const useGetMessage = (messageId: string) => {
  return useQuery({
    queryKey: ['messages', messageId],
    queryFn: async () => {
      const response = await contactAPI.getMessage(messageId);
      return response.data;
    },
    enabled: !!messageId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.message`, `data.message`, `data.data`, or `data` contains the message object. Replies may be in `replies`, `reply`, `responses`, `response`, or `adminReply` fields.

#### Response
```json
{
  "success": true,
  "data": {
    "message": {
      "_id": "string",
      "subject": "string",
      "message": "string",
      "status": "read | unread | archived",
      "createdAt": "string",
      "sender": {
        "firstName": "string",
        "lastName": "string",
        "email": "string"
      },
      "replies": [
        {
          "_id": "string",
          "content": "string",
          "author": "string",
          "createdAt": "string"
        }
      ]
    }
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMessage` for display.

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView`.
- **Header:** message subject (Poppins bold), date subtitle.
- **Sender Details card:** sender first+last name via `InfoRow`, sender email via `InfoRow`, message date via `InfoRow`.
- **Message Content card:** full message body in a `Text` block with `font-inter text-base`.
- **Replies section:** each reply rendered in its own card block with: author label (bold), reply date, reply content. Uses `normalizeReply` to handle string or object shapes.
- **Empty replies state:** "No replies yet" placeholder if `replies` array is empty.
- **Full-screen loading:** `Loading` component while `isLoading && !message`.
- **Error state:** inline `Alert` above sections.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  Message Subject              │
│  📅 Jun 15, 2025              │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  Sender Details Card          │
│    👤 Name   John Doe         │
│    ✉  Email  john@example.com │
│    📅 Date   Jun 15, 2025     │
├───────────────────────────────┤
│  Message Content Card         │
│    Full message body text     │
├───────────────────────────────┤
│  Replies (N)                  │
│  ┌──────────────────────────┐ │
│  │ Support  •  Jun 16, 2025 │ │
│  │ Thank you for your...    │ │
│  └──────────────────────────┘ │
│  (repeated per reply)         │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  Project Enquiry                              │
│  📅 Jun 15, 2025                             │
│                                               │
│  Sender Details                               │
│  👤 Name       John Doe                       │
│  ✉  Email      john@example.com               │
│  📅 Sent       Jun 15, 2025                  │
│                                               │
│  Message                                      │
│  Hello, I would like to enquire about the     │
│  status of my project. It has been two        │
│  weeks since the last update...               │
│                                               │
│  Replies (1)                                  │
│  ┌──────────────────────────────────────────┐ │
│  │ Support               Jun 16, 2025       │ │
│  │ Thank you for reaching out. Your project │ │
│  │ is currently in the review phase...      │ │
│  └──────────────────────────────────────────┘ │
│                                               │
│  No replies yet. (if empty)                   │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. There is no back button embedded in the screen; navigation uses the header's built-in back control.

## Error Handling
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component.
- `Loading` component blocks the screen on initial load when no cached message is available.
- `normalizeReply` handles both legacy string replies and current object-shaped replies without throwing.
- Empty `replies` array renders a graceful "No replies yet" message instead of leaving a blank section.
- Missing sender fields fall back to `'—'` via `InfoRow`.

## Navigation Flow
- Route: `/(authenticated)/contact/messages/[id]`.
- Entry: message card press on `/(authenticated)/contact/messages` list.
- Back navigation: header back button ➞ `/(authenticated)/contact/messages` list.
- No embedded back button on screen; relies on the `AuthenticatedLayout` header.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add a reply compose field so clients can respond to support messages directly.
- Mark message as read via API call on screen mount (currently status is display-only).
- Add attachment support — display files sent with the original message or in replies.
- Add real-time reply updates via Socket.IO so new admin replies appear without a refresh.
- Add a "Archive" action button to update message status.
