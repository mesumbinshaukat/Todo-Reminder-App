import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { colors, fonts, radii, spacing, clayCard } from '../theme';
import { getSettings } from '../db';
import type { Settings } from '../types';
import {
  authenticateBiometric,
  biometricAvailable,
  disableLock,
  setBiometricEnabled,
  setPin,
  verifyPin,
} from '../services/lock';
import { getPermissionStatus, requestPermission } from '../services/notifications';
import { ClayButton, IconButton, SectionLabel, Toggle } from './ui';
import { PinPad } from './PinPad';

type PinMode = 'set' | 'confirm' | null;

export function SettingsScreen({
  visible,
  onClose,
  onClearCompleted,
}: {
  visible: boolean;
  onClose: () => void;
  onClearCompleted: () => void;
}) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>('unknown');
  const [pinMode, setPinMode] = useState<PinMode>(null);
  const [pendingPin, setPendingPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const refresh = async () => {
    setSettings(await getSettings());
  };

  useEffect(() => {
    if (!visible) return;
    refresh();
    biometricAvailable().then(setBioAvailable);
    getPermissionStatus().then((s) => setNotifStatus(s));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const handleLockToggle = async (on: boolean) => {
    if (!on) {
      // Disabling requires proving ownership with the current PIN.
      setPinMode('confirm');
      setPinError(null);
      return;
    }
    setPinMode('set');
    setPendingPin('');
    setPinError(null);
  };

  const handlePinComplete = async (pin: string) => {
    if (pinMode === 'set') {
      if (pin.length < 4) return;
      if (!pendingPin) {
        setPendingPin(pin);
        setPinMode('confirm');
        setPinError(null);
        return;
      }
      if (pin !== pendingPin) {
        setPinError('PINs do not match — start over');
        setPendingPin('');
        setPinMode('set');
        return;
      }
      await setPin(pin);
      setPinMode(null);
      setPendingPin('');
      refresh();
      return;
    }
    if (pinMode === 'confirm') {
      const ok = await verifyPin(pin);
      if (ok) {
        await disableLock();
        setPinMode(null);
        refresh();
      } else {
        setPinError('Wrong PIN');
      }
    }
  };

  const handleBioToggle = async (on: boolean) => {
    if (on) {
      const ok = await authenticateBiometric();
      if (!ok) return;
    }
    await setBiometricEnabled(on);
    refresh();
  };

  const testNotification = async () => {
    if (Platform.OS === 'web') {
      setNotifStatus('unsupported');
      return;
    }
    const granted = await requestPermission();
    setNotifStatus(granted ? 'granted' : 'denied');
    if (!granted) return;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Remindo test',
        body: 'Notifications are working.',
        sound: true,
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 2 },
    });
  };

  const notifLabel =
    notifStatus === 'granted' ? 'Allowed' : notifStatus === 'denied' ? 'Blocked' : 'Unknown';

  const s: Settings = settings ?? {
    lockEnabled: false,
    pinHash: null,
    pinSalt: null,
    biometricEnabled: false,
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title}>Settings</Text>
          <IconButton icon="close" onPress={onClose} accessibilityLabel="Close settings" />
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: spacing.xxl }} showsVerticalScrollIndicator={false}>
          {/* security */}
          <SectionLabel>Security</SectionLabel>
          <View style={styles.card}>
            <SettingsRow
              icon="lock-closed"
              title="App lock"
              subtitle={s.lockEnabled ? 'PIN required to open' : 'Protect with a PIN'}
              last={!s.lockEnabled}
              right={<Toggle value={s.lockEnabled} onChange={handleLockToggle} />}
            />
            {s.lockEnabled ? (
              <>
                {bioAvailable ? (
                  <SettingsRow
                    icon="finger-print"
                    title="Biometric unlock"
                    subtitle="Fingerprint or face"
                    right={
                      <Toggle
                        value={s.biometricEnabled}
                        onChange={handleBioToggle}
                      />
                    }
                  />
                ) : null}
                <SettingsRow
                  icon="keypad"
                  title="Change PIN"
                  subtitle="Set a new PIN"
                  last
                  right={
                    <Pressable onPress={() => { setPinMode('set'); setPendingPin(''); setPinError(null); }}>
                      <Text style={styles.link}>Change</Text>
                    </Pressable>
                  }
                />
              </>
            ) : null}
          </View>

          {/* notifications */}
          <SectionLabel>Notifications</SectionLabel>
          <View style={styles.card}>
            <SettingsRow
              icon="notifications"
              title="Permission"
              subtitle={notifLabel}
              right={
                notifStatus !== 'granted' ? (
                  <Pressable onPress={testNotification}>
                    <Text style={styles.link}>Enable</Text>
                  </Pressable>
                ) : undefined
              }
            />
            <SettingsRow
              icon="paper-plane-outline"
              title="Send test reminder"
              subtitle="Fires in 2 seconds"
              last
              right={
                <Pressable onPress={testNotification}>
                  <Ionicons name="send" size={18} color={colors.accent} />
                </Pressable>
              }
            />
          </View>

          {/* data */}
          <SectionLabel>Data</SectionLabel>
          <View style={styles.card}>
            <SettingsRow
              icon="trash-bin-outline"
              title="Clear completed"
              subtitle="Remove all done tasks"
              last
              right={
                <Pressable onPress={onClearCompleted}>
                  <Text style={[styles.link, { color: colors.danger }]}>Clear</Text>
                </Pressable>
              }
            />
          </View>

          {/* about */}
          <SectionLabel>About</SectionLabel>
          <View style={styles.card}>
            <SettingsRow
              icon="information-circle-outline"
              title="Remindo"
              subtitle="Version 1.0.0 · All data stays on this device"
              last
            />
          </View>
        </ScrollView>
      </View>

      {/* PIN setup / confirm sheet */}
      <Modal visible={pinMode !== null} animationType="fade" transparent onRequestClose={() => setPinMode(null)}>
        <View style={styles.pinBackdrop}>
          <View style={styles.pinSheet}>
            <Text style={styles.pinTitle}>
              {pinMode === 'set'
                ? pendingPin
                  ? 'Confirm your PIN'
                  : 'Create a PIN'
                : 'Enter PIN to disable lock'}
            </Text>
            <PinPad onComplete={handlePinComplete} error={pinError} />
            <Pressable style={{ marginTop: spacing.lg }} onPress={() => setPinMode(null)}>
              <Text style={styles.pinCancel}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

function SettingsRow({
  icon,
  title,
  subtitle,
  right,
  last,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  last?: boolean;
}) {
  return (
    <View style={[styles.row, last && { borderBottomWidth: 0 }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={18} color={colors.accent} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, paddingTop: Platform.OS === 'ios' ? 60 : 40 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  title: { fontFamily: fonts.extrabold, fontSize: 26, color: colors.text },
  card: { ...clayCard, marginHorizontal: spacing.lg, marginBottom: spacing.sm, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: colors.accentGhost,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  rowSub: { fontFamily: fonts.medium, fontSize: 12, color: colors.textDim, marginTop: 1 },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent },
  pinBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  pinSheet: {
    backgroundColor: colors.bgRaised,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  pinTitle: { fontFamily: fonts.extrabold, fontSize: 20, color: colors.text, marginBottom: spacing.lg },
  pinCancel: { fontFamily: fonts.bold, fontSize: 14, color: colors.textDim },
});
