# About Page Documentation

## Table of Contents
- [Imports](#imports)
- [Context and State Management](#context-and-state-management)
- [Functions Involved](#functions-involved)
- [API Integration](#api-integration)
- [UI Structure](#ui-structure)
- [Planned Layout](#planned-layout)
- [Sketch Wireframe](#sketch-wireframe)
- [Navigation Flow](#navigation-flow)
- [Future Enhancements](#future-enhancements)

---

## Imports

```tsx
import { View, Text, ScrollView, TouchableOpacity, FlatList, useWindowDimensions } from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
```

---

## Context and State Management

### Context
None — this is a fully static page. No auth context or user state is consumed.

### TanStack Query
None — all content is hardcoded static data (no API calls).

### Redux
None.

### Local State
None — layout is derived from `useWindowDimensions()` inline, no `useState` needed.

---

## Functions Involved

### `renderValueCard()`
**Purpose:** Renders a single core-value card in the FlatList grid.
**Process:**
1. Computes `cardWidth` as a percentage string based on `valuesColumns`
2. Returns a card with a brand-tint icon circle, title, and description

### `renderStepCard()`
**Purpose:** Renders a single "How We Work" process step card.
**Process:**
1. Computes `cardWidth` based on `stepsColumns`
2. Returns a card with a numbered brand-primary circle, a MaterialIcon, title, and description

---

## API Integration

None. All content is static — no endpoints are called from this page.

---

## UI Structure

`ScrollView` root with 7 vertically stacked sections:

1. **Hero Banner** — `bg-gray-900` dark panel with eyebrow, headline, sub-copy
2. **Mission Statement** — White panel; 2-column desktop / stacked mobile with pull-quote + body copy
3. **Core Values Grid** — `bg-gray-50`; responsive `FlatList` (1/2/4 cols); 4 value cards
4. **What We Do** — White; service pills row + descriptive paragraph
5. **Stats Strip** — `bg-brand-primary` full-width; 4 KPI stats (2×2 mobile / 1×4 desktop)
6. **How We Work** — White; `FlatList` with 3 process step cards (1 col mobile / 3 col desktop)
7. **CTA Section** — `bg-gray-900`; eyebrow, headline, sub-copy, two CTA buttons, footer note

---

## Planned Layout

```
┌──────────────────────────────────┐
│  HERO BANNER (bg-gray-900)       │
│  WHO WE ARE  ← eyebrow           │
│  "We Build the Technology…"      │
│  Sub-copy                        │
├──────────────────────────────────┤
│  MISSION (white)                 │
│  Pull Quote  │  Body Copy        │
├──────────────────────────────────┤
│  CORE VALUES (bg-gray-50)        │
│  [Innovation][Reliability]       │
│  [Transparency][Excellence]      │
├──────────────────────────────────┤
│  WHAT WE DO (white)              │
│  Service pills (5 tags)          │
│  Descriptive paragraph           │
├──────────────────────────────────┤
│  STATS STRIP (bg-brand-primary)  │
│  50+   30+   5+   100%           │
├──────────────────────────────────┤
│  HOW WE WORK (white)             │
│  [01 Discover][02 Build][03 Scale]│
├──────────────────────────────────┤
│  CTA (bg-gray-900)               │
│  "Turn Your Vision…"             │
│  [Start a Project] [Services]    │
│  "No commitment. Just a chat."   │
└──────────────────────────────────┘
```

---

## Sketch Wireframe

```
┌──────────────────────────────────────────────────────────┐
│ [dark bg]  WHO WE ARE                                    │
│            We Build the Technology Your Business Deserves│
│            Lizen is a tech company on a mission…         │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│  ┃ "Technology should          We founded Lizen with a   │
│  ┃  solve problems,            single conviction…        │
│  ┃  not create them."                                    │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [gray-50]   What We Stand For                           │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐    │
│ │💡 Innov. │ │✔ Reliab. │ │👁 Trans. │ │⭐ Excel. │    │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘    │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [white]   What We Do                                     │
│ [🌐 Website Dev] [📱 Mobile] [🔌 Embedded] [🧠 AI] …    │
│ Whether you need a customer-facing web app…              │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [brand-primary]  50+         30+         5+       100%   │
│                  Projects    Clients     Years    Focus   │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [white]   How We Work                                    │
│ ┌───────────┐  ┌──────────────┐  ┌─────────────┐        │
│ │01 Discover│  │02 Design&    │  │03 Support & │        │
│ │           │  │   Build      │  │   Scale     │        │
│ └───────────┘  └──────────────┘  └─────────────┘        │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ [dark bg]  READY TO BUILD SOMETHING GREAT?               │
│            Turn Your Vision Into a Product That Works    │
│            Tell us what you need…                        │
│                                                          │
│     [Start a Project →]   [Explore Our Services]         │
│            No commitment. Just a conversation.           │
└──────────────────────────────────────────────────────────┘
```

---

## Navigation Flow

- **Route:** `/(public)/about`
- **Arrives from:** Header nav "About" link, Footer "About" quick link
- **CTA "Start a Project"** → navigates to `/(public)/contact`
- **CTA "Explore Our Services"** → navigates to `/(public)/services`
- **Back:** Header back arrow or browser back button

---

## Future Enhancements

- Add a team/leadership section with real profile photos and bios once Lizen wants to showcase the team publicly
- Animate section entrances with scroll-triggered fade-ins (Reanimated or Animated API)
- Pull stats dynamically from an API endpoint once backend exposes them
- Add client logos / "Trusted By" strip between Stats and How We Work
- Localisation support (i18n) for multi-language markets
