# Services Page Documentation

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
import { View, Text, ScrollView, TouchableOpacity, FlatList, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useGetActiveServices } from '@/tanstack/useServices';
```

---

## Context and State Management

### TanStack Query

#### `useGetActiveServices()`
- **Source:** `@/tanstack/useServices`
- **Query key:** `['services', 'active']`
- **Endpoint:** `GET /api/services/active`
- **Returns:** Active services visible to the public (no auth required)
- **Destructured values:** `data`, `isLoading`, `isError`

### Computed State

```typescript
const services = useMemo(() => {
  return servicesData?.data?.services || servicesData?.services || servicesData?.data || [];
}, [servicesData]);
```

Defensive extraction handles varying API response shapes.

### Responsive Layout

```typescript
const { width } = useWindowDimensions();
const isMobile = width < 640;
const isDesktop = width >= 1024;
const numColumns = isMobile ? 1 : width < 1024 ? 2 : 3;
const whyColumns = isMobile ? 1 : 3;
```

---

## Functions Involved

### `renderServiceCard({ item })`
**Purpose:** Renders a single service card in the services grid.
**Process:**
1. Extracts `title`, `description`, `icon` from the item (with fallbacks)
2. Uses `icon` as a MaterialIcons name (fallback: `miscellaneous-services`)
3. Renders icon circle, title, description (3-line clamp), and "Learn More →" link
4. "Learn More" navigates to the contact page

### `renderWhyCard({ item })`
**Purpose:** Renders a "Why Choose Us" feature column.
**Process:**
1. Computes card width from `whyColumns`
2. Renders a centered icon + title + description layout

---

## API Integration

### `GET /api/services/active`
**Interface:** No payload (public endpoint, no auth required)
**Response:**
```json
{
  "data": {
    "services": [
      {
        "_id": "abc123",
        "title": "Website Development",
        "description": "We build fast, responsive websites...",
        "icon": "language",
        "isActive": true
      }
    ]
  }
}
```
**Contract:** `response.data.data.services` (with defensive fallback chain)
**Error handling:** `isError` flag shows an error state UI with a retry message

---

## UI Structure

- **ScrollView** wraps the entire page (`flex-1 bg-white`)
- No skeleton animation — plain gray boxes serve as loading placeholders
- Three distinct states for the services grid: loading, error, empty, data
- Static `WHY_US` array (no API dependency) for the "Why Choose Us" section
- Responsive FlatList with `key` prop re-mount on column count change to avoid layout bugs

---

## Planned Layout

```
┌────────────────────────────────────┐
│  HERO BANNER (bg-gray-900)         │
│  Eyebrow · Title · Sub-copy        │
├────────────────────────────────────┤
│  SERVICES GRID (bg-gray-50)        │
│  Section heading + sub-copy        │
│  [Loading / Error / Empty / Grid]  │
│  1 col mobile · 2 tablet · 3 desk  │
├────────────────────────────────────┤
│  WHY CHOOSE US (bg-brand-tint)     │
│  3 feature columns with icons      │
├────────────────────────────────────┤
│  CTA SECTION (bg-gray-900)         │
│  Heading · Sub-copy                │
│  [Get a Quote]  [Learn About Us]   │
└────────────────────────────────────┘
```

---

## Sketch Wireframe

```
┌──────────────────────────────────────────────────┐
│  bg-gray-900                                     │
│  ┌──────────────────────────────────────────┐    │
│  │ WHAT WE DO                [eyebrow]      │    │
│  │ Services Built for        [h1 white]     │    │
│  │ Your Business                            │    │
│  │ From web and mobile...    [sub gray-300] │    │
│  └──────────────────────────────────────────┘    │
├──────────────────────────────────────────────────┤
│  bg-gray-50                                      │
│  Our Services               [section heading]    │
│  Everything you need...     [sub]                │
│                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│  │ [icon]   │ │ [icon]   │ │ [icon]   │         │
│  │ Title    │ │ Title    │ │ Title    │         │
│  │ Desc...  │ │ Desc...  │ │ Desc...  │         │
│  │ Learn >  │ │ Learn >  │ │ Learn >  │         │
│  └──────────┘ └──────────┘ └──────────┘         │
├──────────────────────────────────────────────────┤
│  bg-brand-tint                                   │
│  Why Work With Lizen?       [heading]            │
│                                                  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│  │ [icon]   │ │ [icon]   │ │ [icon]   │         │
│  │ Expert   │ │End-to-End│ │ Ongoing  │         │
│  │ Team     │ │ Delivery │ │ Support  │         │
│  └──────────┘ └──────────┘ └──────────┘         │
├──────────────────────────────────────────────────┤
│  bg-gray-900                                     │
│           LET'S GET STARTED    [eyebrow]         │
│     Ready to Build Something Great?  [h2]        │
│     Tell us what you need...         [sub]       │
│                                                  │
│     [ Get a Quote → ]  [ Learn About Us ]        │
│     No commitment. Just a conversation.          │
└──────────────────────────────────────────────────┘
```

---

## Error Handling

| Scenario | UI |
|---|---|
| `isLoading` | 6 gray placeholder boxes in the same grid layout |
| `isError` | `error-outline` icon + "Could not load services" + check connection message |
| Empty data | `inbox` icon + "No services available" |
| API icon name invalid | Falls back to `miscellaneous-services` MaterialIcon |

---

## Navigation Flow

- **Route path:** `/(public)/services`
- **Arrival:** From landing page services section, header nav "Services" link, or about page CTA
- **"Learn More →"** on each service card → `/(public)/contact`
- **"Get a Quote"** CTA button → `/(public)/contact`
- **"Learn About Us"** CTA button → `/(public)/about`

---

## Future Enhancements

- Animate service cards in with a staggered fade-in on mount (react-native-reanimated)
- Add a service detail modal or page showing extended description, deliverables, pricing tiers
- Pre-fill the contact form with the selected service name when "Learn More" is tapped
- Add a search/filter bar above the grid to filter by service category
- Show pricing ranges on each card once the API exposes them
