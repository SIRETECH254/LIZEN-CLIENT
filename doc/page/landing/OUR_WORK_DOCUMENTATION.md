# Our Work Page Documentation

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
import { View, Text, ScrollView, Image, TouchableOpacity, Linking, useWindowDimensions } from 'react-native';
import { useGetProjects } from '@/tanstack/useProjects';
import { useMemo } from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
```

---

## Context and State Management

### TanStack Query

**`useGetProjects()`** — `tanstack/useProjects.ts`
- Query key: `['projects', {}]`
- Calls `GET /api/projects`
- Returns all Lizen portfolio projects. All projects are displayed — no cap or slice.

### Redux
None used directly.

---

## Functions Involved

### `ProjectRowSkeleton({ flip })`
**Purpose:** Renders a loading placeholder for a single project row, matching the alternating layout of real entries.
- `flip: boolean` — mirrors the row direction so the skeleton layout matches the real content.

---

## API Integration

### `GET /api/projects`
**Hook:** `useGetProjects()`
**Response:**
```json
{
  "data": {
    "projects": [
      {
        "_id": "abc123",
        "title": "E-Commerce Platform",
        "description": "A full-stack web store built for a retail client.",
        "link": "https://example.com",
        "services": [{ "_id": "s1", "title": "Website Development" }],
        "attachments": [{ "url": "https://cdn.example.com/image.jpg" }]
      }
    ]
  }
}
```
**Contract:** `response.data.data.projects` (with fallbacks to `response.data.projects` and `response.data.data`).
**Error handling:** TanStack `error` flag triggers a full-page error state.

---

## UI Structure

Storytelling layout — each project is a full-width section, not a card in a grid. The page reads top-to-bottom like a narrative.

- Root: `<ScrollView className="flex-1 bg-white">`
- **Hero** — dark `bg-gray-900`, left-aligned headline "The Work We're Proud Of".
- **Intro / Pull Quote** — white bg, two-column on desktop: pull quote on the left, prose on the right.
- **Project entries** — one per project, rendered as a row section. Even-indexed: white bg, image left; odd-indexed: gray-50 bg, image right (reversed on desktop). On mobile, image always stacks above text. Each entry shows: numbered label (01, 02…), title, description, service tags, "Visit Project" underline link.
- **Stats strip** — `bg-brand-primary`, 4 stats in a row (50+ Projects, 30+ Clients, 5+ Years, 100% Focus).
- **CTA** — `bg-gray-900`, "Let's Build Your Next Chapter" with Start a Project + Explore Services buttons.
- Loading: 3 `ProjectRowSkeleton` rows in alternating bg, with a divider between them.
- No safe-area beyond root layout.

---

## Planned Layout

```
┌──────────────────────────────────┐
│  Hero (gray-900)                 │
│  OUR WORK label                  │
│  "The Work We're Proud Of"       │
│  Subtitle                        │
├──────────────────────────────────┤
│  Intro / Pull Quote (white)      │
│  "Every project is a            │
│   partnership..."  |  Prose      │
├──────────────────────────────────┤
│  Project 01 (white)              │
│  [Image]  |  01 / Title          │
│           |  Description         │
│           |  [Service tags]      │
│           |  Visit Project →     │
├──────────────────────────────────┤
│  Project 02 (gray-50, flipped)   │
│  Title  |  [Image]               │
│  Desc   |                        │
│  Tags   |                        │
├──────────────────────────────────┤
│  Stats strip (brand-primary)     │
│  50+ Projects  30+ Clients ...   │
├──────────────────────────────────┤
│  CTA (gray-900)                  │
│  "Let's Build Your Next Chapter" │
│  [Start a Project] [Services]    │
└──────────────────────────────────┘
```

---

## Sketch Wireframe

```
┌──────────────────────────────────────────────────────┐
│ ████████████████████████ (gray-900)                  │
│  OUR WORK                                            │
│  The Work                                            │
│  We're Proud Of                                      │
│  Every project started with a problem...             │
└──────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────┐
│  "Every project is a     │  We don't just build...   │
│   partnership, not just  │  We embed ourselves...    │
│   a delivery."           │                           │
└──────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────┐
│  [Project image]     │  01                           │
│                      │  E-Commerce Platform          │
│                      │  A full-stack web store...    │
│                      │  [Website Dev]                │
│                      │  Visit Project →              │
└──────────────────────────────────────────────────────┘ (gray-50)
┌──────────────────────────────────────────────────────┐
│  02                  │  [Project image]              │
│  Mobile Banking App  │                               │
│  Cross-platform...   │                               │
│  [Mobile Apps]       │                               │
│  Visit Project →     │                               │
└──────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────┐
│ ████ (brand-primary)                                 │
│  50+     30+     5+     100%                         │
│  Projects Clients Years  Focus                       │
└──────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────┐
│ ████ (gray-900)                                      │
│  READY TO START YOUR STORY?                          │
│  Let's Build Your Next Chapter                       │
│  [Start a Project]  [Explore Our Services]           │
│  No commitment. Just a conversation.                 │
└──────────────────────────────────────────────────────┘
```

---

## Error Handling

- API error → TanStack `error` flag → centred icon (`error-outline`) + "We couldn't load our projects right now." + "Please check your connection and try again."
- Empty projects array → centred `work-outline` icon + "More stories coming soon."
- Errors clear automatically when TanStack Query refetches successfully.
- No client-side validation (read-only page).

---

## Navigation Flow

- **Route:** `/(public)/our-work`
- **Arrives from:**
  - Landing page hero "View Our Work" button
  - Landing page "Our Work" section "View More" button
- **Outbound links:** each project's "Visit Project" opens an external URL via `Linking.openURL` (only when `project.link` is present).
- **CTA buttons:**
  - "Start a Project" → `router.push('/(public)/contact')`
  - "Explore Our Services" → `router.push('/(public)/services')`
- Back navigation: platform back or Header nav links.

---

## Future Enhancements

- Add service category filter pills above the project list.
- Add project detail modal or dedicated route for richer case-study content.
- Add image carousel per project (multiple attachments).
- Add a "client testimonial" quote block inside each project section.
