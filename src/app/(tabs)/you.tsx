import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, StyleSheet, Switch, View } from 'react-native';
import { Pressable } from '@/components/pressable';

import type { BeatMode } from '@/audio/engine';
import { DateTimePicker } from '@/components/date-time-picker';
import { WidgetSettings } from '@/components/widget-settings';
import { CodeSetup } from '@/components/code-setup';
import { CollapsibleSection } from '@/components/collapsible-section';
import { Chip, IconButton, PageHero, Row, Screen, Segmented, T } from '@/components/ui';
import { wipeAll } from '@/db/wipe';
import { notifyChanged } from '@/db/repo';
import { LANGUAGE_NAMES, LANGUAGES, type LanguageSetting } from '@/i18n';
import { useSettings, type NotificationPrefs } from '@/lib/settings';
import { ensurePermission, monthlyDates } from '@/notifications/schedule';
import { formatClock, uses24h } from '@/lib/clock';
import { dayKey } from '@/lib/date';
import { tap } from '@/lib/haptics';
import { hasJournalCode, relockJournal, type LockMethod } from '@/lib/lock';
import { colors } from '@/theme/tokens';

export default function You() {
  const { t, i18n } = useTranslation();
  const { prefs, update, reload } = useSettings();
  // the web preview has no Face ID: there the lock is always the code
  const biometricAvailable = Platform.OS !== 'web';
  const method: LockMethod = biometricAvailable ? prefs.lockMethod : 'code';
  // what to switch on once a new code is saved (null = sheet closed)
  const [codeSheet, setCodeSheet] = useState<null | { then: Partial<typeof prefs> }>(null);
  const setLock = async (on: boolean) => {
    if (on && method === 'code' && !(await hasJournalCode()))
      return setCodeSheet({ then: { journalLock: true, lockMethod: 'code' } });
    relockJournal();
    update({ journalLock: on });
  };
  const setMethod = async (m: LockMethod) => {
    if (m === 'code' && !(await hasJournalCode())) return setCodeSheet({ then: { lockMethod: 'code' } });
    relockJournal();
    update({ lockMethod: m });
  };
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

  // Mon … Sun in the user's language; values are expo weekdays (1 = Sunday).
  const weekdays = [2, 3, 4, 5, 6, 7, 1].map((wd) => ({
    wd,
    label: new Date(2024, 0, 6 + wd).toLocaleDateString(i18n.language, {
      weekday: 'short',
    }),
  }));
  const [nextAt] = monthlyDates(n.monthlyDay, n.monthlyHour, n.monthlyMinute, 1, n.monthlyStart);
  // The picked date is the first review; it then repeats on that day every month.
  const pickMonthly = (d: Date) =>
    setNotif({
      monthlyDay: d.getDate(),
      monthlyHour: d.getHours(),
      monthlyMinute: d.getMinutes(),
      monthlyStart: dayKey(d),
    });
  const nextMonthly = nextAt?.toLocaleString(i18n.language, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    hour: 'numeric',
    minute: '2-digit',
    hour12: !uses24h(),
  });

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
      <PageHero title={t('settings.title')} glow="ember" />

      <CollapsibleSection
        icon="🌐"
        title={t('settings.language')}
        summary={prefs.language === 'system' ? t('settings.system') : LANGUAGE_NAMES[prefs.language]}>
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
      </CollapsibleSection>

      <CollapsibleSection
        icon="🎧"
        title={t('settings.sound')}
        summary={prefs.autoMode ? t('settings.autoMode') : t(`player.${prefs.preferredMode}`)}>
        <Toggle
          label={t('settings.autoMode')}
          hint={t('settings.autoModeHint')}
          value={prefs.autoMode}
          onChange={(v) => update({ autoMode: v })}
        />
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
      </CollapsibleSection>

      <CollapsibleSection
        icon="🔔"
        title={t('settings.notifications')}
        summary={t('summary.notifOn', {
          count: [n.reminder, n.weekly, n.monthly, n.streak].filter(Boolean).length,
        })}>
        <Toggle label={t('settings.reminder')} value={n.reminder} onChange={(v) => setNotif({ reminder: v })} />
        {n.reminder && (
          <SubRow label={t('settings.reminderTime')}>
            <TimeStepper
              hour={n.reminderHour}
              minute={n.reminderMinute}
              onChange={(h, m) => setNotif({ reminderHour: h, reminderMinute: m })}
            />
          </SubRow>
        )}
        <Divider />
        <Toggle label={t('settings.weekly')} value={n.weekly} onChange={(v) => setNotif({ weekly: v })} />
        {n.weekly && (
          <>
            <View style={styles.dayRow}>
              {weekdays.map((d) => (
                <Chip
                  key={d.wd}
                  label={d.label}
                  selected={n.weeklyDay === d.wd}
                  color={colors.violet}
                  onPress={() => setNotif({ weeklyDay: d.wd })}
                />
              ))}
            </View>
            <SubRow label={t('settings.notifTime')}>
              <TimeStepper
                hour={n.weeklyHour}
                minute={n.weeklyMinute}
                onChange={(h, m) => setNotif({ weeklyHour: h, weeklyMinute: m })}
              />
            </SubRow>
          </>
        )}
        <Divider />
        <Toggle label={t('settings.monthly')} value={n.monthly} onChange={(v) => setNotif({ monthly: v })} />
        {n.monthly && (
          <>
            {nextAt && <DateTimePicker value={nextAt} onChange={pickMonthly} />}
            {n.monthlyDay > 28 && <T v="small">{t('settings.notifShortMonths')}</T>}
            <T v="small" style={{ color: colors.violetSoft }}>
              {t('settings.notifNext', { date: nextMonthly })}
            </T>
          </>
        )}
        <Divider />
        <Toggle
          label={t('settings.streakAlert')}
          hint={t('settings.notifStreakHint')}
          value={n.streak}
          onChange={(v) => setNotif({ streak: v })}
        />
        {n.streak && (
          <SubRow label={t('settings.notifTime')}>
            {/* evening only: it should come late enough to be useful, early enough to still act on it */}
            <TimeStepper
              hour={n.streakHour}
              minute={n.streakMinute}
              step={30}
              min={17 * 60}
              max={23 * 60 + 30}
              onChange={(h, m) => setNotif({ streakHour: h, streakMinute: m })}
            />
          </SubRow>
        )}
      </CollapsibleSection>

      <CollapsibleSection
        icon="▦"
        title={t('widgets.title')}
        summary={`${t(`widgets.themes.${prefs.widgets.theme}`)} · ${prefs.widgets.program === 'auto' ? t('widgets.auto') : t(`programs.${prefs.widgets.program}.name`)}`}>
        <WidgetSettings onChange={(patch) => update({ widgets: { ...prefs.widgets, ...patch } })} />
        <Divider />
        <Toggle
          label={t('widgets.showStreak')}
          value={prefs.widgets.showStreak}
          onChange={(v) => update({ widgets: { ...prefs.widgets, showStreak: v } })}
        />
      </CollapsibleSection>

      <CollapsibleSection
        icon="🔒"
        title={t('settings.privacy')}
        summary={
          prefs.journalLock
            ? method === 'code'
              ? t('summary.journalLockedCode')
              : t('summary.journalLocked')
            : t('summary.onDevice')
        }>
        <T v="small">{t('settings.privacyText')}</T>
        <Toggle label={t('settings.journalLock')} value={prefs.journalLock} onChange={setLock} />
        {prefs.journalLock && (
          <View style={{ gap: 10 }}>
            {biometricAvailable && (
              <Segmented<LockMethod>
                value={method}
                onChange={setMethod}
                options={[
                  { value: 'biometric', label: t('settings.lockBiometric') },
                  { value: 'code', label: t('settings.lockCode') },
                ]}
              />
            )}
            {method === 'code' && (
              <Pressable accessibilityRole="button" onPress={() => setCodeSheet({ then: {} })} style={styles.codeBtn}>
                <T v="label">{t('settings.changeCode')}</T>
              </Pressable>
            )}
          </View>
        )}
        <CodeSetup
          visible={codeSheet != null}
          onDone={(saved) => {
            if (saved && codeSheet) update(codeSheet.then);
            setCodeSheet(null);
          }}
        />
        <Pressable accessibilityRole="button" onPress={deleteEverything} style={styles.danger}>
          <T v="label" style={{ color: '#FCA5A5' }}>
            {t('settings.deleteAll')}
          </T>
        </Pressable>
      </CollapsibleSection>

      <CollapsibleSection
        icon="ℹ︎"
        title={t('settings.about')}
        summary={`${t('settings.version')} ${Constants.expoConfig?.version ?? '1.0.0'}`}>
        <T v="small">{t('settings.free')}</T>
        <Pressable accessibilityRole="button" onPress={() => router.push('/safety')}>
          <T v="label" style={{ color: colors.violetSoft }}>
            {t('settings.safety')}
          </T>
        </Pressable>
        <T v="small" style={{ color: colors.textMuted }}>
          {t('settings.version')} {Constants.expoConfig?.version ?? '1.0.0'}
        </T>
      </CollapsibleSection>
    </Screen>
  );
}

function Toggle({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}): ReactNode {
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
        onValueChange={(v) => {
          tap();
          onChange(v);
        }}
        trackColor={{
          false: 'rgba(255,255,255,0.15)',
          true: colors.violetDeep,
        }}
        thumbColor={colors.text}
        accessibilityLabel={label}
      />
    </Row>
  );
}

function SubRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <T v="small">{label}</T>
      {children}
    </Row>
  );
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.border }} />;
}

function Stepper({ value, onMinus, onPlus }: { value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <Row gap={8}>
      <IconButton size={36} accessibilityLabel="−" onPress={onMinus}>
        <T v="label">−</T>
      </IconButton>
      <T v="number" style={{ fontSize: 20, minWidth: 92, textAlign: 'center' }} numberOfLines={1}>
        {value}
      </T>
      <IconButton size={36} accessibilityLabel="+" onPress={onPlus}>
        <T v="label">+</T>
      </IconButton>
    </Row>
  );
}

/** HH:MM with − / + buttons; wraps around midnight unless min/max (minutes of day) are given. */
function TimeStepper({
  hour,
  minute,
  onChange,
  step = 15,
  min,
  max,
}: {
  hour: number;
  minute: number;
  onChange: (h: number, m: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  const shift = (d: number) => {
    let total = hour * 60 + minute + d;
    if (min != null && max != null) total = Math.min(max, Math.max(min, total));
    else total = (total + 1440) % 1440;
    onChange(Math.floor(total / 60), total % 60);
  };
  const label = formatClock(hour, minute);
  return <Stepper value={label} onMinus={() => shift(-step)} onPlus={() => shift(step)} />;
}

const styles = StyleSheet.create({
  dayRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  codeBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(196,181,253,0.35)',
  },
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
