# Change Password Screen Documentation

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
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { useChangePassword } from '@/tanstack/useUsers';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Hook usage on change-password screen:** `const changePassword = useChangePassword();`

**`useChangePassword` hook (from `tanstack/useUsers.ts`):**
```tsx
export const useChangePassword = () => {
  return useMutation({
    mutationFn: async (passwordData: any) => {
      const response = await userAPI.changePassword(passwordData);
      return response.data;
    },
    onSuccess: () => {
      console.log('Password changed successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to change password';
      console.error('Change password error:', errorMessage);
    },
  });
};
```

#### `Redux`
No Redux state is read or written on this screen. Auth tokens remain unchanged after a password change; the user must log in again only if the session is invalidated by the backend.

### Form State

#### `currentPassword`
- **Current password state:** string for the user's existing password.
```tsx
const [currentPassword, setCurrentPassword] = useState('')
```

#### `newPassword`
- **New password state:** string for the user's desired new password.
```tsx
const [newPassword, setNewPassword] = useState('')
```

#### `confirmPassword`
- **Confirm password state:** string to confirm the new password (not sent to the API).
```tsx
const [confirmPassword, setConfirmPassword] = useState('')
```

#### `isCurrentPasswordVisible`
- **Current password visibility state:** boolean to toggle current password field visibility.
```tsx
const [isCurrentPasswordVisible, setIsCurrentPasswordVisible] = useState(false)
```

#### `isNewPasswordVisible`
- **New password visibility state:** boolean to toggle new password field visibility.
```tsx
const [isNewPasswordVisible, setIsNewPasswordVisible] = useState(false)
```

#### `isConfirmPasswordVisible`
- **Confirm password visibility state:** boolean to toggle confirm password field visibility.
```tsx
const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false)
```

#### `inlineStatus`
- **Inline status state:** stores success or error feedback to display in the UI.
```tsx
const [inlineStatus, setInlineStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
```

#### `validationErrors`
- **Validation errors list:** array of client-side error strings; the first entry is also mirrored to `inlineStatus`.
```tsx
const [validationErrors, setValidationErrors] = useState<string[]>([])
```

## Functions Involved

### `handleSubmit()`
**purpose:** Runs all client-side validation checks, calls the mutation, clears the form on success, and navigates back after a short delay.

**process:**
1. Clears `inlineStatus` and `validationErrors`.
2. Validates `currentPassword` is non-empty.
3. Validates `newPassword` is non-empty and at least 6 characters.
4. Validates `confirmPassword` is non-empty and matches `newPassword`.
5. Validates `newPassword` differs from `currentPassword`.
6. If any validation error exists, sets `validationErrors` array and mirrors the first to `inlineStatus`; returns early.
7. Calls `changePassword.mutateAsync({ currentPassword, newPassword })` (trimmed).
8. On success: sets a success `inlineStatus`, clears all three password fields, and navigates back after 1500 ms.
9. On error: sets an error `inlineStatus` from `error.response?.data?.message` or a fallback.

**function implementation:**
```tsx
const handleSubmit = useCallback(async () => {
  setInlineStatus(null);
  setValidationErrors([]);

  const errors: string[] = [];

  if (!currentPassword.trim()) {
    errors.push('Current password is required');
  }

  if (!newPassword.trim()) {
    errors.push('New password is required');
  } else if (newPassword.length < 6) {
    errors.push('New password must be at least 6 characters');
  }

  if (!confirmPassword.trim()) {
    errors.push('Confirm password is required');
  } else if (newPassword !== confirmPassword) {
    errors.push('New password and confirm password do not match');
  }

  if (currentPassword && newPassword && currentPassword === newPassword) {
    errors.push('New password must be different from current password');
  }

  if (errors.length > 0) {
    setValidationErrors(errors);
    setInlineStatus({ type: 'error', message: errors[0] });
    return;
  }

  try {
    const result = await changePassword.mutateAsync({
      currentPassword: currentPassword.trim(),
      newPassword: newPassword.trim(),
    });

    if (result?.success) {
      setInlineStatus({ type: 'success', message: 'Password changed successfully' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => router.back(), 1500);
    } else {
      setInlineStatus({ type: 'error', message: 'Failed to change password' });
    }
  } catch (error: any) {
    const errorMessage = error.response?.data?.message || 'Failed to change password';
    setInlineStatus({ type: 'error', message: errorMessage });
  }
}, [currentPassword, newPassword, confirmPassword, changePassword, router]);
```

### `isBusy`
**purpose:** A derived boolean that gates the submit button to prevent double submissions.

**function implementation:**
```tsx
const isBusy = changePassword.isPending;
```

## API Integration

### `POST /api/users/change-password`

#### Interface
```tsx
interface PasswordData {
  currentPassword: string;
  newPassword: string;
}
```

#### Payload
```json
{
  "currentPassword": "string",
  "newPassword": "string"
}
```

#### API
```typescript
export const userAPI = {
  changePassword: (passwordData: PasswordData) =>
    api.post('/api/users/change-password', passwordData),
}
```

#### TanStack Hook
```tsx
export const useChangePassword = () => {
  return useMutation({
    mutationFn: async (passwordData: any) => {
      const response = await userAPI.changePassword(passwordData);
      return response.data;
    },
    onSuccess: () => {
      console.log('Password changed successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to change password';
      console.error('Change password error:', errorMessage);
    },
  });
};
```

#### Contract
`confirmPassword` is intentionally omitted from the payload — validated client-side only. `data.success` confirms the operation.

#### Response
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

#### Token Handling
No new auth tokens are issued on a successful change. Existing tokens remain valid unless the backend explicitly invalidates them.

#### Error Handling
API returns a message in `response.data.message` (e.g. "Incorrect current password"); falls back to a generic string. Surfaces via `inlineStatus`.

## UI Structure
- **Screen shell:** `KeyboardAvoidingView` with `behavior="padding"` on iOS and `"height"` on Android, wrapping a `ScrollView`.
- **Typography:** `ThemedText` for the screen title; standard `Text` for labels and helper hints.
- **Layout helpers:** `View` with `space-y-4` for the field group; `flex-row gap-4` for the action row.
- **Branding:** `MaterialIcons` visibility toggles coloured `#7b1c1c`; `btn-primary` / `btn-secondary` button classes.
- **Feedback:** `form-message-success` / `form-message-error` utility classes for the status banner; a separate `validationErrors` list renders all errors simultaneously beneath the form.

## Planned Layout
```
┌───────────────────────────────┐
│    "Change Password" title    │
├───────────────────────────────┤
│  Current Password TextInput   │
├───────────────────────────────┤
│  New Password TextInput       │
│  "Must be at least 6 chars"   │
├───────────────────────────────┤
│  Confirm Password TextInput   │
├───────────────────────────────┤
│  Validation error list        │
├───────────────────────────────┤
│  Inline success / error text  │
├───────────────────────────────┤
│    [ Cancel ]  [ Change Pwd ] │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  Change Password                              │
│                                               │
│  Current Password  [________________] (👁)    │
│                                               │
│  New Password      [________________] (👁)    │
│  Must be at least 6 characters                │
│                                               │
│  Confirm Password  [________________] (👁)    │
│                                               │
│  • Validation error 1                         │
│  • Validation error 2  (if any)               │
│                                               │
│  Inline success / error text (if any)         │
│                                               │
│     [ Cancel ]     [ Change Password ]        │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Current Password Field`
**Purpose**: Collects the user's existing password for server-side verification.
**Applicable**: `secureTextEntry` toggled via `isCurrentPasswordVisible`; disabled while `isBusy`.

**Input implementation**:
```tsx
<View>
  <Text className="form-label">Current Password *</Text>
  <View className="relative">
    <TextInput
      value={currentPassword}
      onChangeText={(value) => {
        setCurrentPassword(value);
        setInlineStatus(null);
      }}
      placeholder="Enter current password"
      secureTextEntry={!isCurrentPasswordVisible}
      className="form-input pr-12"
      editable={!isBusy}
    />
    <Pressable
      onPress={() => setIsCurrentPasswordVisible((prev) => !prev)}
      className="absolute right-3 top-3.5">
      <MaterialIcons
        name={isCurrentPasswordVisible ? 'visibility-off' : 'visibility'}
        size={20}
        color="#7b1c1c"
      />
    </Pressable>
  </View>
</View>
```

### `New Password Field`
**Purpose**: Collects the user's desired new password.
**Applicable**: `secureTextEntry` toggled via `isNewPasswordVisible`; minimum 6 characters enforced client-side. Hint text shown beneath the field.

**Input implementation**:
```tsx
<View>
  <Text className="form-label">New Password *</Text>
  <View className="relative">
    <TextInput
      value={newPassword}
      onChangeText={(value) => {
        setNewPassword(value);
        setInlineStatus(null);
      }}
      placeholder="Enter new password (min. 6 characters)"
      secureTextEntry={!isNewPasswordVisible}
      className="form-input pr-12"
      editable={!isBusy}
    />
    <Pressable
      onPress={() => setIsNewPasswordVisible((prev) => !prev)}
      className="absolute right-3 top-3.5">
      <MaterialIcons
        name={isNewPasswordVisible ? 'visibility-off' : 'visibility'}
        size={20}
        color="#7b1c1c"
      />
    </Pressable>
  </View>
  <Text className="text-xs font-inter text-gray-500 mt-1">Must be at least 6 characters</Text>
</View>
```

### `Confirm New Password Field`
**Purpose**: Confirms the new password client-side before the API call (not sent in the payload).
**Applicable**: `secureTextEntry` toggled via `isConfirmPasswordVisible`.

**Input implementation**:
```tsx
<View>
  <Text className="form-label">Confirm New Password *</Text>
  <View className="relative">
    <TextInput
      value={confirmPassword}
      onChangeText={(value) => {
        setConfirmPassword(value);
        setInlineStatus(null);
      }}
      placeholder="Confirm new password"
      secureTextEntry={!isConfirmPasswordVisible}
      className="form-input pr-12"
      editable={!isBusy}
    />
    <Pressable
      onPress={() => setIsConfirmPasswordVisible((prev) => !prev)}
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

### `Change Password Button`
**Purpose**: Triggers the password change mutation.
**Applicable**: Disabled while `isBusy`; shows `ActivityIndicator` during submission.

**Input implementation**:
```tsx
<Pressable
  onPress={handleSubmit}
  disabled={isBusy}
  className="btn btn-primary flex-1">
  {isBusy ? (
    <ActivityIndicator color="#ffffff" />
  ) : (
    <Text className="btn-text btn-text-primary">Change Password</Text>
  )}
</Pressable>
```

## Error Handling
- All four validation rules run before any network call; errors are collected in `validationErrors` and the first is mirrored to `inlineStatus`.
- API errors from `mutateAsync` are caught and displayed via `inlineStatus` using `error.response?.data?.message` or a fallback.
- Editing any field clears `inlineStatus` immediately to avoid showing stale messages.
- `isBusy` disables both Cancel and Change Password buttons during submission.
- On success, all three password fields are cleared and the screen navigates back after 1500 ms.
- `confirmPassword` is never sent to the API; it is a client-side-only guard.

## Navigation Flow
- Route path: `/(authenticated)/profile/change-password`.
- Entry: "Change Password" button on `/(authenticated)/profile`.
- On success: `router.back()` after 1500 ms returns to the profile overview.
- Cancel: `router.back()` immediately (no unsaved state is kept).
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add a password strength indicator and character-count display for `newPassword`.
- Render all `validationErrors` as individual inline items beneath each field rather than a consolidated list at the bottom.
- Add a countdown visible to the user before auto-redirecting after a successful change.
- Support biometric re-authentication in place of `currentPassword` on supporting devices.
- Add rate-limit feedback when the API throttles repeated incorrect `currentPassword` attempts.
