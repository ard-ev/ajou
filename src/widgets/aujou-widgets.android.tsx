import { Box, Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxHeight,
  fillMaxSize,
  fillMaxWidth,
  height,
  openURL,
  padding,
  paddingAll,
  weight,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_DATA, type WidgetData } from './types';

// Widget functions are turned into source text and run in the widget's own JS runtime, so they cannot use
// anything from this module's scope: colours are written inline, @expo/ui components/modifiers are globals there.

/** Small (2×2): streak and today's frequency. Tap opens today's program. */
export const StreakWidget = createWidget<WidgetData>(
  'AujouStreak',
  (p) => {
    'widget';
    return (
      <Column
        verticalArrangement="spaceBetween"
        modifiers={[
          fillMaxSize(),
          cornerRadius(24),
          background(p.bg && p.bg[1] ? p.bg[1] : '#141022'),
          paddingAll(14),
          openURL(`aujou://play/${p.todayId}`),
        ]}>
        <Column>
          <Text color="#FFD3BF" style={{ fontSize: 15, fontWeight: '700' }}>{`🔥 ${p.streak}`}</Text>
          <Text color="#A9A3C4" style={{ fontSize: 11 }}>
            {p.streakLabel}
          </Text>
        </Column>
        <Column>
          <Text color="#C9C3E6" maxLines={1} style={{ fontSize: 10, fontWeight: '500', letterSpacing: 1 }}>
            {p.todayEyebrow.toUpperCase()}
          </Text>
          <Text color="#F4F2FF" maxLines={2} style={{ fontSize: 18, fontFamily: 'serif' }}>
            {p.todayName}
          </Text>
          <Text color={p.todayColor} style={{ fontSize: 11, fontWeight: '600' }}>
            {p.todayMeta}
          </Text>
        </Column>
      </Column>
    );
  },
  EMPTY_WIDGET_DATA,
);

/** Medium (4×2): quick vibe check (each mood opens the check-in with it picked) and a play row. */
export const VibeWidget = createWidget<WidgetData>(
  'AujouVibe',
  (p) => {
    'widget';
    const MOOD = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];
    return (
      <Column
        verticalArrangement="spaceBetween"
        modifiers={[
          fillMaxSize(),
          cornerRadius(24),
          background(p.bg && p.bg[1] ? p.bg[1] : '#141022'),
          paddingAll(14),
        ]}>
        <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
          <Text color="#F4F2FF" style={{ fontSize: 15, fontWeight: '600' }}>
            {p.vibeTitle}
          </Text>
          <Text color="#FFD3BF" style={{ fontSize: 12, fontWeight: '600' }}>{`🔥 ${p.streak}`}</Text>
        </Row>
        <Row horizontalArrangement={{ spacedBy: 6 }} modifiers={[fillMaxWidth()]}>
          {p.moods.map((m, i) => (
            <Box
              key={m}
              contentAlignment="center"
              modifiers={[
                weight(1),
                height(34),
                cornerRadius(17),
                background(MOOD[i]),
                openURL(`aujou://checkin?mood=${i + 1}`),
              ]}>
              <Text color="#F4F2FF" maxLines={1} style={{ fontSize: 12, fontWeight: '600' }}>
                {m}
              </Text>
            </Box>
          ))}
        </Row>
        <Row
          verticalAlignment="center"
          horizontalArrangement={{ spacedBy: 8 }}
          modifiers={[
            fillMaxWidth(),
            cornerRadius(18),
            background('#FFFFFF14'),
            padding(12, 8, 12, 8),
            openURL(`aujou://play/${p.todayId}`),
          ]}>
          <Text color={p.todayColor} style={{ fontSize: 12 }}>
            ▶
          </Text>
          <Text color="#F4F2FF" maxLines={1} style={{ fontSize: 13, fontWeight: '600' }} modifiers={[weight(1)]}>
            {p.todayName}
          </Text>
          <Text color="#A9A3C4" style={{ fontSize: 11 }}>
            {p.todayMeta}
          </Text>
        </Row>
      </Column>
    );
  },
  EMPTY_WIDGET_DATA,
);

/** Large (4×4): mood of the last 7 days as bars, minutes and streak. Tap opens Insights. */
export const WeekWidget = createWidget<WidgetData>(
  'AujouWeek',
  (p) => {
    'widget';
    const MOOD = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];
    return (
      <Column
        verticalArrangement="spaceBetween"
        modifiers={[
          fillMaxSize(),
          cornerRadius(24),
          background(p.bg && p.bg[1] ? p.bg[1] : '#141022'),
          paddingAll(16),
          openURL('aujou://insights'),
        ]}>
        <Row horizontalArrangement="spaceBetween" modifiers={[fillMaxWidth()]}>
          <Text color="#F4F2FF" style={{ fontSize: 22, fontFamily: 'serif' }}>
            {p.weekTitle}
          </Text>
          <Text color="#FFD3BF" style={{ fontSize: 13, fontWeight: '600' }}>{`🔥 ${p.streak}`}</Text>
        </Row>
        <Row
          verticalAlignment="bottom"
          horizontalArrangement={{ spacedBy: 10 }}
          modifiers={[fillMaxWidth(), height(150)]}>
          {p.weekMoods.map((m, i) => (
            <Column
              key={`${i}`}
              horizontalAlignment="center"
              verticalArrangement="bottom"
              modifiers={[weight(1), fillMaxHeight()]}>
              <Spacer modifiers={[weight(1)]} />
              <Box
                modifiers={[
                  fillMaxWidth(),
                  height(m == null ? 6 : 20 + m * 24),
                  cornerRadius(8),
                  background(m == null ? '#FFFFFF14' : MOOD[Math.round(m) - 1]),
                ]}
              />
              <Text color="#A9A3C4" style={{ fontSize: 11 }}>
                {p.weekDays[i]}
              </Text>
            </Column>
          ))}
        </Row>
        <Row verticalAlignment="bottom" horizontalArrangement={{ spacedBy: 4 }} modifiers={[fillMaxWidth()]}>
          <Text color="#F4F2FF" style={{ fontSize: 28, fontWeight: '700' }}>{`${p.weekMinutes}`}</Text>
          <Text color="#A9A3C4" style={{ fontSize: 13 }} modifiers={[weight(1)]}>
            {p.minutesLabel}
          </Text>
          <Text
            color={p.todayColor}
            maxLines={1}
            style={{ fontSize: 12, fontWeight: '600' }}>{`▶ ${p.todayName}`}</Text>
        </Row>
      </Column>
    );
  },
  EMPTY_WIDGET_DATA,
);

export const WIDGETS = [StreakWidget, VibeWidget, WeekWidget];

/** Android widgets open the app for a mood instead of saving it in place. */
export async function readWidgetMoods(): Promise<{ mood: number; at: number }[]> {
  return [];
}
export function onWidgetPress(_cb: () => void): () => void {
  return () => {};
}
