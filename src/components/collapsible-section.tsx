import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Pressable } from './pressable';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, withTiming } from 'react-native-reanimated';

import { Glass, T } from '@/components/ui';
import { colors, fonts } from '@/theme/tokens';

/**
 * A settings card that folds open: the header shows the title and a one-line summary of the current
 * choice, a tap reveals the controls. Keeps long settings pages tidy.
 */
export function CollapsibleSection({
  title,
  summary,
  icon,
  initiallyOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  icon?: string;
  initiallyOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  const chevron = useAnimatedStyle(() => ({
    transform: [{ rotate: withTiming(open ? '90deg' : '0deg', { duration: 220 }) }],
  }));

  return (
    <Animated.View layout={LinearTransition.duration(240)} style={styles.outer}>
      <Glass style={styles.card}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={title}
          onPress={() => setOpen((o) => !o)}
          style={({ pressed }) => [styles.header, pressed && { opacity: 0.7 }]}>
          {icon ? (
            <View style={styles.icon}>
              <T style={{ fontSize: 16 }}>{icon}</T>
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <T style={styles.title}>{title}</T>
            {summary && !open ? (
              <T v="small" numberOfLines={1} style={{ fontSize: 12, marginTop: 1 }}>
                {summary}
              </T>
            ) : null}
          </View>
          <Animated.View style={chevron}>
            <T style={styles.chevron}>›</T>
          </Animated.View>
        </Pressable>
        {open && (
          <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)} style={styles.body}>
            {children}
          </Animated.View>
        )}
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outer: { marginTop: 12 },
  card: { paddingVertical: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: { fontFamily: fonts.semibold, fontSize: 17, color: colors.text },
  chevron: { fontFamily: fonts.medium, fontSize: 24, color: colors.textSoft, lineHeight: 26 },
  body: { gap: 14, paddingTop: 6, paddingBottom: 12 },
});
