import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { IconPen, IconSearch } from '@/components/icons';
import { Glass, PillButton, Row, Screen, T } from '@/components/ui';
import { listJournal } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { dailyPrompt } from '@/i18n';
import { dayOfYear } from '@/lib/date';
import { isJournalUnlocked, unlockJournal } from '@/lib/lock';
import { useSettings } from '@/lib/settings';
import { colors, fonts, moodColors } from '@/theme/tokens';

export default function Journal() {
  const { t, i18n } = useTranslation();
  const { prefs } = useSettings();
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

  return (
    <Screen glow="pink">
      <Row style={{ justifyContent: 'space-between' }}>
        <T v="display">{t('journal.title')}</T>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('journal.new')}
          onPress={() => router.push({ pathname: '/journal/[id]', params: { id: 'new', prompt: dailyPrompt(dayOfYear()) } })}
          style={styles.newBtn}>
          <IconPen />
        </Pressable>
      </Row>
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
          style={{ flex: 1, color: colors.text, fontFamily: fonts.regular, fontSize: 15, height: 44 }}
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
              onPress={() => router.push({ pathname: '/journal/[id]', params: { id: String(e.id) } })}>
              <Glass>
                <Row style={{ justifyContent: 'space-between' }}>
                  <T v="eyebrow" style={{ letterSpacing: 1 }}>
                    {new Date(e.created_at).toLocaleDateString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })}
                  </T>
                  {e.mood != null && <View style={[styles.mood, { backgroundColor: moodColors[e.mood - 1] }]} />}
                </Row>
                {e.prompt ? (
                  <T style={{ fontFamily: fonts.display, fontSize: 18, lineHeight: 21, marginTop: 6 }}>{e.prompt}</T>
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
  );
}

const styles = StyleSheet.create({
  newBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.pink, alignItems: 'center', justifyContent: 'center' },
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
