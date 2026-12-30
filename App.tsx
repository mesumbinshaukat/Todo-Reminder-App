import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppState,
  Platform,
  Pressable,
  ScrollView,
  StatusBar as RNStatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useFonts } from 'expo-font';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { StatusBar } from 'expo-status-bar';
import type { Task, TaskDraft } from './src/types';
import { colors, fonts, radii, spacing, clayCard } from './src/theme';
import { useTasks } from './src/hooks/useTasks';
import { getSettings, setTaskCompleted } from './src/db';
import { isLockEnabled } from './src/services/lock';
import { ensureChannels, playCustomSoundForTask, requestPermission } from './src/services/notifications';
import { TaskCard } from './src/components/TaskCard';
import { seedDemoTasks } from './src/dev/seed';
import { TaskEditor } from './src/components/TaskEditor';
import { SettingsScreen } from './src/components/SettingsScreen';
import { LockScreen } from './src/components/LockScreen';
import { EmptyState } from './src/components/EmptyState';
import { IconButton, Loading, SectionLabel } from './src/components/ui';
import { dateKey } from './src/services/notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

interface Section {
  key: string;
  title: string;
  data: Task[];
}

function groupTasks(tasks: Task[]): Section[] {
  const active = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);
  const todayKey = dateKey(new Date());
  const tomorrowKey = dateKey(new Date(Date.now() + 86400000));

  const byFire = (a: Task, b: Task) =>
    (a.nextFireAt ?? Number.MAX_SAFE_INTEGER) - (b.nextFireAt ?? Number.MAX_SAFE_INTEGER) ||
    b.createdAt - a.createdAt;

  const fireDay = (t: Task) => (t.nextFireAt ? dateKey(new Date(t.nextFireAt)) : null);

  const today = active.filter((t) => fireDay(t) === todayKey).sort(byFire);
  const tomorrow = active.filter((t) => fireDay(t) === tomorrowKey).sort(byFire);
  const upcoming = active
    .filter((t) => {
      const d = fireDay(t);
      return d !== null && d !== todayKey && d !== tomorrowKey;
    })
    .sort(byFire);
  const inbox = active
    .filter((t) => t.nextFireAt === null)
    .sort((a, b) => b.createdAt - a.createdAt);

  const sections: Section[] = [];
  if (today.length) sections.push({ key: 'today', title: 'Today', data: today });
  if (tomorrow.length) sections.push({ key: 'tomorrow', title: 'Tomorrow', data: tomorrow });
  if (upcoming.length) sections.push({ key: 'upcoming', title: 'Upcoming', data: upcoming });
  if (inbox.length) sections.push({ key: 'inbox', title: 'Inbox', data: inbox });
  if (done.length) sections.push({ key: 'done', title: 'Completed', data: done });
  return sections;
}

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Burning the midnight oil?';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  const { tasks, loaded, reload, addTask, updateTask, toggleComplete, removeTask, clearCompleted } =
    useTasks();

  const [appReady, setAppReady] = useState(false);
  const [locked, setLocked] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  // Web-only screenshot helpers: ?demo=1 seeds sample tasks, ?shot=<screen>
  // auto-opens a UI state for store screenshot capture.
  const shotParam =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const demoMode = shotParam?.get('demo') === '1';
  const shot = shotParam?.get('shot');

  // ---------- boot: permissions, channels, notification category ----------
  useEffect(() => {
    (async () => {
      await ensureChannels();
      await requestPermission();
      if (Platform.OS !== 'web') {
        await Notifications.setNotificationCategoryAsync('remindo-task', [
          { identifier: 'done', buttonTitle: 'Done', options: { opensAppToForeground: false } },
        ]);
      }
      if (demoMode) await seedDemoTasks();
      await reload();
      const s = await getSettings();
      setLocked(s.lockEnabled);
      setAppReady(true);
      if (shot === 'editor') openEditor(null);
      else if (shot === 'settings') setSettingsOpen(true);
      else if (shot === 'lock') setLocked(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- app state: re-lock + reconcile on foreground ----------
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        isLockEnabled().then((on) => {
          if (on) setLocked(true);
        });
        reload();
      }
    });
    return () => sub.remove();
  }, [reload]);

  // ---------- notification listeners ----------
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const received = Notifications.addNotificationReceivedListener((n) => {
      const taskId = n.request.content.data?.taskId as string | undefined;
      if (taskId) playCustomSoundForTask(taskId).catch(() => {});
    });
    const response = Notifications.addNotificationResponseReceivedListener((r) => {
      if (r.actionIdentifier === 'done') {
        const taskId = r.notification.request.content.data?.taskId as string | undefined;
        if (taskId) {
          const t = tasks.find((x) => x.id === taskId);
          if (t && !t.completed) setTaskCompleted(taskId, true);
          reload();
        }

      }
    });
    return () => {
      received.remove();
      response.remove();
    };
  }, [tasks, reload]);

  const sections = useMemo(() => groupTasks(tasks), [tasks]);
  const doneCount = tasks.filter((t) => t.completed).length;
  const progress = tasks.length ? doneCount / tasks.length : 0;

  const openEditor = useCallback((task: Task | null) => {
    setEditing(task);
    setEditorOpen(true);
  }, []);

  const confirmDelete = useCallback(
    (task: Task) => {
      Alert.alert('Delete task?', `"${task.title}" will be permanently removed.`, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => removeTask(task.id),
        },
      ]);
    },
    [removeTask]
  );

  const handleSave = useCallback(
    (draft: TaskDraft) => {
      if (editing) updateTask(editing.id, draft);
      else addTask(draft);
    },
    [editing, updateTask, addTask]
  );

  if (!fontsLoaded || !appReady) {
    return <View style={styles.boot} />;
  }

  return (
    <SafeAreaProvider>
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <RNStatusBar barStyle="light-content" />

      {locked ? (
        <LockScreen onUnlock={() => setLocked(false)} />
      ) : (
        <>
          {/* header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.greeting}>{greeting()}</Text>
              <Text style={styles.date}>
                {new Date().toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </Text>
            </View>
            <IconButton
              icon="settings-outline"
              onPress={() => setSettingsOpen(true)}
              accessibilityLabel="Settings"
            />
          </View>

          {/* progress */}
          {tasks.length > 0 ? (
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
              </View>
              <Text style={styles.progressText}>
                {doneCount} of {tasks.length} done
              </Text>
            </View>
          ) : null}

          {/* list */}
          {!loaded ? (
            <Loading />
          ) : tasks.length === 0 ? (
            <EmptyState onAdd={() => openEditor(null)} />
          ) : (
            <ScrollView
              style={styles.list}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            >
              {sections.map((section) => (
                <View key={section.key}>
                  <SectionLabel
                    right={
                      section.key === 'done' && section.data.length > 0 ? (
                        <Pressable onPress={() => Alert.alert(
                          'Clear completed?',
                          `${section.data.length} completed task${section.data.length > 1 ? 's' : ''} will be removed.`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Clear', style: 'destructive', onPress: clearCompleted },
                          ]
                        )}>
                          <Text style={styles.clearText}>Clear</Text>
                        </Pressable>
                      ) : undefined
                    }
                  >
                    {section.title}
                  </SectionLabel>
                  {section.data.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onToggle={() => toggleComplete(task.id)}
                      onEdit={() => openEditor(task)}
                      onDelete={() => confirmDelete(task)}
                    />
                  ))}
                </View>
              ))}
            </ScrollView>
          )}

          {/* FAB */}
          {!locked && tasks.length > 0 ? (
            <Pressable
              accessibilityLabel="Add task"
              onPress={() => openEditor(null)}
              style={({ pressed }) => [styles.fab, pressed && { transform: [{ scale: 0.94 }] }]}
            >
              <Ionicons name="add" size={28} color="#1B100B" />
            </Pressable>
          ) : null}
        </>
      )}

      <TaskEditor
        visible={editorOpen}
        task={editing}
        onClose={() => setEditorOpen(false)}
        onSave={handleSave}
        onDelete={(id) => {
          removeTask(id);
        }}
      />

      <SettingsScreen
        visible={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onClearCompleted={clearCompleted}
      />
    </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  boot: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  greeting: {
    fontFamily: fonts.extrabold,
    fontSize: 26,
    color: colors.text,
  },
  date: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.textDim,
    marginTop: 2,
  },
  progressWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceHigh,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: colors.accent,
  },
  progressText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textDim },
  list: { flex: 1 },
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: 120 },
  clearText: { fontFamily: fonts.bold, fontSize: 12, color: colors.danger },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.accentDeep,
    shadowOpacity: 0.6,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});
