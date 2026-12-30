import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Task } from '../types';
import { colors, fonts, radii, spacing, clayCard } from '../theme';
import { soundLabel } from '../services/sounds';
import { IconButton } from './ui';

const PRIORITY_COLOR: Record<Task['priority'], string | null> = {
  none: null,
  low: colors.priorityLow,
  medium: colors.priorityMedium,
  high: colors.priorityHigh,
};

function formatFire(task: Task): string | null {
  if (!task.remindEnabled || !task.remindTime) return null;
  const [h, m] = task.remindTime.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 === 0 ? 12 : h % 12;
  let s = `${hh}:${`${m}`.padStart(2, '0')} ${ampm}`;
  if (task.repeatRule === 'daily') s += ' · Daily';
  else if (task.repeatRule === 'weekdays') s += ' · Weekdays';
  else if (task.repeatRule === 'weekly') s += ' · Weekly';
  return s;
}

export function TaskCard({
  task,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const checkScale = useRef(new Animated.Value(task.completed ? 1 : 0)).current;
  const priorityColor = PRIORITY_COLOR[task.priority];
  const reminder = formatFire(task);

  useEffect(() => {
    Animated.spring(checkScale, {
      toValue: task.completed ? 1 : 0,
      useNativeDriver: true,
      friction: 5,
      tension: 120,
    }).start();
  }, [task.completed, checkScale]);

  return (
    <Pressable
      onPress={onEdit}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      {/* complete button */}
      <Pressable
        accessibilityLabel={task.completed ? 'Mark incomplete' : 'Mark complete'}
        onPress={(e) => {
          e.stopPropagation?.();
          Haptics.impactAsync(
            task.completed ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium
          ).catch(() => {});
          onToggle();
        }}
        style={[
          styles.check,
          task.completed && { backgroundColor: colors.accent, borderColor: colors.accent },
          priorityColor && !task.completed && { borderColor: priorityColor },
        ]}
      >
        <Animated.View style={{ transform: [{ scale: checkScale }] }}>
          <Ionicons name="checkmark" size={15} color="#1B100B" />
        </Animated.View>
      </Pressable>

      {/* body */}
      <View style={styles.body}>
        <Text style={[styles.title, task.completed && styles.titleDone]} numberOfLines={2}>
          {task.title}
        </Text>

        <View style={styles.metaRow}>
          {priorityColor ? (
            <View style={styles.metaItem}>
              <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
              <Text style={[styles.metaText, { color: priorityColor }]}>
                {task.priority === 'high' ? 'High' : task.priority === 'medium' ? 'Med' : 'Low'}
              </Text>
            </View>
          ) : null}

          {reminder ? (
            <View style={styles.metaItem}>
              <Ionicons name="notifications-outline" size={12} color={colors.accent} />
              <Text style={styles.metaText}>{reminder}</Text>
            </View>
          ) : null}

          {task.sound !== 'default' ? (
            <View style={styles.metaItem}>
              <Ionicons name="musical-note" size={12} color={colors.textFaint} />
              <Text style={styles.metaText}>{soundLabel(task.sound)}</Text>
            </View>
          ) : null}
        </View>

        {task.tags.length > 0 ? (
          <View style={styles.tagsRow}>
            {task.tags.slice(0, 4).map((tag) => (
              <View key={tag} style={styles.tag}>
                <Text style={styles.tagText}>#{tag}</Text>
              </View>
            ))}
            {task.tags.length > 4 ? (
              <Text style={styles.tagText}>+{task.tags.length - 4}</Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <IconButton icon="trash-outline" onPress={onDelete} size={32} accessibilityLabel="Delete task" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...clayCard,
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  cardPressed: { opacity: 0.8, transform: [{ scale: 0.99 }] },
  check: {
    width: 26,
    height: 26,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  body: { flex: 1, minWidth: 0 },
  title: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.text,
    lineHeight: 22,
  },
  titleDone: {
    color: colors.textFaint,
    textDecorationLine: 'line-through',
    textDecorationColor: colors.textFaint,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: 6,
    alignItems: 'center',
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontFamily: fonts.medium, fontSize: 12, color: colors.textDim },
  priorityDot: { width: 7, height: 7, borderRadius: 4 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  tag: {
    backgroundColor: colors.accentGhost,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  tagText: { fontFamily: fonts.medium, fontSize: 11, color: colors.accent },
});
