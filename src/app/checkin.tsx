import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTopInset } from '@/lib/layout';

import { SwipeBack } from '@/components/swipe-back';
import { Glow } from '@/components/glow';
import { IconClose } from '@/components/icons';
import { KeyboardDone } from '@/components/keyboard-done';
import { Chip, DotScale, IconButton, PillButton, Row, T } from '@/components/ui';
import { addCheckin, addJournal } from '@/db/repo';
import { dailyPrompt } from '@/i18n';
import { dayOfYear } from '@/lib/date';
import { success, tap } from '@/lib/haptics';
import { useSettings } from '@/lib/settings';
import { MAX_NOTE } from '@/lib/sanitize';
import { colors, fonts, moodColors } from '@/theme/tokens';

const FEELINGS = ['calm', 'stressed', 'tired', 'grateful', 'anxious', 'hyped', 'sad', 'lonely'] as const;
const FACTORS = ['school', 'family', 'friends', 'sport', 'weather', 'health', 'social'] as const;

export default function CheckinScreen() {
  return (
    <SwipeBack>
      <Checkin />
    </SwipeBack>
  );
}

function Checkin() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const top = useTopInset();
  const { prefs } = useSettings();
  // a widget can open the check-in with a mood already picked (aujou://checkin?mood=3); accept 1–5 only
  const { mood: moodParam } = useLocalSearchParams<{ mood?: string }>();
  const [mood, setMood] = useState<number | null>(/^[1-5]$/.test(moodParam ?? '') ? Number(moodParam) : null);
  const [feelings, setFeelings] = useState<string[]>([]);
  const [factors, setFactors] = useState<string[]>([]);
  const [energy, setEnergy] = useState<number | null>(null);
  const [sleep, setSleep] = useState<number | null>(null);
  const [stress, setStress] = useState<number | null>(null);
  const [text, setText] = useState('');
  const prompt = dailyPrompt(dayOfYear(), i18n.language);
  const date = new Date().toLocaleDateString(i18n.language, { weekday: 'short', month: 'short', day: 'numeric' });

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => {
    tap(prefs.haptics);
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  };

  // The note sits at the bottom: while typing, keep it (and the save button) above the keyboard.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const typing = useRef(false);
  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (typing.current) scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  const save = async () => {
    if (mood == null) return;
    await addCheckin({ mood, feelings, energy, sleep, stress, factors, note: null });
    if (text.trim()) await addJournal({ body: text.trim(), prompt, mood });
    success(prefs.haptics);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.night }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Glow color={colors.pink} size={380} opacity={0.3} style={{ top: -150, left: -110 }} />
      <ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton accessibilityLabel={t('common.close')} onPress={() => router.back()}>
            <IconClose />
          </IconButton>
          <T v="small">{date}</T>
          <View style={{ width: 44 }} />
        </Row>

        <T v="display" style={{ marginTop: 16, fontSize: 38 }}>
          {t('checkin.title1')}{' '}
          <T v="displayItalic" style={{ fontSize: 38, color: colors.pinkSoft }}>
            {t('checkin.title2')}
          </T>
        </T>

        <View style={styles.moods}>
          {[1, 2, 3, 4, 5].map((m, i) => {
            const on = mood === m;
            return (
              <Pressable
                key={m}
                accessibilityRole="button"
                accessibilityLabel={t(`moodsA11y.${m}`)}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap(prefs.haptics);
                  setMood(m);
                }}
                style={{ alignItems: 'center', gap: 6, flex: 1 }}>
                <View
                  style={[
                    styles.moodDot,
                    { backgroundColor: moodColors[i] },
                    on && {
                      borderWidth: 2,
                      borderColor: colors.text,
                      shadowColor: moodColors[i],
                      shadowOpacity: 1,
                      shadowRadius: 14,
                    },
                  ]}
                />
                <T v="small" style={{ fontSize: 12 }}>
                  {t(`moods.${m}`)}
                </T>
              </Pressable>
            );
          })}
        </View>

        <T v="title" style={{ marginTop: 20, fontSize: 15 }}>
          {t('checkin.mix')}
        </T>
        <View style={styles.wrap}>
          {FEELINGS.map((f) => (
            <Chip
              key={f}
              label={t(`feelings.${f}`)}
              selected={feelings.includes(f)}
              onPress={() => toggle(feelings, setFeelings, f)}
            />
          ))}
        </View>

        <View style={{ gap: 16, marginTop: 18 }}>
          <DotScale label={t('checkin.energy')} value={energy} onChange={setEnergy} color={colors.ember} />
          <DotScale label={t('checkin.sleep')} value={sleep} onChange={setSleep} color={colors.mint} />
          <DotScale label={t('checkin.stress')} value={stress} onChange={setStress} color={colors.pink} />
        </View>

        <T v="title" style={{ marginTop: 20, fontSize: 15 }}>
          {t('checkin.factors')}
        </T>
        <View style={styles.wrap}>
          {FACTORS.map((f) => (
            <Chip
              key={f}
              label={t(`factors.${f}`)}
              color={colors.violet}
              selected={factors.includes(f)}
              onPress={() => toggle(factors, setFactors, f)}
            />
          ))}
        </View>

        <T v="eyebrow" style={{ marginTop: 20, letterSpacing: 1 }}>
          {t('checkin.journalLabel')}
        </T>
        <T style={{ fontFamily: fonts.display, fontSize: 21, lineHeight: 25, marginTop: 6 }}>{prompt}</T>
        <TextInput
          multiline
          value={text}
          onChangeText={(v) => {
            setText(v);
            scrollRef.current?.scrollToEnd({ animated: false });
          }}
          onFocus={() => (typing.current = true)}
          onBlur={() => (typing.current = false)}
          inputAccessoryViewID="checkin-note"
          maxLength={MAX_NOTE}
          placeholder={t('checkin.placeholder')}
          placeholderTextColor="#8E88AA"
          style={styles.input}
          textAlignVertical="top"
          accessibilityLabel={prompt}
        />

        <PillButton
          style={{ marginTop: 16 }}
          tone="gradient"
          label={mood == null ? t('checkin.pickMood') : t('checkin.save')}
          disabled={mood == null}
          onPress={save}
        />
      </ScrollView>
      <KeyboardDone id="checkin-note" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  moods: { flexDirection: 'row', marginTop: 18 },
  moodDot: { width: 54, height: 54, borderRadius: 27, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  input: {
    marginTop: 10,
    minHeight: 120,
    maxHeight: 220,
    borderRadius: 20,
    padding: 14,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
  },
});
