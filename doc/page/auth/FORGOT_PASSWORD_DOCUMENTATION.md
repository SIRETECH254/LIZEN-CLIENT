# Forgot Password Screen Documentation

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
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on forgot-password screen:** `const { forgotPassword, isLoading, error, clearError } = useAuth();`

**`forgotPassword` function (from `AuthContext.tsx`):**
```tsx
const forgotPassword = async (email: string): Promise<AuthResult> => {
  try {
    await authAPI.forgotPassword(email);
    console.log('Password reset instructions sent to your email!');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to send reset email';
    console.error('Failed to send reset email:', errorMessage);
    return { success: false, error: errorMessage };
  }
};
```

#### `Redux`
- **Redux slice:** `redux/slices/authSlice.ts` stores `isLoading` and `error` that the screen can surface.

**`isLoading` selector reused via `useAuth`:**
```tsx
const isLoading = useSelector((state: RootState) => state.auth.isLoading);
```

### Form State

#### `email`
- **Email state:** string for the user's email address.
```tsx
const [email, setEmail] = useState('')
```

#### `isSubmitting`
- **Submission state:** boolean to track if the request is currently in progress.
```tsx
const [isSubmitting, setIsSubmitting] = useState(false)
```

#### `inlineMessage`
- **Inline message state:** stores local success or error messages to display in the UI.
```tsx
const [inlineMessage, setInlineMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
```

## Functions Involved

### `handleInputChange()`
**purpose:** Clears any existing error messages whenever the user edits the email field.

**process:**
1. Checks if there is a global authentication error from Redux and clears it if present.
2. Resets the local `inlineMessage` to `null`.

**function implementation:**
```tsx
const handleInputChange = useCallback(() => {
  if (error) {
    clearError();
  }
  setInlineMessage(null);
}, [error, clearError]);
```

### `handleSubmit()`
**purpose:** Validates the email input, calls the `forgotPassword` function from context, and updates the status message based on the outcome.

**process:**
1. Trims the email input.
2. If empty, sets `inlineMessage` to an error and returns early.
3. Resets `inlineMessage` and sets `isSubmitting` to `true`.
4. Calls `forgotPassword(trimmedEmail)`.
5. On failure, sets an error `inlineMessage`.
6. On success, sets a success `inlineMessage` instructing the user to check their inbox.
7. In the `finally` block, sets `isSubmitting` to `false`.

**function implementation:**
```tsx
const handleSubmit = useCallback(async () => {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    setInlineMessage({ type: 'error', text: 'Please enter your email address.' });
    return;
  }

  setInlineMessage(null);
  setIsSubmitting(true);

  try {
    const result = await forgotPassword(trimmedEmail);
    if (!result.success) {
      setInlineMessage({ type: 'error', text: result.error ?? 'Unable to send reset link' });
      return;
    }

    setInlineMessage({
      type: 'success',
      text: 'Check your inbox for password reset instructions.',
    });
  } catch {
    setInlineMessage({ type: 'error', text: 'Unexpected error. Please try again.' });
  } finally {
    setIsSubmitting(false);
  }
}, [email, forgotPassword]);
```

### `handleBackToLogin()`
**purpose:** Navigates the user back to the sign-in screen.

**function implementation:**
```tsx
const handleBackToLogin = useCallback(() => {
  setInlineMessage(null);
  router.push('/(public)/login');
}, [router]);
```

### `canSubmit`
**purpose:** A memoized boolean that determines whether the form is ready for submission.

**process:**
1. Trims the email to ensure whitespace-only input is caught.
2. Checks the email field is non-empty.
3. Ensures no submission is currently in progress.
4. Ensures the authentication context isn't already loading.

**function implementation:**
```tsx
const canSubmit = useMemo(
  () => Boolean(email.trim()) && !isSubmitting && !isLoading,
  [email, isSubmitting, isLoading],
)
```

## API Integration

### `POST /api/auth/forgot-password`

#### Interface
```tsx
// No dedicated interface — takes a plain email string.
// email: string
```

#### Payload
```json
{
  "email": "string"
}
```

#### API
```typescript
export const authAPI = {
  forgotPassword: (email: string) => api.post('/api/auth/forgot-password', { email }),
}
```

#### Auth Function
```tsx
const forgotPassword = async (email: string): Promise<AuthResult> => {
  try {
    await authAPI.forgotPassword(email);
    console.log('Password reset instructions sent to your email!');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to send reset email';
    console.error('Failed to send reset email:', errorMessage);
    return { success: false, error: errorMessage };
  }
};
```

#### Contract
`data` contains a confirmation message string; no token exchange occurs.

#### Response
```json
{
  "success": true,
  "message": "Password reset instructions sent to your email"
}
```

#### Token Handling
No token exchange occurs. The backend sends reset instructions to the provided email address.

#### Error Handling
API returns a message in `response.data.message`; fallback to a generic error string if unavailable.

## UI Structure
- **Screen shell:** `KeyboardAvoidingView` wrapping a `ScrollView` with background color and padding from NativeWind.
- **Typography:** plain `Text` from React Native with Tailwind utility classes for styling.
- **Layout helpers:** Stacked `View` containers for consistent vertical rhythm and responsive spacing.
- **Branding:** Tailwind + NativeWind classes (brand reds `#7b1c1c`, spacing, rounded corners) consistent with the design system.
- **Feedback:** Inline success or error banners appear beneath the form using `form-message-success` and `form-message-error` utility classes.

## Planned Layout
```
┌───────────────────────────────┐
│            Header             │
│    "Forgot password?"         │
├───────────────────────────────┤
│        Subtitle / Copy        │
│  ("Enter your email address") │
├───────────────────────────────┤
│        Email TextInput        │
├───────────────────────────────┤
│   Primary Submit Button       │
├───────────────────────────────┤
│  Inline success / error text  │
├───────────────────────────────┤
│   Back to login link/button   │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│            White / themed background          │
│                                               │
│  SIRE TECH                                    │
│  Forgot password?                             │
│  Enter your email and we'll send reset        │
│  instructions.                                │
│                                               │
│  Email  [______________________________]      │
│                                               │
│        [  Send reset link (brand-primary) ]   │
│                                               │
│  Inline success / error text (if any)         │
│                                               │
│  ← Back to sign in                            │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Email Field`
**Purpose**: Collects the user's email address to send password reset instructions.
**Applicable**: Uses `autoCapitalize="none"`, `keyboardType="email-address"`, and `autoComplete="email"` for better UX.

**Input implementation**:
```tsx
<View className="w-full space-y-2">
  <Text className="form-label">Email</Text>
  <TextInput
    value={email}
    onChangeText={(value) => {
      setEmail(value);
      handleInputChange();
    }}
    autoCapitalize="none"
    autoComplete="email"
    keyboardType="email-address"
    placeholder="client@example.com"
    className="form-input"
  />
</View>
```

### `Submit Button`
**Purpose**: Triggers the forgot-password API request.
**Applicable**: Disables when submission is in progress or the email field is empty.

**Input implementation**:
```tsx
<Pressable
  onPress={handleSubmit}
  disabled={!canSubmit}
  className="mt-6 w-full items-center justify-center rounded-xl bg-brand-primary py-3 disabled:bg-disabled"
>
  {isSubmitting || isLoading ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Text className="text-base font-semibold text-white">Send reset link</Text>
  )}
</Pressable>
```

## Error Handling
- Client-side validation blocks submission when the email field is empty.
- `handleInputChange` clears stale errors as soon as the user edits the field.
- `useAuth` surfaces API failures so the screen can show a human-friendly message.
- Success responses render a `form-message-success` banner instructing the user to check their inbox.
- Error responses render a `form-message-error` banner with the API or fallback message.

## Navigation Flow
- Route: `/(public)/forgot-password`.
- Entry points:
  - Login screen's "Forgot password?" link (`/(public)/login`).
  - Any guarded flow that needs password assistance.
- On success, the user remains on the page with the success banner; no automatic redirect.
- Secondary navigation:
  - "Back to sign in" CTA ➞ `/(public)/login`.
  - Future "Didn't receive email?" link can trigger resends.

## Future Enhancements
- Add resend and support links when rate-limiting or delivery failures occur.
- Capture analytics (form submits, error reasons) for product feedback.
- Localize copy and validation messaging as part of the broader internationalization effort.
- Extend the flow to handle phone-based recovery once the backend supports SMS resets.
- Display a countdown before allowing the user to resend the reset link.
