import Constants from 'expo-constants';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import type { BeatMode } from '@/audio/engine';
import { Chip, Glass, IconButton, Row, Screen, Segmented, SectionHeader, T } from '@/components/ui';
import { wipeAll } from '@/db/database';
import { notifyChanged } from '@/db/repo';
import { LANGUAGE_NAMES, LANGUAGES, type LanguageSetting } from '@/i18n';
import { useSettings, type NotificationPrefs } from '@/lib/settings';
import { ensurePermission } from '@/notifications/schedule';
import { colors } from '@/theme/tokens';

export default function You() {
  const { t } = useTranslation();
  const { prefs, update, reload } = useSettings();
  const n = prefs.notifications;

  const setNotif = async (patch: Partial<NotificationPrefs>) => {
    const next = { ...n, ...patch };
    const turningOn = Object.entries(patch).some(([k, v]) => v === true && k !== 'reminderHour');
    if (turningOn && Platform.OS !== 'web') {
      const ok = await ensurePermission();
      if (!ok) Alert.alert(t('settings.notifDenied'));
    }
    await update({ notifications: next });
  };

  const shiftTime = (deltaMin: number) => {
    const total = (n.reminderHour * 60 + n.reminderMinute + deltaMin + 1440) % 1440;
    setNotif({ reminderHour: Math.floor(total / 60), reminderMinute: total % 60 });
  };

  const deleteEverything = () => {
    const go = async () => {
      await wipeAll();
      await reload();
      notifyChanged();
      Alert.alert(t('settings.deleted'));
    };
    if (Platform.OS === 'web') return go();
    Alert.alert(t('settings.deleteAll'), t('settings.deleteAllConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: go },
    ]);
  };

  return (
    <Screen glow="ember">
      <T v="display">{t('settings.title')}</T>

      <SectionHeader title={t('settings.language')} />
      <View style={styles.wrap}>
        {(['system', ...LANGUAGES] as LanguageSetting[]).map((l) => (
          <Chip
            key={l}
            label={l === 'system' ? t('settings.system') : LANGUAGE_NAMES[l]}
            selected={prefs.language === l}
            color={colors.violet}
            onPress={() => update({ language: l })}
          />
        ))}
      </View>

      <SectionHeader title={t('settings.sound')} />
      <Glass style={{ gap: 14 }}>
        <Toggle label={t('settings.autoMode')} hint={t('settings.autoModeHint')} value={prefs.autoMode} onChange={(v) => update({ autoMode: v })} />
        {!prefs.autoMode && (
          <View style={{ gap: 8 }}>
            <T v="small">{t('settings.defaultMode')}</T>
            <Segmented<BeatMode>
              value={prefs.preferredMode}
              onChange={(m) => update({ preferredMode: m })}
              options={[
                { value: 'binaural', label: t('player.binaural') },
                { value: 'isochronic', label: t('player.isochronic') },
              ]}
            />
          </View>
        )}
        <Toggle label={t('settings.haptics')} value={prefs.haptics} onChange={(v) => update({ haptics: v })} />
      </Glass>

      <SectionHeader title={t('settings.notifications')} />
      <Glass style={{ gap: 14 }}>
        <Toggle label={t('settings.reminder')} value={n.reminder} onChange={(v) => setNotif({ reminder: v })} />
        {n.reminder && (
          <Row style={{ justifyContent: 'space-between' }}>
            <T v="small">{t('settings.reminderTime')}</T>
            <Row gap={8}>
              <IconButton size={36} accessibilityLabel="-15 min" onPress={() => shiftTime(-15)}>
                <T v="label">−</T>
              </IconButton>
              <T v="number" style={{ fontSize: 22, minWidth: 70, textAlign: 'center' }}>
                {String(n.reminderHour).padStart(2, '0')}:{String(n.reminderMinute).padStart(2, '0')}
              </T>
              <IconButton size={36} accessibilityLabel="+15 min" onPress={() => shiftTime(15)}>
                <T v="label">+</T>
              </IconButton>
            </Row>
          </Row>
        )}
        <Toggle label={t('settings.weekly')} value={n.weekly} onChange={(v) => setNotif({ weekly: v })} />
        <Toggle label={t('settings.monthly')} value={n.monthly} onChange={(v) => setNotif({ monthly: v })} />
        <Toggle label={t('settings.streakAlert')} value={n.streak} onChange={(v) => setNotif({ streak: v })} />
      </Glass>

      <SectionHeader title={t('settings.privacy')} />
      <Glass style={{ gap: 14 }}>
        <T v="small">{t('settings.privacyText')}</T>
        {Platform.OS !== 'web' && (
          <Toggle label={t('settings.journalLock')} value={prefs.journalLock} onChange={(v) => update({ journalLock: v })} />
        )}
        <Pressable accessibilityRole="button" onPress={deleteEverything} style={styles.danger}>
          <T v="label" style={{ color: '#FCA5A5' }}>
            {t('settings.deleteAll')}
          </T>
        </Pressable>
      </Glass>

      <SectionHeader title={t('settings.about')} />
      <Glass style={{ gap: 10 }}>
        <T v="small">{t('settings.free')}</T>
        <Pressable accessibilityRole="button" onPress={() => router.push('/safety')}>
          <T v="label" style={{ color: colors.violetSoft }}>
            {t('settings.safety')}
          </T>
        </Pressable>
        <T v="small" style={{ color: colors.textMuted }}>
          {t('settings.version')} {Constants.expoConfig?.version ?? '1.0.0'}
        </T>
      </Glass>
    </Screen>
  );
}

function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }): ReactNode {
  return (
    <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}>
        <T v="body">{label}</T>
        {hint ? (
          <T v="small" style={{ fontSize: 12, marginTop: 2 }}>
            {hint}
          </T>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: 'rgba(255,255,255,0.15)', true: colors.violetDeep }}
        thumbColor={colors.text}
        accessibilityLabel={label}
      />
    </Row>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  danger: {
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(252,165,165,0.4)',
    backgroundColor: 'rgba(252,165,165,0.08)',
  },
});
