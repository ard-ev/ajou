import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';

import { colors, fonts } from '@/theme/tokens';

import { Pressable } from './pressable';
import { T } from './ui';

const LENGTH = 4;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'] as const;

/**
 * Four dots and a number pad. Calls onComplete with the 4 digits; return false to shake and clear
 * (wrong code / codes don't match).
 */
export function PinPad({
  title,
  hint,
  error,
  onComplete,
}: {
  title: string;
  hint?: string;
  error?: string | null;
  onComplete: (code: string) => Promise<boolean> | boolean;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  // a new step (e.g. "repeat the code") starts empty
  const [lastTitle, setLastTitle] = useState(title);
  if (lastTitle !== title) {
    setLastTitle(title);
    setCode('');
  }

  const submit = async (full: string) => {
    setBusy(true);
    const ok = await onComplete(full);
    setBusy(false);
    if (!ok) {
      shake.set(
        withSequence(
          withTiming(-12, { duration: 50 }),
          withTiming(12, { duration: 50 }),
          withTiming(-8, { duration: 50 }),
          withTiming(8, { duration: 50 }),
          withTiming(0, { duration: 50 }),
        ),
      );
      setCode('');
    }
  };

  const press = (k: (typeof KEYS)[number]) => {
    if (busy) return;
    if (k === 'del') return setCode((c) => c.slice(0, -1));
    if (!k || code.length >= LENGTH) return;
    const next = code + k;
    setCode(next);
    // the last digit checks the code right away
    if (next.length === LENGTH) setTimeout(() => submit(next), 120);
  };

  return (
    <View style={styles.root}>
      <T v="title" style={{ textAlign: 'center' }}>
        {title}
      </T>
      <T
        v="small"
        style={{ textAlign: 'center', marginTop: 6, minHeight: 18, color: error ? '#FCA5A5' : colors.textSoft }}>
        {error || hint || ' '}
      </T>
      <Animated.View style={[styles.dots, shakeStyle]} accessibilityLabel={`${code.length} / ${LENGTH}`}>
        {Array.from({ length: LENGTH }, (_, i) => (
          <View key={i} style={[styles.dot, i < code.length && styles.dotOn]} />
        ))}
      </Animated.View>
      <View style={styles.grid}>
        {KEYS.map((k, i) =>
          k === '' ? (
            <View key={i} style={styles.key} />
          ) : (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={k === 'del' ? t('code.delete') : k}
              onPress={() => press(k)}
              style={({ pressed }) => [styles.key, k !== 'del' && styles.keyNum, pressed && styles.keyPressed]}>
              <T style={k === 'del' ? styles.delText : styles.num}>{k === 'del' ? '⌫' : k}</T>
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', paddingVertical: 8 },
  dots: { flexDirection: 'row', gap: 18, marginTop: 18, marginBottom: 22 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5, borderColor: colors.violetSoft },
  dotOn: { backgroundColor: colors.violetSoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', width: 3 * 72 + 2 * 18, gap: 14, columnGap: 18 },
  key: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  keyNum: { backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  keyPressed: { backgroundColor: 'rgba(139,92,246,0.35)' },
  num: { fontFamily: fonts.medium, fontSize: 28, lineHeight: 34, color: colors.text },
  delText: { fontSize: 24, lineHeight: 30, color: colors.textSoft },
});
