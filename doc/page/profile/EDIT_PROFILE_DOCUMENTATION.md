# Edit Profile Screen Documentation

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
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useDispatch } from 'react-redux';

import { Alert } from '@/components/ui/Alert';
import { Loading } from '@/components/ui/Loading';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAuth } from '@/contexts/AuthContext';
import { updateUser } from '@/redux/slices/authSlice';
import { useGetProfile, useUpdateProfile } from '@/tanstack/useUsers';
import { getInitials } from '@/utils';
```

## Context and State Management

### Context

#### `Auth`
- **Hook usage on edit-profile screen:** `const { user } = useAuth();`
- Provides the persisted Redux user as a fallback while the profile query resolves.

#### `Redux`
- **Hook usage:** `const dispatch = useDispatch();`
- After a successful save, `dispatch(updateUser(updatedUser))` refreshes the Redux auth state so the header and avatar update without a re-login.

**`updateUser` action (from `redux/slices/authSlice.ts`):**
```tsx
dispatch(updateUser(updatedUser));
```

#### `TanStack Query`
- **Read hook:** `const { data, isLoading } = useGetProfile();`
- **Mutation hook:** `const { mutateAsync, isPending } = useUpdateProfile();`

**`useUpdateProfile` hook (from `tanstack/useUsers.ts`):**
```tsx
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profileData: any) => {
      const response = await userAPI.updateProfile(profileData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'profile'] });
      console.log('Profile updated successfully');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || 'Failed to update profile';
      console.error('Error:', errorMessage);
    },
  });
};
```

### Form State

#### `firstName`
- **First name state:** string, initialised from the fetched profile.
```tsx
const [firstName, setFirstName] = useState('')
```

#### `lastName`
- **Last name state:** string, initialised from the fetched profile.
```tsx
const [lastName, setLastName] = useState('')
```

#### `phone`
- **Phone state:** string, optional; initialised from the fetched profile.
```tsx
const [phone, setPhone] = useState('')
```

#### `inlineStatus`
- **Inline status state:** success or error message to display beneath the form.
```tsx
const [inlineStatus, setInlineStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
```

#### `avatarUri`
- **Avatar preview URI:** points at the server-hosted image or locally-picked file URI.
```tsx
const [avatarUri, setAvatarUri] = useState<string | null>(null)
```

#### `avatarFile`
- **Avatar file payload:** `{ uri, name, type }` ready for `FormData` uploads (native only); `null` on web until fetched.
```tsx
const [avatarFile, setAvatarFile] = useState<{ uri: string; name: string; type: string } | null>(null)
```

#### `avatarRemoved`
- **Avatar removed flag:** when `true`, the mutation sends `avatar: null` to clear the existing image.
```tsx
const [avatarRemoved, setAvatarRemoved] = useState(false)
```

## Functions Involved

### `resetInlineStatus()`
**purpose:** Clears the `inlineStatus` banner whenever the user edits any field.

**function implementation:**
```tsx
const resetInlineStatus = useCallback(() => {
  if (inlineStatus) {
    setInlineStatus(null);
  }
}, [inlineStatus]);
```

### `handleChangeAvatar()`
**purpose:** Requests media library permission, opens the system image picker, and stores the selected asset for upload.

**process:**
1. Requests `ImagePicker.requestMediaLibraryPermissionsAsync()`; sets an error status and returns if denied.
2. Opens the library with square crop and 0.85 quality.
3. Returns early if the picker is cancelled or yields no asset.
4. Derives `assetName` and `assetType` from the result (with safe fallbacks).
5. Updates `avatarUri` (for preview) and `avatarFile` (for upload), and resets `avatarRemoved`.

**function implementation:**
```tsx
const handleChangeAvatar = useCallback(async () => {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setInlineStatus({
        type: 'error',
        text: 'Photo library access is required to change your avatar.',
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (result.canceled) return;

    const asset = result.assets?.[0];
    if (!asset) return;

    const assetName = asset.fileName ?? `avatar-${Date.now()}.jpg`;
    const assetType = asset.mimeType ?? 'image/jpeg';

    setAvatarUri(asset.uri);
    setAvatarFile({ uri: asset.uri, name: assetName, type: assetType });
    setAvatarRemoved(false);
    resetInlineStatus();
  } catch {
    setInlineStatus({
      type: 'error',
      text: 'Unable to open your photo library right now. Please try again.',
    });
  }
}, [resetInlineStatus]);
```

### `handleRemoveAvatar()`
**purpose:** Clears the avatar preview and sets the `avatarRemoved` flag so the mutation sends `avatar: null`.

**function implementation:**
```tsx
const handleRemoveAvatar = useCallback(() => {
  setAvatarUri(null);
  setAvatarFile(null);
  setAvatarRemoved(true);
  resetInlineStatus();
}, [resetInlineStatus]);
```

### `handleSave()`
**purpose:** Validates required fields, builds the correct payload (JSON or `FormData`), calls the mutation, dispatches the Redux update, and navigates back on success.

**process:**
1. Trims `firstName`, `lastName`, and `phone`.
2. Checks `firstName` and `lastName` are non-empty; sets an error status and returns early if not.
3. Builds a JSON payload by default (`{ firstName, lastName, phone? }`).
4. If `avatarFile` is set, switches to a `FormData` payload — on web it fetches the blob first before appending.
5. If `avatarRemoved` is true (and no new file), merges `avatar: null` into the JSON payload.
6. Calls `mutateAsync(payload)`; dispatches `updateUser` if the response contains an updated user object.
7. Sets a success status and navigates back after 600 ms.
8. On error, sets an error status from `err.response?.data?.message` or a fallback.

**function implementation:**
```tsx
const handleSave = useCallback(async () => {
  const trimmedFirst = firstName.trim();
  const trimmedLast = lastName.trim();
  const trimmedPhone = phone.trim();

  if (!trimmedFirst || !trimmedLast) {
    setInlineStatus({ type: 'error', text: 'First name and last name are required.' });
    return;
  }

  setInlineStatus(null);

  try {
    let payload: any = {
      firstName: trimmedFirst,
      lastName: trimmedLast,
      phone: trimmedPhone || undefined,
    };

    if (avatarFile) {
      const formData = new FormData();
      formData.append('firstName', trimmedFirst);
      formData.append('lastName', trimmedLast);
      if (trimmedPhone) formData.append('phone', trimmedPhone);
      if (Platform.OS === 'web') {
        const fileResponse = await fetch(avatarFile.uri);
        const blob = await fileResponse.blob();
        formData.append('avatar', blob, avatarFile.name);
      } else {
        formData.append('avatar', { uri: avatarFile.uri, name: avatarFile.name, type: avatarFile.type } as any);
      }
      payload = formData;
    } else if (avatarRemoved) {
      payload = { ...payload, avatar: null };
    }

    const result = await mutateAsync(payload);

    const updatedUser = result?.data?.user ?? result?.user;
    if (updatedUser) {
      dispatch(updateUser(updatedUser));
    }

    setInlineStatus({ type: 'success', text: 'Profile updated successfully.' });
    setTimeout(() => router.back(), 600);
  } catch (err: any) {
    const message = err?.response?.data?.message || err?.message || 'Unable to update profile right now.';
    setInlineStatus({ type: 'error', text: message });
  }
}, [avatarFile, avatarRemoved, dispatch, firstName, lastName, mutateAsync, phone, router]);
```

### `handleCancel()`
**purpose:** Discards changes and returns to the previous screen.

**function implementation:**
```tsx
const handleCancel = () => {
  router.back();
};
```

### `currentAvatar`
**purpose:** A memoised value that resolves the correct avatar URI to display in the preview — respects the removed flag, a freshly picked file, and the server-hosted URL in that priority order.

**function implementation:**
```tsx
const currentAvatar = useMemo(() => {
  if (avatarRemoved) return null;
  if (avatarUri) return avatarUri;
  return profile?.avatar ?? null;
}, [avatarRemoved, avatarUri, profile?.avatar]);
```

### `isBusy`
**purpose:** A derived boolean that disables buttons while the mutation is pending.

**function implementation:**
```tsx
const isBusy = isPending;
```

## API Integration

### `PUT /api/users/profile`

#### Interface
```tsx
// Two payload shapes depending on whether an avatar file is included:
// JSON:    { firstName, lastName, phone?, avatar?: null }
// FormData: { firstName, lastName, phone?, avatar: File }
```

#### Payload
```json
{
  "firstName": "string",
  "lastName": "string",
  "phone": "string (optional)",
  "avatar": "File | null (optional)"
}
```

#### API
```typescript
export const userAPI = {
  updateProfile: (profileData: any) => api.put('/api/users/profile', profileData),
}
```

#### TanStack Hook
```tsx
export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profileData: any) => {
      const response = await userAPI.updateProfile(profileData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'profile'] });
    },
  });
};
```

#### Contract
`data.data.user` or `data.user` contains the updated user object.

#### Response
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "user": {
      "id": "string",
      "firstName": "string",
      "lastName": "string",
      "email": "string",
      "phone": "string",
      "avatar": "string",
      "isActive": true,
      "emailVerified": true,
      "roles": [{ "_id": "string", "name": "string", "displayName": "string" }],
      "createdAt": "string",
      "updatedAt": "string"
    }
  }
}
```

#### Token Handling
No new auth tokens are issued. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
API returns a message in `response.data.message`; falls back to `err.message` or a generic string. `onError` in the mutation hook logs the error; the screen surfaces it via `inlineStatus`.

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping `KeyboardAvoidingView` + `ScrollView`.
- **Keyboard handling:** `behavior="padding"` on iOS; `undefined` on Android to prevent double offset.
- **Avatar block:** centred `Pressable` avatar (image or initials fallback) with a "Tap to change avatar" label; a "Remove avatar" link appears when an avatar is set.
- **Form section:** stacked `View` containers using `gap-5` with `form-label` and `form-input` / `form-input-disabled` utility classes.
- **Action row:** right-aligned Cancel + Save buttons using `btn`, `btn-secondary`, and `btn-primary` utility classes.
- **Feedback:** `Alert` component renders `inlineStatus` above the action row.

## Planned Layout
```
┌───────────────────────────────┐
│       "Edit Profile" title    │
├───────────────────────────────┤
│      Avatar / Initials        │
│    "Tap to change avatar"     │
│      [Remove avatar]          │
├───────────────────────────────┤
│     First name TextInput      │
├───────────────────────────────┤
│     Last name TextInput       │
├───────────────────────────────┤
│     Email (disabled)          │
├───────────────────────────────┤
│     Phone TextInput           │
├───────────────────────────────┤
│  Inline success / error Alert │
├───────────────────────────────┤
│    [ Cancel ]  [ Save changes]│
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│              Edit Profile                     │
│                                               │
│              [ Avatar / JD ]                  │
│           Tap to change avatar                │
│              Remove avatar                    │
│                                               │
│  First name  [______________________________] │
│  Last name   [______________________________] │
│  Email       [client@example.com (disabled)]  │
│  Phone       [______________________________] │
│                                               │
│  [  Alert banner (success / error)  ]         │
│                                               │
│          [ Cancel ]  [ Save changes ]         │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `First Name Field`
**Purpose**: Collects the user's first name.
**Applicable**: Uses `autoCapitalize="words"`. Required field; trimmed before submission.

**Input implementation**:
```tsx
<View className="gap-2">
  <Text className="form-label">First name</Text>
  <TextInput
    value={firstName}
    onChangeText={(value) => {
      setFirstName(value);
      resetInlineStatus();
    }}
    autoCapitalize="words"
    placeholder="Jane"
    className="form-input"
  />
</View>
```

### `Last Name Field`
**Purpose**: Collects the user's last name.
**Applicable**: Uses `autoCapitalize="words"`. Required field; trimmed before submission.

**Input implementation**:
```tsx
<View className="gap-2">
  <Text className="form-label">Last name</Text>
  <TextInput
    value={lastName}
    onChangeText={(value) => {
      setLastName(value);
      resetInlineStatus();
    }}
    autoCapitalize="words"
    placeholder="Doe"
    className="form-input"
  />
</View>
```

### `Email Field (Read-only)`
**Purpose**: Displays the user's email address. Locked to prevent accidental changes.
**Applicable**: `editable={false}` and `selectTextOnFocus={false}` with `form-input-disabled` styling.

**Input implementation**:
```tsx
<View className="gap-2">
  <Text className="form-label">Email</Text>
  <TextInput
    value={profile?.email ?? ''}
    editable={false}
    selectTextOnFocus={false}
    className="form-input-disabled"
  />
</View>
```

### `Phone Field`
**Purpose**: Collects the user's phone number (optional).
**Applicable**: Uses `keyboardType="phone-pad"`.

**Input implementation**:
```tsx
<View className="gap-2">
  <Text className="form-label">Phone (optional)</Text>
  <TextInput
    value={phone}
    onChangeText={(value) => {
      setPhone(value);
      resetInlineStatus();
    }}
    keyboardType="phone-pad"
    placeholder="e.g. +254712345678"
    className="form-input"
  />
</View>
```

### `Save Changes Button`
**Purpose**: Triggers the profile update mutation.
**Applicable**: Disabled while `isBusy` is true; shows `ActivityIndicator` during submission.

**Input implementation**:
```tsx
<Pressable
  onPress={handleSave}
  disabled={isBusy}
  className="btn btn-primary min-w-[140px]">
  {isBusy ? (
    <ActivityIndicator color="#ffffff" />
  ) : (
    <Text className="btn-text btn-text-primary">Save changes</Text>
  )}
</Pressable>
```

## Error Handling
- `handleSave` validates `firstName` and `lastName` before hitting the API; empty fields show an error `Alert` without a network call.
- API errors from `mutateAsync` are caught and surfaced via `inlineStatus` using `err.response?.data?.message` or a fallback.
- `resetInlineStatus` clears the banner as soon as the user edits any field.
- Media library permission denial shows an error `Alert` without opening the picker.
- Network failures do not mutate stored profile — TanStack Query's cached data persists until a successful response.
- `isBusy` disables both Cancel and Save buttons during submission to prevent double submits.

## Navigation Flow
- Route path: `/(authenticated)/profile/edit`.
- Entry: "Edit Profile" button on `/(authenticated)/profile`.
- On success: `router.back()` after 600 ms returns to the profile overview.
- Cancel: `router.back()` immediately discards all changes.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add proper phone number masking and international format validation.
- Support camera capture in addition to library selection for the avatar picker.
- Show a crop confirmation screen before finalising the avatar selection.
- Add optimistic updates by writing directly to the profile query cache to reduce perceived latency.
- Display a character count for `firstName` and `lastName` fields if the backend enforces length limits.
