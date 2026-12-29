import { Alert } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImagePicker from 'expo-image-picker';

const FOLDER = FileSystem.documentDirectory; // null sur le web

export async function pickPhoto(from: 'gallery' | 'camera' = 'gallery'): Promise<string | null> {
  const camera = from === 'camera';
  const { status } = await (camera ? ImagePicker.requestCameraPermissionsAsync() : ImagePicker.requestMediaLibraryPermissionsAsync());
  if (status !== 'granted') {
    Alert.alert('Permission refusée', `Autorise l’accès à ${camera ? 'l’appareil photo' : 'la galerie'} dans les réglages.`);
    return null;
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 };
  const result = await (camera ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  return result.canceled ? null : result.assets[0].uri;
}

/** La photo choisie est dans un dossier que le téléphone peut vider : on la copie dans celui de l’app.
    Seul le nom est gardé, car l’adresse de ce dossier peut changer à une mise à jour. */
export async function keepPhoto(uri: string): Promise<string> {
  if (!FOLDER) return uri;
  const name = `exercice-${Date.now()}.${uri.split('.').pop()}`;
  await FileSystem.copyAsync({ from: uri, to: FOLDER + name });
  return name;
}

export function photoUri(photo: string): string {
  return photo.includes(':') ? photo : FOLDER + photo;
}

export function discardPhoto(photo: string) {
  if (FOLDER && !photo.includes(':')) FileSystem.deleteAsync(FOLDER + photo, { idempotent: true }).catch(() => {});
}
