import { Button, HStack, Link, RoundedRectangle, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  background,
  buttonStyle,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  padding,
  shapes,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { addUserInteractionListener, createWidget } from 'expo-widgets';

import { EMPTY_WIDGET_DATA, type WidgetData } from './types';

// Widget functions are turned into source text and run in the widget's own JS runtime, so they cannot use
// anything from this module's scope: colours are written inline, @expo/ui components/modifiers are globals there.
// app.json points `initialLayout` at this file, so the layouts ship inside the widget extension and the widgets
// render before the app has been opened once (otherwise iOS shows an empty glass tile).

/** Small: streak and today's frequency. Tap opens today's program. */
export const StreakWidget = createWidget<WidgetData>(
  'AujouStreak',
  (p, env) => {
    'widget';
    const TINT = env.widgetRenderingMode === 'accented' || env.widgetRenderingMode === 'vibrant';
    // Snapshots saved by older app versions have no theme yet, so fall back to the default one.
    const BG = {
      type: 'radialGradient' as const,
      colors: p.bg && p.bg.length === 3 ? p.bg : ['#3B2A6B', '#141022', '#07070C'],
      center: { x: 0.85, y: 0.05 },
      startRadius: 0,
      endRadius: 220,
    };
    const ACCENT = TINT ? '#FFFFFF' : p.accent || '#FFD3BF';
    const STREAK = p.showStreak !== false;
    return (
      <VStack
        alignment="leading"
        spacing={2}
        modifiers={[containerBackground(BG, 'widget'), widgetURL(`aujou://play/${p.todayId}`)]}>
        {STREAK ? (
          <HStack spacing={4}>
            <Text modifiers={[font({ size: 13 })]}>🔥</Text>
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(ACCENT)]}>{`${p.streak}`}</Text>
            <Spacer />
          </HStack>
        ) : null}
        {STREAK ? (
          <Text modifiers={[font({ size: 11 }), foregroundStyle(TINT ? '#FFFFFFB3' : '#A9A3C4')]}>{p.streakLabel}</Text>
        ) : null}
        <Spacer />
        <Text
          modifiers={[
            font({ size: 10, weight: 'medium' }),
            foregroundStyle(TINT ? '#FFFFFFCC' : '#C9C3E6'),
            lineLimit(1),
          ]}>
          {p.todayEyebrow.toUpperCase()}
        </Text>
        <Text modifiers={[font({ size: 18, design: 'serif' }), foregroundStyle('#F4F2FF'), lineLimit(2)]}>
          {p.todayName}
        </Text>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(TINT ? '#FFFFFF' : p.todayColor)]}>
          {p.todayMeta}
        </Text>
      </VStack>
    );
  },
  EMPTY_WIDGET_DATA,
);

/**
 * Medium: quick vibe check. Each mood is a widget button: tapping it saves the mood right away (the widget
 * keeps it in its own timeline as `pending`, the app turns it into a check-in on its next start) and marks it.
 */
export const VibeWidget = createWidget<WidgetData>(
  'AujouVibe',
  (p, env) => {
    'widget';
    // Tinted / clear home screens (iOS 18+) drop the background and recolour everything with one tint:
    // filled chips would swallow their own text, so there they become faint glass with bright text.
    const TINT = env.widgetRenderingMode === 'accented' || env.widgetRenderingMode === 'vibrant';
    const BG = {
      type: 'radialGradient' as const,
      colors: p.bg && p.bg.length === 3 ? p.bg : ['#3B2A6B', '#141022', '#07070C'],
      center: { x: 0.85, y: 0.05 },
      startRadius: 0,
      endRadius: 220,
    };
    const ACCENT = TINT ? '#FFFFFF' : p.accent || '#FFD3BF';
    const STREAK = p.showStreak !== false;
    const MOOD = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];
    const picked = p.todayMood ?? null;
    return (
      <VStack alignment="leading" spacing={10} modifiers={[containerBackground(BG, 'widget')]}>
        <HStack>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle('#F4F2FF'), lineLimit(1)]}>
            {picked ? p.vibeSaved || p.vibeTitle : p.vibeTitle}
          </Text>
          <Spacer />
          {STREAK ? (
            <Text
              modifiers={[font({ size: 12, weight: 'semibold' }), foregroundStyle(ACCENT)]}>{`🔥 ${p.streak}`}</Text>
          ) : null}
        </HStack>
        <HStack spacing={6}>
          {p.moods.map((m, i) => {
            const on = picked === i + 1;
            const fill = TINT ? (on ? '#FFFFFF66' : '#FFFFFF1F') : on ? MOOD[i] : MOOD[i] + '8C';
            return (
              <Button
                key={m}
                target={`mood-${i + 1}`}
                modifiers={[buttonStyle('plain')]}
                onPress={() => ({
                  todayMood: i + 1,
                  pending: [...(p.pending || []), { mood: i + 1, at: Date.now() }],
                })}>
                <Text
                  modifiers={[
                    font({ size: 12, weight: on ? 'bold' : 'semibold' }),
                    foregroundStyle(TINT || on ? '#FFFFFF' : '#F4F2FF'),
                    lineLimit(1),
                    frame({ maxWidth: 1000, minHeight: 34 }),
                    background(fill, shapes.capsule()),
                  ]}>
                  {on ? `✓ ${m}` : m}
                </Text>
              </Button>
            );
          })}
        </HStack>
        <Link destination={`aujou://play/${p.todayId}`}>
          <HStack
            spacing={8}
            modifiers={[padding({ horizontal: 12, vertical: 8 }), background('#FFFFFF1F', shapes.capsule())]}>
            <Text modifiers={[font({ size: 12 }), foregroundStyle(TINT ? '#FFFFFF' : p.todayColor)]}>▶</Text>
            <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle('#F4F2FF'), lineLimit(1)]}>
              {p.todayName}
            </Text>
            <Spacer />
            <Text modifiers={[font({ size: 11 }), foregroundStyle(TINT ? '#FFFFFFB3' : '#A9A3C4')]}>{p.todayMeta}</Text>
          </HStack>
        </Link>
      </VStack>
    );
  },
  EMPTY_WIDGET_DATA,
);

/** Large: mood of the last 7 days as glowing bars, minutes and streak. Tap opens Insights. */
export const WeekWidget = createWidget<WidgetData>(
  'AujouWeek',
  (p, env) => {
    'widget';
    const TINT = env.widgetRenderingMode === 'accented' || env.widgetRenderingMode === 'vibrant';
    // Snapshots saved by older app versions have no theme yet, so fall back to the default one.
    const BG = {
      type: 'radialGradient' as const,
      colors: p.bg && p.bg.length === 3 ? p.bg : ['#3B2A6B', '#141022', '#07070C'],
      center: { x: 0.85, y: 0.05 },
      startRadius: 0,
      endRadius: 220,
    };
    const ACCENT = TINT ? '#FFFFFF' : p.accent || '#FFD3BF';
    const STREAK = p.showStreak !== false;
    const MOOD = ['#3A3550', '#5B4A8A', '#8B5CF6', '#C084FC', '#F472B6'];
    return (
      <VStack
        alignment="leading"
        spacing={12}
        modifiers={[containerBackground(BG, 'widget'), widgetURL('aujou://insights')]}>
        <HStack>
          <Text modifiers={[font({ size: 22, design: 'serif' }), foregroundStyle('#F4F2FF')]}>{p.weekTitle}</Text>
          <Spacer />
          {STREAK ? (
            <Text
              modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(ACCENT)]}>{`🔥 ${p.streak}`}</Text>
          ) : null}
        </HStack>
        <HStack alignment="bottom" spacing={10} modifiers={[frame({ maxWidth: 1000, minHeight: 150, maxHeight: 150 })]}>
          {p.weekMoods.map((m, i) => (
            <VStack key={`${i}`} spacing={6}>
              <Spacer />
              <RoundedRectangle
                cornerRadius={8}
                modifiers={[
                  foregroundStyle(
                    m == null
                      ? '#FFFFFF1F'
                      : TINT
                        ? '#FFFFFF' + ['40', '66', '8C', 'B3', 'FF'][Math.round(m) - 1]
                        : MOOD[Math.round(m) - 1],
                  ),
                  frame({
                    maxWidth: 1000,
                    minHeight: m == null ? 6 : 20 + m * 24,
                    maxHeight: m == null ? 6 : 20 + m * 24,
                  }),
                ]}
              />
              <Text modifiers={[font({ size: 11 }), foregroundStyle(TINT ? '#FFFFFFB3' : '#A9A3C4')]}>
                {p.weekDays[i]}
              </Text>
            </VStack>
          ))}
        </HStack>
        <Spacer />
        <HStack>
          <Text modifiers={[font({ size: 28, weight: 'bold' }), foregroundStyle('#F4F2FF')]}>{`${p.weekMinutes}`}</Text>
          <Text modifiers={[font({ size: 13 }), foregroundStyle(TINT ? '#FFFFFFB3' : '#A9A3C4')]}>
            {p.minutesLabel}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              font({ size: 12, weight: 'semibold' }),
              foregroundStyle(TINT ? '#FFFFFF' : p.todayColor),
              lineLimit(1),
            ]}>{`▶ ${p.todayName}`}</Text>
        </HStack>
      </VStack>
    );
  },
  EMPTY_WIDGET_DATA,
);

export const WIDGETS = [StreakWidget, VibeWidget, WeekWidget];

/** Moods tapped on the vibe widget since the app last cleared them. */
export async function readWidgetMoods(): Promise<{ mood: number; at: number }[]> {
  const timeline = await VibeWidget.getTimeline();
  return timeline.flatMap((e) => (e.props as WidgetData | undefined)?.pending ?? []);
}

/** Runs `cb` when a widget button is tapped while the app is running. */
export function onWidgetPress(cb: () => void): () => void {
  const sub = addUserInteractionListener(() => cb());
  return () => sub.remove();
}
