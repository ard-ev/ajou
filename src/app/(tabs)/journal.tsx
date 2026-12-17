import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  FadeOutDown,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconPen, IconPlus, IconSearch, IconSpark } from '@/components/icons';
import { usePlayerLite } from '@/audio/player';
import { SwipeRow } from '@/components/swipe-row';
import { Glass, PageHero, PillButton, Row, Screen, T } from '@/components/ui';
import { deleteCheckin, deleteJournal, listCheckins, listJournal, type Checkin, type JournalEntry } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { dailyPrompt } from '@/i18n';
import { Grid, useLayout } from '@/lib/layout';
import { dayOfYear } from '@/lib/date';
import { Squish } from '@/lib/motion';
import { MAX_NAME } from '@/lib/sanitize';
import { codeWaitSeconds, isJournalUnlocked, unlockJournal, verifyJournalCode } from '@/lib/lock';
import { PinPad } from '@/components/pin-pad';
import { useSettings } from '@/lib/settings';
import { colors, fonts, moodColors } from '@/theme/tokens';

export default function Journal() {
  const { t, i18n } = useTranslation();
  const { columns, rail, railSpace, width } = useLayout();
  const { prefs } = useSettings();
  const insets = useSafeAreaInsets();
  const player = usePlayerLite();
  const [search, setSearch] = useState('');
  const [menu, setMenu] = useState(false);
  const plusStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: withSpring(menu ? '45deg' : '0deg', { damping: 14 }) }],
  }));
  const open = (kind: 'vibe' | 'entry') => {
    setMenu(false);
    if (kind === 'vibe') router.push('/checkin');
    else
      router.push({
        pathname: '/journal/[id]',
        params: { id: 'new', prompt: dailyPrompt(dayOfYear(), i18n.language) },
      });
  };
  const [unlocked, setUnlocked] = useState(!prefs.journalLock || isJournalUnlocked());
  const notes = useQuery(() => (unlocked ? listJournal(search) : Promise.resolve([])), [search, unlocked], []);
  const checkins = useQuery(() => (unlocked ? listCheckins() : Promise.resolve([])), [unlocked], []);
  // journal entries and vibe checks in one timeline, newest first; search also matches a check-in's words
  const q = search.trim().toLocaleLowerCase(i18n.language);
  const vibes = q
    ? checkins.filter((c) =>
        [t(`moods.${c.mood}`), ...c.feelings.map((f) => t(`feelings.${f}`)), ...c.factors.map((f) => t(`factors.${f}`))]
          .join(' ')
          .toLocaleLowerCase(i18n.language)
          .includes(q),
      )
    : checkins;
  const entries: Item[] = [
    ...notes.map((e) => ({ kind: 'note' as const, at: e.created_at, e })),
    ...vibes.map((c) => ({ kind: 'vibe' as const, at: c.created_at, c })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const useCode = prefs.lockMethod === 'code' || Platform.OS === 'web';
  const [codeError, setCodeError] = useState<string | null>(null);
  const tryUnlock = useCallback(async () => {
    if (!prefs.journalLock) return setUnlocked(true);
    if (useCode) return; // the number pad below does it
    setUnlocked(await unlockJournal(t('journal.unlock')));
  }, [prefs.journalLock, useCode, t]);
  const tryCode = useCallback(
    async (code: string) => {
      const wait = codeWaitSeconds();
      if (wait > 0) {
        setCodeError(t('code.wait', { s: wait }));
        return false;
      }
      const ok = await verifyJournalCode(code);
      if (ok) {
        setCodeError(null);
        setUnlocked(true);
      } else {
        const w = codeWaitSeconds();
        setCodeError(w > 0 ? t('code.wait', { s: w }) : t('code.wrong'));
      }
      return ok;
    },
    [t],
  );

  useFocusEffect(
    useCallback(() => {
      if (prefs.journalLock && !isJournalUnlocked()) {
        setUnlocked(false);
        tryUnlock();
      } else setUnlocked(true);
    }, [prefs.journalLock, tryUnlock]),
  );

  if (!unlocked) {
    return (
      <Screen glow="pink">
        <T v="display">{t('journal.locked')}</T>
        {useCode ? (
          <View style={{ marginTop: 28 }}>
            <PinPad title={t('code.enter')} error={codeError} onComplete={tryCode} />
          </View>
        ) : (
          <PillButton style={{ marginTop: 24 }} tone="gradient" label={t('journal.unlock')} onPress={tryUnlock} />
        )}
      </Screen>
    );
  }

  // Tab bar: 68 high, sits max(inset,12)+8 above the bottom; mini player (56 + 8 gap) on top while a session runs.
  const fabBottom = rail
    ? Math.max(insets.bottom, 12) + (player.program ? 72 : 0) + 8
    : Math.max(insets.bottom, 12) + 8 + 68 + (player.program ? 64 : 0) + 14;
  // with the side rail, centre the button in the content area instead of the whole screen
  const fabShift = rail ? { alignSelf: 'auto' as const, left: (width - railSpace) / 2 - 32 } : null;

  return (
    <View style={{ flex: 1 }}>
      <Screen glow="pink" padBottom={100}>
        <PageHero
          title={t('journal.title')}
          subtitle={t('journal.subtitle')}
          glow="pink"
          aside={
            <Row style={styles.search} gap={8}>
              <IconSearch />
              <TextInput
                value={search}
                onChangeText={setSearch}
                maxLength={MAX_NAME * 2}
                placeholder={t('journal.search')}
                placeholderTextColor={colors.textMuted}
                style={{
                  flex: 1,
                  color: colors.text,
                  fontFamily: fonts.regular,
                  fontSize: 15,
                  height: 44,
                }}
                accessibilityLabel={t('journal.search')}
              />
            </Row>
          }
        />

        {entries.length === 0 ? (
          <T v="body" style={{ marginTop: 24, color: colors.textSoft }}>
            {t('journal.empty')}
          </T>
        ) : (
          <Grid columns={Math.min(columns, 2)} style={{ marginTop: 16 }}>
            {entries.map((item) =>
              item.kind === 'vibe' ? (
                <SwipeRow
                  key={`v${item.c.id}`}
                  deleteLabel={t('common.delete')}
                  onDelete={() => deleteCheckin(item.c.id)}>
                  <VibeCard c={item.c} />
                </SwipeRow>
              ) : (
                <SwipeRow
                  key={`n${item.e.id}`}
                  deleteLabel={t('common.delete')}
                  onDelete={() => deleteJournal(item.e.id)}
                  onPress={() => router.push({ pathname: '/journal/[id]', params: { id: String(item.e.id) } })}>
                  <Glass>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <T v="eyebrow" style={{ letterSpacing: 1 }}>
                        {new Date(item.e.created_at).toLocaleDateString(i18n.language, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </T>
                      {item.e.mood != null && (
                        <View style={[styles.mood, { backgroundColor: moodColors[item.e.mood - 1] }]} />
                      )}
                    </Row>
                    {item.e.prompt ? (
                      <T
                        style={{
                          fontFamily: fonts.display,
                          fontSize: 18,
                          lineHeight: 22,
                          marginTop: 6,
                        }}>
                        {item.e.prompt}
                      </T>
                    ) : null}
                    <T v="body" numberOfLines={3} style={{ marginTop: 6, color: colors.textSoft }}>
                      {item.e.body}
                    </T>
                  </Glass>
                </SwipeRow>
              ),
            )}
          </Grid>
        )}
      </Screen>
      {menu && (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill}>
          <Pressable
            accessibilityLabel={t('common.close')}
            style={[StyleSheet.absoluteFill, styles.backdrop]}
            onPress={() => setMenu(false)}
          />
        </Animated.View>
      )}
      {menu && (
        <View
          pointerEvents="box-none"
          style={[
            styles.dial,
            { bottom: fabBottom + 78 },
            rail && { alignSelf: 'auto', left: 0, right: railSpace, alignItems: 'center' },
          ]}>
          <Animated.View entering={FadeInDown.springify().damping(15)} exiting={FadeOutDown.duration(120)}>
            <Squish
              tilt={false}
              style={styles.dialItem}
              onPress={() => open('vibe')}
              accessibilityLabel={t('journal.addVibe')}>
              <View style={[styles.dialIcon, { backgroundColor: colors.violet }]}>
                <IconSpark size={18} />
              </View>
              <View>
                <T v="label" style={{ fontSize: 16 }}>
                  {t('journal.addVibe')}
                </T>
                <T v="small" style={{ fontSize: 12 }}>
                  {t('journal.addVibeSub')}
                </T>
              </View>
            </Squish>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(60).springify().damping(15)} exiting={FadeOutDown.duration(120)}>
            <Squish
              tilt={false}
              style={styles.dialItem}
              onPress={() => open('entry')}
              accessibilityLabel={t('journal.addEntry')}>
              <View style={[styles.dialIcon, { backgroundColor: colors.pink }]}>
                <IconPen size={18} />
              </View>
              <View>
                <T v="label" style={{ fontSize: 16 }}>
                  {t('journal.addEntry')}
                </T>
                <T v="small" style={{ fontSize: 12 }}>
                  {t('journal.addEntrySub')}
                </T>
              </View>
            </Squish>
          </Animated.View>
        </View>
      )}
      <Squish
        scaleTo={0.88}
        accessibilityLabel={menu ? t('common.close') : t('journal.new')}
        accessibilityState={{ expanded: menu }}
        onPress={() => setMenu((m) => !m)}
        style={[styles.fab, { bottom: fabBottom }, fabShift]}>
        <Animated.View style={plusStyle}>
          <IconPlus size={28} />
        </Animated.View>
      </Squish>
    </View>
  );
}

type Item = { kind: 'note'; at: string; e: JournalEntry } | { kind: 'vibe'; at: string; c: Checkin };

/** A saved vibe check: mood, the feelings in the mix, energy / sleep / stress and what was behind it. */
function VibeCard({ c }: { c: Checkin }) {
  const { t, i18n } = useTranslation();
  const when = new Date(c.created_at);
  const levels = [
    { label: t('checkin.energy'), value: c.energy, color: colors.ember },
    { label: t('checkin.sleep'), value: c.sleep, color: colors.mint },
    { label: t('checkin.stress'), value: c.stress, color: colors.pink },
  ].filter((l) => l.value != null);
  return (
    <Glass>
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="eyebrow" style={{ letterSpacing: 1 }}>
          {when.toLocaleDateString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
          {when.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
        </T>
        <Row gap={6}>
          <IconSpark size={14} color={colors.violetSoft} />
          <T v="small" style={{ fontSize: 12, color: colors.violetSoft }}>
            {t('journal.addVibe')}
          </T>
        </Row>
      </Row>
      <Row gap={10} style={{ marginTop: 8 }}>
        <View style={[styles.moodBig, { backgroundColor: moodColors[c.mood - 1] }]} />
        <T style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 27 }}>{t(`moods.${c.mood}`)}</T>
      </Row>
      {c.feelings.length > 0 && (
        <View style={styles.tags}>
          {c.feelings.map((f) => (
            <View key={f} style={styles.tag}>
              <T v="small" style={{ fontSize: 12, color: colors.text }}>
                {t(`feelings.${f}`)}
              </T>
            </View>
          ))}
        </View>
      )}
      {levels.length > 0 && (
        <View style={{ gap: 6, marginTop: 10 }}>
          {levels.map((l) => (
            <Row key={l.label} gap={10}>
              <T v="small" style={{ width: 64, fontSize: 12 }}>
                {l.label}
              </T>
              <Row gap={4}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <View
                    key={n}
                    style={[styles.pip, { backgroundColor: n <= (l.value ?? 0) ? l.color : 'rgba(255,255,255,0.1)' }]}
                  />
                ))}
              </Row>
            </Row>
          ))}
        </View>
      )}
      {c.factors.length > 0 && (
        <T v="small" style={{ marginTop: 10, fontSize: 12 }}>
          {c.factors.map((f) => t(`factors.${f}`)).join(' · ')}
        </T>
      )}
    </Glass>
  );
}

const styles = StyleSheet.create({
  moodBig: { width: 22, height: 22, borderRadius: 11 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(139,92,246,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(196,181,253,0.25)',
  },
  pip: { width: 18, height: 6, borderRadius: 3 },
  backdrop: { backgroundColor: 'rgba(7,7,12,0.6)' },
  dial: { position: 'absolute', alignSelf: 'center', gap: 10, alignItems: 'stretch' },
  dialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 240,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 18,
    borderRadius: 30,
    backgroundColor: 'rgba(32,26,52,0.97)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  dialIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.pink,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.pink,
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  search: {
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mood: { width: 14, height: 14, borderRadius: 7 },
});
