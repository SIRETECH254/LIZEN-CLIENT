# Projects List Screen Documentation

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
import { formatDate } from '@/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useGetProfile } from '@/tanstack/useUsers';
import { useGetClientProjects } from '@/tanstack/useProjects';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on projects list screen:** `const { user } = useAuth();`
- Provides a fallback `user` object when the profile query has not yet resolved.

#### `TanStack Query`
- **Profile hook:** `const { data: profileData } = useGetProfile();`
- **Projects hook:** `const { data, isLoading, error, refetch, isRefetching } = useGetClientProjects(clientId || '');`

**`useGetClientProjects` hook (from `tanstack/useProjects.ts`):**
```tsx
export const useGetClientProjects = (clientId: string) => {
  return useQuery({
    queryKey: ['projects', 'client', clientId],
    queryFn: async () => {
      const response = await projectAPI.getClientProjects(clientId);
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
- **Derived client ID:** resolved from profile query with auth user fallback. Passed as the query argument to `useGetClientProjects`.
```tsx
const clientId = useMemo(() => {
  const profile = profileData?.data?.user;
  return profile?._id || profile?.id || user?._id || user?.id || null;
}, [profileData, user]);
```

#### `projects`
- **Derived projects array:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const projects = useMemo(() => {
  return data?.data?.projects || data?.projects || data?.data || data || [];
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load projects';
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps a project status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed':   return 'success';
    case 'in_progress': return 'info';
    case 'on_hold':     return 'warning';
    case 'cancelled':   return 'error';
    default:            return 'default';
  }
};
```

### `getPriorityVariant()`
**purpose:** Maps a project priority string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getPriorityVariant = (priority: string) => {
  switch (priority?.toLowerCase()) {
    case 'urgent': return 'error';
    case 'high':   return 'warning';
    case 'medium': return 'info';
    case 'low':    return 'default';
    default:       return 'default';
  }
};
```

### `handleProjectPress()`
**purpose:** Navigates to the project detail screen for the selected project.

**function implementation:**
```tsx
const handleProjectPress = (projectId: string) => {
  router.push(`/(authenticated)/projects/${projectId}`);
};
```

### `ProjectSkeleton`
**purpose:** A file-scoped component that renders a placeholder card matching the real card layout while data is loading.

**function implementation:**
```tsx
const ProjectSkeleton = () => (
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
        <View className="h-6 bg-gray-200 rounded-full w-20 dark:bg-gray-700" />
      </View>
      <View className="h-2 bg-gray-200 rounded-full w-full dark:bg-gray-700" />
      <View className="flex-row items-center gap-4">
        <View className="h-3 bg-gray-200 rounded w-28 dark:bg-gray-700" />
        <View className="h-3 bg-gray-200 rounded w-28 dark:bg-gray-700" />
      </View>
    </View>
  </View>
);
```

## API Integration

### `GET /api/projects?clientId=:clientId`

#### Interface
```tsx
// clientId passed as a query argument to useGetClientProjects(clientId)
// No request body.
```

#### Payload
```
No payload. clientId provided via query parameter; auth via Authorization header.
```

#### API
```typescript
export const projectAPI = {
  getClientProjects: (clientId: string) =>
    api.get(`/api/projects`, { params: { clientId } }),
};
```

#### TanStack Hook
```tsx
export const useGetClientProjects = (clientId: string) => {
  return useQuery({
    queryKey: ['projects', 'client', clientId],
    queryFn: async () => {
      const response = await projectAPI.getClientProjects(clientId);
      return response.data;
    },
    enabled: !!clientId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.projects`, `data.projects`, `data.data`, or `data` contains the projects array (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "projects": [
      {
        "_id": "string",
        "title": "string",
        "description": "string",
        "status": "active | in_progress | on_hold | completed | cancelled",
        "priority": "urgent | high | medium | low",
        "progress": 0,
        "startDate": "string",
        "endDate": "string",
        "createdAt": "string"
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
- **Header block:** Poppins bold title "My Projects" and an Inter subtitle.
- **Card list:** each project renders as a `Pressable` card with `rounded-2xl border border-gray-200 bg-white shadow-sm` styling.
- **Card contents:** project title, description (truncated), status `Badge`, priority `Badge`, progress bar (inline width from `progress` percentage), start/end dates.
- **Progress bar:** `<View style={{ width: \`${project.progress || 0}%\` }} className="h-2 bg-brand-primary rounded-full" />`
- **Skeleton loading:** 4 `ProjectSkeleton` cards during the initial fetch.
- **Empty state:** centred `MaterialIcons` illustration + "No projects found" message.
- **Error state:** full-width `Alert` component above the card list.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "My Projects" title          │
│  "View and manage..." sub     │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  ┌─────────────────────────┐  │
│  │ Project Title      [›]  │  │
│  │ Description (trunc)     │  │
│  │ [IN PROGRESS] [HIGH]    │  │
│  │ ████████░░░░  75%       │  │
│  │ 📅 Jan 1 → Dec 31 2025  │  │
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
│  My Projects                                  │
│  View and manage your projects                │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ Website Redesign                  [›] │    │
│  │ Rebuilding the company site...        │    │
│  │ [IN PROGRESS]  [HIGH]                 │    │
│  │ ████████████░░░░░  75%                │    │
│  │ 📅 Jan 1, 2025 → Dec 31, 2025        │    │
│  └───────────────────────────────────────┘    │
│                                               │
│  ┌───────────────────────────────────────┐    │
│  │ Mobile App Dev                    [›] │    │
│  │ [COMPLETED]  [MEDIUM]                 │    │
│  │ ████████████████████  100%            │    │
│  └───────────────────────────────────────┘    │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are card taps and pull-to-refresh only.

### `Project Card (Pressable)`
**Purpose**: Navigates to the project detail screen on press.
**Applicable**: Each card in the list; disabled during loading.

**Input implementation**:
```tsx
<Pressable
  key={projectId}
  onPress={() => handleProjectPress(projectId)}
  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
  {/* card contents */}
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the projects list from the API.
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
- Empty state renders when loading completes and the array is still empty (no projects).
- Network failures preserve the TanStack Query cache — stale data remains visible until a fresh response arrives.
- The query is blocked (`enabled: !!clientId`) until `clientId` resolves, preventing a premature fetch with an empty ID.

## Navigation Flow
- Route: `/(authenticated)/projects` (index).
- Entry: sidebar "Projects" link or header navigation.
- Pressing a project card ➞ `/(authenticated)/projects/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add search functionality to filter projects by title or description.
- Add status and priority filter chips.
- Add sort options (by date, priority, or progress).
- Display a badge count on the sidebar icon for active/in-progress projects.
- Support pagination or infinite scroll for large project histories.
