import { File } from 'expo-file-system';
import { Image } from 'react-native';

// A single image is all the plan editor needs. The system document picker
// grants access to that file without bundling a crop activity or the camera.
export async function pickPlanImage() {
  const picked = await File.pickFileAsync({ mimeTypes: ['image/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  // Reject unreadable or unsupported files before replacing a saved plan.
  await Image.getSize(file.uri);
  const subtype = file.type?.split('/')[1]?.toLowerCase();
  const extension = subtype && /^[a-z0-9]+$/.test(subtype) ? subtype : 'jpg';
  return { uri: file.uri, extension };
}
