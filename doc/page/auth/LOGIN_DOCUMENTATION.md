# Login Screen Documentation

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
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';

import { useAuth } from '@/contexts/AuthContext';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on login screen:** `const { login, isLoading, error, clearError } = useAuth();`

**`login` function (from `AuthContext.tsx`):**
```tsx
const login = async (credentials: LoginCredentials): Promise<AuthResult> => {
  dispatch(loginStart());
  dispatch(setAuthLoading(true));

  try {
    const response = await clientAPI.loginClient(credentials);
    const { client: userData, accessToken, refreshToken } = response.data.data;

    await AsyncStorage.setItem('clientAccessToken', accessToken);
    await AsyncStorage.setItem('clientRefreshToken', refreshToken);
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
    const errorMessage =
      error?.response?.data?.message || error?.message || 'Login failed';
    dispatch(loginFailure(errorMessage));
    dispatch(setAuthFailure(errorMessage));
    return { success: false, error: errorMessage };
  }
};
```

#### `Redux`
- **Redux slice:** `redux/slices/authSlice.ts` stores `user`, `accessToken`, `refreshToken`, `isAuthenticated`, `isLoading`, and `error`.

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

#### `password`
- **Password state:** string for the user's password.
```tsx
const [password, setPassword] = useState('')
```

#### `rememberMe`
- **Remember me state:** boolean to determine if the session should persist via the refresh token.
```tsx
const [rememberMe, setRememberMe] = useState(true)
```

#### `isPasswordVisible`
- **Password visibility state:** boolean to toggle password field visibility.
```tsx
const [isPasswordVisible, setIsPasswordVisible] = useState(false)
```

#### `isSubmitting`
- **Submission state:** boolean to track if the login request is currently in progress.
```tsx
const [isSubmitting, setIsSubmitting] = useState(false)
```

#### `inlineError`
- **Inline error state:** stores local validation or API error messages to be displayed in the UI.
```tsx
const [inlineError, setInlineError] = useState<string | null>(null)
```

## Functions Involved

### `onSubmit()`
**purpose:** Orchestrates local validation, calls the login function from context, handles navigation upon success, and manages session persistence (removing the refresh token if "Remember me" is unchecked).

**process:**
1. Trims the email input to ensure no trailing spaces interfere with authentication.
2. Checks if both email and password are provided; if not, sets a local `inlineError`.
3. Resets `inlineError` and sets `isSubmitting` to `true` to show loading state.
4. Calls the `login` function with the trimmed credentials.
5. If login fails, updates `inlineError` with the error message.
6. If login succeeds:
    - Checks the `rememberMe` state; if false, removes the `clientRefreshToken` from `AsyncStorage`.
    - Navigates the user to `/(authenticated)`.
7. In the `finally` block, sets `isSubmitting` to `false`.

**function implementation:**
```tsx
const onSubmit = useCallback(async () => {
  const trimmedEmail = email.trim();
  if (!trimmedEmail || !password) {
    setInlineError('Please enter both email and password.');
    return;
  }

  setInlineError(null);
  setIsSubmitting(true);

  try {
    const result = await login({ email: trimmedEmail, password });
    if (!result.success) {
      setInlineError(result.error ?? 'Unable to sign in');
      return;
    }

    if (!rememberMe) {
      await AsyncStorage.removeItem('clientRefreshToken');
    }

    router.replace('/(authenticated)');
  } finally {
    setIsSubmitting(false);
  }
}, [email, password, rememberMe, login, router]);
```

### `handleInputChange()`
**purpose:** A shared handler that clears any existing error messages whenever the user edits a field, providing immediate feedback.

**process:**
1. Checks if there is a global authentication error from Redux and clears it if present.
2. Resets the local `inlineError` to `null`.

**function implementation:**
```tsx
const handleInputChange = useCallback(() => {
  if (error) {
    clearError();
  }
  setInlineError(null);
}, [error, clearError]);
```

### `handleForgotPassword()`
**purpose:** Navigates the user to the password reset flow.

**function implementation:**
```tsx
const handleForgotPassword = useCallback(() => {
  setInlineError(null);
  router.push('/(public)/forgot-password');
}, [router]);
```

### `handleNavigateToRegister()`
**purpose:** Links to the registration flow for new clients.

**function implementation:**
```tsx
const handleNavigateToRegister = useCallback(() => {
  setInlineError(null);
  router.push('/(public)/register');
}, [router]);
```

### `canSubmit`
**purpose:** A memoized boolean that determines whether the login form is valid and ready for submission.

**process:**
1. Trims the email to ensure whitespace-only input is caught.
2. Checks if both email and password fields are non-empty.
3. Ensures no submission is currently in progress (`isSubmitting` is false).
4. Ensures the authentication context isn't already loading (`isLoading` is false).

**function implementation:**
```tsx
const canSubmit = useMemo(
  () =>
    Boolean(email.trim() && password) &&
    !isSubmitting &&
    !isLoading,
  [email, password, isSubmitting, isLoading],
)
```

## API Integration

### `POST /api/clients/login`

#### Interface
```tsx
export interface LoginCredentials {
  email?: string;
  phone?: string;
  password: string;
}
```

#### Payload
```json
{
  "email": "string",
  "phone": "string",
  "password": "string"
}
```

#### API
```typescript
export const clientAPI = {
  // Login with credentials and receive tokens.
  loginClient: (credentials: LoginCredentials) => api.post('/api/clients/login', credentials),
}
```

#### Auth Function
```tsx
const login = async (credentials: LoginCredentials): Promise<AuthResult> => {
  dispatch(loginStart());
  dispatch(setAuthLoading(true));

  try {
    const response = await clientAPI.loginClient(credentials);
    const { client: userData, accessToken, refreshToken } = response.data.data;

    await AsyncStorage.setItem('clientAccessToken', accessToken);
    await AsyncStorage.setItem('clientRefreshToken', refreshToken);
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
    const errorMessage =
      error?.response?.data?.message || error?.message || 'Login failed';
    dispatch(loginFailure(errorMessage));
    dispatch(setAuthFailure(errorMessage));
    return { success: false, error: errorMessage };
  }
};
```

#### Contract
`data.data` contains `{ client, accessToken, refreshToken }`.

#### Response
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "client": {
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
Tokens saved to `AsyncStorage` as `clientAccessToken` and `clientRefreshToken`; Redux receives `loginSuccess`.

#### Error Handling
API returns a message in `response.data.message`; fallback to a generic error message if unavailable.

## UI Structure
- **Screen shell:** `KeyboardAvoidingView` wrapping a `ScrollView` with background color and padding from NativeWind.
- **Typography:** plain `Text` from React Native with Tailwind utility classes for styling.
- **Layout helpers:** `View` orchestrates spacing; Tailwind classes drive the vertical stack.
- **Branding:** Optional `Image` or `Logo` component can sit above the form; not yet implemented.
- **Feedback:** inline error `Text` shown below inputs.

## Planned Layout
```
┌───────────────────────────────┐
│            Header             │
│   "Welcome back" (H1 style)   │
├───────────────────────────────┤
│           Subtitle            │
│   ("Sign in to your account") │
├───────────────────────────────┤
│        Email TextInput        │
├───────────────────────────────┤
│       Password TextInput      │
├───────────────────────────────┤
│ [ ] Remember me    Forgot?    │
├───────────────────────────────┤
│        Primary Button         │
├───────────────────────────────┤
│  Inline error / status text   │
├───────────────────────────────┤
│      "Create account" CTA     │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│            White / themed background          │
│                                               │
│  SIRE TECH                                    │
│  Welcome back                                 │
│  Sign in to manage your account...            │
│                                               │
│  Email  [______________________________]      │
│  Password [__________________________] (👁)   │
│                                               │
│  [ ] Remember me            Forgot password?  │
│                                               │
│        [  Sign in (brand-primary)  ]          │
│                                               │
│  Inline error text (if any)                   │
│                                               │
│  Don't have an account?  Create account       │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Email Field`
**Purpose**: Collects the user's email address for authentication.
**Applicable**: Uses `autoCapitalize="none"`, `keyboardType="email-address"`, and `autoComplete="email"` for better UX.

**Input implementation**:
```tsx
<View className="w-full space-y-2">
  <Text className="text-base font-semibold text-gray-800">Email</Text>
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
    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-base text-gray-900"
  />
</View>
```

### `Password Field`
**Purpose**: Collects the user's password for authentication.
**Applicable**: Toggles visibility via `isPasswordVisible` state and uses a `MaterialIcons` toggle button.

**Input implementation**:
```tsx
<View className="w-full space-y-2">
  <Text className="text-base font-semibold text-gray-800">Password</Text>
  <View className="relative w-full">
    <TextInput
      value={password}
      onChangeText={(value) => {
        setPassword(value);
        handleInputChange();
      }}
      autoComplete="password"
      textContentType="password"
      secureTextEntry={!isPasswordVisible}
      placeholder="••••••••"
      className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-20 text-base text-gray-900"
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

### `Remember Me Toggle`
**Purpose**: Allows the user to choose if their session should persist.
**Applicable**: Resets `inlineError` on toggle.

**Input implementation**:
```tsx
<Pressable
  onPress={() => {
    setRememberMe((prev) => !prev);
    handleInputChange();
  }}
  className="flex-row items-center space-x-3">
  <MaterialIcons
    name={rememberMe ? 'check-box' : 'check-box-outline-blank'}
    size={22}
    color={rememberMe ? '#7b1c1c' : '#9ca3af'}
  />
  <Text className="text-sm text-gray-700">Remember me</Text>
</Pressable>
```

### `Submit Button`
**Purpose**: Triggers the authentication process.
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
    <Text className="text-base font-semibold text-white">Sign in</Text>
  )}
</Pressable>
```

## Error Handling
- `useAuth` dispatches `loginFailure` and `setAuthFailure`, populating Redux `error`.
- Login screen shows a plain `Text` banner for `inlineError` or Redux `error`.
- Client-side checks ensure inputs are not empty before submission.
- `handleInputChange` clears stale errors as soon as the user edits inputs.
- Input values persist in local state after failures to avoid retyping.

## Navigation Flow
- Route: `/(public)/login`.
- On app launch, `app/index.tsx` checks `useAuth`:
  - Authenticated ➞ redirect to `/(authenticated)`.
  - Not authenticated ➞ redirect to `/(public)/login`.
- Successful login ➞ `router.replace('/(authenticated)')`.
- Secondary navigation:
  - "Forgot password?" ➞ `/(public)/forgot-password`.
  - "Create account" ➞ `/(public)/register`.
  - "Back home" link ➞ `/`.

## Future Enhancements
- Add optional form libraries (`react-hook-form`) when advanced validation is required.
- Expand the card layout to use shared design-system utilities once global component classes are finalized.
- Offer social sign-in placeholders (if backend support arrives).
- Add rate-limit feedback when the API returns those states.
- Introduce branded logo assets once design system finalizes.
