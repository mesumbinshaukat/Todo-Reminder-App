import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import { getSettings, setSetting } from '../db';
import { Platform } from 'react-native';

const KEY_ENABLED = 'lock_enabled';
const KEY_PIN_HASH = 'pin_hash';
const KEY_PIN_SALT = 'pin_salt';
const KEY_BIO = 'biometric_enabled';

async function hashPin(pin: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `remindo:${salt}:${pin}`
  );
}

export async function isLockEnabled(): Promise<boolean> {
  return (await getSettings()).lockEnabled;
}

export async function setPin(pin: string) {
  const salt = Crypto.randomUUID();
  const hash = await hashPin(pin, salt);
  await setSetting(KEY_PIN_HASH, hash);
  await setSetting(KEY_PIN_SALT, salt);
  await setSetting(KEY_ENABLED, '1');
}

export async function verifyPin(pin: string): Promise<boolean> {
  const { pinHash, pinSalt } = await getSettings();
  if (!pinHash || !pinSalt) return false;
  return (await hashPin(pin, pinSalt)) === pinHash;
}

export async function disableLock() {
  await setSetting(KEY_ENABLED, '0');
  await setSetting(KEY_BIO, '0');
}

export async function setBiometricEnabled(enabled: boolean) {
  await setSetting(KEY_BIO, enabled ? '1' : '0');
}

export async function isBiometricEnabled(): Promise<boolean> {
  return (await getSettings()).biometricEnabled;
}

export async function biometricAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const [hasHardware, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hasHardware && enrolled;
  } catch {
    return false;
  }
}

export async function authenticateBiometric(): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock Remindo',
      cancelLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    return result.success;
  } catch {
    return false;
  }
}
