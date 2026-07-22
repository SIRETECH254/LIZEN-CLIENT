# Reset Password Screen Documentation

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
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on reset-password screen:** `const { resetPassword, isLoading, error, clearError } = useAuth();`

**`resetPassword` function (from `AuthContext.tsx`):**
```tsx
const resetPassword = async (
  token: string,
  newPassword: string
): Promise<AuthResult> => {
  try {
    await authAPI.resetPassword(token, newPassword);
    console.log('Password reset successfully!');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to reset password';
    console.error('Failed to reset password:', errorMessage);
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

### Dynamic Route Param

#### `token`
- **Route param:** extracted from the dynamic segment `[token]` via `useLocalSearchParams`.
```tsx
const { token } = useLocalSearchParams<{ token: string }>();
```

## Form State

#### `password`
- **Password state:** string for the user's new password.
```tsx
const [password, setPassword] = useState('')
```

#### `confirmPassword`
- **Confirm password state:** string to confirm the new password (not sent to the API).
```tsx
const [confirmPassword, setConfirmPassword] = useState('')
```

#### `isPasswordVisible`
- **Password visibility state:** boolean to toggle password field visibility.
```tsx
const [isPasswordVisible, setIsPasswordVisible] = useState(false)
```

#### `isConfirmPasswordVisible`
- **Confirm password visibility state:** boolean to toggle confirm password field visibility.
```tsx
const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false)
```

#### `isSubmitting`
- **Submission state:** boolean to track if the reset request is currently in progress.
```tsx
const [isSubmitting, setIsSubmitting] = useState(false)
```

#### `inlineMessage`
- **Inline message state:** stores local success or error messages to display in the UI.
```tsx
const [inlineMessage, setInlineMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
```

## Functions Involved

### `clearInlineMessage()`
**purpose:** Clears banners and Redux auth errors when inputs change.

**process:**
1. Checks if there is a global authentication error from Redux and clears it if present.
2. Resets the local `inlineMessage` to `null`.

**function implementation:**
```tsx
const clearInlineMessage = useCallback(() => {
  if (error) {
    clearError();
  }
  setInlineMessage(null);
}, [error, clearError]);
```

### `handleSubmit()`
**purpose:** Orchestrates validation and the API call to reset the user's password.

**process:**
1. Guards against a missing or invalid token; sets an error `inlineMessage` and returns early.
2. Checks both password fields are non-empty.
3. Validates that `password === confirmPassword`; sets an error `inlineMessage` on mismatch.
4. Sets `isSubmitting` to `true` and clears `inlineMessage`.
5. Calls `resetPassword(token, password)`.
6. On failure, sets an error `inlineMessage` with the API message or fallback.
7. On success, sets a success `inlineMessage` and navigates to `/(public)/login` after a 1500 ms delay.
8. In the `finally` block, sets `isSubmitting` to `false`.

**function implementation:**
```tsx
const handleSubmit = useCallback(async () => {
  if (!token) {
    setInlineMessage({ type: 'error', text: 'Reset link is missing or invalid.' });
    return;
  }

  if (!password || !confirmPassword) {
    setInlineMessage({ type: 'error', text: 'Enter and confirm your new password.' });
    return;
  }

  if (password !== confirmPassword) {
    setInlineMessage({ type: 'error', text: 'Passwords do not match.' });
    return;
  }

  setIsSubmitting(true);
  setInlineMessage(null);

  try {
    const result = await resetPassword(token, password);
    if (!result.success) {
      setInlineMessage({
        type: 'error',
        text: result.error ?? 'Unable to reset password.',
      });
      return;
    }

    setInlineMessage({
      type: 'success',
      text: 'Password updated! Redirecting to sign in…',
    });

    setTimeout(() => router.replace('/(public)/login'), 1500);
  } catch {
    setInlineMessage({
      type: 'error',
      text: 'Unexpected error. Please try again.',
    });
  } finally {
    setIsSubmitting(false);
  }
}, [token, password, confirmPassword, resetPassword, router]);
```

### `handleNavigateToLogin()`
**purpose:** Clears state and routes back to the login screen.

**function implementation:**
```tsx
const handleNavigateToLogin = useCallback(() => {
  setInlineMessage(null);
  router.push('/(public)/login');
}, [router]);
```

### `isBusy`
**purpose:** A derived boolean combining loading states to gate the submit button and prevent double submits.

**function implementation:**
```tsx
const isBusy = isLoading || isSubmitting;
```

## API Integration

### `POST /api/auth/reset-password/:token`

#### Interface
```tsx
// No dedicated interface — token arrives via route param; only newPassword is sent.
// token: string (route param)
// newPassword: string
```

#### Payload
```json
{
  "newPassword": "string"
}
```

#### API
```typescript
export const authAPI = {
  resetPassword: (token: string, newPassword: string) =>
    api.post(`/api/auth/reset-password/${token}`, { newPassword }),
}
```

#### Auth Function
```tsx
const resetPassword = async (
  token: string,
  newPassword: string
): Promise<AuthResult> => {
  try {
    await authAPI.resetPassword(token, newPassword);
    console.log('Password reset successfully!');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to reset password';
    console.error('Failed to reset password:', errorMessage);
    return { success: false, error: errorMessage };
  }
};
```

#### Contract
`confirmPassword` is intentionally omitted from the payload — only `newPassword` is sent.

#### Response
```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

#### Token Handling
No new auth tokens are issued. The user must log in again after a successful reset.

#### Error Handling
API returns a message in `response.data.message`; fallback to a generic error string if unavailable. An expired or invalid `token` param returns an error from the server.

## UI Structure
- **Screen shell:** full-height `View` with Tailwind classes for spacing/background (`flex-1 bg-white`).
- **Keyboard handling:** `KeyboardAvoidingView` + `ScrollView` for mobile ergonomics (mirrors login/forgot-password).
- **Content layout:** header title + subtitle, stacked form inputs, status banner, submit button, and a secondary back-to-login link.
- **Branding:** Tailwind + NativeWind classes (brand reds `#7b1c1c` for icons, spacing, rounded corners) consistent with the design system.
- **Form utilities:** Uses shared form classes (`form-label`, `form-input`, `form-message-error`, `form-message-success`) and button classes (`btn`, `btn-primary`, `btn-text`, `btn-text-primary`).

## Planned Layout
```
┌───────────────────────────────┐
│            Header             │
│    "Reset your password"      │
├───────────────────────────────┤
│        Subtitle / Copy        │
│   ("Enter your new password") │
├───────────────────────────────┤
│     New Password TextInput    │
├───────────────────────────────┤
│  Confirm Password TextInput   │
├───────────────────────────────┤
│      Primary Submit Button    │
├───────────────────────────────┤
│  Inline success / error text  │
├───────────────────────────────┤
│   Back to sign in link        │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│            White / themed background          │
│                                               │
│  SIRE TECH                                    │
│  Reset your password                          │
│  Enter your new password below.               │
│                                               │
│  New password  [____________________] (👁)    │
│  Confirm       [____________________] (👁)    │
│                                               │
│        [  Reset password (brand-primary)  ]   │
│                                               │
│  Inline success / error text (if any)         │
│                                               │
│  ← Back to sign in                            │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Password Field`
**Purpose**: Collects the user's new password.
**Applicable**: Toggles visibility via `isPasswordVisible` state; uses `textContentType="newPassword"` for autofill hints.

**Input implementation**:
```tsx
<View className="w-full space-y-2">
  <Text className="form-label">New password</Text>
  <View className="relative w-full">
    <TextInput
      value={password}
      onChangeText={(value) => {
        setPassword(value);
        clearInlineMessage();
      }}
      autoComplete="password"
      textContentType="newPassword"
      secureTextEntry={!isPasswordVisible}
      placeholder="••••••••"
      className="form-input pr-12"
    />
    <Pressable
      onPress={() => setIsPasswordVisible((prev) => !prev)}
      accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
      className="absolute right-3 top-3.5">
      <MaterialIcons
        name={isPasswordVisible ? 'visibility-off' : 'visibility'}
        size={20}
        color="#7b1c1c"
      />
    </Pressable>
  </View>
</View>
```

### `Confirm Password Field`
**Purpose**: Confirms the new password client-side before submission (not sent to the API).
**Applicable**: Toggles visibility via `isConfirmPasswordVisible` state.

**Input implementation**:
```tsx
<View className="w-full space-y-2">
  <Text className="form-label">Confirm password</Text>
  <View className="relative w-full">
    <TextInput
      value={confirmPassword}
      onChangeText={(value) => {
        setConfirmPassword(value);
        clearInlineMessage();
      }}
      autoComplete="password"
      textContentType="password"
      secureTextEntry={!isConfirmPasswordVisible}
      placeholder="••••••••"
      className="form-input pr-12"
    />
    <Pressable
      onPress={() => setIsConfirmPasswordVisible((prev) => !prev)}
      accessibilityLabel={
        isConfirmPasswordVisible ? 'Hide confirm password' : 'Show confirm password'
      }
      className="absolute right-3 top-3.5">
      <MaterialIcons
        name={isConfirmPasswordVisible ? 'visibility-off' : 'visibility'}
        size={20}
        color="#7b1c1c"
      />
    </Pressable>
  </View>
</View>
```

### `Submit Button`
**Purpose**: Triggers the password reset request.
**Applicable**: Disables when submission is in progress or fields are incomplete.

**Input implementation**:
```tsx
<Pressable
  onPress={handleSubmit}
  disabled={isBusy}
  className="mt-6 w-full items-center justify-center rounded-xl bg-brand-primary py-3 disabled:bg-disabled"
>
  {isBusy ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Text className="text-base font-semibold text-white">Reset password</Text>
  )}
</Pressable>
```

## Error Handling
- Token is validated before submission; missing/invalid token shows an inline error without hitting the API.
- Client-side validation ensures both password fields are non-empty and match before submission.
- `clearInlineMessage` clears stale banners as soon as the user edits any input.
- Submit button shows `ActivityIndicator` (white spinner) when `isBusy`.
- Success message triggers timed navigation (`setTimeout` 1500 ms) to the login route.
- Inline banner uses form utility classes to swap colors: success → `form-message-success`, error → `form-message-error`.

## Navigation Flow
- Route path: `/(public)/reset-password/[token]`.
- Entry: deep-link from password-reset email containing the token.
- Guards a missing or invalid `token` param by showing an inline error and disabling submission.
- On success: navigates to `/(public)/login` via `router.replace` after a 1500 ms delay.
- Secondary link: `Pressable` at footer to go back manually (`router.push('/(public)/login')`).

## Future Enhancements
- Integrate a password strength indicator and requirements checklist.
- Display a visible countdown for the auto-redirect instead of an implicit timeout.
- Add client-side password complexity validation before submission.
- Allow optional paste detection or a confirmation prompt to prevent accidental overwrites.
