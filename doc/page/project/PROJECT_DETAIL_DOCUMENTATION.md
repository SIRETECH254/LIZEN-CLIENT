# Project Detail Screen Documentation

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
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatDate, getInitials } from '@/utils';
import { useGetProject } from '@/tanstack/useProjects';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Hook usage on project detail screen:** `const { data, isLoading, error, refetch, isRefetching } = useGetProject(projectId);`

**`useGetProject` hook (from `tanstack/useProjects.ts`):**
```tsx
export const useGetProject = (projectId: string) => {
  return useQuery({
    queryKey: ['projects', projectId],
    queryFn: async () => {
      const response = await projectAPI.getProject(projectId);
      return response.data;
    },
    enabled: !!projectId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `projectId`
- **Route param:** extracted from Expo Router's dynamic segment.
```tsx
const { id: projectId } = useLocalSearchParams<{ id: string }>();
```

#### `project`
- **Derived project object:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const project = useMemo(() => {
  return data?.data?.project || data?.project || data?.data || data || null;
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load project details';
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

### `handleAttachAssets()`
**purpose:** Navigates to the attach-assets sub-screen for the current project.

**function implementation:**
```tsx
const handleAttachAssets = () => {
  router.push(`/(authenticated)/projects/${projectId}/attach-assets`);
};
```

### `InfoRow`
**purpose:** A file-scoped presentational component that renders a labelled row with an icon and a value or badge content.

**process:**
1. Renders a `MaterialIcons` icon and a label on the left.
2. If `badgeContent` is provided, renders it on the right; otherwise renders the `value` string.

**function implementation:**
```tsx
function InfoRow({ label, value, icon, iconColor, badgeContent }: InfoRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3 py-1">
      <View className="flex-row items-center gap-2">
        <MaterialIcons name={icon} size={16} color={iconColor} />
        <Text className="font-inter text-sm text-gray-500 dark:text-gray-400">{label}</Text>
      </View>
      {badgeContent ? (
        badgeContent
      ) : (
        <Text className="text-right font-inter text-sm text-gray-900 dark:text-gray-100">
          {value ?? '—'}
        </Text>
      )}
    </View>
  );
}
```

## API Integration

### `GET /api/projects/:id`

#### Interface
```tsx
// projectId passed as a URL path segment.
// No request body.
```

#### Payload
```
No payload. projectId provided via URL path; auth via Authorization header.
```

#### API
```typescript
export const projectAPI = {
  getProject: (projectId: string) =>
    api.get(`/api/projects/${projectId}`),
};
```

#### TanStack Hook
```tsx
export const useGetProject = (projectId: string) => {
  return useQuery({
    queryKey: ['projects', projectId],
    queryFn: async () => {
      const response = await projectAPI.getProject(projectId);
      return response.data;
    },
    enabled: !!projectId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.project`, `data.project`, `data.data`, or `data` contains the project object (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "project": {
      "_id": "string",
      "title": "string",
      "description": "string",
      "status": "active | in_progress | on_hold | completed | cancelled",
      "priority": "urgent | high | medium | low",
      "progress": 0,
      "startDate": "string",
      "endDate": "string",
      "createdAt": "string",
      "client": {
        "firstName": "string",
        "lastName": "string",
        "email": "string"
      },
      "services": [{ "name": "string" }],
      "teamMembers": [
        {
          "_id": "string",
          "firstName": "string",
          "lastName": "string",
          "email": "string",
          "avatar": "string"
        }
      ],
      "milestones": [
        {
          "_id": "string",
          "title": "string",
          "status": "string",
          "dueDate": "string"
        }
      ],
      "attachments": [
        {
          "_id": "string",
          "name": "string",
          "url": "string",
          "size": 0,
          "mimeType": "string"
        }
      ],
      "notes": "string"
    }
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMessage` for display.

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView` with `RefreshControl`.
- **Header:** project title (Poppins bold), status `Badge`, priority `Badge`, "Attach Assets" button.
- **Sections (card blocks):** Description, Client Information, Services (Badge array), Team Members (avatar image or initials circle), Timeline (InfoRow rows), Progress bar, Milestones (first 5 + overflow count badge), Attachments preview (first 3), Notes.
- **Progress bar:** `<View style={{ width: \`${project.progress || 0}%\` }} className="h-3 bg-brand-primary rounded-full" />`
- **Team member avatar:** `Image` if `avatar` URL exists; otherwise a `View` with `bg-brand-tint` and initials text via `getInitials`.
- **Milestones overflow:** if more than 5 milestones, shows `+N more` badge.
- **Attachments preview:** first 3 items with file name and size; "View All" link navigates to attach-assets.
- **Full-screen loading:** `Loading` component while `isLoading && !project`.
- **Error state:** inline `Alert` above sections.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  Project Title                │
│  [IN PROGRESS]  [HIGH]        │
│  [ Attach Assets ]            │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  Description Card             │
│  Client Information Card      │
│  Services Card (badges)       │
│  Team Members Card (avatars)  │
│  Timeline Card                │
│    Start / End dates          │
│  Progress Card                │
│    ████████░░░░  75%          │
│  Milestones Card (first 5)    │
│  Attachments Card (first 3)   │
│  Notes Card                   │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  Website Redesign                             │
│  [IN PROGRESS]  [HIGH]   [ Attach Assets ]   │
│                                               │
│  Description                                  │
│  Rebuilding the company marketing site...     │
│                                               │
│  Client Information                           │
│  👤 Name       Jane Doe                       │
│  ✉  Email      jane@example.com               │
│                                               │
│  Services                                     │
│  [UI/UX Design] [Frontend Dev]                │
│                                               │
│  Team Members                                 │
│  [JD] [AB] [CD]                               │
│                                               │
│  Timeline                                     │
│  📅 Start      Jan 1, 2025                   │
│  📅 End        Dec 31, 2025                  │
│                                               │
│  Progress  75%                                │
│  ██████████████░░░░░░                         │
│                                               │
│  Milestones (3/5 complete)                    │
│  ✔ Phase 1 Design                            │
│  ✔ Phase 2 Dev                               │
│  ○ Phase 3 Testing          +2 more           │
│                                               │
│  Attachments                                  │
│  📄 brief.pdf  (120 KB)                       │
│  📄 wireframes.fig (2.3 MB)                  │
│                                               │
│  Notes                                        │
│  Client prefers minimal layout...             │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are navigation controls and pull-to-refresh only.

### `Attach Assets Button`
**Purpose**: Opens the attach-assets sub-screen to upload or manage project files.
**Applicable**: Always enabled when a project is loaded.

**Input implementation**:
```tsx
<Pressable
  onPress={handleAttachAssets}
  className="rounded-xl bg-brand-primary px-4 py-2">
  <Text className="font-inter text-sm font-semibold text-white">Attach Assets</Text>
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the project data from the API.
**Applicable**: Attached to the `ScrollView` via `RefreshControl`.

**Input implementation**:
```tsx
<ScrollView
  refreshControl={
    <RefreshControl refreshing={isRefetching} onRefresh={refetch} />
  }>
```

## Error Handling
- TanStack Query `error` is extracted into `errorMessage` and rendered via an `Alert` component.
- `Loading` component blocks the screen on initial load when no cached project is available.
- Network failures preserve TanStack Query cache — stale data stays visible.
- Milestone and attachment sections handle empty arrays gracefully with "No items" messages.

## Navigation Flow
- Route: `/(authenticated)/projects/[id]`.
- Entry: project card press on `/(authenticated)/projects` list.
- Pressing "Attach Assets" ➞ `/(authenticated)/projects/[id]/attach-assets`.
- Header back button ➞ `/(authenticated)/projects` list.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add inline milestone status update (mark complete) directly on this screen.
- Add comment thread or activity log section.
- Support full-screen attachment viewer for images.
- Add project budget and financial summary section once exposed by the API.
- Add share/export project summary as PDF.
