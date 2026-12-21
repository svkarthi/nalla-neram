import { Directory, File, Paths } from 'expo-file-system';

import type { SavedProperty } from '../store/planSlice';

/**
 * Delete an app-owned floor-plan image ONLY when no other saved property references it,
 * preventing duplicate properties from losing their shared image.
 */
export function removeOwnedImageIfUnused(
  uri: string | null | undefined,
  properties: SavedProperty[],
  excludedPropertyId: string,
  keepUri?: string | null,
) {
  if (!uri || uri === keepUri || !uri.startsWith(Paths.document.uri)) return;
  const stillReferenced = properties.some((p) => p.id !== excludedPropertyId && p.imageUri === uri);
  if (stillReferenced) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // The image may already be gone; continuing should still succeed.
  }
}

/**
 * Delete all app-owned floor-plan images (used on full app reset).
 */
export function removeAllOwnedPlanImages(properties: SavedProperty[] = [], activeImageUri?: string | null) {
  const seen = new Set<string>();
  const deleteUri = (uri: string | null | undefined) => {
    if (!uri || seen.has(uri) || !uri.startsWith(Paths.document.uri)) return;
    seen.add(uri);
    try {
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch {
      // Best-effort cleanup during reset.
    }
  };

  deleteUri(activeImageUri);
  for (const prop of properties) deleteUri(prop.imageUri);

  try {
    const dir = new Directory(Paths.document);
    if (dir.exists) {
      for (const entry of dir.list()) {
        if (entry instanceof File && entry.name.startsWith('floor-plan-') && !seen.has(entry.uri)) {
          try {
            entry.delete();
          } catch {
            // Ignore individual file removal errors.
          }
        }
      }
    }
  } catch {
    // Directory listing may be unavailable on web or mocked environments.
  }
}
