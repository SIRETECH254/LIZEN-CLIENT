# Project Attach Assets Screen Documentation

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
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ThemedView } from '@/components/themed-view';
import { useGetProject, useUploadAttachment, useDeleteAttachment } from '@/tanstack/useProjects';
```

## Context and State Management

### Context

#### `TanStack Query`
- **Project hook:** `const { data, refetch } = useGetProject(projectId);`
- **Upload mutation:** `const uploadAttachment = useUploadAttachment();`
- **Delete mutation:** `const deleteAttachment = useDeleteAttachment();`

**`useUploadAttachment` hook (from `tanstack/useProjects.ts`):**
```tsx
export const useUploadAttachment = () => {
  return useMutation({
    mutationFn: async ({ projectId, formData }: { projectId: string; formData: FormData }) => {
      const response = await projectAPI.uploadAttachment(projectId, formData);
      return response.data;
    },
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
    },
  });
};
```

**`useDeleteAttachment` hook (from `tanstack/useProjects.ts`):**
```tsx
export const useDeleteAttachment = () => {
  return useMutation({
    mutationFn: async ({ projectId, attachmentId }: { projectId: string; attachmentId: string }) => {
      const response = await projectAPI.deleteAttachment(projectId, attachmentId);
      return response.data;
    },
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
    },
  });
};
```

### Form State

#### `projectId`
- **Route param:** extracted from Expo Router's dynamic segment.
```tsx
const { id: projectId } = useLocalSearchParams<{ id: string }>();
```

#### `selectedFile`
- **Selected file state:** holds the file object returned by `DocumentPicker`, or `null` when nothing is selected.
```tsx
const [selectedFile, setSelectedFile] = useState<DocumentPicker.DocumentPickerAsset | null>(null);
```

#### `uploading`
- **Upload in-progress flag:** boolean that gates the upload button to prevent double submissions.
```tsx
const [uploading, setUploading] = useState(false);
```

#### `deletingId`
- **Deleting attachment ID:** stores the `_id` of the attachment currently being deleted; prevents concurrent deletes.
```tsx
const [deletingId, setDeletingId] = useState<string | null>(null);
```

#### `uploadMessage`
- **Upload feedback state:** stores a success or error string shown after an upload attempt; auto-clears after 3000 ms.
```tsx
const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
```

#### `attachments`
- **Derived attachments array:** normalised from the project TanStack Query response.
```tsx
const attachments = useMemo(() => {
  const project = data?.data?.project || data?.project || data?.data || data;
  return project?.attachments || [];
}, [data]);
```

## Functions Involved

### `formatFileSize()`
**purpose:** Converts a raw byte count to a human-readable string (B, KB, or MB).

**function implementation:**
```tsx
const formatFileSize = (bytes: number): string => {
  if (!bytes) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};
```

### `handleSelectFile()`
**purpose:** Opens the native document picker and stores the first selected asset in `selectedFile`.

**process:**
1. Calls `DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true })`.
2. If the result is not cancelled and `assets` is non-empty, stores `result.assets[0]` in `selectedFile`.

**function implementation:**
```tsx
const handleSelectFile = async () => {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  });
  if (!result.canceled && result.assets?.length > 0) {
    setSelectedFile(result.assets[0]);
  }
};
```

### `handleUpload()`
**purpose:** Builds a `FormData` payload from `selectedFile` and calls the upload mutation.

**process:**
1. Guards: returns early if no `selectedFile` or already `uploading`.
2. Sets `uploading` to `true`.
3. Builds `FormData` with `formData.append('file', { uri, type: mimeType, name })`.
4. Calls `uploadAttachment.mutateAsync({ projectId, formData })`.
5. On success: clears `selectedFile`, sets success `uploadMessage`, and schedules auto-clear after 3000 ms.
6. On error: sets error `uploadMessage` from `error.message`.
7. Always sets `uploading` to `false`.

**function implementation:**
```tsx
const handleUpload = async () => {
  if (!selectedFile || uploading) return;
  setUploading(true);
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: selectedFile.uri,
      type: selectedFile.mimeType || 'application/octet-stream',
      name: selectedFile.name,
    } as any);
    await uploadAttachment.mutateAsync({ projectId, formData });
    setSelectedFile(null);
    setUploadMessage({ type: 'success', text: 'File uploaded successfully' });
    setTimeout(() => setUploadMessage(null), 3000);
  } catch (error: any) {
    setUploadMessage({ type: 'error', text: error.message || 'Upload failed' });
  } finally {
    setUploading(false);
  }
};
```

### `handleDelete()`
**purpose:** Deletes an attachment by ID after setting `deletingId` to block concurrent deletes.

**process:**
1. Sets `deletingId` to `attachmentId`.
2. Calls `deleteAttachment.mutateAsync({ projectId, attachmentId })`.
3. Clears `deletingId` after the mutation settles.

**function implementation:**
```tsx
const handleDelete = async (attachmentId: string) => {
  setDeletingId(attachmentId);
  try {
    await deleteAttachment.mutateAsync({ projectId, attachmentId });
  } finally {
    setDeletingId(null);
  }
};
```

### `handleDownload()`
**purpose:** Opens an attachment URL in the device browser or download handler.

**function implementation:**
```tsx
const handleDownload = (url: string) => {
  Linking.openURL(url);
};
```

## API Integration

### `POST /api/projects/:id/attachments`

#### Interface
```tsx
interface UploadPayload {
  projectId: string;
  formData: FormData; // multipart/form-data with 'file' field
}
```

#### Payload
```
Content-Type: multipart/form-data
Field: file — the binary asset with uri, mimeType, and name.
```

#### API
```typescript
export const projectAPI = {
  uploadAttachment: (projectId: string, formData: FormData) =>
    api.post(`/api/projects/${projectId}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteAttachment: (projectId: string, attachmentId: string) =>
    api.delete(`/api/projects/${projectId}/attachments/${attachmentId}`),
};
```

#### TanStack Hook
```tsx
export const useUploadAttachment = () => {
  return useMutation({
    mutationFn: async ({ projectId, formData }) => {
      const response = await projectAPI.uploadAttachment(projectId, formData);
      return response.data;
    },
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
    },
  });
};

export const useDeleteAttachment = () => {
  return useMutation({
    mutationFn: async ({ projectId, attachmentId }) => {
      const response = await projectAPI.deleteAttachment(projectId, attachmentId);
      return response.data;
    },
    onSuccess: (_, { projectId }) => {
      queryClient.invalidateQueries({ queryKey: ['projects', projectId] });
    },
  });
};
```

#### Contract
Upload: `data.success` confirms the operation; the attachment list is refreshed via cache invalidation.
Delete: `data.success` confirms removal; the attachment list is refreshed via cache invalidation.

#### Response
```json
{
  "success": true,
  "message": "Attachment uploaded successfully",
  "data": {
    "attachment": {
      "_id": "string",
      "name": "string",
      "url": "string",
      "size": 0,
      "mimeType": "string"
    }
  }
}
```

#### Token Handling
No token exchange. The Axios interceptor attaches `Authorization: Bearer <accessToken>` automatically.

#### Error Handling
Upload and delete errors are caught in `try/catch` and surfaced via `uploadMessage`. The `deletingId` state prevents concurrent deletes; `uploading` prevents concurrent uploads.

### `DELETE /api/projects/:id/attachments/:attachmentId`

#### Interface
```tsx
interface DeletePayload {
  projectId: string;
  attachmentId: string;
}
```

#### Payload
```
No payload. IDs provided via URL path segments.
```

## UI Structure
- **Screen shell:** `ThemedView` with `bg-slate-50 dark:bg-gray-950` wrapping a `ScrollView`.
- **Header:** "Project Attachments" title, project name subtitle (from loaded project data).
- **File picker section:** "Select File" button; once selected, a preview row shows the file name and size with a "Remove" option.
- **Upload button:** disabled while `uploading`; shows `ActivityIndicator` during submission.
- **Feedback banner:** `uploadMessage` renders a success (green) or error (red) inline banner; auto-hides after 3 s.
- **Attachments list:** each item shows file name, size, download icon (`Pressable` → `Linking.openURL`), and delete icon (`Pressable` with `ActivityIndicator` while `deletingId === attachment._id`).
- **Empty state:** "No attachments yet" message when the list is empty.
- **Back to Project button:** at the bottom, navigates to the project detail screen.
- **Dark mode:** all colours driven by Tailwind dark-mode variants.

## Planned Layout
```
┌───────────────────────────────┐
│  "Project Attachments" title  │
│  Project name subtitle        │
├───────────────────────────────┤
│  [ Select File ]              │
│  Selected: filename.pdf (2MB) │
│  [ Upload File ]              │
│  Success / error banner       │
├───────────────────────────────┤
│  Existing Attachments         │
│  ┌──────────────────────────┐ │
│  │ brief.pdf  120 KB  [↓][×]│ │
│  └──────────────────────────┘ │
│  (repeated per attachment)    │
├───────────────────────────────┤
│  [ Back to Project ]          │
└───────────────────────────────┘
```

## Sketch Wireframe
```
┌───────────────────────────────────────────────┐
│         White / themed background             │
│                                               │
│  Project Attachments                          │
│  Website Redesign                             │
│                                               │
│  [ Select File ]                              │
│                                               │
│  Selected file:                               │
│  📄 wireframes.fig  (2.3 MB)   [Remove]       │
│                                               │
│  [ Upload File ]                              │
│                                               │
│  ✅ File uploaded successfully                │
│                                               │
│  Attachments (2)                              │
│  ┌──────────────────────────────────────────┐ │
│  │ 📄 brief.pdf        120 KB   [↓]  [×]   │ │
│  └──────────────────────────────────────────┘ │
│  ┌──────────────────────────────────────────┐ │
│  │ 📄 mockups.zip      4.5 MB   [↓]  [×]   │ │
│  └──────────────────────────────────────────┘ │
│                                               │
│  [ Back to Project ]                          │
└───────────────────────────────────────────────┘
```

## Form Inputs

### `Select File Button`
**Purpose**: Opens the native document picker to select any file type.
**Applicable**: Always enabled; replaces the current `selectedFile` on each press.

**Input implementation**:
```tsx
<Pressable onPress={handleSelectFile} className="btn btn-secondary">
  <Text className="btn-text">Select File</Text>
</Pressable>
```

### `Upload File Button`
**Purpose**: Triggers the upload mutation with the selected file.
**Applicable**: Disabled when no file is selected or `uploading` is true.

**Input implementation**:
```tsx
<Pressable
  onPress={handleUpload}
  disabled={!selectedFile || uploading}
  className="btn btn-primary">
  {uploading ? (
    <ActivityIndicator color="#ffffff" />
  ) : (
    <Text className="btn-text btn-text-primary">Upload File</Text>
  )}
</Pressable>
```

### `Download Attachment Button`
**Purpose**: Opens the attachment URL in the browser or system download handler.
**Applicable**: One per attachment row.

**Input implementation**:
```tsx
<Pressable onPress={() => handleDownload(attachment.url)}>
  <MaterialIcons name="download" size={20} color="#2563eb" />
</Pressable>
```

### `Delete Attachment Button`
**Purpose**: Deletes the attachment from the server and refreshes the list.
**Applicable**: One per attachment row; shows spinner while `deletingId === attachment._id`.

**Input implementation**:
```tsx
<Pressable
  onPress={() => handleDelete(attachment._id)}
  disabled={deletingId === attachment._id}>
  {deletingId === attachment._id ? (
    <ActivityIndicator size="small" color="#dc2626" />
  ) : (
    <MaterialIcons name="delete" size={20} color="#dc2626" />
  )}
</Pressable>
```

## Error Handling
- Document picker cancellations are silently ignored (result.canceled check).
- Upload errors are caught in `try/catch` and displayed via `uploadMessage` (red banner).
- Delete errors are caught in `try/catch`; `deletingId` is cleared in `finally` to re-enable the button.
- `uploading` boolean prevents double-submission of the upload form.
- `deletingId` prevents concurrent deletes on different attachments simultaneously.
- Success `uploadMessage` auto-clears after 3000 ms to avoid stale feedback.

## Navigation Flow
- Route: `/(authenticated)/projects/[id]/attach-assets`.
- Entry: "Attach Assets" button on `/(authenticated)/projects/[id]`.
- "Back to Project" button ➞ `/(authenticated)/projects/[id]`.
- Header back button ➞ `/(authenticated)/projects/[id]`.
- Parent `AuthenticatedLayout` guards this route; unauthenticated users are redirected to `/(public)/login`.

## Future Enhancements
- Add image preview thumbnails for image attachments.
- Support multiple file selection in a single picker session.
- Add file type filter (images only, documents only).
- Show upload progress percentage for large files.
- Add rename attachment functionality.
