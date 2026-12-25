import * as ImagePicker from 'expo-image-picker';

export async function pickPlanImage() {
  const picked = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
  });
  return picked.canceled || !picked.assets[0] ? null : { uri: picked.assets[0].uri, extension: 'jpg' };
}
