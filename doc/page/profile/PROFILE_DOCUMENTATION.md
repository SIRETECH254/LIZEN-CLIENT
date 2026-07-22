# Profile Screen Documentation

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
import { Image, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { getInitials, formatDate as formatDateUtil, getRoleNames } from '@/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeToggle } from '@/hooks/use-theme-toggle';
import { useGetProfile } from '@/tanstack/useUsers';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on profile screen:** `const { user } = useAuth();`
- Provides the persisted Redux user object as a fallback while the network request resolves.

#### `TanStack Query`
- **Hook usage:** `const { data, isLoading, error, refetch, isRefetching } = useGetProfile();`

**`useGetProfile` hook (from `tanstack/useUsers.ts`):**
```tsx
export const useGetProfile = () => {
  return useQuery({
    queryKey: ['user', 'profile'],
    queryFn: async () => {
      const response = await userAPI.getProfile();
      return response.data;
    },
    staleTime: 1000 * 60 * 5,  // 5 minutes
    gcTime: 1000 * 60 * 10,    // 10 minutes
  });
};
```

#### `Theme`
- **Hook usage:** `const { colorScheme } = useThemeToggle();`
- Drives `MaterialIcons` colour to match the active dark / light theme.

### Form State

#### `profile`
- **Derived profile:** resolved from TanStack Query data with an `useAuth` user fallback.
```tsx
const profile = useMemo(() => {
  return data?.data?.user ?? user ?? null;
}, [data?.data?.user, user]);
```

#### `initials`
- **Avatar initials:** memoised from `firstName`, `lastName`, and email fallback.
```tsx
const initials = useMemo(() =>
  getInitials(profile ? { firstName: profile?.firstName, lastName: profile?.lastName, email: profile?.email } : null),
[profile]);
```

#### `roleNames`
- **Role display string:** extracted from the user's `roles` array (or legacy `role` field).
```tsx
const roleNames = useMemo(() => getRoleNames(profile), [profile]);
const rolesDisplay = roleNames.length > 0 ? roleNames.join(', ') : (profile?.role ?? '—');
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  null;
```

## Functions Involved

### `handleEdit()`
**purpose:** Navigates the user to the edit profile screen.

**function implementation:**
```tsx
const handleEdit = () => {
  router.push('/(authenticated)/profile/edit');
};
```

### `formatDate()`
**purpose:** A local wrapper around the shared `formatDateUtil` utility to format ISO date strings for display.

**function implementation:**
```tsx
const formatDate = (value?: string) => formatDateUtil(value);
```

### `ProfileRow()`
**purpose:** A file-scoped presentational component that renders a labelled row with an icon and either a plain value or a badge.

**process:**
1. Renders a `MaterialIcons` icon and a label on the left.
2. If `badgeContent` is provided, renders it on the right; otherwise renders the `value` string.

**function implementation:**
```tsx
function ProfileRow({ label, value, icon, iconColor, badgeContent, valueClassName }: ProfileRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <View className="flex-row items-center gap-2">
        <MaterialIcons name={icon} size={18} color={iconColor} />
        <Text className="font-inter text-sm text-gray-500 dark:text-gray-400">{label}</Text>
      </View>
      {badgeContent ? (
        badgeContent
      ) : (
        <Text className={`text-right font-inter text-base text-gray-900 dark:text-gray-100 ${valueClassName ?? ''}`}>
          {value ?? '—'}
        </Text>
      )}
    </View>
  );
}
```

## API Integration

### `GET /api/users/profile`

#### Interface
```tsx
// No request body — authenticated user derived from Bearer token.
```

#### Payload
```
No payload. Auth is provided via the Authorization header.
```

#### API
```typescript
export const userAPI = {
  getProfile: () => api.get('/api/users/profile'),
}
```

#### TanStack Hook
```tsx
export const useGetProfile = () => {
  return useQuery({
    queryKey: ['user', 'profile'],
    queryFn: async () => {
      const response = await userAPI.getProfile();
      return response.data;
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.user` contains the full user object.

#### Response
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "string",
      "firstName": "string",
      "lastName": "string",
      "email": "string",
      "phone": "string",
      "avatar": "string",
      "isActive": true,
      "emailVerified": true,
      "roles": [
        {
          "_id": "string",
          "name": "string",
          "displayName": "string"
        }
      ],
      "createdAt": "string",
      "updatedAt": "string"
    }
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor in `api/config.ts` attaches the `Authorization: Bearer <accessToken>` header automatically.

#### Error Handling
API errors are caught by TanStack Query and exposed via the `error` field; extracted into `errorMessage` for display.

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView` with `RefreshControl` for pull-to-refresh.
- **Typography:** `Text` and `ThemedText` with Poppins (headings) and Inter (body) font classes.
- **Layout helpers:** Stacked `View` containers with `gap-*` utilities; card containers use `rounded-2xl border border-gray-200 bg-white shadow-sm`.
- **Branding:** `bg-brand-tint` for the initials fallback avatar; `brand-primary` for the edit button and avatar text.
- **Feedback:** `Loading` component for full-screen loading; inline `Alert` component for API errors; `Badge` component for role, status, and verification state.
- **Dark mode:** all colours driven by Tailwind dark-mode variants and `colorScheme` from `useThemeToggle`.

## Planned Layout
```
┌───────────────────────────────┐
│         Avatar / Initials     │
│         Full Name             │
│     [Role Badge] [Status]     │
│      [ Edit Profile Btn ]     │
├───────────────────────────────┤
│     Inline error (if any)     │
├───────────────────────────────┤
│    Contact Information Card   │
│     Email row                 │
│     Phone row                 │
├───────────────────────────────┤
│    Account Details Card       │
│     Role row                  │
│     Status row                │
│     Email Verified row        │
│     Created row               │
│     Updated row               │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│              [ Avatar / JD ]                  │
│              Jane Doe                         │
│           [Client]  [Active]                  │
│          [ Edit Profile ]                     │
│                                               │
│  Contact Information                          │
│  ✉  Email    client@example.com               │
│  📞 Phone    +254712345678                    │
│                                               │
│  Account Details                              │
│  ⭐ Role          [Client]                    │
│  🛡  Status        [Active]                   │
│  ✔  Email Verified [Verified]                 │
│  📅 Created        Jan 1, 2025               │
│  🔄 Updated        Jun 15, 2025              │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — all profile data is displayed, not edited here. Interactive elements are navigation controls only.

### `Edit Profile Button`
**Purpose**: Opens the edit profile screen where the user can modify their information.
**Applicable**: Always enabled.

**Input implementation**:
```tsx
<Pressable
  onPress={handleEdit}
  className="rounded-xl bg-brand-primary px-6 py-3"
  accessibilityRole="button"
  accessibilityLabel="Edit profile">
  <Text className="font-inter text-base font-semibold text-white">
    Edit Profile
  </Text>
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the profile data from the API.
**Applicable**: Attached to the `ScrollView` via `RefreshControl`.

**Input implementation**:
```tsx
<ScrollView
  refreshControl={
    <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
  }>
```

## Error Handling
- TanStack Query's `error` field is extracted into a human-readable `errorMessage` string.
- `Alert` component renders the error inline below the avatar section without leaving the screen.
- `Loading` component blocks the screen on initial load when no cached profile is available.
- Network failures do not clear stored profile data — stale TanStack Query cache keeps previous values visible.

## Navigation Flow
- Route: `/(authenticated)/profile` (index).
- Entry: sidebar "Profile" link or header dropdown "View Profile".
- Pressing "Edit Profile" ➞ `/(authenticated)/profile/edit`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add a "Change Password" button directly on the overview to surface the shortcut more prominently.
- Display audit history (last login, last password change) once exposed by the API.
- Add a dedicated "Danger Zone" section for account deletion requests.
- Support camera capture in addition to library selection for the avatar picker.
- Add pull-to-refresh to the edit sub-screens.
