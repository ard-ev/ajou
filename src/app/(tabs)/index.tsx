import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import Animated, { FadeInRight } from 'react-native-reanimated';

import { num } from '@/lib/format';
import { usePlayerLite } from '@/audio/player';
import { getProgram, PROGRAMS, todaysProgram } from '@/audio/programs';
import { DriftGlow } from '@/components/glow';
import { HScroll } from '@/components/h-scroll';
import { LiquidSurface } from '@/components/liquid';
import { PulseRing } from '@/components/sound-viz';
import { IconFlame, IconPen, IconPlay, IconUser, Logo } from '@/components/icons';
import { Glass, hexA, IconButton, Row, Screen, T } from '@/components/ui';
import { addCheckin, listCheckins } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { dailyHeadline, dailyPrompt } from '@/i18n';
import { currentStreak } from '@/lib/activity';
import { dayKey, dayOfYear } from '@/lib/date';
import { success } from '@/lib/haptics';
import { Parallax, Squish, TiltView } from '@/lib/motion';
import { Split, useLayout } from '@/lib/layout';
import { useSettings } from '@/lib/settings';
import { colors, fonts } from '@/theme/tokens';

const MOODS = [1, 2, 3, 4, 5] as const;

type Slot = 'morning' | 'day' | 'evening' | 'night' | 'low';
const SUGGEST: Record<Slot, string[]> = {
  morning: ['happiness', 'focus-flow', 'self-love', 'abundance', 'theta-drift'],
  day: ['focus-flow', 'gamma-clarity', 'anxiety-release', 'love', 'theta-drift'],
  evening: ['anxiety-release', 'third-eye', 'chakra-reset', 'love', 'theta-drift'],
  night: ['sleep-meditation', 'deep-sleep', 'lucid-dreaming', 'anxiety-release'],
  low: ['anxiety-release', 'self-love', 'happiness', 'theta-drift'],
};

/** Sound suggestions by time of day, or comforting ones after a low quick mood. */
function suggestions(mood: number | null, exclude: string) {
  const h = new Date().getHours();
  const slot: Slot =
    mood != null && mood <= 2
      ? 'low'
      : h >= 5 && h < 11
        ? 'morning'
        : h < 17 && h >= 11
          ? 'day'
          : h >= 17 && h < 21
            ? 'evening'
            : 'night';
  const list = SUGGEST[slot]
    .filter((id) => id !== exclude)
    .map((id) => getProgram(id))
    .filter((p): p is NonNullable<typeof p> => !!p);
  // after the picks for right now, the rest of the library to swipe through
  const rest = PROGRAMS.filter((p) => p.id !== exclude && !list.includes(p));
  return { slot, list: [...list, ...rest] };
}

/** Today's program rotates through the non-sleep programs. */

export default function Home() {
  const { t, i18n } = useTranslation();
  const layout = useLayout();
  const { prefs } = useSettings();
  const player = usePlayerLite();
  const streak = useQuery(currentStreak, [], 0);
  // today's latest mood, from the data itself: stays right after a widget tap, a full check-in or "delete all"
  const picked = useQuery(latestMoodToday, [], null);
  const today = todaysProgram();
  const prompt = dailyPrompt(dayOfYear(), i18n.language);
  const headline = dailyHeadline(dayOfYear(), i18n.language);
  const forYou = suggestions(picked, today.id);

  const play = (id: string) => {
    const p = getProgram(id);
    if (!p) return;
    player.start(p);
    router.push('/session');
  };

  const quickMood = async (m: number) => {
    success(prefs.haptics);
    await addCheckin({ mood: m, feelings: [], energy: null, sleep: null, stress: null, factors: [], note: null });
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={8}>
          <Logo />
          <T style={{ fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.5 }}>aujou</T>
        </Row>
        <Row gap={10}>
          <Squish
            style={styles.streak}
            accessibilityLabel={t('home.streak', { count: streak })}
            onPress={() => router.navigate('/insights')}>
            <IconFlame />
            <T v="label">{streak}</T>
          </Squish>
          <IconButton accessibilityLabel={t('tabs.you')} onPress={() => router.navigate('/you')}>
            <IconUser size={20} color={colors.text} />
          </IconButton>
        </Row>
      </Row>

      <T v="display" style={{ marginTop: 18 }}>
        {headline[0]}
        {'\n'}
        <T v="displayItalic">{headline[1]}</T>
      </T>

      <Split
        stretch
        left={
          <>
            <TiltView style={[styles.heroWrap, layout.wide && styles.fill]}>
              <LiquidSurface style={[styles.hero, layout.wide && styles.fill]} tint="rgba(20,16,34,0.6)">
                <Parallax depth={18} style={StyleSheet.absoluteFill}>
                  <DriftGlow
                    color={colors.violetDeep}
                    size={300}
                    opacity={0.9}
                    range={36}
                    duration={8000}
                    style={{ right: -70, top: -60 }}
                  />
                </Parallax>
                <Parallax depth={32} style={StyleSheet.absoluteFill}>
                  <DriftGlow
                    color={colors.mint}
                    size={200}
                    opacity={0.5}
                    range={50}
                    duration={10500}
                    style={{ right: -10, top: 30 }}
                  />
                </Parallax>
                <View style={[{ padding: layout.wide ? 24 : 20, gap: 16 }, layout.wide && styles.heroFill]}>
                  <View>
                    <T v="eyebrow">{t('home.todays')}</T>
                    <T
                      style={[
                        { fontFamily: fonts.display, fontSize: 34, lineHeight: 40, marginTop: 6 },
                        layout.wide && styles.heroTitleWide,
                      ]}>
                      {t(`programs.${today.id}.name`)}
                    </T>
                    <T v="small" style={{ marginTop: 6, color: '#DCD7F5' }}>
                      {num(today.beat, i18n.language)} Hz · {today.minutes} {t('common.min')} ·{' '}
                      {t('home.headphonesOrSpeaker')}
                    </T>
                  </View>
                  <Squish onPress={() => play(today.id)} style={styles.playBtn}>
                    <View style={styles.playIcon}>
                      <IconPlay />
                    </View>
                    <T v="label" style={{ color: colors.ink, fontSize: 15 }}>
                      {t('home.play')}
                    </T>
                  </Squish>
                </View>
              </LiquidSurface>
            </TiltView>
          </>
        }
        right={
          <>
            <Row style={{ justifyContent: 'space-between', marginTop: 18 }}>
              <T v="title">{t('home.vibe')}</T>
              <Pressable onPress={() => router.push('/checkin')} hitSlop={10}>
                <T v="small" style={{ color: colors.violetSoft }}>
                  {picked ? t('home.saved') : t('home.fullCheckin')}
                </T>
              </Pressable>
            </Row>
            <View style={styles.moodRow}>
              {MOODS.map((m) => {
                const on = picked === m;
                return (
                  <Pressable
                    key={m}
                    accessibilityRole="button"
                    accessibilityLabel={t(`moodsA11y.${m}`)}
                    accessibilityState={{ selected: on }}
                    onPress={() => quickMood(m)}
                    style={[
                      styles.mood,
                      on && { borderColor: colors.violet, backgroundColor: 'rgba(139,92,246,0.25)' },
                    ]}>
                    <T v="label" style={{ fontSize: 13 }}>
                      {t(`moods.${m}`)}
                    </T>
                  </Pressable>
                );
              })}
            </View>

            <Row style={{ marginTop: 12 }}>
              <QuickCard
                title={t('home.focus')}
                value={`${t('bands.beta.name')} 18 Hz`}
                sub={t('home.focusSub')}
                color={colors.ember}
                soft={colors.emberSoft}
                onPress={() => play('focus-flow')}
              />
              <QuickCard
                title={t('home.sleep')}
                value={`${t('bands.delta.name')} 2 Hz`}
                sub={t('home.sleepSub')}
                color={colors.mint}
                soft={colors.mintSoft}
                onPress={() => play('deep-sleep')}
              />
            </Row>

            <Glass style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ flex: 1 }}>
                <T v="eyebrow">{t('home.prompt')}</T>
                <T style={{ fontFamily: fonts.display, fontSize: 21, lineHeight: 25, marginTop: 4 }}>{prompt}</T>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.write')}
                onPress={() => router.push({ pathname: '/journal/[id]', params: { id: 'new', prompt } })}
                style={styles.penBtn}>
                <IconPen />
              </Pressable>
            </Glass>
          </>
        }
      />

      <Row style={{ justifyContent: 'space-between', marginTop: 22 }}>
        <View>
          <T v="title">{t('home.forYou')}</T>
          <T v="small" style={{ marginTop: 2 }}>
            {t(`home.forYouSub.${forYou.slot}`)}
          </T>
        </View>
        <Pressable onPress={() => router.navigate('/sound')} hitSlop={10} accessibilityRole="link">
          <T v="small" style={{ color: colors.violetSoft }}>
            {t('home.seeAll')}
          </T>
        </Pressable>
      </Row>
      <HScroll
        itemWidth={168}
        style={{ marginLeft: -layout.pad, marginRight: -(layout.pad + layout.railSpace), marginTop: 12 }}
        contentContainerStyle={{ paddingLeft: layout.pad, paddingRight: layout.pad + layout.railSpace }}>
        {forYou.list.map((p, i) => (
          <Animated.View
            key={`${forYou.slot}-${p.id}`}
            entering={FadeInRight.delay(i * 70)
              .springify()
              .damping(16)}>
            <Squish onPress={() => play(p.id)} accessibilityLabel={t(`programs.${p.id}.name`)}>
              <LinearGradient
                colors={[hexA(p.color, 0.32), hexA(p.color, 0.05)]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0.7, y: 1 }}
                style={[styles.suggest, { borderColor: hexA(p.color, 0.35) }]}>
                <View style={styles.suggestDot}>
                  <PulseRing color={p.color} hz={p.beat} size={34} />
                  <View style={[styles.suggestPlay, { backgroundColor: hexA(p.color, 0.3), borderColor: p.color }]}>
                    <IconPlay size={10} color={p.color} />
                  </View>
                </View>
                <T v="label" style={{ fontSize: 16, marginTop: 14 }} numberOfLines={1}>
                  {t(`programs.${p.id}.name`)}
                </T>
                <T v="small" style={{ fontSize: 12, marginTop: 2 }} numberOfLines={2}>
                  {t(`programs.${p.id}.desc`)}
                </T>
                <T v="label" style={{ color: p.color, marginTop: 'auto', fontSize: 13 }}>
                  {p.beatEnd
                    ? `${num(p.beat, i18n.language)}→${num(p.beatEnd, i18n.language)}`
                    : num(p.beat, i18n.language)}{' '}
                  Hz · {p.minutes} {t('common.min')}
                </T>
              </LinearGradient>
            </Squish>
          </Animated.View>
        ))}
      </HScroll>
    </Screen>
  );
}

function QuickCard(props: {
  title: string;
  value: string;
  sub: string;
  color: string;
  soft: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={props.onPress} style={{ flex: 1 }}>
      <LinearGradient
        colors={[hexA(props.color, 0.28), hexA(props.color, 0.06)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 1 }}
        style={[styles.quick, { borderColor: hexA(props.color, 0.35) }]}>
        <DriftGlow
          color={props.color}
          size={160}
          opacity={0.35}
          range={30}
          duration={9000}
          style={{ right: -60, top: -50 }}
        />
        <T v="eyebrow" style={{ color: props.soft, letterSpacing: 1 }}>
          {props.title}
        </T>
        <T style={{ fontFamily: fonts.semibold, fontSize: 20, marginTop: 4 }}>{props.value}</T>
        <T v="small" style={{ color: props.soft, marginTop: 2 }}>
          {props.sub}
        </T>
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroWrap: { marginTop: 18 },
  // unfolded / tablet: the hero fills the height of the right column instead of leaving empty space below
  fill: { flex: 1 },
  heroFill: { flex: 1, justifyContent: 'space-between' },
  heroTitleWide: { fontSize: 44, lineHeight: 46 },
  suggest: { width: 168, height: 178, borderRadius: 24, borderWidth: 1, padding: 14 },
  suggestDot: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  suggestPlay: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { minHeight: 190, borderRadius: 28 },
  playBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
    paddingLeft: 6,
    paddingRight: 20,
    borderRadius: 24,
    backgroundColor: colors.text,
  },
  playIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  mood: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.glassStrong,
    backgroundColor: colors.glass,
  },
  quick: { borderRadius: 22, padding: 16, borderWidth: 1, overflow: 'hidden' },
  penBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

async function latestMoodToday(): Promise<number | null> {
  const today = await listCheckins(dayKey());
  return today.length ? today[today.length - 1].mood : null;
}
