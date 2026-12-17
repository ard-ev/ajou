import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { relockJournal, setJournalCode } from '@/lib/lock';
import { colors } from '@/theme/tokens';

import { PinPad } from './pin-pad';
import { PillButton } from './ui';

/** Full-screen sheet: type a new 4-digit code, then repeat it. */
export function CodeSetup({ visible, onDone }: { visible: boolean; onDone: (saved: boolean) => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [first, setFirst] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const close = (saved: boolean) => {
    setFirst(null);
    setError(null);
    onDone(saved);
  };

  const complete = useCallback(
    async (code: string) => {
      if (first == null) {
        setFirst(code);
        setError(null);
        return true;
      }
      if (code !== first) {
        setFirst(null);
        setError(t('code.mismatch'));
        return false;
      }
      await setJournalCode(code);
      relockJournal();
      setFirst(null);
      setError(null);
      onDone(true);
      return true;
    },
    [first, onDone, t],
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => close(false)}>
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]}>
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <PinPad
            title={first == null ? t('code.setTitle') : t('code.confirm')}
            hint={first == null ? t('code.setHint') : undefined}
            error={error}
            onComplete={complete}
          />
        </View>
        <PillButton tone="glass" label={t('common.cancel')} onPress={() => close(false)} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.night, paddingHorizontal: 24, paddingTop: 32 },
});
