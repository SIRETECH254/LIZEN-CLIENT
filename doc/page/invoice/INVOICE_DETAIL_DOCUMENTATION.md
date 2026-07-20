# Invoice Detail Screen Documentation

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
import { useLocalSearchParams, useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Loading } from '@/components/ui/Loading';
import { ThemedView } from '@/components/themed-view';
import { formatCurrency, formatDate } from '@/utils';
import { useGetInvoice, useGenerateInvoicePDF } from '@/tanstack/useInvoices';
import { useGetInvoicePayments } from '@/tanstack/usePayments';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Invoice hook:** `const { data, isLoading, error, refetch, isRefetching } = useGetInvoice(invoiceId);`
- **Payments hook:** `const { data: paymentsData } = useGetInvoicePayments(invoiceId);`
- **PDF mutation:** `const generatePDF = useGenerateInvoicePDF();`

**`useGetInvoice` hook (from `tanstack/useInvoices.ts`):**
```tsx
export const useGetInvoice = (invoiceId: string) => {
  return useQuery({
    queryKey: ['invoices', invoiceId],
    queryFn: async () => {
      const response = await invoiceAPI.getInvoice(invoiceId);
      return response.data;
    },
    enabled: !!invoiceId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

**`useGetInvoicePayments` hook (from `tanstack/usePayments.ts`):**
```tsx
export const useGetInvoicePayments = (invoiceId: string) => {
  return useQuery({
    queryKey: ['payments', 'invoice', invoiceId],
    queryFn: async () => {
      const response = await paymentAPI.getInvoicePayments(invoiceId);
      return response.data;
    },
    enabled: !!invoiceId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `invoiceId`
- **Route param:** extracted from Expo Router's dynamic segment.
```tsx
const { id: invoiceId } = useLocalSearchParams<{ id: string }>();
```

#### `invoice`
- **Derived invoice object:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const invoice = useMemo(() => {
  return data?.data?.invoice || data?.invoice || data?.data || data || null;
}, [data]);
```

#### `payments`
- **Derived payments array:** last 5 payments linked to this invoice.
```tsx
const payments = useMemo(() => {
  const raw = paymentsData?.data?.payments || paymentsData?.payments || paymentsData?.data || paymentsData || [];
  return raw.slice(0, 5);
}, [paymentsData]);
```

#### `remainingBalance`
- **Derived remaining balance:** calculated client-side from `totalAmount` minus `paidAmount`.
```tsx
const remainingBalance = useMemo(() => {
  return (invoice?.totalAmount || 0) - (invoice?.paidAmount || 0);
}, [invoice]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load invoice details';
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps an invoice status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'paid':           return 'success';
    case 'sent':           return 'info';
    case 'partially_paid': return 'warning';
    case 'overdue':        return 'error';
    default:               return 'default';
  }
};
```

### `getPaymentStatusVariant()`
**purpose:** Maps a payment status string to the corresponding `Badge` variant for payment history rows.

**function implementation:**
```tsx
const getPaymentStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed': return 'success';
    case 'pending':   return 'warning';
    case 'failed':    return 'error';
    default:          return 'default';
  }
};
```

### `getPaymentStatusIcon()`
**purpose:** Maps a payment status string to the corresponding `MaterialIcons` icon name.

**function implementation:**
```tsx
const getPaymentStatusIcon = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed': return 'check-circle';
    case 'pending':   return 'hourglass-empty';
    case 'failed':    return 'cancel';
    default:          return 'payment';
  }
};
```

### `getPaymentStatusColor()`
**purpose:** Maps a payment status string to the icon hex colour used inside payment history `Badge` elements.

**function implementation:**
```tsx
const getPaymentStatusColor = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed': return '#059669';
    case 'pending':   return '#f59e0b';
    case 'failed':    return '#dc2626';
    default:          return '#6b7280';
  }
};
```

### `handleMakePayment()`
**purpose:** Navigates to the payment initiate screen pre-populated with this invoice ID.

**function implementation:**
```tsx
const handleMakePayment = () => {
  router.push(`/(authenticated)/payments/initiate?invoiceId=${invoiceId}`);
};
```

### `handlePaymentPress()`
**purpose:** Navigates to the payment detail screen for a specific payment in the history list.

**function implementation:**
```tsx
const handlePaymentPress = (paymentId: string) => {
  router.push(`/(authenticated)/payments/${paymentId}`);
};
```

### `handleGeneratePDF()`
**purpose:** Triggers PDF generation and opens the result URL in the browser (web only).

**process:**
1. Calls `generatePDF.mutateAsync(invoiceId)`.
2. On success: calls `window.open(data.pdfUrl, '_blank')`.

**function implementation:**
```tsx
const handleGeneratePDF = async () => {
  try {
    const result = await generatePDF.mutateAsync(invoiceId);
    if (result?.data?.pdfUrl) {
      window.open(result.data.pdfUrl, '_blank');
    }
  } catch (error) {
    // error handled by mutation
  }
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

### `GET /api/invoices/:id`

#### Interface
```tsx
// invoiceId passed as a URL path segment.
// No request body.
```

#### Payload
```
No payload. invoiceId provided via URL path; auth via Authorization header.
```

#### API
```typescript
export const invoiceAPI = {
  getInvoice: (invoiceId: string) => api.get(`/api/invoices/${invoiceId}`),
  generatePDF: (invoiceId: string) => api.post(`/api/invoices/${invoiceId}/pdf`),
};
```

#### TanStack Hook
```tsx
export const useGetInvoice = (invoiceId: string) => {
  return useQuery({
    queryKey: ['invoices', invoiceId],
    queryFn: async () => {
      const response = await invoiceAPI.getInvoice(invoiceId);
      return response.data;
    },
    enabled: !!invoiceId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useGenerateInvoicePDF = () => {
  return useMutation({
    mutationFn: async (invoiceId: string) => {
      const response = await invoiceAPI.generatePDF(invoiceId);
      return response.data;
    },
  });
};
```

#### Contract
`data.data.invoice`, `data.invoice`, `data.data`, or `data` contains the invoice object (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "invoice": {
      "_id": "string",
      "invoiceNumber": "string",
      "status": "draft | sent | paid | partially_paid | overdue | cancelled",
      "subtotal": 0,
      "tax": 0,
      "discount": 0,
      "totalAmount": 0,
      "paidAmount": 0,
      "dueDate": "string",
      "createdAt": "string",
      "project": { "title": "string" },
      "items": [
        {
          "description": "string",
          "quantity": 0,
          "unitPrice": 0,
          "total": 0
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

### `GET /api/payments?invoiceId=:invoiceId`
Returns the most recent payments linked to this invoice; screen displays last 5.

### `POST /api/invoices/:id/pdf`
Generates the invoice PDF; returns `data.pdfUrl`; opened via `window.open` (web only).

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView` with `RefreshControl`.
- **Header:** invoice number (Poppins bold), status `Badge`, project name, "Download PDF" button (web only).
- **Financial summary card:** subtotal, tax, discount, total amount, paid amount, remaining balance — all formatted with `formatCurrency` in KES.
- **"Make Payment" button:** rendered when `remainingBalance > 0` AND `status !== 'cancelled'`; routes to payment initiate.
- **Invoice Items card:** table of line items with description, quantity, unit price, and total columns.
- **Payment History card:** up to 5 `Pressable` payment rows with status badge, amount, date, and method.
- **Notes card:** shown only when `invoice.notes` is non-empty.
- **Full-screen loading:** `Loading` component while `isLoading && !invoice`.
- **Error state:** inline `Alert` above sections.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  Invoice Number               │
│  [STATUS badge] Project name  │
│  [ Download PDF ]             │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  Financial Summary Card       │
│    Subtotal      KES x,xxx    │
│    Tax           KES x,xxx    │
│    Discount     -KES x,xxx    │
│    Total         KES x,xxx    │
│    Paid          KES x,xxx    │
│    Balance       KES x,xxx    │
│  [ Make Payment ]             │
├───────────────────────────────┤
│  Invoice Items Card           │
│    Item rows (desc, qty, amt) │
├───────────────────────────────┤
│  Payment History Card (last5) │
│    Payment row [STATUS] amt   │
├───────────────────────────────┤
│  Notes Card (if notes exist)  │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  INV-2025-001                                 │
│  [PARTIALLY PAID]  Website Redesign           │
│  [ Download PDF ]                             │
│                                               │
│  Financial Summary                            │
│  Subtotal                    KES 42,000       │
│  Tax (16%)                   KES  6,720       │
│  Discount                   -KES  3,720       │
│  Total Amount                KES 45,000       │
│  Paid Amount                 KES 20,000       │
│  Remaining Balance           KES 25,000       │
│                                               │
│  [ Make Payment ]                             │
│                                               │
│  Invoice Items                                │
│  Web Design    1 × 30,000   KES 30,000        │
│  Hosting       2 × 6,000    KES 12,000        │
│                                               │
│  Payment History                              │
│  ┌──────────────────────────────────────────┐ │
│  │ [COMPLETED] KES 20,000  Jun 1, 2025  [›]│ │
│  └──────────────────────────────────────────┘ │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is primarily read-only. Interactive elements are the Make Payment and Download PDF buttons, payment history row taps, and pull-to-refresh.

### `Make Payment Button`
**Purpose**: Navigates to the payment initiate screen pre-filled with this invoice ID.
**Applicable**: Shown only when `remainingBalance > 0` AND `status !== 'cancelled'`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleMakePayment}
  className="rounded-xl bg-brand-primary px-6 py-3">
  <Text className="font-inter text-base font-semibold text-white">Make Payment</Text>
</Pressable>
```

### `Payment History Row (Pressable)`
**Purpose**: Navigates to the payment detail screen for the selected payment.
**Applicable**: Each payment row in the Payment History card.

**Input implementation**:
```tsx
<Pressable
  onPress={() => handlePaymentPress(payment._id)}
  className="flex-row items-center justify-between py-2">
  {/* payment row contents */}
</Pressable>
```

### `Download PDF Button`
**Purpose**: Generates and opens the invoice PDF in the browser (web only).
**Applicable**: Shown on web platform; disabled while `generatePDF.isPending`.

**Input implementation**:
```tsx
<Pressable
  onPress={handleGeneratePDF}
  disabled={generatePDF.isPending}
  className="rounded-lg border border-brand-primary px-4 py-2">
  <Text className="font-inter text-sm font-semibold text-brand-primary">Download PDF</Text>
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the invoice data from the API.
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
- `Loading` component blocks the screen on initial load when no cached invoice is available.
- `remainingBalance` is computed client-side; negative values (over-payment edge case) render as KES 0.
- "Make Payment" button is hidden when invoice is cancelled to prevent payments on void documents.
- PDF generation errors are surfaced via the mutation's `error` state or a toast notification.

## Navigation Flow
- Route: `/(authenticated)/invoices/[id]`.
- Entry: invoice card press on `/(authenticated)/invoices` list.
- "Make Payment" button ➞ `/(authenticated)/payments/initiate?invoiceId=...`.
- Payment history row ➞ `/(authenticated)/payments/[id]`.
- Header back button ➞ `/(authenticated)/invoices` list.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add native PDF viewer for mobile platforms (not just web's `window.open`).
- Show all payment history with pagination (currently limited to 5).
- Display invoice timeline (created → sent → paid) as a visual stepper.
- Support emailing the invoice PDF directly from the app.
- Add overdue countdown badge when `dueDate` is past and status is not paid.
