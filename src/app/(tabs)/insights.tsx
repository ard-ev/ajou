import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useLayout } from '@/lib/layout';
import { num1 } from '@/lib/format';
import { Glass, PageHero, Row, Screen, Segmented, T } from '@/components/ui';
import { listCheckins, listJournal, listSessions } from '@/db/repo';
import { useQuery } from '@/db/use-query';
import { addDays, dayKey } from '@/lib/date';
import {
  activeDaySet,
  averageMood,
  buildDays,
  moodByMeditation,
  streak,
  topFeelings,
  totalMinutes,
  type DayStat,
} from '@/lib/stats';
import { colors, fonts } from '@/theme/tokens';

type Period = 'week' | 'month' | 'year';
const DAYS: Record<Period, number> = { week: 7, month: 30, year: 365 };

type Point = { label: string; mood: number | null; minutes: number };

function bucket(days: DayStat[], period: Period, locale: string): Point[] {
  if (period !== 'year') {
    return days.map((d) => ({
      label: new Date(d.day + 'T12:00:00').toLocaleDateString(
        locale,
        period === 'week' ? { weekday: 'narrow' } : { day: 'numeric' },
      ),
      mood: d.mood,
      minutes: d.minutes,
    }));
  }
  const byMonth = new Map<string, DayStat[]>();
  for (const d of days) {
    const k = d.day.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), d]);
  }
  return [...byMonth.entries()].slice(-12).map(([k, ds]) => {
    const moods = ds.filter((d) => d.mood != null).map((d) => d.mood!);
    return {
      label: new Date(k + '-15T12:00:00').toLocaleDateString(locale, { month: 'narrow' }),
      mood: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
      minutes: ds.reduce((a, d) => a + d.minutes, 0),
    };
  });
}

export default function Insights() {
  const { t, i18n } = useTranslation();
  const { contentWidth } = useLayout();
  const [period, setPeriod] = useState<Period>('week');

  const data = useQuery(
    async () => {
      const since = dayKey(addDays(new Date(), -DAYS[period] + 1));
      const [checkins, sessions, journal, allC, allS, allJ] = await Promise.all([
        listCheckins(since),
        listSessions(since),
        listJournal(),
        listCheckins(),
        listSessions(),
        listJournal(),
      ]);
      const days = buildDays(DAYS[period], checkins, sessions, journal);
      return {
        days,
        sessions: sessions.length,
        minutes: totalMinutes(sessions),
        avg: averageMood(days),
        effect: moodByMeditation(days),
        streak: streak(activeDaySet(allC, allS, allJ)),
        feelings: topFeelings(checkins),
      };
    },
    [period],
    null,
  );

  const chartW = contentWidth - 32;
  const points = data ? bucket(data.days, period, i18n.language) : [];
  const hasMood = points.some((p) => p.mood != null);

  return (
    <Screen glow="mint">
      <PageHero
        title={t('insights.title')}
        glow="mint"
        aside={
          <Segmented<Period>
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'week', label: t('insights.week') },
              { value: 'month', label: t('insights.month') },
              { value: 'year', label: t('insights.year') },
            ]}
          />
        }
      />

      <Row style={{ marginTop: 14 }}>
        <Stat
          label={t('insights.streak')}
          value={`${data?.streak ?? 0}`}
          sub={t('insights.dayUnit', { count: data?.streak ?? 0 })}
          color={colors.ember}
        />
        <Stat
          label={t('insights.minutes')}
          value={`${data?.minutes ?? 0}`}
          sub={t('insights.sessionCount', { count: data?.sessions ?? 0 })}
          color={colors.violet}
        />
        <Stat
          label={t('insights.avgMood')}
          value={data?.avg != null ? num1(data.avg, i18n.language) : '–'}
          sub="/ 5"
          color={colors.pink}
        />
      </Row>

      <Glass style={{ marginTop: 12 }}>
        <T v="eyebrow">{t('insights.mood')}</T>
        {hasMood ? (
          <MoodChart points={points} width={chartW} />
        ) : (
          <T v="small" style={{ marginTop: 12 }}>
            {t('insights.noData')}
          </T>
        )}
      </Glass>

      <Glass style={{ marginTop: 10 }}>
        <T v="eyebrow">{t('insights.minutes')}</T>
        <MinutesChart points={points} width={chartW} />
      </Glass>

      <Glass style={{ marginTop: 10 }}>
        {data?.effect.with != null && data.effect.without != null ? (
          <T style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 26 }}>
            {t('insights.meditationEffect', {
              with: num1(data.effect.with, i18n.language),
              without: num1(data.effect.without, i18n.language),
            })}
          </T>
        ) : (
          <T v="body" style={{ color: colors.textSoft }}>
            {t('insights.notEnough')}
          </T>
        )}
      </Glass>

      {data && data.feelings.length > 0 && (
        <Glass style={{ marginTop: 10, gap: 8 }}>
          <T v="eyebrow">{t('insights.topFeelings')}</T>
          {data.feelings.map((f) => (
            <Row key={f.feeling} style={{ justifyContent: 'space-between' }}>
              <T v="body">{t(`feelings.${f.feeling}`, { defaultValue: f.feeling })}</T>
              <View
                style={{
                  flex: 1,
                  height: 6,
                  marginHorizontal: 12,
                  borderRadius: 3,
                  backgroundColor: 'rgba(255,255,255,0.08)',
                }}>
                <View
                  style={{
                    width: `${(f.count / data.feelings[0].count) * 100}%`,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: colors.pink,
                  }}
                />
              </View>
              <T v="small">{f.count}</T>
            </Row>
          ))}
        </Glass>
      )}
    </Screen>
  );
}

function Stat({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <Glass style={{ flex: 1, padding: 14 }}>
      <T v="eyebrow" style={{ fontSize: 11, letterSpacing: 1 }} numberOfLines={1}>
        {label}
      </T>
      <T v="number" style={{ color, marginTop: 4 }}>
        {value}
      </T>
      <T v="small" style={{ fontSize: 12 }} numberOfLines={1}>
        {sub}
      </T>
    </Glass>
  );
}

const CHART_H = 130;

function MoodChart({ points, width }: { points: Point[]; width: number }) {
  const pad = 6;
  const step = points.length > 1 ? (width - pad * 2) / (points.length - 1) : 0;
  const y = (m: number) => 8 + (1 - (m - 1) / 4) * (CHART_H - 16);
  const coords = points.map((p, i) => (p.mood != null ? { x: pad + i * step, y: y(p.mood) } : null));
  const valid = coords.filter((c): c is { x: number; y: number } => c != null);
  let d = '';
  valid.forEach((c, i) => {
    if (i === 0) d += `M${c.x},${c.y}`;
    else {
      const prev = valid[i - 1];
      const mx = (prev.x + c.x) / 2;
      d += ` C${mx},${prev.y} ${mx},${c.y} ${c.x},${c.y}`;
    }
  });
  const area = valid.length > 1 ? `${d} L${valid[valid.length - 1].x},${CHART_H} L${valid[0].x},${CHART_H} Z` : '';
  const showLabels = points.length <= 12;
  return (
    <View style={{ marginTop: 12 }}>
      <Svg width={width} height={CHART_H}>
        <Defs>
          <LinearGradient id="moodFill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colors.pink} stopOpacity={0.35} />
            <Stop offset="1" stopColor={colors.pink} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="moodLine" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={colors.violet} />
            <Stop offset="1" stopColor={colors.pink} />
          </LinearGradient>
        </Defs>
        {area ? <Path d={area} fill="url(#moodFill)" /> : null}
        {d ? <Path d={d} stroke="url(#moodLine)" strokeWidth={3} fill="none" strokeLinecap="round" /> : null}
        {points.length <= 31 && valid.map((c, i) => <Circle key={i} cx={c.x} cy={c.y} r={3.5} fill={colors.text} />)}
      </Svg>
      {showLabels && <Labels points={points} width={width} />}
    </View>
  );
}

function MinutesChart({ points, width }: { points: Point[]; width: number }) {
  const max = Math.max(10, ...points.map((p) => p.minutes));
  const gap = points.length > 12 ? 2 : 6;
  const barW = Math.max(2, (width - gap * (points.length - 1)) / points.length);
  return (
    <View style={{ marginTop: 12 }}>
      <Svg width={width} height={90}>
        {points.map((p, i) => {
          const h = Math.max(2, (p.minutes / max) * 86);
          return (
            <Rect
              key={i}
              x={i * (barW + gap)}
              y={90 - h}
              width={barW}
              height={h}
              rx={Math.min(4, barW / 2)}
              fill={p.minutes > 0 ? colors.violet : 'rgba(255,255,255,0.1)'}
            />
          );
        })}
      </Svg>
      {points.length <= 12 && <Labels points={points} width={width} />}
    </View>
  );
}

function Labels({ points, width }: { points: Point[]; width: number }) {
  return (
    <View style={[styles.labels, { width }]}>
      {points.map((p, i) => (
        <T key={i} v="small" style={{ fontSize: 11, color: colors.textMuted }}>
          {p.label}
        </T>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
});
