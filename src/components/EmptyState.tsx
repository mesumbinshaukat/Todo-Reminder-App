import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, spacing } from '../theme';
import { ClayButton } from './ui';

export function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.clayCircle}>
        <Ionicons name="checkmark-done" size={44} color={colors.accent} />
      </View>
      <Text style={styles.title}>All clear</Text>
      <Text style={styles.sub}>Nothing on your plate. Add a task and let Remindo nudge you at the right time.</Text>
      <ClayButton label="Add your first task" icon="add" onPress={onAdd} style={{ marginTop: spacing.xl }} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xxl * 2, paddingHorizontal: spacing.xl },
  clayCircle: {
    width: 96,
    height: 96,
    borderRadius: 32,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  title: { fontFamily: fonts.extrabold, fontSize: 22, color: colors.text, marginBottom: 6 },
  sub: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textDim,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 280,
  },
});
