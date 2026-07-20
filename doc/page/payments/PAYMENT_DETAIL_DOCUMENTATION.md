# Payment Detail Screen Documentation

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
import { useGetPayment } from '@/tanstack/usePayments';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Hook usage on payment detail screen:** `const { data, isLoading, error, refetch, isRefetching } = useGetPayment(paymentId);`

**`useGetPayment` hook (from `tanstack/usePayments.ts`):**
```tsx
export const useGetPayment = (paymentId: string) => {
  return useQuery({
    queryKey: ['payments', paymentId],
    queryFn: async () => {
      const response = await paymentAPI.getPayment(paymentId);
      return response.data;
    },
    enabled: !!paymentId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

### Form State

#### `paymentId`
- **Route param:** extracted from Expo Router's dynamic segment.
```tsx
const { id: paymentId } = useLocalSearchParams<{ id: string }>();
```

#### `payment`
- **Derived payment object:** normalised from the TanStack Query response with multiple shape fallbacks.
```tsx
const payment = useMemo(() => {
  return data?.data?.payment || data?.payment || data?.data || data || null;
}, [data]);
```

#### `errorMessage`
- **Derived error string:** extracts a human-readable message from the TanStack Query error object.
```tsx
const errorMessage =
  (error as any)?.response?.data?.message ??
  (error as Error)?.message ??
  'Failed to load payment details';
```

## Functions Involved

### `getStatusVariant()`
**purpose:** Maps a payment status string to the corresponding `Badge` variant.

**function implementation:**
```tsx
const getStatusVariant = (status: string) => {
  switch (status?.toLowerCase()) {
    case 'completed': return 'success';
    case 'pending':   return 'warning';
    case 'failed':    return 'error';
    default:          return 'default';
  }
};
```

### `handleViewInvoice()`
**purpose:** Navigates to the invoice detail screen for the invoice linked to this payment.

**function implementation:**
```tsx
const handleViewInvoice = () => {
  const invoiceId = payment?.invoice?._id || payment?.invoiceId;
  if (invoiceId) {
    router.push(`/(authenticated)/invoices/${invoiceId}`);
  }
};
```

### `handleBackToInvoice()`
**purpose:** Alias for `handleViewInvoice`; used on a dedicated "Back to Invoice" button at the bottom of the screen.

**function implementation:**
```tsx
const handleBackToInvoice = () => {
  const invoiceId = payment?.invoice?._id || payment?.invoiceId;
  if (invoiceId) {
    router.push(`/(authenticated)/invoices/${invoiceId}`);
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

### `GET /api/payments/:id`

#### Interface
```tsx
// paymentId passed as a URL path segment.
// No request body.
```

#### Payload
```
No payload. paymentId provided via URL path; auth via Authorization header.
```

#### API
```typescript
export const paymentAPI = {
  getPayment: (paymentId: string) => api.get(`/api/payments/${paymentId}`),
};
```

#### TanStack Hook
```tsx
export const useGetPayment = (paymentId: string) => {
  return useQuery({
    queryKey: ['payments', paymentId],
    queryFn: async () => {
      const response = await paymentAPI.getPayment(paymentId);
      return response.data;
    },
    enabled: !!paymentId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};
```

#### Contract
`data.data.payment`, `data.payment`, `data.data`, or `data` contains the payment object (multiple shape fallbacks).

#### Response
```json
{
  "success": true,
  "data": {
    "payment": {
      "_id": "string",
      "paymentNumber": "string",
      "status": "pending | completed | failed",
      "method": "mpesa | paystack",
      "amount": 0,
      "transactionId": "string",
      "reference": "string",
      "notes": "string",
      "createdAt": "string",
      "invoice": {
        "_id": "string",
        "invoiceNumber": "string"
      },
      "metadata": {
        "phoneNumber": "string",
        "MpesaReceiptNumber": "string",
        "CheckoutRequestID": "string",
        "email": "string",
        "paystackReference": "string"
      }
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
- **Header:** payment number (Poppins bold), status `Badge`, created date.
- **Transaction Details card:** amount (`formatCurrency` in KES), date (`formatDate`), payment number, transaction ID, reference — all via `InfoRow`.
- **Invoice Reference card:** linked invoice number with "View Invoice" `Pressable` button.
- **Payment Method Details card:** content varies by method:
  - **M-Pesa:** phone number from `metadata.phoneNumber`, M-Pesa receipt from `metadata.MpesaReceiptNumber`, checkout request ID from `metadata.CheckoutRequestID`.
  - **Paystack:** payer email from `metadata.email`, Paystack reference from `metadata.paystackReference`.
- **Notes card:** shown only when `payment.notes` is non-empty.
- **"Back to Invoice" button:** at the bottom; routes to the linked invoice detail.
- **Full-screen loading:** `Loading` component while `isLoading && !payment`.
- **Error state:** inline `Alert` above sections.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  Payment Number               │
│  [STATUS badge]  Date         │
├───────────────────────────────┤
│  Inline error Alert (if any)  │
├───────────────────────────────┤
│  Transaction Details Card     │
│    Amount        KES x,xxx    │
│    Date          Jun 1, 2025  │
│    Payment No.   PAY-001      │
│    Transaction   TX-abc123    │
│    Reference     REF-xyz      │
├───────────────────────────────┤
│  Invoice Reference Card       │
│    Invoice No.   INV-001      │
│    [ View Invoice ]           │
├───────────────────────────────┤
│  Payment Method Details Card  │
│    (M-Pesa or Paystack rows)  │
├───────────────────────────────┤
│  Notes Card (if notes exist)  │
├───────────────────────────────┤
│  [ Back to Invoice ]          │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  PAY-2025-001                                 │
│  [COMPLETED]                  Jun 1, 2025     │
│                                               │
│  Transaction Details                          │
│  💰 Amount          KES 20,000                │
│  📅 Date            Jun 1, 2025              │
│  🔢 Payment No.     PAY-2025-001              │
│  🔑 Transaction     MP25AB1234               │
│  🗒  Reference       REF-INV001              │
│                                               │
│  Invoice Reference                            │
│  📄 Invoice No.     INV-2025-001              │
│                     [ View Invoice ]          │
│                                               │
│  Payment Method — M-Pesa                      │
│  📱 Phone           +254712345678             │
│  🧾 Receipt         MP25AB1234               │
│  🆔 Checkout ID     ws_CO_12345678           │
│                                               │
│  [ Back to Invoice ]                          │
└───────────────────────────────────────────────┘
```

## Form Inputs
This screen is read-only — no form inputs. Interactive elements are navigation controls and pull-to-refresh only.

### `View Invoice Button`
**Purpose**: Navigates to the invoice detail screen linked to this payment.
**Applicable**: Always enabled when `invoice._id` is available.

**Input implementation**:
```tsx
<Pressable
  onPress={handleViewInvoice}
  className="rounded-lg bg-brand-primary px-4 py-2">
  <Text className="font-inter text-sm font-semibold text-white">View Invoice</Text>
</Pressable>
```

### `Back to Invoice Button`
**Purpose**: Returns to the invoice detail screen from the bottom of the payment detail.
**Applicable**: Shown when `invoice._id` is available.

**Input implementation**:
```tsx
<Pressable
  onPress={handleBackToInvoice}
  className="rounded-xl border border-brand-primary px-6 py-3">
  <Text className="font-inter text-base font-semibold text-brand-primary">Back to Invoice</Text>
</Pressable>
```

### `Pull-to-Refresh`
**Purpose**: Re-fetches the payment data from the API.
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
- `Loading` component blocks the screen on initial load when no cached payment is available.
- Payment method details gracefully fall back to `'—'` for any missing `metadata` field.
- Notes card is conditionally hidden when `payment.notes` is empty to avoid blank sections.

## Navigation Flow
- Route: `/(authenticated)/payments/[id]`.
- Entry: payment card press on `/(authenticated)/payments` list, or payment history row on invoice detail.
- "View Invoice" / "Back to Invoice" buttons ➞ `/(authenticated)/invoices/[invoiceId]`.
- Header back button ➞ previous screen in the navigation stack.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add payment receipt download (PDF) for completed payments.
- Show payment timeline (initiated → processing → completed/failed).
- Display map or geolocation info for M-Pesa transactions where available.
- Support dispute or refund request flow directly from this screen.
- Add copy-to-clipboard for transaction ID and reference fields.
