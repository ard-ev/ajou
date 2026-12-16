import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconPlus, IconSearch } from '@/components/icons';
import { usePlayer } from '@/audio/player';
import { Glass, PillButton, Row, Screen, T } from '@/components/ui';
import { listJournal } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { dailyPrompt } from '@/i18n';
import { dayOfYear } from '@/lib/date';
import { Squish } from '@/lib/motion';
import { isJournalUnlocked, unlockJournal } from '@/lib/lock';
import { useSettings } from '@/lib/settings';
import { colors, fonts, moodColors } from '@/theme/tokens';

export default function Journal() {
  const { t, i18n } = useTranslation();
  const { prefs } = useSettings();
  const insets = useSafeAreaInsets();
  const player = usePlayer();
  const [search, setSearch] = useState('');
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
  const fabBottom = Math.max(insets.bottom, 12) + 8 + 68 + (player.program ? 64 : 0) + 14;

  return (
    <View style={{ flex: 1 }}>
      <Screen glow="pink" padBottom={100}>
        <T v="display">{t('journal.title')}</T>
        <T v="small" style={{ marginTop: 4 }}>
          {t('journal.subtitle')}
        </T>

        <Row style={styles.search} gap={8}>
          <IconSearch />
          <TextInput
            value={search}
            onChangeText={setSearch}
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

        {entries.length === 0 ? (
          <T v="body" style={{ marginTop: 24, color: colors.textSoft }}>
            {t('journal.empty')}
          </T>
        ) : (
          <View style={{ gap: 10, marginTop: 16 }}>
            {entries.map((e) => (
              <Pressable
                key={e.id}
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/journal/[id]',
                    params: { id: String(e.id) },
                  })
                }>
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
              </Pressable>
            ))}
          </View>
        )}
      </Screen>
      <Squish
        scaleTo={0.88}
        accessibilityLabel={t('journal.new')}
        onPress={() =>
          router.push({
            pathname: '/journal/[id]',
            params: { id: 'new', prompt: dailyPrompt(dayOfYear()) },
          })
        }
        style={[styles.fab, { bottom: fabBottom }]}>
        <IconPlus size={28} />
      </Squish>
    </View>
  );
}

const styles = StyleSheet.create({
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
    marginTop: 16,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mood: { width: 14, height: 14, borderRadius: 7 },
});
