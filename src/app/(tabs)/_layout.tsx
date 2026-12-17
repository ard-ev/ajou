import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Pressable } from '@/components/pressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconChart, IconHome, IconJournal, IconUser, IconWave } from '@/components/icons';
import { LiquidSurface } from '@/components/liquid';
import { MiniPlayer } from '@/components/mini-player';
import { T } from '@/components/ui';
import { useLayout } from '@/lib/layout';
import { emitTabReselect } from '@/lib/tab-reselect';
import { colors } from '@/theme/tokens';

const ICONS = { index: IconHome, sound: IconWave, journal: IconJournal, insights: IconChart, you: IconUser } as const;
const LABEL_KEYS = {
  index: 'tabs.home',
  sound: 'tabs.sound',
  journal: 'tabs.journal',
  insights: 'tabs.insights',
  you: 'tabs.you',
} as const;

/** Floating glass tab bar from the design. */
function FloatingTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  // on unfolded foldables and tablets the bar stays phone-sized and centred instead of stretching edge to edge
  const { width } = useWindowDimensions();
  const { rail, railSpace, contentMax } = useLayout();
  const side = Math.max(16, (width - 560) / 2);
  const { t } = useTranslation();
  if (rail) {
    // landscape on a wide screen: vertical rail at the right edge, mini player floats over the content's bottom
    const content = width - railSpace;
    const mpWidth = Math.min(440, content - 32, contentMax);
    return (
      <>
        <View
          pointerEvents="box-none"
          style={[styles.miniWrap, { bottom: Math.max(insets.bottom, 12), left: (content - mpWidth) / 2, width: mpWidth }]}>
          <MiniPlayer />
        </View>
        <View
          pointerEvents="box-none"
          style={[styles.railWrap, { right: Math.max(insets.right, 12), top: insets.top, bottom: Math.max(insets.bottom, 12) + 8 }]}>
          <LiquidSurface intensity={60} style={styles.rail}>
            {state.routes.map((route, index) => {
              const focused = state.index === index;
              const name = route.name as keyof typeof ICONS;
              const Icon = ICONS[name];
              if (!Icon) return null;
              return (
                <Pressable
                  key={route.key}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  onPress={() => (focused ? emitTabReselect() : navigateToTab(route.key))}
                  style={styles.railItem}>
                  <Icon color={focused ? colors.violet : colors.textMuted} />
                  <T v="small" numberOfLines={1} style={{ fontSize: 10, color: focused ? colors.text : colors.textMuted, marginTop: 3 }}>
                    {t(LABEL_KEYS[name])}
                  </T>
                </Pressable>
              );
            })}
          </LiquidSurface>
        </View>
      </>
    );
  }
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: Math.max(insets.bottom, 12) + 8, left: side, right: side }]}>
      <MiniPlayer />
      <LiquidSurface intensity={60} style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const name = route.name as keyof typeof ICONS;
          const Icon = ICONS[name];
          if (!Icon) return null;
          const color = focused ? colors.text : colors.textMuted;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              // tapping the tab you're on scrolls that page to the top and reloads it
              onPress={() => (focused ? emitTabReselect() : navigateToTab(route.key))}
              style={styles.item}>
              <Icon color={focused ? colors.violet : colors.textMuted} />
              <T v="small" style={{ fontSize: 11, color, marginTop: 3 }}>
                {t(LABEL_KEYS[name])}
              </T>
            </Pressable>
          );
        })}
      </LiquidSurface>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <FloatingTabBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="sound" />
      <Tabs.Screen name="journal" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="you" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, gap: 8 },
  bar: {
    height: 68,
    borderRadius: 34,
    flexDirection: 'row',
    alignItems: 'center',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  miniWrap: { position: 'absolute' },
  // anchored at the bottom so every tab stays in thumb reach
  railWrap: { position: 'absolute', width: 76, justifyContent: 'flex-end' },
  rail: { width: 76, borderRadius: 38, paddingVertical: 10, alignItems: 'center' },
  railItem: { width: 76, height: 62, alignItems: 'center', justifyContent: 'center' },
});
