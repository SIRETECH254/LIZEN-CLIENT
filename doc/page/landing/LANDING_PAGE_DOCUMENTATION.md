# Landing Page Documentation

## Table of Contents
- [Imports](#imports)
- [Context and State Management](#context-and-state-management)
- [Functions Involved](#functions-involved)
- [API Integration](#api-integration)
- [UI Structure](#ui-structure)
- [Planned Layout](#planned-layout)
- [Sketch Wireframe](#sketch-wireframe)
- [Error Handling](#error-handling)
- [Navigation Flow](#navigation-flow)
- [Future Enhancements](#future-enhancements)

---

## Imports

```tsx
import { View, Text, TouchableOpacity, ScrollView, ImageBackground, useWindowDimensions, FlatList } from 'react-native';
import { useGetActiveServices } from '@/tanstack/useServices';
import { useGetProjects } from '@/tanstack/useProjects';
import { useMemo } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { ProjectCard, ProjectSkeleton } from '@/components/ui/ProjectCard';
```

---

## Context and State Management

### TanStack Query

**`useGetActiveServices()`** — `tanstack/useServices.ts`
- Query key: `['services', 'active']`
- Calls `GET /api/services/active`
- Returns active services array for the Services section grid.

**`useGetProjects()`** — `tanstack/useProjects.ts`
- Query key: `['projects', {}]`
- Calls `GET /api/projects`
- Returns all Lizen portfolio projects. The landing page slices to the first 6 for preview.

### Redux
None used directly.

---

## Functions Involved

### `getHeroHeight()`
**Purpose:** Returns responsive hero section height based on viewport width.
**Process:**
1. If `width < 640` (mobile) → `height * 0.6`
2. If `width < 1024` (tablet) → `height * 0.6`
3. Otherwise (desktop) → `height * 0.7`
**Implementation:**
```tsx
const getHeroHeight = () => {
  if (width < 640) return height * 0.6;
  else if (width < 1024) return height * 0.6;
  else return height * 0.7;
};
```

### `getGridColumns()`
**Purpose:** Returns the number of grid columns based on viewport width.
**Process:**
1. `width < 640` → 1 column
2. `width < 1024` → 2 columns
3. Otherwise → 3 columns
**Implementation:**
```tsx
const getGridColumns = () => {
  if (width < 640) return 1;
  else if (width < 1024) return 2;
  else return 3;
};
```

### `renderServiceItem()`
**Purpose:** Renders a single `ServiceCard` in the services `FlatList`, applying responsive width.

### `renderProjectItem()`
**Purpose:** Renders a single `ProjectCard` in the projects `FlatList`, applying responsive width.

---

## API Integration

### `GET /api/services/active`
**Hook:** `useGetActiveServices()`
**Response:**
```json
{
  "data": {
    "services": [
      { "_id": "...", "title": "...", "name": "...", "description": "...", "icon": "...", "isActive": true }
    ]
  }
}
```
**Contract:** `response.data.data.services` (with fallback to `response.data.services` and `response.data.data`).
**Error handling:** Shows error state icon + message if fetch fails.

### `GET /api/projects`
**Hook:** `useGetProjects()`
**Response:**
```json
{
  "data": {
    "projects": [
      { "_id": "...", "title": "...", "description": "...", "link": "...", "attachments": [{ "url": "..." }] }
    ]
  }
}
```
**Contract:** `response.data.data.projects` (with fallbacks).
**Error handling:** Shows error state icon + message if fetch fails.

---

## UI Structure

- Root: `<ScrollView className="flex-1 bg-white">`
- No keyboard-avoiding behaviour (no form inputs on this page).
- No skeleton for hero — hero is static.
- Services section: 4-card skeleton grid while loading; error/empty states when needed.
- Projects section: 3-card skeleton grid while loading; error/empty states; "View More" button visible only when `projects.length > 6`.

---

## Planned Layout

```
┌──────────────────────────────────┐
│  Hero Section                    │
│  (ImageBackground, dark overlay) │
│  Tagline + Headline + CTA btns   │
├──────────────────────────────────┤
│  Our Services (white bg)         │
│  Title + subtitle                │
│  Responsive grid of ServiceCards │
├──────────────────────────────────┤
│  Our Work (gray-50 bg)           │
│  Title + subtitle                │
│  Responsive grid of ProjectCards │
│  "View More" btn (if >6)         │
└──────────────────────────────────┘
```

---

## Sketch Wireframe

```
┌────────────────────────────────────────────────────┐
│ [HeroBackground.jpeg]  ████ overlay                │
│                                                    │
│  BUILT FOR FUTURE                                  │
│  Innovative Tech solutions for Tomorrow's Business │
│  Empowering your growth...                         │
│                                                    │
│  [Get Started]   [View Our Work]                   │
└────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────┐
│              Our Services                          │
│       We offer a wide range of...                  │
│  ┌──────┐  ┌──────┐  ┌──────┐                     │
│  │ Card │  │ Card │  │ Card │                     │
│  └──────┘  └──────┘  └──────┘                     │
└────────────────────────────────────────────────────┘
┌────────────────────────────────────────────────────┐
│              Our Work                  (gray-50)   │
│       Explore some of the projects...              │
│  ┌──────┐  ┌──────┐  ┌──────┐                     │
│  │ Proj │  │ Proj │  │ Proj │                     │
│  └──────┘  └──────┘  └──────┘                     │
│              [ View More → ]                       │
└────────────────────────────────────────────────────┘
```

---

## Error Handling

- API errors surface via TanStack Query's `error` flag.
- Both services and projects sections show `MaterialIcons name="error-outline"` + message when their respective fetch fails.
- Empty states show domain-specific icons (`business-center` for services, `work-outline` for projects).
- No client-side validation (read-only page, no forms).

---

## Navigation Flow

- **Route:** `/(public)/` (index)
- **Arrives from:** Root app redirect, Header logo click, any back navigation.
- **"Get Started"** button — no navigation wired yet (placeholder).
- **"View Our Work"** hero button → `router.push('/(public)/our-work')`
- **"View More"** projects button → `router.push('/(public)/our-work')`

---

## Future Enhancements

- Wire "Get Started" button to contact or login flow.
- Add mission/vision section (empty `<View>` placeholder exists).
- Add "Trusted by Industry" client logos section.
- Add CTA banner at the bottom.
- Add testimonials section.
