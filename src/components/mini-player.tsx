import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Pressable } from './pressable';

import { num1 } from '@/lib/format';
import { usePlayer } from '@/audio/player';
import { formatClock } from '@/lib/date';
import { colors } from '@/theme/tokens';

import { IconPause, IconPlay, IconStop } from './icons';
import { LiquidSurface } from './liquid';
import { IconButton, T } from './ui';

/** Small "now playing" bar above the tab bar while a session runs. */
export function MiniPlayer() {
  const p = usePlayer();
  const { t, i18n } = useTranslation();
  if (!p.program) return null;
  const remaining = p.total > 0 ? p.total - p.elapsed : p.elapsed;
  return (
    <Pressable onPress={() => router.push('/session')} accessibilityRole="button">
      <LiquidSurface intensity={60} tint="rgba(76,29,149,0.35)" style={styles.bar}>
        <View style={[styles.dot, { backgroundColor: p.program.color }]} />
        <View style={{ flex: 1 }}>
          <T v="label" numberOfLines={1}>
            {t(`programs.${p.program.id}.name`)}
          </T>
          <T v="small" style={{ fontSize: 12 }}>
            {num1(p.beat, i18n.language)} Hz · {formatClock(remaining)}
          </T>
        </View>
        <IconButton size={40} onPress={p.togglePause} accessibilityLabel={p.playing ? t('player.pause') : t('player.play')}>
          {p.playing ? <IconPause size={16} color={colors.text} /> : <IconPlay size={14} />}
        </IconButton>
        <IconButton
          size={40}
          accessibilityLabel={t('player.stop')}
          onPress={async () => {
            await p.stop();
            p.clearFinished();
          }}>
          <IconStop size={14} />
        </IconButton>
      </LiquidSurface>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 8,
    height: 56,
    borderRadius: 28,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
