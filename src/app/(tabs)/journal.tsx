import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, FadeOutDown, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconPen, IconPlus, IconSearch, IconSpark } from '@/components/icons';
import { usePlayer } from '@/audio/player';
import { SwipeRow } from '@/components/swipe-row';
import { Glass, PageHero, PillButton, Row, Screen, T } from '@/components/ui';
import { deleteJournal, listJournal } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { dailyPrompt } from '@/i18n';
import { Grid, useLayout } from '@/lib/layout';
import { dayOfYear } from '@/lib/date';
import { Squish } from '@/lib/motion';
import { MAX_NAME } from '@/lib/sanitize';
import { isJournalUnlocked, unlockJournal } from '@/lib/lock';
import { useSettings } from '@/lib/settings';
import { colors, fonts, moodColors } from '@/theme/tokens';

export default function Journal() {
  const { t, i18n } = useTranslation();
  const { columns, rail, railSpace, width } = useLayout();
  const { prefs } = useSettings();
  const insets = useSafeAreaInsets();
  const player = usePlayer();
  const [search, setSearch] = useState('');
  const [menu, setMenu] = useState(false);
  const plusStyle = useAnimatedStyle(() => ({ transform: [{ rotate: withSpring(menu ? '45deg' : '0deg', { damping: 14 }) }] }));
  const open = (kind: 'vibe' | 'entry') => {
    setMenu(false);
    if (kind === 'vibe') router.push('/checkin');
    else router.push({ pathname: '/journal/[id]', params: { id: 'new', prompt: dailyPrompt(dayOfYear(), i18n.language) } });
  };
  const [unlocked, setUnlocked] = useState(!prefs.journalLock || isJournalUnlocked());
  const entries = useQuery(() => (unlocked ? listJournal(search) : Promise.resolve([])), [search, unlocked], []);

  const tryUnlock = useCallback(async () => {
    if (!prefs.journalLock) return setUnlocked(true);
    setUnlocked(await unlockJournal(t('journal.unlock')));
  }, [prefs.journalLock, t]);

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
        <PillButton style={{ marginTop: 24 }} tone="gradient" label={t('journal.unlock')} onPress={tryUnlock} />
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
            {entries.map((e) => (
              <SwipeRow
                key={e.id}
                deleteLabel={t('common.delete')}
                onDelete={() => deleteJournal(e.id)}
                onPress={() => router.push({ pathname: '/journal/[id]', params: { id: String(e.id) } })}>
                <Glass>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <T v="eyebrow" style={{ letterSpacing: 1 }}>
                      {new Date(e.created_at).toLocaleDateString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })}
                    </T>
                    {e.mood != null && <View style={[styles.mood, { backgroundColor: moodColors[e.mood - 1] }]} />}
                  </Row>
                  {e.prompt ? (
                    <T
                      style={{
                        fontFamily: fonts.display,
                        fontSize: 18,
                        lineHeight: 21,
                        marginTop: 6,
                      }}>
                      {e.prompt}
                    </T>
                  ) : null}
                  <T v="body" numberOfLines={3} style={{ marginTop: 6, color: colors.textSoft }}>
                    {e.body}
                  </T>
                </Glass>
              </SwipeRow>
            ))}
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
          style={[styles.dial, { bottom: fabBottom + 78 }, rail && { alignSelf: 'auto', left: 0, right: railSpace, alignItems: 'center' }]}>
          <Animated.View entering={FadeInDown.springify().damping(15)} exiting={FadeOutDown.duration(120)}>
            <Squish style={styles.dialItem} onPress={() => open('vibe')} accessibilityLabel={t('journal.addVibe')}>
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
            <Squish style={styles.dialItem} onPress={() => open('entry')} accessibilityLabel={t('journal.addEntry')}>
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

const styles = StyleSheet.create({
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
