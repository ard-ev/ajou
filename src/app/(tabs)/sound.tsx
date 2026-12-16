import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { usePlayer } from '@/audio/player';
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
import { IconPlay, IconTrash } from '@/components/icons';
import { Chip, Glass, hexA, IconButton, PillButton, Row, Screen, SectionHeader, T } from '@/components/ui';
import { addMix, deleteMix, listMixes } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { colors, fonts } from '@/theme/tokens';

type Category = Program['category'] | 'all';
const CATEGORIES: Category[] = ['all', 'sleep', 'meditate', 'manifest', 'focus'];

type MixConfig = { beat: number; solfeggio: number[]; background: BackgroundId; minutes: number };

export default function Sound() {
  const { t } = useTranslation();
  const player = usePlayer();
  const [cat, setCat] = useState<Category>('all');
  const [band, setBand] = useState<BandId>('theta');
  const [beat, setBeat] = useState(6);
  const [solf, setSolf] = useState<number[]>([]);
  const [bg, setBg] = useState<BackgroundId>('rain');
  const [minutes, setMinutes] = useState(10);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState('');
  const mixes = useQuery(listMixes, [], []);

  const programs = cat === 'all' ? PROGRAMS : PROGRAMS.filter((p) => p.category === cat);
  const bandDef = BANDS.find((b) => b.id === band)!;

  const startProgram = (p: Program, mins?: number) => {
    player.start(p, mins);
    router.push('/session');
  };

  const startMix = (cfg: MixConfig) => startProgram(customProgram(cfg), cfg.minutes);

  const saveMix = async () => {
    if (!name.trim()) return;
    await addMix(name.trim(), { beat, solfeggio: solf, background: bg, minutes } satisfies MixConfig);
    setName('');
    setNaming(false);
  };

  return (
    <Screen glow="violet">
      <T v="display">{t('sound.title')}</T>
      <T v="small" style={{ marginTop: 6 }}>
        {t('sound.subtitle')}
      </T>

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
      <View style={{ gap: 10, marginTop: 12 }}>
        {programs.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" onPress={() => startProgram(p)}>
            <Glass style={[styles.program, { borderColor: hexA(p.color, 0.3) }]}>
              <View style={[styles.programDot, { backgroundColor: hexA(p.color, 0.25), borderColor: p.color }]}>
                <IconPlay size={12} color={p.color} />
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
                  {p.beatEnd ? `${p.beat}→${p.beatEnd}` : p.beat} Hz
                </T>
                <T v="small" style={{ fontSize: 12 }}>
                  {p.minutes} {t('common.min')}
                </T>
              </View>
            </Glass>
          </Pressable>
        ))}
      </View>
      <T v="small" style={{ fontSize: 12, marginTop: 10, color: colors.textMuted }}>
        {t('sound.disclaimer')}
      </T>

      <SectionHeader title={t('sound.mixer')} />
      <Glass style={{ gap: 14 }}>
        <View>
          <T v="eyebrow">{t('sound.waves')}</T>
          <View style={[styles.wrap, { marginTop: 8 }]}>
            {BANDS.map((b) => (
              <Chip
                key={b.id}
                label={t(`bands.${b.id}.name`)}
                selected={band === b.id}
                color={b.color}
                onPress={() => {
                  setBand(b.id);
                  setBeat(b.default);
                }}
              />
            ))}
          </View>
          <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
            <T style={{ fontFamily: fonts.bold, fontSize: 28, color: bandDef.color }}>
              {beat < 10 ? beat.toFixed(1) : Math.round(beat)} Hz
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
        </View>

        <View>
          <T v="eyebrow">{t('sound.solfeggio')}</T>
          <View style={[styles.wrap, { marginTop: 8 }]}>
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
        </View>

        <View>
          <T v="eyebrow">{t('sound.background')}</T>
          <View style={[styles.wrap, { marginTop: 8 }]}>
            {BACKGROUNDS.map((b) => (
              <Chip key={b} label={t(`backgrounds.${b}`)} selected={bg === b} color={colors.mint} onPress={() => setBg(b)} />
            ))}
          </View>
        </View>

        <View>
          <T v="eyebrow">{t('sound.timer')}</T>
          <View style={[styles.wrap, { marginTop: 8 }]}>
            {TIMER_OPTIONS.map((m) => (
              <Chip
                key={m}
                label={m === 0 ? '∞' : `${m}`}
                selected={minutes === m}
                color={colors.ember}
                onPress={() => setMinutes(m)}
              />
            ))}
          </View>
        </View>

        <Row>
          <PillButton
            style={{ flex: 1 }}
            tone="gradient"
            label={t('sound.start')}
            onPress={() => startMix({ beat, solfeggio: solf, background: bg, minutes })}
          />
          <PillButton tone="glass" label={t('sound.saveMix')} onPress={() => setNaming(true)} />
        </Row>
        {naming && (
          <Row>
            <TextInput
              autoFocus
              value={name}
              onChangeText={setName}
              onSubmitEditing={saveMix}
              placeholder={t('sound.mixName')}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              returnKeyType="done"
            />
            <PillButton tone="light" label={t('common.save')} onPress={saveMix} disabled={!name.trim()} />
          </Row>
        )}
      </Glass>

      <SectionHeader title={t('sound.mixes')} />
      {mixes.length === 0 ? (
        <T v="small">{t('sound.noMixes')}</T>
      ) : (
        <View style={{ gap: 10 }}>
          {mixes.map((m) => {
            const cfg = JSON.parse(m.config) as MixConfig;
            return (
              <Glass key={m.id} style={styles.program}>
                <Pressable style={{ flex: 1 }} accessibilityRole="button" onPress={() => startMix(cfg)}>
                  <T v="label" style={{ fontSize: 16 }}>
                    {m.name}
                  </T>
                  <T v="small">
                    {cfg.beat.toFixed(1)} Hz · {t(`backgrounds.${cfg.background}`)}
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
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  program: { flexDirection: 'row', alignItems: 'center', gap: 14 },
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
