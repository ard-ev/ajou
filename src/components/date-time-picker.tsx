import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Pressable } from './pressable';
import Animated, { FadeIn } from 'react-native-reanimated';

import { IconButton, T } from '@/components/ui';
import { uses24h } from '@/lib/clock';
import { colors, fonts } from '@/theme/tokens';

const ROW = 40; // height of one wheel row
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/**
 * Calendar plus time: a real month grid (weekdays in the user's language, Monday first, ‹ › to change month)
 * and two wheels for hour and minute. Days before today can't be picked.
 */
export function DateTimePicker({
  value,
  onChange,
  color = colors.violet,
}: {
  value: Date;
  onChange: (date: Date) => void;
  color?: string;
}) {
  const { i18n } = useTranslation();
  const lng = i18n.language;
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const today = startOfDay(new Date());

  // follow the value when it moves to another month from outside (state adjusted during render, React's pattern)
  const valueMonth = value.getFullYear() * 12 + value.getMonth();
  const [seenMonth, setSeenMonth] = useState(valueMonth);
  if (seenMonth !== valueMonth) {
    setSeenMonth(valueMonth);
    setMonth(new Date(value.getFullYear(), value.getMonth(), 1));
  }

  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(lng, { weekday: 'narrow' })),
    [lng],
  );
  const cells = useMemo(() => {
    const first = (month.getDay() + 6) % 7; // Monday = 0
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  }, [month]);

  const isThisMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();
  const shiftMonth = (d: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + d, 1));
  const pickDay = (day: number) =>
    onChange(new Date(month.getFullYear(), month.getMonth(), day, value.getHours(), value.getMinutes()));
  const pickTime = (h: number, m: number) =>
    onChange(new Date(value.getFullYear(), value.getMonth(), value.getDate(), h, m));

  const h24 = uses24h();
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const hourLabel = (h: number) => (h24 ? String(h).padStart(2, '0') : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`);

  return (
    <View style={{ gap: 14 }}>
      <View style={styles.header}>
        <IconButton size={36} accessibilityLabel="‹" onPress={() => shiftMonth(-1)} disabled={isThisMonth}>
          <T v="label" style={{ opacity: isThisMonth ? 0.3 : 1 }}>
            ‹
          </T>
        </IconButton>
        <T style={styles.monthTitle}>{month.toLocaleDateString(lng, { month: 'long', year: 'numeric' })}</T>
        <IconButton size={36} accessibilityLabel="›" onPress={() => shiftMonth(1)}>
          <T v="label">›</T>
        </IconButton>
      </View>

      <View style={styles.grid}>
        <View style={styles.row}>
          {weekdays.map((w, i) => (
            <View key={`w${i}`} style={styles.slot}>
              <T style={styles.weekday}>{w}</T>
            </View>
          ))}
        </View>
        {/* fixed rows of seven: percentage widths can round past 100 % and wrap a day into the next row */}
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, r) => (
          <View key={`r${r}`} style={styles.row}>
            {cells
              .slice(r * 7, r * 7 + 7)
              .concat(Array(Math.max(0, r * 7 + 7 - cells.length)).fill(null))
              .map((day, j) => {
                const i = r * 7 + j;

                if (day == null) return <View key={`e${i}`} style={styles.slot} />;
                const date = new Date(month.getFullYear(), month.getMonth(), day);
                const past = date < today;
                const selected = sameDay(date, value);
                const isToday = sameDay(date, today);
                return (
                  <View key={day} style={styles.slot}>
                    <Pressable
                      disabled={past}
                      onPress={() => pickDay(day)}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled: past }}
                      accessibilityLabel={date.toLocaleDateString(lng, { day: 'numeric', month: 'long' })}
                      style={({ pressed }) => [
                        styles.cell,
                        isToday && !selected && { borderColor: `${color}AA` },
                        selected && {
                          backgroundColor: color,
                          borderColor: color,
                          shadowColor: color,
                          shadowOpacity: 0.6,
                          shadowRadius: 10,
                        },
                        pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
                      ]}>
                      {selected && (
                        <Animated.View
                          entering={FadeIn.duration(180)}
                          style={[StyleSheet.absoluteFill, styles.sheen]}
                        />
                      )}
                      <T
                        style={{
                          fontFamily: selected ? fonts.bold : fonts.medium,
                          fontSize: 15,
                          color: selected ? colors.ink : past ? 'rgba(255,255,255,0.22)' : colors.text,
                        }}>
                        {day}
                      </T>
                    </Pressable>
                  </View>
                );
              })}
          </View>
        ))}
      </View>

      <View style={styles.timeRow}>
        <Wheel
          items={hours}
          value={value.getHours()}
          label={hourLabel}
          width={h24 ? 64 : 84}
          onChange={(h) => pickTime(h, value.getMinutes())}
          color={color}
        />
        <T style={styles.colon}>:</T>
        <Wheel
          items={MINUTES}
          value={Math.round(value.getMinutes() / 5) * 5 === 60 ? 55 : Math.round(value.getMinutes() / 5) * 5}
          label={(m) => String(m).padStart(2, '0')}
          width={64}
          onChange={(m) => pickTime(value.getHours(), m)}
          color={color}
        />
      </View>
    </View>
  );
}

/** A scroll wheel that snaps to rows; the middle row is the value. */
function Wheel({
  items,
  value,
  label,
  width,
  onChange,
  color,
}: {
  items: number[];
  value: number;
  label: (v: number) => string;
  width: number;
  onChange: (v: number) => void;
  color: string;
}) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const index = Math.max(0, items.indexOf(value));
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [scrolled, setScrolled] = useState<number | null>(null); // row under the band while the wheel moves
  const shown = scrolled ?? index;

  useEffect(() => {
    ref.current?.scrollTo({ y: index * ROW, animated: false });
  }, [index]);
  useEffect(() => () => clearTimeout(settle.current), []);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(items.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / ROW)));
    setScrolled(i);
    // commit once the wheel has come to rest (works the same on iOS, Android and web)
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      setScrolled(null);
      if (items[i] !== value) onChange(items[i]);
      else ref.current?.scrollTo({ y: i * ROW, animated: true });
    }, 160);
  };

  return (
    <View style={[styles.wheel, { width }]}>
      <View
        pointerEvents="none"
        style={[styles.wheelBand, { borderColor: `${color}66`, backgroundColor: `${color}1F` }]}
      />
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={onScroll}
        contentOffset={{ x: 0, y: index * ROW }}
        contentContainerStyle={{ paddingVertical: ROW }}
        nestedScrollEnabled>
        {items.map((v, i) => (
          <Pressable
            key={v}
            onPress={() => onChange(v)}
            style={styles.wheelRow}
            accessibilityRole="button"
            accessibilityLabel={label(v)}>
            <T
              style={{
                fontFamily: i === shown ? fonts.bold : fonts.medium,
                fontSize: i === shown ? 22 : 17,
                color: i === shown ? colors.text : colors.textMuted,
              }}>
              {label(v)}
            </T>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.text, textTransform: 'capitalize' },
  grid: { marginHorizontal: -3 },
  row: { flexDirection: 'row' },
  slot: { flex: 1, padding: 3, alignItems: 'center' },
  weekday: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textMuted,
    textTransform: 'uppercase',
    paddingBottom: 4,
  },
  cell: {
    width: '100%',
    maxWidth: 48,
    aspectRatio: 1,
    maxHeight: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  sheen: { backgroundColor: 'rgba(255,255,255,0.18)', bottom: '55%', borderRadius: 14 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  colon: { fontFamily: fonts.bold, fontSize: 22, color: colors.text },
  wheel: { height: ROW * 3, overflow: 'hidden', borderRadius: 16 },
  wheelBand: { position: 'absolute', left: 0, right: 0, top: ROW, height: ROW, borderRadius: 12, borderWidth: 1 },
  wheelRow: { height: ROW, alignItems: 'center', justifyContent: 'center' },
});
