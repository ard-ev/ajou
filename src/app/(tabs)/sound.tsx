import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, StyleSheet, TextInput, View } from 'react-native';
import { Pressable } from '@/components/pressable';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, withSpring } from 'react-native-reanimated';

import { Grid, useLayout } from '@/lib/layout';
import { num, num1 } from '@/lib/format';
import { usePlayerLite } from '@/audio/player';
import {
  BACKGROUNDS,
  BANDS,
  customProgram,
  PROGRAMS,
  SOLFEGGIO,
  TIMER_OPTIONS,
  type BackgroundId,
  type BandId,
  type Program,
} from '@/audio/programs';
import { IconBack, IconPlay, IconTrash } from '@/components/icons';
import { EqBars, LiveWave, PulseRing } from '@/components/sound-viz';
import { Chip, Glass, hexA, IconButton, PageHero, PillButton, Row, Screen, SectionHeader, T } from '@/components/ui';
import { addMix, deleteMix, listMixes } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { Squish } from '@/lib/motion';
import { MAX_NAME } from '@/lib/sanitize';
import { colors, fonts } from '@/theme/tokens';

type Category = Program['category'] | 'all';
const CATEGORIES: Category[] = ['all', 'chakra', 'sleep', 'meditate', 'manifest', 'focus'];

type MixConfig = { beat: number; noBeat?: boolean; solfeggio: number[]; background: BackgroundId; minutes: number };

/** Saved mixes are data: parse defensively and only accept known values. */
function parseMix(raw: string): MixConfig | null {
  try {
    const c = JSON.parse(raw) as Partial<MixConfig>;
    if (typeof c.beat !== 'number' || !Number.isFinite(c.beat) || c.beat < 0.5 || c.beat > 100) return null;
    if (!BACKGROUNDS.includes(c.background as BackgroundId)) return null;
    const solfeggio = Array.isArray(c.solfeggio) ? c.solfeggio.filter((x) => (SOLFEGGIO as readonly number[]).includes(x)).slice(0, 3) : [];
    const minutes = (TIMER_OPTIONS as readonly number[]).includes(c.minutes as number) ? (c.minutes as number) : 10;
    return { beat: c.beat, noBeat: c.noBeat === true, solfeggio, background: c.background as BackgroundId, minutes };
  } catch {
    return null;
  }
}

export default function Sound() {
  const { t, i18n } = useTranslation();
  const { columns } = useLayout();
  const player = usePlayerLite();
  const [cat, setCat] = useState<Category>('all');
  const [band, setBand] = useState<BandId>('theta');
  const [beat, setBeat] = useState(6);
  const [beatOn, setBeatOn] = useState(true);
  const [solf, setSolf] = useState<number[]>([]);
  const [bg, setBg] = useState<BackgroundId>('rain');
  const [minutes, setMinutes] = useState(10);
  const [step, setStep] = useState(1);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const mixes = useQuery(listMixes, [], []);

  const programs = cat === 'all' ? PROGRAMS : PROGRAMS.filter((p) => p.category === cat);
  const bandDef = BANDS.find((b) => b.id === band)!;

  const startProgram = (p: Program, mins?: number) => {
    player.start(p, mins);
    router.push('/session');
  };

  // nothing to hear: no waves, no tones, no background
  const silent = !beatOn && solf.length === 0 && bg === 'none';
  const startMix = (cfg: MixConfig) => startProgram(customProgram(cfg), cfg.minutes);

  const saveMix = async () => {
    if (!name.trim()) return;
    await addMix(name.trim(), { beat, noBeat: !beatOn, solfeggio: solf, background: bg, minutes } satisfies MixConfig);
    setName('');
    setNaming(false);
  };

  return (
    <Screen glow="violet">
      <PageHero title={t('sound.title')} subtitle={t('sound.subtitle')} glow="violet" />

      <SectionHeader title={t('sound.programs')} />
      <View style={styles.wrap}>
        {CATEGORIES.map((c) => (
          <Chip
            key={c}
            label={c === 'all' ? t('sound.all') : t(`sound.categories.${c}`)}
            selected={cat === c}
            color={colors.violet}
            onPress={() => setCat(c)}
          />
        ))}
      </View>
      <Grid columns={columns} style={{ marginTop: 12 }}>
        {programs.map((p, i) => {
          const current = player.program?.id === p.id;
          return (
            <Animated.View
              key={`${cat}-${p.id}`}
              entering={FadeInDown.delay(i * 45)
                .springify()
                .damping(16)}
              layout={LinearTransition.springify()}>
              <Squish scaleTo={0.97} onPress={() => (current ? router.push('/session') : startProgram(p))}>
                <Glass style={[styles.program, current && { borderWidth: 1, borderColor: hexA(p.color, 0.6) }]}>
                  <View style={styles.dotWrap}>
                    <PulseRing color={p.color} hz={p.beat} active={current ? player.playing : true} />
                    <View style={[styles.programDot, { backgroundColor: hexA(p.color, 0.25), borderColor: p.color }]}>
                      {current ? <EqBars color={p.color} playing={player.playing} /> : <IconPlay size={12} color={p.color} />}
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <T v="label" style={{ fontSize: 16 }}>
                      {t(`programs.${p.id}.name`)}
                    </T>
                    <T v="small" numberOfLines={1}>
                      {t(`programs.${p.id}.desc`)}
                    </T>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <T v="label" style={{ color: p.color }}>
                      {p.beatEnd ? `${num(p.beat, i18n.language)}→${num(p.beatEnd, i18n.language)}` : num(p.beat, i18n.language)} Hz
                    </T>
                    <T v="small" style={{ fontSize: 12 }}>
                      {p.minutes} {t('common.min')}
                    </T>
                  </View>
                </Glass>
              </Squish>
            </Animated.View>
          );
        })}
      </Grid>
      <T v="small" style={{ fontSize: 12, marginTop: 10, color: colors.textMuted }}>
        {t('sound.disclaimer')}
      </T>

      <SectionHeader title={t('sound.mixer')} />
      <View style={{ gap: 10 }}>
        <MixStep
          n={1}
          title={t('sound.waves')}
          summary={beatOn ? `${t(`bands.${band}.name`)} · ${beat < 10 ? num1(beat, i18n.language) : Math.round(beat)} Hz` : t('sound.none')}
          color={beatOn ? bandDef.color : colors.textMuted}
          open={step === 1}
          onToggle={() => setStep(step === 1 ? 0 : 1)}>
          <View style={styles.wrap}>
            <Chip label={t('sound.none')} selected={!beatOn} color={colors.textSoft} onPress={() => setBeatOn(false)} />
            {BANDS.map((b) => (
              <Chip
                key={b.id}
                label={t(`bands.${b.id}.name`)}
                selected={beatOn && band === b.id}
                color={b.color}
                onPress={() => {
                  setBeatOn(true);
                  setBand(b.id);
                  setBeat(b.default);
                }}
              />
            ))}
          </View>
          {!beatOn && (
            <T v="small" style={{ marginTop: 10 }}>
              {t('sound.noWavesHint')}
            </T>
          )}
          {beatOn && (
            <>
              <View style={{ marginTop: 10 }}>
                <LiveWave hz={beat} color={bandDef.color} />
              </View>
              <Row style={{ marginTop: 4, justifyContent: 'space-between' }}>
                <T style={{ fontFamily: fonts.bold, fontSize: 28, color: bandDef.color }}>
                  {beat < 10 ? num1(beat, i18n.language) : Math.round(beat)} Hz
                </T>
                <T v="small">{t(`bands.${band}.use`)}</T>
              </Row>
              <Slider
                style={{ height: 36 }}
                minimumValue={bandDef.min}
                maximumValue={bandDef.max}
                step={bandDef.max > 20 ? 1 : 0.1}
                value={beat}
                onValueChange={setBeat}
                minimumTrackTintColor={bandDef.color}
                maximumTrackTintColor="rgba(255,255,255,0.15)"
                thumbTintColor={colors.text}
                accessibilityLabel={t('sound.beat')}
              />
            </>
          )}
        </MixStep>

        <MixStep
          n={2}
          title={t('sound.solfeggio')}
          summary={solf.length ? `${solf.join(' + ')} Hz` : t('sound.none')}
          color={colors.pink}
          open={step === 2}
          onToggle={() => setStep(step === 2 ? 0 : 2)}>
          <T v="small" style={{ marginBottom: 8 }}>
            {t('sound.solfeggioHint')}
          </T>
          <View style={styles.wrap}>
            {SOLFEGGIO.map((hz) => (
              <Chip
                key={hz}
                label={`${hz}`}
                selected={solf.includes(hz)}
                color={colors.pink}
                onPress={() => setSolf((s) => (s.includes(hz) ? s.filter((x) => x !== hz) : [...s, hz].slice(-3)))}
              />
            ))}
          </View>
        </MixStep>

        <MixStep
          n={3}
          title={t('sound.background')}
          summary={t(`backgrounds.${bg}`)}
          color={colors.mint}
          open={step === 3}
          onToggle={() => setStep(step === 3 ? 0 : 3)}>
          <View style={styles.wrap}>
            {BACKGROUNDS.map((b) => (
              <Chip key={b} label={t(`backgrounds.${b}`)} selected={bg === b} color={colors.mint} onPress={() => setBg(b)} />
            ))}
          </View>
        </MixStep>

        <MixStep
          n={4}
          title={t('sound.timer')}
          summary={minutes === 0 ? '∞' : `${minutes} ${t('common.min')}`}
          color={colors.ember}
          open={step === 4}
          onToggle={() => setStep(step === 4 ? 0 : 4)}>
          <View style={styles.wrap}>
            {TIMER_OPTIONS.map((m) => (
              <Chip key={m} label={m === 0 ? '∞' : `${m}`} selected={minutes === m} color={colors.ember} onPress={() => setMinutes(m)} />
            ))}
          </View>
        </MixStep>

        <Row>
          <PillButton
            style={{ flex: 1 }}
            tone="gradient"
            label={t('sound.start')}
            disabled={silent}
            onPress={() => startMix({ beat, noBeat: !beatOn, solfeggio: solf, background: bg, minutes })}
          />
          <PillButton tone="glass" label={t('sound.saveMix')} onPress={() => setNaming(true)} />
        </Row>
        {naming && (
          <Row>
            <TextInput
              autoFocus
              value={name}
              onChangeText={setName}
              maxLength={MAX_NAME}
              onSubmitEditing={saveMix}
              placeholder={t('sound.mixName')}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              returnKeyType="done"
            />
            <PillButton tone="light" label={t('common.save')} onPress={saveMix} disabled={!name.trim()} />
          </Row>
        )}
      </View>

      <SectionHeader title={t('sound.mixes')} />
      {mixes.length === 0 ? (
        <T v="small">{t('sound.noMixes')}</T>
      ) : (
        <Grid columns={columns}>
          {mixes.map((m) => {
            const cfg = parseMix(m.config);
            if (!cfg) return null;
            return (
              <Glass key={m.id} style={styles.program}>
                <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => startMix(cfg)}>
                  <T v="label" style={{ fontSize: 16 }}>
                    {m.name}
                  </T>
                  <T v="small">
                    {cfg.noBeat ? '' : `${num1(cfg.beat, i18n.language)} Hz · `}
                    {t(`backgrounds.${cfg.background}`)}
                    {cfg.solfeggio.length ? ` · ${cfg.solfeggio.join('+')} Hz` : ''}
                  </T>
                </Pressable>
                <IconButton
                  accessibilityLabel={t('common.delete')}
                  onPress={() => {
                    if (Platform.OS === 'web') deleteMix(m.id);
                    else
                      Alert.alert(m.name, undefined, [
                        { text: t('common.cancel'), style: 'cancel' },
                        { text: t('common.delete'), style: 'destructive', onPress: () => deleteMix(m.id) },
                      ]);
                  }}>
                  <IconTrash />
                </IconButton>
              </Glass>
            );
          })}
        </Grid>
      )}
    </Screen>
  );
}

/** One collapsible step of the mixer: header with current choice, content slides open. */
function MixStep({
  n,
  title,
  summary,
  color,
  open,
  onToggle,
  children,
}: {
  n: number;
  title: string;
  summary: string;
  color: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const rot = useAnimatedStyle(() => ({ transform: [{ rotate: withSpring(open ? '90deg' : '-90deg', { damping: 14 }) }] }));
  return (
    <Animated.View layout={LinearTransition.springify().damping(18)}>
      <Glass style={[{ paddingVertical: 12 }, open && { borderWidth: 1, borderColor: hexA(color, 0.45) }]}>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle}>
          <Row gap={12}>
            <View style={[styles.stepNum, { backgroundColor: hexA(color, open ? 0.9 : 0.2), borderColor: color }]}>
              <T v="label" style={{ fontSize: 13, color: open ? colors.ink : color }}>
                {n}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T v="eyebrow" style={{ fontSize: 11 }}>
                {title}
              </T>
              <T v="label" style={{ fontSize: 16, marginTop: 2, color: open ? color : colors.text }} numberOfLines={1}>
                {summary}
              </T>
            </View>
            <Animated.View style={rot}>
              <IconBack size={16} color={colors.textSoft} />
            </Animated.View>
          </Row>
        </Pressable>
        {open && (
          <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)} style={{ marginTop: 14 }}>
            {children}
          </Animated.View>
        )}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stepNum: { width: 30, height: 30, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  program: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dotWrap: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  programDot: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: {
    flex: 1,
    height: 54,
    borderRadius: 27,
    paddingHorizontal: 18,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
