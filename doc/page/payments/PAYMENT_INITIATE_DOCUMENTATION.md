# Payment Initiate Screen Documentation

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
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Picker } from '@react-native-picker/picker';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useGetInvoice } from '@/tanstack/useInvoices';
import { useInitiatePayment } from '@/tanstack/usePayments';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Invoice hook:** `const { data: invoiceData } = useGetInvoice(invoiceId || '');`
- **Payment mutation:** `const initiatePayment = useInitiatePayment();`

**`useInitiatePayment` hook (from `tanstack/usePayments.ts`):**
```tsx
export const useInitiatePayment = () => {
  return useMutation({
    mutationFn: async (paymentData: InitiatePaymentPayload) => {
      const response = await paymentAPI.initiatePayment(paymentData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });
};
```

### Form State

#### `invoiceId`
- **Query param:** extracted from Expo Router search params; passed to `useGetInvoice` and included in the payment payload.
```tsx
const { invoiceId } = useLocalSearchParams<{ invoiceId?: string }>();
```

#### `paymentMethod`
- **Selected payment method:** `'mpesa'` or `'paystack'`; drives which additional fields are shown and which payload fields are sent.
```tsx
const [paymentMethod, setPaymentMethod] = useState<'mpesa' | 'paystack'>('mpesa');
```

#### `phoneNumber`
- **M-Pesa phone number:** string; required when `paymentMethod === 'mpesa'`. Must be a valid Safaricom number.
```tsx
const [phoneNumber, setPhoneNumber] = useState('');
```

#### `email`
- **Paystack payer email:** string; required when `paymentMethod === 'paystack'`.
```tsx
const [email, setEmail] = useState('');
```

#### `amount`
- **Payment amount:** string (converted to number on submit); pre-filled with the invoice's remaining balance via `useEffect`.
```tsx
const [amount, setAmount] = useState('');
```

#### `inlineStatus`
- **Inline status state:** stores success or error feedback to display in the UI.
```tsx
const [inlineStatus, setInlineStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
```

## Functions Involved

### `prefillAmount` (useEffect)
**purpose:** Pre-fills the `amount` field with the invoice's remaining balance when invoice data loads.

**process:**
1. Runs whenever `invoiceData` changes.
2. Extracts `invoice.totalAmount` and `invoice.paidAmount` from the response.
3. Computes `remaining = totalAmount - paidAmount`.
4. Sets `amount` to `remaining.toString()` if `remaining > 0`.

**function implementation:**
```tsx
useEffect(() => {
  const invoice = invoiceData?.data?.invoice || invoiceData?.invoice || invoiceData?.data;
  if (invoice) {
    const remaining = (invoice.totalAmount || 0) - (invoice.paidAmount || 0);
    if (remaining > 0) {
      setAmount(remaining.toString());
    }
  }
}, [invoiceData]);
```

### `handleSubmit()`
**purpose:** Runs client-side validation, calls the payment initiation mutation, and navigates to the payment status screen.

**process:**
1. Clears `inlineStatus`.
2. Validates `invoiceId` is present.
3. Validates `amount` is a positive number.
4. Validates `phoneNumber` (non-empty) if `paymentMethod === 'mpesa'`.
5. Validates `email` (non-empty) if `paymentMethod === 'paystack'`.
6. If any validation fails, sets `inlineStatus` with type `'error'` and returns early.
7. Builds the payload: `{ invoiceId, amount: parseFloat(amount), method: paymentMethod, payerPhone? (mpesa), payerEmail? (paystack) }`.
8. Calls `initiatePayment.mutateAsync(payload)`.
9. On success: `router.replace` to `/(authenticated)/payments/status?paymentId=...&checkoutId=...` (M-Pesa includes `checkoutId`).
10. On error: sets error `inlineStatus` from `error.response?.data?.message` or fallback.

**function implementation:**
```tsx
const handleSubmit = async () => {
  setInlineStatus(null);

  if (!invoiceId) {
    setInlineStatus({ type: 'error', message: 'Invoice ID is required' });
    return;
  }

  const parsedAmount = parseFloat(amount);
  if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
    setInlineStatus({ type: 'error', message: 'Please enter a valid amount' });
    return;
  }

  if (paymentMethod === 'mpesa' && !phoneNumber.trim()) {
    setInlineStatus({ type: 'error', message: 'Phone number is required for M-Pesa' });
    return;
  }

  if (paymentMethod === 'paystack' && !email.trim()) {
    setInlineStatus({ type: 'error', message: 'Email is required for Paystack' });
    return;
  }

  const payload: any = {
    invoiceId,
    amount: parsedAmount,
    method: paymentMethod,
  };

  if (paymentMethod === 'mpesa') payload.payerPhone = phoneNumber.trim();
  if (paymentMethod === 'paystack') payload.payerEmail = email.trim();

  try {
    const result = await initiatePayment.mutateAsync(payload);
    const paymentId = result?.data?.payment?._id;
    const checkoutId = result?.data?.checkoutRequestId;

    const params = new URLSearchParams({ paymentId });
    if (checkoutId) params.append('checkoutId', checkoutId);

    router.replace(`/(authenticated)/payments/status?${params.toString()}`);
  } catch (error: any) {
    const message = error.response?.data?.message || 'Payment initiation failed';
    setInlineStatus({ type: 'error', message });
  }
};
```

### `isBusy`
**purpose:** A derived boolean that gates the submit button to prevent double submissions.

**function implementation:**
```tsx
const isBusy = initiatePayment.isPending;
```

## API Integration

### `POST /api/payments/initiate`

#### Interface
```tsx
interface InitiatePaymentPayload {
  invoiceId: string;
  amount: number;
  method: 'mpesa' | 'paystack';
  payerPhone?: string; // required for mpesa
  payerEmail?: string; // required for paystack
}
```

#### Payload
```json
{
  "invoiceId": "string",
  "amount": 0,
  "method": "mpesa | paystack",
  "payerPhone": "string (mpesa only)",
  "payerEmail": "string (paystack only)"
}
```

#### API
```typescript
export const paymentAPI = {
  initiatePayment: (paymentData: InitiatePaymentPayload) =>
    api.post('/api/payments/initiate', paymentData),
};
```

#### TanStack Hook
```tsx
export const useInitiatePayment = () => {
  return useMutation({
    mutationFn: async (paymentData: InitiatePaymentPayload) => {
      const response = await paymentAPI.initiatePayment(paymentData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
    },
  });
};
```

#### Contract
`data.data.payment._id` is the new payment ID; `data.data.checkoutRequestId` (M-Pesa only) is passed to the status screen for real-time tracking.

#### Response
```json
{
  "success": true,
  "data": {
    "payment": {
      "_id": "string",
      "status": "pending",
      "method": "mpesa | paystack",
      "amount": 0
    },
    "checkoutRequestId": "string (mpesa only)"
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
API errors from `mutateAsync` are caught and displayed via `inlineStatus` using `error.response?.data?.message` or a fallback string.

## UI Structure
- **Screen shell:** `KeyboardAvoidingView` with `behavior="padding"` on iOS / `"height"` on Android, wrapping a `ScrollView`.
- **Header:** Poppins bold "Initiate Payment" title; invoice number subtitle (from `useGetInvoice`).
- **Invoice summary row:** shows invoice number and remaining balance to give context before payment.
- **Payment Method Picker:** `@react-native-picker/picker` `Picker` component with M-Pesa and Paystack options.
- **M-Pesa section (conditional):** `TextInput` for `phoneNumber` with `keyboardType="phone-pad"`.
- **Paystack section (conditional):** `TextInput` for `email` with `keyboardType="email-address"`.
- **Amount field:** `TextInput` for `amount` with `keyboardType="numeric"`; pre-filled from remaining balance.
- **Inline status banner:** success (green) or error (red) displayed below the form fields.
- **Submit button:** shows `ActivityIndicator` while `isBusy`; disabled while `isBusy`.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "Initiate Payment" title     │
│  Invoice: INV-001  Bal: x,xxx │
├───────────────────────────────┤
│  Payment Method               │
│  [ M-Pesa ▼ ]                 │
├───────────────────────────────┤
│  Phone Number (if M-Pesa)     │
│  [____________________]       │
│  — or —                       │
│  Email (if Paystack)          │
│  [____________________]       │
├───────────────────────────────┤
│  Amount (KES)                 │
│  [____________________]       │
├───────────────────────────────┤
│  Inline status (if any)       │
├───────────────────────────────┤
│    [ Pay Now ]                │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  Initiate Payment                             │
│  INV-2025-001  •  Balance: KES 25,000         │
│                                               │
│  Payment Method                               │
│  ┌──────────────────────────────────────┐     │
│  │ M-Pesa                            ▼ │     │
│  └──────────────────────────────────────┘     │
│                                               │
│  Phone Number *                               │
│  [+254712345678_____________________]         │
│                                               │
│  Amount (KES) *                               │
│  [25000______________________________]        │
│                                               │
│  ❌ Phone number is required for M-Pesa       │
│                                               │
│  [ Pay Now ]                                  │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Payment Method Picker`
**Purpose**: Selects between M-Pesa and Paystack; controls which conditional field is shown.
**Applicable**: Always enabled; changes `paymentMethod` state.

**Input implementation**:
```tsx
<Picker
  selectedValue={paymentMethod}
  onValueChange={(value) => setPaymentMethod(value as 'mpesa' | 'paystack')}
  style={pickerStyle}>
  <Picker.Item label="M-Pesa" value="mpesa" />
  <Picker.Item label="Paystack" value="paystack" />
</Picker>
```

### `Phone Number Field`
**Purpose**: Collects the payer's Safaricom phone number for M-Pesa STK push.
**Applicable**: Shown only when `paymentMethod === 'mpesa'`; `keyboardType="phone-pad"`.

**Input implementation**:
```tsx
<TextInput
  value={phoneNumber}
  onChangeText={(v) => { setPhoneNumber(v); setInlineStatus(null); }}
  placeholder="+254712345678"
  keyboardType="phone-pad"
  className="form-input"
  editable={!isBusy}
/>
```

### `Email Field`
**Purpose**: Collects the payer's email address for Paystack checkout.
**Applicable**: Shown only when `paymentMethod === 'paystack'`; `keyboardType="email-address"`.

**Input implementation**:
```tsx
<TextInput
  value={email}
  onChangeText={(v) => { setEmail(v); setInlineStatus(null); }}
  placeholder="payer@example.com"
  keyboardType="email-address"
  autoCapitalize="none"
  className="form-input"
  editable={!isBusy}
/>
```

### `Amount Field`
**Purpose**: Collects the payment amount; pre-filled with the invoice's remaining balance.
**Applicable**: `keyboardType="numeric"`; disabled while `isBusy`.

**Input implementation**:
```tsx
<TextInput
  value={amount}
  onChangeText={(v) => { setAmount(v); setInlineStatus(null); }}
  placeholder="0"
  keyboardType="numeric"
  className="form-input"
  editable={!isBusy}
/>
```

### `Pay Now Button`
**Purpose**: Triggers payment initiation mutation after validation.
**Applicable**: Disabled while `isBusy`; shows `ActivityIndicator` during submission.

**Input implementation**:
```tsx
<Pressable
  onPress={handleSubmit}
  disabled={isBusy}
  className="btn btn-primary">
  {isBusy ? (
    <ActivityIndicator color="#ffffff" />
  ) : (
    <Text className="btn-text btn-text-primary">Pay Now</Text>
  )}
</Pressable>
```

## Error Handling
- All validation runs before the API call; each failure sets `inlineStatus` with type `'error'` and returns early.
- `invoiceId` absence (direct navigation without param) blocks submission with a clear error message.
- Amount is parsed with `parseFloat`; NaN and zero values are caught by the validation guard.
- API errors are caught and displayed via `inlineStatus` from `error.response?.data?.message`.
- Editing any field clears `inlineStatus` immediately to avoid stale messages.
- `isBusy` disables the submit button during the pending mutation to prevent double-submission.
- TanStack Query cache for `payments` and `invoices` is invalidated on successful initiation to reflect the new pending payment.

## Navigation Flow
- Route: `/(authenticated)/payments/initiate`.
- Entry: "Make Payment" button on `/(authenticated)/invoices/[id]` with `?invoiceId=...` query param.
- On success: `router.replace` ➞ `/(authenticated)/payments/status?paymentId=...&checkoutId=...` (M-Pesa) or without `checkoutId` (Paystack).
- Header back button ➞ returns to the invoice detail screen.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add instalment payment support (partial amounts pre-populated from a selection).
- Display a fee breakdown (M-Pesa or Paystack transaction charges) before confirmation.
- Add a confirmation modal before submitting to prevent accidental payments.
- Support saving preferred payment method for faster checkout on repeat payments.
- Add card payment via Paystack's card collection flow in addition to the standard checkout.
