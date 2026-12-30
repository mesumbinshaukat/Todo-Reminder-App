import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';

// Bundled presets — the .wav files live in assets/notification-sounds/ and are
// copied into Android res/raw by the expo-notifications config plugin, so they
// work for alerts even when the app is killed.
export const SOUND_PRESETS = [
  { id: 'default', label: 'Default', hint: 'System notification sound' },
  { id: 'chime', label: 'Chime', hint: 'Soft two-note tone' },
  { id: 'bell', label: 'Bell', hint: 'Warm bell' },
  { id: 'pop', label: 'Pop', hint: 'Quick pop' },
  { id: 'marimba', label: 'Marimba', hint: 'Plucky marimba' },
] as const;

export type PresetId = (typeof SOUND_PRESETS)[number]['id'];

export const CUSTOM_PREFIX = 'custom:';

export function soundLabel(sound: string): string {
  if (sound === 'default') return 'Default';
  if (sound.startsWith(CUSTOM_PREFIX)) return 'Custom';
  return SOUND_PRESETS.find((p) => p.id === sound)?.label ?? 'Default';
}

export function isPresetSound(sound: string): boolean {
  return SOUND_PRESETS.some((p) => p.id === sound);
}

/**
 * Lets the user pick an audio file. The file is copied into the app's document
 * directory so it survives cache cleanup.
 *
 * Platform note: Android notification-channel sounds must live in res/raw at
 * build time, so a runtime-picked file cannot replace the system alert sound
 * while the app is closed. Presets always work. Custom files are stored and
 * played through expo-av when the app is in the foreground.
 */
export async function pickCustomSound(): Promise<string | null> {
  if (Platform.OS === 'web') return null;
  const result = await DocumentPicker.getDocumentAsync({
    type: 'audio/*',
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.length) return null;
  const asset = result.assets[0];
  const dir = `${FileSystem.documentDirectory}sounds/`;
  await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const dest = `${dir}${Date.now()}-${asset.name ?? 'sound.mp3'}`;
  await FileSystem.copyAsync({ from: asset.uri, to: dest });
  return `${CUSTOM_PREFIX}${dest}`;
}

export function customSoundUri(sound: string): string | null {
  return sound.startsWith(CUSTOM_PREFIX) ? sound.slice(CUSTOM_PREFIX.length) : null;
}
