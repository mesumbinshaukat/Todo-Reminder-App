import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors, fonts, radii, spacing } from '../theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

/**
 * Clay numeric keypad + PIN dots. Parent receives the entered PIN via onComplete
 * when the user taps the check key (enabled at 4+ digits, max 6).
 */
export function PinPad({
  onComplete,
  error,
  subtitle,
}: {
  onComplete: (pin: string) => void;
  error?: string | null;
  subtitle?: string;
}) {
  const [pin, setPin] = useState('');

  const press = (k: string) => {
    if (k === 'del') {
      setPin((p) => p.slice(0, -1));
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } else if (k && pin.length < 6) {
      const next = pin + k;
      setPin(next);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const reset = () => setPin('');

  return (
    <View style={styles.wrap}>
      {/* dots */}
      <View style={styles.dots}>
        {Array.from({ length: Math.max(pin.length, 4) }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length && styles.dotFilled,
              error && i < pin.length && styles.dotError,
            ]}
          />
        ))}
      </View>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}

      {/* keypad */}
      <View style={styles.grid}>
        {KEYS.map((k, i) => {
          if (k === '') {
            return pin.length >= 4 ? (
              <Pressable
                key="ok"
                style={[styles.key, styles.keyAccent]}
                onPress={() => {
                  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
                  onComplete(pin);
                  reset();
                }}
              >
                <Ionicons name="checkmark" size={24} color="#1B100B" />
              </Pressable>
            ) : (
              <View key="empty" style={styles.key} />
            );
          }
          if (k === 'del') {
            return (
              <Pressable key="del" style={styles.key} onPress={() => press('del')}>
                <Ionicons name="backspace-outline" size={22} color={colors.textDim} />
              </Pressable>
            );
          }
          return (
            <Pressable key={k} style={styles.key} onPress={() => press(k)}>
              <Text style={styles.keyText}>{k}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  dots: { flexDirection: 'row', gap: 14, marginBottom: spacing.lg },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  dotFilled: { backgroundColor: colors.accent, borderColor: colors.accent },
  dotError: { backgroundColor: colors.danger, borderColor: colors.danger },
  subtitle: {
    fontFamily: fonts.medium,
    fontSize: 13,
    color: colors.textDim,
    marginBottom: 6,
  },
  error: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.danger,
    marginBottom: 6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 280,
    justifyContent: 'center',
  },
  key: {
    width: 76,
    height: 64,
    margin: 6,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyAccent: { backgroundColor: colors.accent },
  keyText: { fontFamily: fonts.extrabold, fontSize: 24, color: colors.text },
});
