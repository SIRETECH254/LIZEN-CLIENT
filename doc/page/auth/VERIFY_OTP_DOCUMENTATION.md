# Verify OTP Screen Documentation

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
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on verify-otp screen:** `const { verifyOTP, resendOTP, isLoading, error, clearError } = useAuth();`

**`verifyOTP` function (from `AuthContext.tsx`):**
```tsx
const verifyOTP = async (otpData: OTPData): Promise<AuthResult> => {
  dispatch(loginStart());

  try {
    const response = await authAPI.verifyOTP(otpData);
    const { user: userData, accessToken, refreshToken } = response.data.data;

    await AsyncStorage.setItem('accessToken', accessToken);
    await AsyncStorage.setItem('refreshToken', refreshToken);
    await AsyncStorage.setItem('user', JSON.stringify(userData));

    dispatch(
      loginSuccess({
        user: userData,
        accessToken,
        refreshToken,
      })
    );

    console.log('Email verified successfully!');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'OTP verification failed';
    dispatch(loginFailure(errorMessage));
    dispatch(setAuthFailure(errorMessage));
    console.error('OTP verification failed:', errorMessage);
    return { success: false, error: errorMessage };
  }
};
```

**`resendOTP` function (from `AuthContext.tsx`):**
```tsx
const resendOTP = async (emailData: { email: string }): Promise<AuthResult> => {
  try {
    await authAPI.resendOTP(emailData);
    console.log('OTP has been resent to your email!');
    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to resend OTP';
    console.error('Failed to resend OTP:', errorMessage);
    return { success: false, error: errorMessage };
  }
};
```

#### `Redux`
- **Redux slice:** `redux/slices/authSlice.ts` stores `user`, `accessToken`, `refreshToken`, `isAuthenticated`, `isLoading`, and `error`. On successful verification, `loginSuccess` populates all auth fields.

**`isLoading` selector reused via `useAuth`:**
```tsx
const isLoading = useSelector((state: RootState) => state.auth.isLoading);
```

### Route Params

#### `email`
- **Pre-filled email:** the registration email forwarded via query param so the user doesn't need to re-enter it.
```tsx
const { email: paramEmail } = useLocalSearchParams<{ email: string }>();
```

## Form State

#### `email`
- **Email state:** pre-populated from the route param; editable in case the user needs to correct it.
```tsx
const [email, setEmail] = useState(paramEmail ?? '')
```

#### `otp`
- **OTP state:** string for the one-time password received via email.
```tsx
const [otp, setOtp] = useState('')
```

#### `isSubmitting`
- **Submission state:** boolean to track if the verify request is currently in progress.
```tsx
const [isSubmitting, setIsSubmitting] = useState(false)
```

#### `isResending`
- **Resend state:** boolean to track if the resend request is in progress.
```tsx
const [isResending, setIsResending] = useState(false)
```

#### `inlineMessage`
- **Inline message state:** stores local success or error messages to display in the UI.
```tsx
const [inlineMessage, setInlineMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
```

## Functions Involved

### `onSubmit()`
**purpose:** Orchestrates local validation, calls `verifyOTP` from context, and navigates on success.

**process:**
1. Trims both `email` and `otp` inputs.
2. Checks both fields are non-empty; if not, sets a local `inlineMessage` error.
3. Resets `inlineMessage` and sets `isSubmitting` to `true`.
4. Calls `verifyOTP({ email: trimmedEmail, otp: trimmedOtp })`.
5. On failure, updates `inlineMessage` with the error message.
6. On success, navigates to `/(authenticated)` via `router.replace`.
7. In the `finally` block, sets `isSubmitting` to `false`.

**function implementation:**
```tsx
const onSubmit = useCallback(async () => {
  const trimmedEmail = email.trim();
  const trimmedOtp = otp.trim();

  if (!trimmedEmail || !trimmedOtp) {
    setInlineMessage({ type: 'error', text: 'Please enter your email and OTP code.' });
    return;
  }

  setInlineMessage(null);
  setIsSubmitting(true);

  try {
    const result = await verifyOTP({ email: trimmedEmail, otp: trimmedOtp });
    if (!result.success) {
      setInlineMessage({ type: 'error', text: result.error ?? 'Verification failed.' });
      return;
    }

    router.replace('/(authenticated)');
  } finally {
    setIsSubmitting(false);
  }
}, [email, otp, verifyOTP, router]);
```

### `handleInputChange()`
**purpose:** A shared handler that clears any existing error messages whenever the user edits a field.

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

### `handleResendOTP()`
**purpose:** Triggers a new OTP to be sent to the user's email address.

**process:**
1. Trims the email and validates it is non-empty.
2. Sets `isResending` to `true` and clears any existing `inlineMessage`.
3. Calls `resendOTP({ email: trimmedEmail })`.
4. On success, sets a success `inlineMessage` confirming the resend.
5. On failure, sets an error `inlineMessage`.
6. In the `finally` block, sets `isResending` to `false`.

**function implementation:**
```tsx
const handleResendOTP = useCallback(async () => {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    setInlineMessage({ type: 'error', text: 'Please enter your email address first.' });
    return;
  }

  setInlineMessage(null);
  setIsResending(true);

  try {
    const result = await resendOTP({ email: trimmedEmail });
    if (!result.success) {
      setInlineMessage({ type: 'error', text: result.error ?? 'Unable to resend OTP.' });
      return;
    }

    setInlineMessage({ type: 'success', text: 'A new OTP has been sent to your inbox.' });
  } finally {
    setIsResending(false);
  }
}, [email, resendOTP]);
```

### `handleNavigateToLogin()`
**purpose:** Navigates the user back to the sign-in screen.

**function implementation:**
```tsx
const handleNavigateToLogin = useCallback(() => {
  setInlineMessage(null);
  router.push('/(public)/login');
}, [router]);
```

### `canSubmit`
**purpose:** A memoized boolean that determines whether the verification form is valid and ready for submission.

**process:**
1. Trims email and OTP to ensure whitespace-only input is caught.
2. Checks both fields are non-empty.
3. Ensures no submission is currently in progress.
4. Ensures the authentication context isn't already loading.

**function implementation:**
```tsx
const canSubmit = useMemo(
  () =>
    Boolean(email.trim() && otp.trim()) &&
    !isSubmitting &&
    !isLoading,
  [email, otp, isSubmitting, isLoading],
)
```

## API Integration

### `POST /api/auth/verify-otp`

#### Interface
```tsx
interface OTPData {
  email: string;
  otp: string;
}
```

#### Payload
```json
{
  "email": "string",
  "otp": "string"
}
```

#### API
```typescript
export const authAPI = {
  verifyOTP: (otpData: OTPData) => api.post('/api/auth/verify-otp', otpData),
}
```

#### Auth Function
```tsx
const verifyOTP = async (otpData: OTPData): Promise<AuthResult> => {
  dispatch(loginStart());

  try {
    const response = await authAPI.verifyOTP(otpData);
    const { user: userData, accessToken, refreshToken } = response.data.data;

    await AsyncStorage.setItem('accessToken', accessToken);
    await AsyncStorage.setItem('refreshToken', refreshToken);
    await AsyncStorage.setItem('user', JSON.stringify(userData));

    dispatch(
      loginSuccess({
        user: userData,
        accessToken,
        refreshToken,
      })
    );

    return { success: true };
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'OTP verification failed';
    dispatch(loginFailure(errorMessage));
    dispatch(setAuthFailure(errorMessage));
    return { success: false, error: errorMessage };
  }
};
```

#### Contract
`data.data` contains `{ user, accessToken, refreshToken }` — identical shape to the login response.

#### Response
```json
{
  "success": true,
  "message": "Email verified successfully",
  "data": {
    "user": {
      "id": "string",
      "firstName": "string",
      "lastName": "string",
      "email": "string",
      "phone": "string",
      "avatar": "string",
      "roles": [
        {
          "_id": "string",
          "name": "string",
          "displayName": "string"
        }
      ],
      "isVerified": true
    },
    "accessToken": "string",
    "refreshToken": "string"
  }
}
```

#### Token Handling
Tokens saved to `AsyncStorage` as `accessToken` and `refreshToken`; Redux receives `loginSuccess` — identical to the login flow.

#### Error Handling
API returns a message in `response.data.message`; fallback to a generic error message if unavailable. Dispatches `loginFailure` and `setAuthFailure` to Redux.

---

### `POST /api/auth/resend-otp`

#### Payload
```json
{
  "email": "string"
}
```

#### API
```typescript
export const authAPI = {
  resendOTP: (emailData: { email: string }) => api.post('/api/auth/resend-otp', emailData),
}
```

#### Response
```json
{
  "success": true,
  "message": "OTP has been resent to your email"
}
```

#### Token Handling
No token exchange. The backend sends a fresh OTP to the provided email.

#### Error Handling
API error message surfaced via `inlineMessage`; fallback to a generic resend failure string.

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
│    "Verify your email"        │
├───────────────────────────────┤
│        Subtitle / Copy        │
│  ("Enter the OTP sent to      │
│   your email address")        │
├───────────────────────────────┤
│        Email TextInput        │
├───────────────────────────────┤
│         OTP TextInput         │
├───────────────────────────────┤
│      Primary Submit Button    │
├───────────────────────────────┤
│  Inline success / error text  │
├───────────────────────────────┤
│   "Resend OTP" link/button    │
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
│  Verify your email                            │
│  Enter the 6-digit code sent to your inbox.   │
│                                               │
│  Email  [______________________________]      │
│  OTP    [______________________________]      │
│                                               │
│        [  Verify (brand-primary)  ]           │
│                                               │
│  Inline success / error text (if any)         │
│                                               │
│  Didn't receive a code?  Resend OTP           │
│                                               │
│  ← Back to sign in                            │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Email Field`
**Purpose**: Displays (and allows correction of) the email address the OTP was sent to.
**Applicable**: Uses `autoCapitalize="none"`, `keyboardType="email-address"`, and `autoComplete="email"`. Pre-populated from the `email` route param.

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

### `OTP Field`
**Purpose**: Collects the one-time password code from the user.
**Applicable**: Uses `keyboardType="number-pad"` and `maxLength={6}` to constrain input to a numeric code.

**Input implementation**:
```tsx
<View className="w-full space-y-2">
  <Text className="form-label">OTP Code</Text>
  <TextInput
    value={otp}
    onChangeText={(value) => {
      setOtp(value);
      handleInputChange();
    }}
    keyboardType="number-pad"
    maxLength={6}
    placeholder="••••••"
    className="form-input tracking-widest text-center"
  />
</View>
```

### `Submit Button`
**Purpose**: Triggers the OTP verification request.
**Applicable**: Disables when submission is in progress or fields are incomplete.

**Input implementation**:
```tsx
<Pressable
  onPress={onSubmit}
  disabled={!canSubmit}
  className="mt-6 w-full items-center justify-center rounded-xl bg-brand-primary py-3 disabled:bg-disabled"
>
  {isSubmitting || isLoading ? (
    <ActivityIndicator color="#fff" />
  ) : (
    <Text className="text-base font-semibold text-white">Verify</Text>
  )}
</Pressable>
```

### `Resend OTP Button`
**Purpose**: Sends a new OTP to the user's email without navigating away.
**Applicable**: Shows a spinner while `isResending` is true; disables during any ongoing request.

**Input implementation**:
```tsx
<Pressable
  onPress={handleResendOTP}
  disabled={isResending || isSubmitting}
  className="mt-4 items-center"
>
  {isResending ? (
    <ActivityIndicator color="#7b1c1c" size="small" />
  ) : (
    <Text className="btn-text-primary text-sm">Resend OTP</Text>
  )}
</Pressable>
```

## Error Handling
- `useAuth` dispatches `loginFailure` and `setAuthFailure`, populating Redux `error` on a failed verify call.
- The screen shows a `form-message-error` banner for `inlineMessage` errors or Redux `error`.
- Client-side checks ensure both email and OTP fields are non-empty before submission.
- `handleInputChange` clears stale errors as soon as the user edits any field.
- Input values persist in local state after failures to avoid retyping.
- Resend errors are surfaced via `inlineMessage` without clearing the OTP field.

## Navigation Flow
- Route: `/(public)/verify-otp`.
- Entry point: registration success screen (`/(public)/register`) — email forwarded as a query param.
- Successful verification → `router.replace('/(authenticated)')`.
- Secondary navigation:
  - "Back to sign in" ➞ `/(public)/login`.
  - "Resend OTP" stays on the same screen and refreshes the OTP.

## Future Enhancements
- Replace the single OTP `TextInput` with six individual digit boxes for a native, app-like experience.
- Auto-submit as soon as the sixth digit is entered.
- Add a countdown timer showing when the OTP expires and when the user can resend.
- Deep-link support: parse the OTP from the email magic link so users can verify with one tap.
- Throttle the resend button with a cooldown period to prevent abuse.
- Add rate-limit feedback when the API returns those states.
