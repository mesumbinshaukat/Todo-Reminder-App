import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { Priority, RepeatRule, Task, TaskDraft } from '../types';
import { colors, fonts, radii, spacing, clayCard } from '../theme';
import { dateKey } from '../services/notifications';
import { pickCustomSound, SOUND_PRESETS, soundLabel, CUSTOM_PREFIX } from '../services/sounds';
import { ClayButton, Chip, IconButton, SectionLabel, Toggle } from './ui';

const PRIORITIES: { id: Priority; label: string; color: string }[] = [
  { id: 'none', label: 'None', color: colors.textDim },
  { id: 'low', label: 'Low', color: colors.priorityLow },
  { id: 'medium', label: 'Med', color: colors.priorityMedium },
  { id: 'high', label: 'High', color: colors.priorityHigh },
];

const REPEATS: { id: RepeatRule; label: string }[] = [
  { id: 'none', label: 'Once' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekdays', label: 'Weekdays' },
  { id: 'weekly', label: 'Weekly' },
];

function toDate(dateStr: string | null, hhmm: string | null): Date {
  if (dateStr && hhmm) {
    const [y, mo, d] = dateStr.split('-').map(Number);
    const [h, mi] = hhmm.split(':').map(Number);
    return new Date(y, mo - 1, d, h, mi);
  }
  const now = new Date();
  now.setMinutes(now.getMinutes() + 5);
  now.setSeconds(0, 0);
  return now;
}

function splitDateTime(d: Date) {
  return {
    date: dateKey(d),
    time: `${`${d.getHours()}`.padStart(2, '0')}:${`${d.getMinutes()}`.padStart(2, '0')}`,
  };
}

function formatDisplay(d: Date): string {
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function TaskEditor({
  visible,
  task,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  task: Task | null;
  onClose: () => void;
  onSave: (draft: TaskDraft) => void;
  onDelete?: (id: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('none');
  const [tagsText, setTagsText] = useState('');
  const [remind, setRemind] = useState(false);
  const [remindAt, setRemindAt] = useState<Date>(() => {
    const d = new Date();
    d.setMinutes(d.getMinutes() + 30);
    return d;
  });
  const [repeat, setRepeat] = useState<RepeatRule>('none');
  const [sound, setSound] = useState('default');
  const [showDate, setShowDate] = useState(false);
  const [showTime, setShowTime] = useState(false);
  const [showSound, setShowSound] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  // (Re)initialize form state whenever a different task is opened.
  const key = task?.id ?? 'new';
  if (visible && loadedFor !== key) {
    setLoadedFor(key);
    setTitle(task?.title ?? '');
    setNotes(task?.notes ?? '');
    setPriority(task?.priority ?? 'none');
    setTagsText((task?.tags ?? []).join(', '));
    setRemind(task?.remindEnabled ?? false);
    setRemindAt(toDate(task?.remindDate ?? null, task?.remindTime ?? null));
    setRepeat(task?.repeatRule ?? 'none');
    setSound(task?.sound ?? 'default');
    setShowDate(false);
    setShowTime(false);
    setShowSound(false);
  }
  if (!visible && loadedFor !== null) setLoadedFor(null);

  const tags = useMemo(
    () =>
      tagsText
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 8),
    [tagsText]
  );

  const onDateChange = (event: DateTimePickerEvent, selected?: Date) => {
    setShowDate(false);
    if (event.type === 'set' && selected) setRemindAt(selected);
  };
  const onTimeChange = (event: DateTimePickerEvent, selected?: Date) => {
    setShowTime(false);
    if (event.type === 'set' && selected) setRemindAt(selected);
  };

  const pickSound = async () => {
    const uri = await pickCustomSound();
    if (uri) {
      setSound(uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  };

  const save = () => {
    if (!title.trim()) return;
    const { date, time } = splitDateTime(remindAt);
    onSave({
      title,
      notes,
      priority,
      tags,
      remindEnabled: remind,
      remindTime: remind ? time : null,
      remindDate: remind ? date : null,
      repeatRule: remind ? repeat : 'none',
      sound,
    });
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          {/* grab handle */}
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.headerTitle}>{task ? 'Edit task' : 'New task'}</Text>
            <IconButton icon="close" onPress={onClose} accessibilityLabel="Close" />
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={{ paddingBottom: spacing.xl }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* title */}
            <TextInput
              style={styles.titleInput}
              placeholder="Task title"
              placeholderTextColor={colors.textFaint}
              value={title}
              onChangeText={setTitle}
              autoFocus={!task}
              returnKeyType="done"
              onSubmitEditing={save}
            />
            <TextInput
              style={styles.notesInput}
              placeholder="Notes (optional)"
              placeholderTextColor={colors.textFaint}
              value={notes}
              onChangeText={setNotes}
              multiline
            />

            {/* priority */}
            <SectionLabel>Priority</SectionLabel>
            <View style={styles.wrapRow}>
              {PRIORITIES.map((p) => (
                <Chip
                  key={p.id}
                  label={p.label}
                  tint={p.color}
                  selected={priority === p.id}
                  onPress={() => setPriority(p.id)}
                />
              ))}
            </View>

            {/* tags */}
            <SectionLabel>Tags</SectionLabel>
            <TextInput
              style={styles.fieldInput}
              placeholder="work, home, ideas…"
              placeholderTextColor={colors.textFaint}
              value={tagsText}
              onChangeText={setTagsText}
              autoCapitalize="none"
            />
            {tags.length > 0 ? (
              <View style={styles.wrapRow}>
                {tags.map((t) => (
                  <View key={t} style={styles.tagPreview}>
                    <Text style={styles.tagPreviewText}>#{t}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* reminder */}
            <View style={styles.remindRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.remindTitle}>Reminder</Text>
                <Text style={styles.remindSub}>
                  {remind ? 'Notification scheduled' : 'Off — tap to set a time'}
                </Text>
              </View>
              <Toggle value={remind} onChange={setRemind} />
            </View>

            {remind ? (
              <View style={styles.remindBody}>
                <View style={styles.wrapRow}>
                  <Chip
                    icon="calendar-outline"
                    label={formatDisplay(remindAt)}
                    selected
                    onPress={() => setShowDate(true)}
                  />
                  <Chip
                    icon="time-outline"
                    label={formatTime(remindAt)}
                    selected
                    onPress={() => setShowTime(true)}
                  />
                </View>

                <SectionLabel>Repeat</SectionLabel>
                <View style={styles.wrapRow}>
                  {REPEATS.map((r) => (
                    <Chip
                      key={r.id}
                      label={r.label}
                      selected={repeat === r.id}
                      onPress={() => setRepeat(r.id)}
                    />
                  ))}
                </View>

                {/* sound */}
                <Pressable style={styles.soundRow} onPress={() => setShowSound((s) => !s)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Ionicons name="musical-notes-outline" size={16} color={colors.accent} />
                    <Text style={styles.soundLabel}>Sound</Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.soundValue}>{soundLabel(sound)}</Text>
                    <Ionicons
                      name={showSound ? 'chevron-up' : 'chevron-down'}
                      size={14}
                      color={colors.textFaint}
                    />
                  </View>
                </Pressable>

                {showSound ? (
                  <View style={styles.soundPanel}>
                    {SOUND_PRESETS.map((p) => (
                      <Pressable
                        key={p.id}
                        style={[styles.soundOption, sound === p.id && styles.soundOptionActive]}
                        onPress={() => setSound(p.id)}
                      >
                        <Text
                          style={[
                            styles.soundOptionText,
                            sound === p.id && { color: colors.accent },
                          ]}
                        >
                          {p.label}
                        </Text>
                        <Text style={styles.soundHint}>{p.hint}</Text>
                      </Pressable>
                    ))}
                    <Pressable style={styles.soundOption} onPress={pickSound}>
                      <Text style={styles.soundOptionText}>
                        {sound.startsWith(CUSTOM_PREFIX) ? 'Change file…' : 'Choose audio file…'}
                      </Text>
                      <Text style={styles.soundHint}>
                        {sound.startsWith(CUSTOM_PREFIX) ? 'Custom sound selected' : 'MP3 / WAV / OGG'}
                      </Text>
                    </Pressable>
                    {sound.startsWith(CUSTOM_PREFIX) ? (
                      <Pressable style={styles.soundOption} onPress={() => setSound('default')}>
                        <Text style={[styles.soundOptionText, { color: colors.danger }]}>
                          Remove custom sound
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          {/* footer */}
          <View style={styles.footer}>
            {task && onDelete ? (
              <IconButton
                icon="trash-outline"
                tint={colors.danger}
                onPress={() => {
                  onDelete(task.id);
                  onClose();
                }}
                accessibilityLabel="Delete task"
              />
            ) : (
              <View style={{ width: 38 }} />
            )}
            <ClayButton
              label={task ? 'Save changes' : 'Add task'}
              icon="checkmark"
              disabled={!title.trim()}
              onPress={save}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      {showDate && Platform.OS === 'android' ? (
        <DateTimePicker
          value={remindAt}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onChange={onDateChange}
        />
      ) : null}
      {showTime && Platform.OS === 'android' ? (
        <DateTimePicker
          value={remindAt}
          mode="time"
          display="default"
          is24Hour={false}
          onChange={onTimeChange}
        />
      ) : null}
      {Platform.OS === 'ios' && showDate ? (
        <DateTimePicker
          value={remindAt}
          mode="date"
          display="inline"
          minimumDate={new Date()}
          onChange={onDateChange}
          style={{ alignSelf: 'center', backgroundColor: colors.surface }}
        />
      ) : null}
      {Platform.OS === 'ios' && showTime ? (
        <DateTimePicker
          value={remindAt}
          mode="time"
          display="spinner"
          onChange={onTimeChange}
          style={{ alignSelf: 'center', backgroundColor: colors.surface }}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.bgRaised,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 0,
    maxHeight: '92%',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.borderStrong,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  headerTitle: {
    fontFamily: fonts.extrabold,
    fontSize: 20,
    color: colors.text,
  },
  scroll: { flexGrow: 0 },
  titleInput: {
    fontFamily: fonts.extrabold,
    fontSize: 24,
    color: colors.text,
    paddingVertical: spacing.sm,
  },
  notesInput: {
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textDim,
    minHeight: 44,
    textAlignVertical: 'top',
    paddingBottom: spacing.sm,
  },
  fieldInput: {
    fontFamily: fonts.medium,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  tagPreview: {
    backgroundColor: colors.accentGhost,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 8,
  },
  tagPreviewText: { fontFamily: fonts.medium, fontSize: 12, color: colors.accent },
  remindRow: {
    flexDirection: 'row',
    alignItems: 'center',
    ...clayCard,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  remindTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  remindSub: { fontFamily: fonts.medium, fontSize: 12, color: colors.textDim, marginTop: 2 },
  remindBody: { marginTop: spacing.sm },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
    marginTop: spacing.sm,
  },
  soundLabel: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  soundValue: { fontFamily: fonts.medium, fontSize: 13, color: colors.accent },
  soundPanel: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 8,
    overflow: 'hidden',
  },
  soundOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  soundOptionActive: { backgroundColor: colors.accentGhost },
  soundOptionText: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  soundHint: { fontFamily: fonts.regular, fontSize: 12, color: colors.textFaint, marginTop: 1 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
