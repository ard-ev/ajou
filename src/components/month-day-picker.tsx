import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { T } from '@/components/ui';
import { colors, fonts } from '@/theme/tokens';

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

/**
 * Day-of-month picker as a calendar grid: 1–31 in seven columns, then "Last day" spanning the rest of the
 * last row. `value` is 1–31, or -1 for the last day of every month.
 */
export function MonthDayPicker({
  value,
  onChange,
  lastDayLabel,
  today = new Date().getDate(),
  color = colors.violet,
}: {
  value: number;
  onChange: (day: number) => void;
  lastDayLabel: string;
  today?: number;
  color?: string;
}) {
  return (
    <View style={styles.grid} accessibilityRole="radiogroup">
      {DAYS.map((d) => (
        <View key={d} style={styles.slot}>
          <Cell label={String(d)} selected={value === d} today={d === today} color={color} onPress={() => onChange(d)} />
        </View>
      ))}
      <View style={styles.lastSlot}>
        <Cell label={lastDayLabel} selected={value === -1} color={color} onPress={() => onChange(-1)} wide />
      </View>
    </View>
  );
}

function Cell({
  label,
  selected,
  today,
  wide,
  color,
  onPress,
}: {
  label: string;
  selected: boolean;
  today?: boolean;
  wide?: boolean;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      hitSlop={2}
      style={({ pressed }) => [
        styles.cell,
        wide && styles.wide,
        today && !selected && { borderColor: `${color}88` },
        selected && { backgroundColor: color, borderColor: color, shadowColor: color, shadowOpacity: 0.6, shadowRadius: 10 },
        pressed && { opacity: 0.7, transform: [{ scale: 0.94 }] },
      ]}>
      {selected && <Animated.View entering={FadeIn.duration(180)} style={[StyleSheet.absoluteFill, styles.sheen]} />}
      <T
        numberOfLines={1}
        style={{
          fontFamily: selected ? fonts.bold : fonts.medium,
          fontSize: wide ? 13 : 14,
          color: selected ? colors.ink : colors.textSoft,
        }}>
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  slot: { width: `${100 / 7}%`, padding: 3 },
  lastSlot: { width: `${(100 / 7) * 4}%`, padding: 3 },
  cell: {
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
    overflow: 'hidden',
  },
  wide: { paddingHorizontal: 8 },
  sheen: { backgroundColor: 'rgba(255,255,255,0.18)', bottom: '55%', borderRadius: 12 },
});
