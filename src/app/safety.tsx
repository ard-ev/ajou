import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTopInset } from '@/lib/layout';

import { Glow, OrbFill } from '@/components/glow';
import { PillButton, T } from '@/components/ui';
import { useSettings } from '@/lib/settings';
import { colors, fonts } from '@/theme/tokens';

/** Shown once before the first session: not a medical device, epilepsy / pacemaker warning. */
export default function Safety() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const top = useTopInset();
  const { update } = useSettings();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.night,
        paddingHorizontal: 24,
        paddingTop: top + 40,
        paddingBottom: insets.bottom + 24,
      }}>
      <Glow color={colors.violetDeep} size={420} opacity={0.4} style={{ top: -120, right: -160 }} />
      <View style={{ width: 96, height: 96 }}>
        <OrbFill size={96} />
      </View>
      <T style={{ fontFamily: fonts.display, fontSize: 40, lineHeight: 44, marginTop: 28 }}>{t('safety.title')}</T>
      <T v="body" style={{ marginTop: 16, color: colors.textSoft, fontSize: 16, lineHeight: 24 }}>
        {t('safety.body')}
      </T>
      <PillButton
        style={{ marginTop: 'auto' }}
        tone="gradient"
        label={t('safety.ok')}
        onPress={async () => {
          await update({ safetyAccepted: true });
          router.back();
        }}
      />
    </View>
  );
}
