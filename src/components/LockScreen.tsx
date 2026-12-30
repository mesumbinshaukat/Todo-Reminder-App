import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fonts, spacing } from '../theme';
import {
  authenticateBiometric,
  biometricAvailable,
  isBiometricEnabled,
  verifyPin,
} from '../services/lock';
import { PinPad } from './PinPad';

const logo = require('../../assets/icon.png');

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [bioAvailable, setBioAvailable] = useState(false);
  const shake = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    biometricAvailable().then(setBioAvailable);
  }, []);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(null), 2000);
    return () => clearTimeout(t);
  }, [error]);

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  // Auto-prompt biometrics once when the lock screen appears.
  const bioTried = useRef(false);
  useEffect(() => {
    if (bioTried.current) return;
    bioTried.current = true;
    (async () => {
      if (!(await isBiometricEnabled())) return;
      const ok = await authenticateBiometric();
      if (ok) onUnlock();
    })();
  }, [onUnlock]);

  const handlePin = async (pin: string) => {
    const ok = await verifyPin(pin);
    if (ok) {
      setError(null);
      onUnlock();
    } else {
      setError('Wrong PIN — try again');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      triggerShake();
    }
  };

  const handleBio = async () => {
    const ok = await authenticateBiometric();
    if (ok) onUnlock();
  };

  return (
    <Animated.View style={[styles.screen, { transform: [{ translateX: shake }] }]}>
      <View style={styles.brand}>
        <Image source={logo} style={styles.logo} resizeMode="cover" />
        <Text style={styles.wordmark}>Remindo</Text>
        <Text style={styles.tagline}>Your tasks, gently reminded.</Text>
      </View>

      <PinPad onComplete={handlePin} error={error} subtitle="Enter your PIN" />

      {bioAvailable ? (
        <Pressable style={styles.bioButton} onPress={handleBio}>
          <Ionicons name="finger-print" size={26} color={colors.accent} />
          <Text style={styles.bioText}>Use biometrics</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    zIndex: 50,
  },
  brand: { alignItems: 'center', marginBottom: spacing.xxl },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 22,
    marginBottom: spacing.md,
  },
  wordmark: {
    fontFamily: fonts.extrabold,
    fontSize: 30,
    color: colors.text,
    letterSpacing: 0.3,
  },
  tagline: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textDim,
    marginTop: 4,
  },
  bioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.xl,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.accentGhost,
    borderWidth: 1,
    borderColor: colors.accent,
  },
  bioText: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent },
});
