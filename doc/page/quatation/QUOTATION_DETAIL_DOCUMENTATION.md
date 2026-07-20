# Quotation Detail Screen Documentation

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
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatCurrency, formatDate } from '@/utils';
import {
  useGetQuotation,
  useAcceptQuotation,
  useRejectQuotation,
  useGenerateQuotationPDF,
} from '@/tanstack/useQuotations';
```

## Context and State Management

### Context

#### `Route Params`
- **Hook usage:** `const { id } = useLocalSearchParams<{ id: string }>();`
- `quotationId` is derived directly from the `id` param; the query is disabled if it is empty.

#### `TanStack Query`
- **Read hook:** `const { data, isLoading, error, refetch, isRefetching } = useGetQuotation(quotationId);`
- **Accept mutation:** `const acceptMutation = useAcceptQuotation();`
- **Reject mutation:** `const rejectMutation = useRejectQuotation();`
- **PDF mutation:** `const generatePDFMutation = useGenerateQuotationPDF();`

**`useGetQuotation` hook (from `tanstack/useQuotations.ts`):**
```tsx
export const useGetQuotation = (quotationId: string) => {
  return useQuery({
    queryKey: ['quotation', quotationId],
    queryFn: async () => {
      const response = await quotationAPI.getQuotation(quotationId);
      return response.data;
    },
    enabled: !!quotationId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `successMessage`
- **Success message state:** string to display a success `Alert` after an accept, reject, or PDF action.
```tsx
const [successMessage, setSuccessMessage] = useState<string | null>(null)
```

#### `errorMessage`
- **Error message state:** string to display an error `Alert` after a failed action.
```tsx
const [errorMessage, setErrorMessage] = useState<string | null>(null)
```

#### `quotation`
- **Derived quotation object:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const quotation = useMemo(() => {
  return data?.data?.quotation || data?.quotation || data?.data || data || null;
}, [data]);
```

#### `canAcceptOrReject`
- **Derived action gate:** `true` only when the quotation status is `pending` or `sent`; used to conditionally render the Accept / Reject buttons.
```tsx
const canAcceptOrReject = useMemo(() => {
  const status = quotation?.status?.toLowerCase();
  return status === 'pending' || status === 'sent';
}, [quotation?.status]);
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps a quotation status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'accepted':  return 'success';
    case 'sent':      return 'info';
    case 'pending':   return 'warning';
    case 'rejected':  return 'error';
    case 'converted':
    case 'draft':
    default:          return 'default';
  }
};
```

### `getStatusIcon()`
**purpose:** Maps a quotation status string to the corresponding `MaterialIcons` icon name.

**function implementation:**
```tsx
const getStatusIcon = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'accepted':  return 'check-circle';
    case 'sent':      return 'send';
    case 'pending':   return 'hourglass-empty';
    case 'rejected':  return 'cancel';
    case 'converted': return 'transform';
    case 'draft':     return 'draft';
    default:          return 'description';
  }
};
```

### `getStatusColor()`
**purpose:** Maps a quotation status string to the icon hex colour used inside the `Badge`.

**function implementation:**
```tsx
const getStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'accepted':  return '#059669';
    case 'sent':      return '#2563eb';
    case 'pending':   return '#f59e0b';
    case 'rejected':  return '#dc2626';
    case 'converted':
    case 'draft':
    default:          return '#6b7280';
  }
};
```

### `handleAccept()`
**purpose:** Calls the accept mutation, refreshes the quotation data, and updates the feedback banners.

**process:**
1. Clears `errorMessage` and `successMessage`.
2. Calls `acceptMutation.mutateAsync(quotationId)`.
3. On success, sets `successMessage` and calls `refetch()`.
4. On error, extracts the API message and sets `errorMessage`.

**function implementation:**
```tsx
const handleAccept = async () => {
  setErrorMessage(null);
  setSuccessMessage(null);
  try {
    await acceptMutation.mutateAsync(quotationId);
    setSuccessMessage('Quotation accepted successfully');
    refetch();
  } catch (err: any) {
    const msg = err?.response?.data?.message || 'Failed to accept quotation';
    setErrorMessage(msg);
  }
};
```

### `handleReject()`
**purpose:** Calls the reject mutation, refreshes the quotation data, and updates the feedback banners.

**process:**
1. Clears `errorMessage` and `successMessage`.
2. Calls `rejectMutation.mutateAsync(quotationId)`.
3. On success, sets `successMessage` and calls `refetch()`.
4. On error, extracts the API message and sets `errorMessage`.

**function implementation:**
```tsx
const handleReject = async () => {
  setErrorMessage(null);
  setSuccessMessage(null);
  try {
    await rejectMutation.mutateAsync(quotationId);
    setSuccessMessage('Quotation rejected successfully');
    refetch();
  } catch (err: any) {
    const msg = err?.response?.data?.message || 'Failed to reject quotation';
    setErrorMessage(msg);
  }
};
```

### `handleGeneratePDF()`
**purpose:** Triggers PDF generation and opens the returned URL in a new browser tab (web only).

**process:**
1. Clears `errorMessage` and `successMessage`.
2. Calls `generatePDFMutation.mutateAsync(quotationId)`.
3. Extracts `pdfUrl` from the response; opens it via `window.open(pdfUrl, '_blank')` if available.
4. Sets `successMessage` on success; sets `errorMessage` if the URL is missing or the call fails.

**function implementation:**
```tsx
const handleGeneratePDF = async () => {
  setErrorMessage(null);
  setSuccessMessage(null);
  try {
    const result = await generatePDFMutation.mutateAsync(quotationId);
    const pdfUrl = result?.pdfUrl || result?.data?.pdfUrl;
    if (pdfUrl) {
      if (typeof window !== 'undefined') {
        window.open(pdfUrl, '_blank');
      }
      setSuccessMessage('PDF generated successfully');
    } else {
      setErrorMessage('PDF URL not found in response');
    }
  } catch (err: any) {
    const msg = err?.response?.data?.message || 'Failed to generate PDF';
    setErrorMessage(msg);
  }
};
```

### `InfoRow`
**purpose:** A file-scoped presentational component that renders a labelled row with an icon and a plain value string.

**function implementation:**
```tsx
function InfoRow({ icon, label, value }: {
  icon: React.ComponentProps<typeof MaterialIcons>['name'];
  label: string;
  value?: string;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <View className="flex-row items-center gap-2">
        <MaterialIcons name={icon} size={18} color="#9ca3af" />
        <Text className="font-inter text-sm text-gray-500 dark:text-gray-400">{label}</Text>
      </View>
      <Text className="text-right font-inter text-base text-gray-900 dark:text-gray-100">
        {value ?? '—'}
      </Text>
    </View>
  );
}
```

## API Integration

### `GET /api/quotations/:quotationId`

#### Interface
```tsx
// quotationId: string — from route param [id]
```

#### Payload
```
No payload. quotationId provided in the URL path; auth via Authorization header.
```

#### API
```typescript
export const quotationAPI = {
  getQuotation: (quotationId: string) => api.get(`/api/quotations/${quotationId}`),
}
```

#### TanStack Hook
```tsx
export const useGetQuotation = (quotationId: string) => {
  return useQuery({
    queryKey: ['quotation', quotationId],
    queryFn: async () => {
      const response = await quotationAPI.getQuotation(quotationId);
      return response.data;
    },
    enabled: !!quotationId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.quotation`, `data.quotation`, `data.data`, or `data` contains the quotation object (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "quotation": {
      "_id": "string",
      "quotationNumber": "string",
      "status": "draft | pending | sent | accepted | rejected | converted",
      "issueDate": "string",
      "validUntil": "string",
      "subtotal": 0,
      "tax": 0,
      "discount": 0,
      "total": 0,
      "notes": "string",
      "items": [
        {
          "_id": "string",
          "description": "string",
          "quantity": 0,
          "unitPrice": 0
        }
      ],
      "client": {
        "name": "string",
        "email": "string",
        "phone": "string"
      },
      "project": {
        "title": "string",
        "projectNumber": "string"
      },
      "createdAt": "string",
      "updatedAt": "string"
    }
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
TanStack Query exposes the error via the `error` field; extracted into `errorMsg` and rendered via an `Alert` component.

---

### `POST /api/quotations/:quotationId/accept`

#### TanStack Hook
```tsx
export const useAcceptQuotation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (quotationId: string) => {
      const response = await quotationAPI.acceptQuotation(quotationId);
      return response.data;
    },
    onSuccess: (data, quotationId) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotation', quotationId] });
    },
  });
};
```

#### Cache Invalidation
Invalidates `['quotations']` (list) and `['quotation', quotationId]` (detail) on success.

---

### `POST /api/quotations/:quotationId/reject`

#### TanStack Hook
```tsx
export const useRejectQuotation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (quotationId: string) => {
      const response = await quotationAPI.rejectQuotation(quotationId);
      return response.data;
    },
    onSuccess: (data, quotationId) => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      queryClient.invalidateQueries({ queryKey: ['quotation', quotationId] });
    },
  });
};
```

#### Cache Invalidation
Invalidates `['quotations']` (list) and `['quotation', quotationId]` (detail) on success.

---

### `POST /api/quotations/:quotationId/generate-pdf`

#### TanStack Hook
```tsx
export const useGenerateQuotationPDF = () => {
  return useMutation({
    mutationFn: async (quotationId: string) => {
      const response = await quotationAPI.generateQuotationPDF(quotationId);
      return response.data;
    },
  });
};
```

#### Response
```json
{
  "pdfUrl": "string"
}
```

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView` with `RefreshControl`.
- **Header section:** quotation number (Poppins bold), status `Badge` with icon, and project name.
- **Info cards:** `rounded-2xl border border-gray-200 bg-white shadow-sm` cards for Client & Project, Quotation Details, Financial Summary, Items, and Notes. Each card has a branded `MaterialIcons` icon header.
- **Items list:** each line item shows description, `Qty × unitPrice`, and a calculated `lineTotal` via `formatCurrency`.
- **Financial summary:** `InfoRow` for Subtotal, Tax (if > 0), Discount (if > 0), and a bordered total row in `brand-primary` bold.
- **Action buttons:** always-visible "Generate PDF" outlined button; "Accept Quotation" (green) and "Reject Quotation" (red) buttons shown only when `canAcceptOrReject` is true.
- **Feedback:** `Alert` components for `successMessage`, `errorMessage`, and the query `error`.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  Quotation number             │
│  [Status Badge] • Project     │
├───────────────────────────────┤
│  Error / Success Alert        │
├───────────────────────────────┤
│  Client & Project Info Card   │
├───────────────────────────────┤
│  Quotation Details Card       │
│  (Issue date, Valid until...) │
├───────────────────────────────┤
│  Financial Summary Card       │
│  (Subtotal, Tax, Total KES)   │
├───────────────────────────────┤
│  Items Card (if any)          │
│  (Description, Qty, Total)    │
├───────────────────────────────┤
│  Notes Card (if any)          │
├───────────────────────────────┤
│  [ Generate PDF ]             │
│  [ Accept Quotation ]  (cond) │
│  [ Reject Quotation ]  (cond) │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  QUO-2025-001                                 │
│  [PENDING]  • Project Alpha                   │
│                                               │
│  ┌ Client & Project Information ────────────┐ │
│  │ 👤 Client Name     Jane Doe             │ │
│  │ ✉  Email           jane@example.com     │ │
│  │ 📞 Phone           +254712345678        │ │
│  │ 📁 Project         Alpha Build          │ │
│  └─────────────────────────────────────────┘ │
│                                               │
│  ┌ Quotation Details ────────────────────────┐│
│  │ 📅 Issue Date      Jun 1 2025            ││
│  │ ✅ Valid Until     Aug 1 2025            ││
│  └─────────────────────────────────────────┘ │
│                                               │
│  ┌ Financial Summary ────────────────────────┐│
│  │ Subtotal           KES 40,000            ││
│  │ Tax                KES  5,000            ││
│  │─────────────────────────────────────────  ││
│  │ Total              KES 45,000 (bold red) ││
│  └─────────────────────────────────────────┘ │
│                                               │
│  ┌ Items (2) ────────────────────────────────┐│
│  │ Web Design                               ││
│  │ Qty: 1 × KES 25,000      KES 25,000     ││
│  └─────────────────────────────────────────┘ │
│                                               │
│  [ 📄 Generate PDF         ]  (outlined)      │
│  [ ✅ Accept Quotation     ]  (green)         │
│  [ ✖  Reject Quotation     ]  (red)           │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only for data display. Interactive elements are action buttons only.

### `Generate PDF Button`
**Purpose**: Triggers PDF generation and opens the result URL in a new browser tab.
**Applicable**: Always visible; disabled while `generatePDFMutation.isPending`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleGeneratePDF}
  disabled={generatePDFMutation.isPending}
  className="rounded-xl border-2 border-brand-primary bg-white px-6 py-4 dark:bg-gray-900">
  {generatePDFMutation.isPending ? (
    <View className="flex-row items-center justify-center gap-2">
      <ActivityIndicator size="small" color="#7b1c1c" />
      <Text className="font-inter text-base font-semibold text-brand-primary">Generating PDF...</Text>
    </View>
  ) : (
    <View className="flex-row items-center justify-center gap-2">
      <MaterialIcons name="picture-as-pdf" size={20} color="#7b1c1c" />
      <Text className="font-inter text-base font-semibold text-brand-primary">Generate PDF</Text>
    </View>
  )}
</Pressable>
```

### `Accept Quotation Button`
**Purpose**: Accepts the quotation via the API; visible only when `canAcceptOrReject` is true.
**Applicable**: Disabled while either `acceptMutation.isPending` or `rejectMutation.isPending`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleAccept}
  disabled={acceptMutation.isPending || rejectMutation.isPending}
  className="rounded-xl bg-green-600 px-6 py-4 active:bg-green-700">
  {acceptMutation.isPending ? (
    <View className="flex-row items-center justify-center gap-2">
      <ActivityIndicator size="small" color="#ffffff" />
      <Text className="font-inter text-base font-semibold text-white">Accepting...</Text>
    </View>
  ) : (
    <View className="flex-row items-center justify-center gap-2">
      <MaterialIcons name="check-circle" size={20} color="#ffffff" />
      <Text className="font-inter text-base font-semibold text-white">Accept Quotation</Text>
    </View>
  )}
</Pressable>
```

### `Reject Quotation Button`
**Purpose**: Rejects the quotation via the API; visible only when `canAcceptOrReject` is true.
**Applicable**: Disabled while either `acceptMutation.isPending` or `rejectMutation.isPending`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleReject}
  disabled={acceptMutation.isPending || rejectMutation.isPending}
  className="rounded-xl bg-red-600 px-6 py-4 active:bg-red-700">
  {rejectMutation.isPending ? (
    <View className="flex-row items-center justify-center gap-2">
      <ActivityIndicator size="small" color="#ffffff" />
      <Text className="font-inter text-base font-semibold text-white">Rejecting...</Text>
    </View>
  ) : (
    <View className="flex-row items-center justify-center gap-2">
      <MaterialIcons name="cancel" size={20} color="#ffffff" />
      <Text className="font-inter text-base font-semibold text-white">Reject Quotation</Text>
    </View>
  )}
</Pressable>
```

## Error Handling
- `Loading` component blocks the screen during the initial fetch when no cached data exists.
- If `quotation` is `null` after loading, an `Alert` is rendered with a "Go Back" button.
- Query `error` renders an inline `Alert` above the content cards.
- Action errors (`handleAccept`, `handleReject`, `handleGeneratePDF`) are caught, extracted from `err.response?.data?.message`, and set to `errorMessage`.
- Both Accept and Reject buttons are disabled when either mutation is pending to prevent conflicting submissions.
- Success and error banners are cleared at the start of each action to avoid stale messages.
- `canAcceptOrReject` ensures the Accept / Reject buttons only appear for `pending` or `sent` statuses; completed quotations never show the action row.

## Navigation Flow
- Route path: `/(authenticated)/quotations/[id]`.
- Entry: pressing a quotation card on `/(authenticated)/quotations`.
- "Go Back" button on the error state ➞ `router.back()`.
- Accept / Reject / PDF actions stay on the detail screen and update the displayed data via `refetch()` and cache invalidation.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add a native PDF viewer (e.g. `expo-print` or `react-native-pdf`) so the PDF opens in-app on iOS and Android.
- Show a quotation activity timeline (sent → viewed → accepted).
- Allow clients to add a rejection reason/note when rejecting.
- Add email notification trigger after accepting or rejecting.
- Display a validity countdown timer when the quotation is close to expiry.
- Support sharing the quotation link or PDF via the native share sheet.
