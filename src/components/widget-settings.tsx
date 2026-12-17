import { LinearGradient } from 'expo-linear-gradient';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { EdgeFade } from './edge-fade';
import { Pressable } from './pressable';

import { PROGRAMS } from '@/audio/programs';
import { Chip, T } from '@/components/ui';
import { useSettings } from '@/lib/settings';
import { colors, fonts } from '@/theme/tokens';
import { useWidgetData } from '@/widgets/sync';
import { WIDGET_THEMES, type WidgetData, type WidgetPrefs, type WidgetTheme } from '@/widgets/types';

const THEMES: WidgetTheme[] = ['violet', 'ember', 'mint', 'midnight'];
const MOOD = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];

/** You → Widgets: live preview of the home-screen widgets plus their colour, program and streak options. */
export function WidgetSettings({ onChange }: { onChange: (patch: Partial<WidgetPrefs>) => void }) {
  const { t } = useTranslation();
  const { prefs } = useSettings();
  const w = prefs.widgets;
  const data = useWidgetData();

  return (
    <View style={{ gap: 14 }}>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 12, paddingRight: 24 }}>
          <SmallPreview d={data} />
          <MediumPreview d={data} />
        </ScrollView>
        <EdgeFade side="right" size={24} color={GLASS_BG} strength={0.85} />
      </View>

      <T v="eyebrow">{t('widgets.color')}</T>
      <View style={styles.wrap}>
        {THEMES.map((id) => {
          const on = w.theme === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={t(`widgets.themes.${id}`)}
              onPress={() => onChange({ theme: id })}
              style={[styles.swatchRow, on && { borderColor: colors.text, backgroundColor: 'rgba(255,255,255,0.08)' }]}>
              <LinearGradient
                colors={WIDGET_THEMES[id].bg as [string, string, string]}
                start={{ x: 1, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.swatch}
              />
              <T v="small" style={{ color: on ? colors.text : colors.textSoft, fontFamily: fonts.medium }}>
                {t(`widgets.themes.${id}`)}
              </T>
            </Pressable>
          );
        })}
      </View>

      <T v="eyebrow">{t('widgets.program')}</T>
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 24 }}>
          <Chip
            label={t('widgets.auto')}
            selected={w.program === 'auto'}
            color={colors.violet}
            onPress={() => onChange({ program: 'auto' })}
          />
          {PROGRAMS.map((p) => (
            <Chip
              key={p.id}
              label={t(`programs.${p.id}.name`)}
              selected={w.program === p.id}
              color={p.color}
              onPress={() => onChange({ program: p.id })}
            />
          ))}
        </ScrollView>
        <EdgeFade side="right" size={24} color={GLASS_BG} strength={0.85} />
      </View>

      <T v="small" style={{ fontSize: 12, color: colors.textMuted }}>
        {t('widgets.howTo')}
      </T>
    </View>
  );
}

function Tile({
  d,
  width,
  style,
  children,
}: {
  d: WidgetData;
  width: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  return (
    <LinearGradient
      colors={d.bg as [string, string, string]}
      start={{ x: 0.9, y: 0 }}
      end={{ x: 0.1, y: 1 }}
      style={[styles.tile, { width }, style]}>
      {children}
    </LinearGradient>
  );
}

function SmallPreview({ d }: { d: WidgetData }) {
  return (
    <Tile d={d} width={150} style={{ justifyContent: 'space-between', gap: 0 }}>
      <View>
        {d.showStreak && (
          <>
            <T style={[styles.streak, { color: d.accent }]}>{`🔥 ${d.streak}`}</T>
            <T style={styles.muted}>{d.streakLabel}</T>
          </>
        )}
      </View>
      <View style={{ gap: 2 }}>
        <T style={styles.eyebrow} numberOfLines={1}>
          {d.todayEyebrow.toUpperCase()}
        </T>
        <T style={styles.name} numberOfLines={2}>
          {d.todayName}
        </T>
        <T style={[styles.meta, { color: d.todayColor }]}>{d.todayMeta}</T>
      </View>
    </Tile>
  );
}

function MediumPreview({ d }: { d: WidgetData }) {
  return (
    <Tile d={d} width={316}>
      <View style={styles.between}>
        <T style={styles.title}>{d.vibeTitle}</T>
        {d.showStreak && <T style={[styles.streak, { color: d.accent, fontSize: 12 }]}>{`🔥 ${d.streak}`}</T>}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {d.moods.map((m, i) => (
          <View key={m} style={[styles.mood, { backgroundColor: MOOD[i] }]}>
            <T style={styles.moodText} numberOfLines={1}>
              {m}
            </T>
          </View>
        ))}
      </View>
      <View style={styles.play}>
        <T style={{ color: d.todayColor, fontSize: 12 }}>▶</T>
        <T style={[styles.moodText, { flex: 1, fontSize: 13 }]} numberOfLines={1}>
          {d.todayName}
        </T>
        <T style={styles.muted}>{d.todayMeta}</T>
      </View>
    </Tile>
  );
}

// roughly what the glass card looks like behind these rows
const GLASS_BG = '#15131D';

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingLeft: 6,
    paddingRight: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  tile: {
    height: 150,
    borderRadius: 24,
    padding: 14,
    gap: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  streak: { fontFamily: fonts.semibold, fontSize: 13 },
  muted: { fontFamily: fonts.regular, fontSize: 11, color: '#A9A3C4' },
  eyebrow: { fontFamily: fonts.medium, fontSize: 10, letterSpacing: 0.5, color: '#C9C3E6' },
  name: { fontFamily: fonts.display, fontSize: 17, color: '#F4F2FF', lineHeight: 20 },
  meta: { fontFamily: fonts.semibold, fontSize: 11 },
  title: { fontFamily: fonts.semibold, fontSize: 15, color: '#F4F2FF' },
  mood: { flex: 1, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  moodText: { fontFamily: fonts.semibold, fontSize: 12, color: '#F4F2FF' },
  play: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
});
