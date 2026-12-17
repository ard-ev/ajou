import { useTranslation } from 'react-i18next';
import { InputAccessoryView, Keyboard, Platform, StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { Pressable } from './pressable';
import { T } from './ui';

/**
 * A slim bar on top of the iOS keyboard with a "Done" button, so a multiline field (where Return makes a new
 * line) can always be closed. Give the TextInput `inputAccessoryViewID={id}`. Android has its own back key.
 */
export function KeyboardDone({ id }: { id: string }) {
  const { t } = useTranslation();
  if (Platform.OS !== 'ios') return null;
  return (
    <InputAccessoryView nativeID={id} backgroundColor="#16141F">
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.done')}
          hitSlop={10}
          onPress={() => Keyboard.dismiss()}
          style={({ pressed }) => [styles.btn, pressed && { opacity: 0.6 }]}>
          <T style={styles.label}>{t('common.done')}</T>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  btn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)' },
  label: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.text },
});
