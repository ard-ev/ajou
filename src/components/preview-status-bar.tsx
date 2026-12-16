import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';

import { PREVIEW_STATUS_BAR, useLayout, useTopInset } from '@/lib/layout';
import { fonts } from '@/theme/tokens';

const C = '#FFFFFF';

const Signal = () => (
  <Svg width={18} height={12} viewBox="0 0 18 12">
    <Rect x={0} y={8} width={3} height={4} rx={1} fill={C} />
    <Rect x={5} y={5.5} width={3} height={6.5} rx={1} fill={C} />
    <Rect x={10} y={3} width={3} height={9} rx={1} fill={C} />
    <Rect x={15} y={0} width={3} height={12} rx={1} fill={C} />
  </Svg>
);

const Wifi = () => (
  <Svg width={16} height={12} viewBox="0 0 16 12">
    <Path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.3 10.3 0 0 0 8 .4C5.2.4 2.7 1.5.8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4z" fill={C} />
    <Path d="M8 5.6c1.4 0 2.7.5 3.6 1.4l1.2-1.3A7 7 0 0 0 8 3.8 7 7 0 0 0 3.2 5.7L4.4 7c.9-.9 2.2-1.4 3.6-1.4z" fill={C} />
    <Path d="M8 9c.5 0 1 .2 1.3.5L8 11.6 6.7 9.5C7 9.2 7.5 9 8 9z" fill={C} />
  </Svg>
);

const Battery = () => (
  <Svg width={27} height={13} viewBox="0 0 27 13">
    <Rect x={0.5} y={0.5} width={23} height={12} rx={3.5} fill="none" stroke={C} strokeOpacity={0.4} />
    <Rect x={2} y={2} width={17} height={9} rx={2} fill={C} />
    <Path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2z" fill={C} fillOpacity={0.4} />
  </Svg>
);

/**
 * Development-only stand-in for the iOS status bar in the web preview. On a phone: time left, signal, Wi-Fi and
 * battery right. On the wide iPhone Duo inner screen the whole status sits together in the top right corner.
 * Real devices draw their own status bar; this renders nothing there.
 */
export function PreviewStatusBar() {
  const { rail } = useLayout();
  const top = useTopInset();
  if (!PREVIEW_STATUS_BAR) return null;
  const time = <Text style={styles.time}>9:41</Text>;
  const icons = (
    <View style={styles.icons}>
      <Signal />
      <Wifi />
      <Battery />
    </View>
  );
  return (
    <View pointerEvents="none" style={[styles.bar, { height: top }, rail ? styles.corner : styles.phone]}>
      {rail ? (
        <View style={styles.icons}>
          {time}
          {icons}
        </View>
      ) : (
        <>
          {time}
          {icons}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 1000, flexDirection: 'row', alignItems: 'center' },
  phone: { justifyContent: 'space-between', paddingHorizontal: 32, paddingTop: 4 },
  corner: { justifyContent: 'flex-end', paddingHorizontal: 18 },
  icons: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  time: { color: C, fontFamily: fonts.semibold, fontSize: 15, marginRight: 4 },
});
