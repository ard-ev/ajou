import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTopInset } from '@/lib/layout';

import { SwipeBack } from '@/components/swipe-back';
import { Glow } from '@/components/glow';
import { KeyboardDone } from '@/components/keyboard-done';
import { IconClose, IconTrash } from '@/components/icons';
import { IconButton, PillButton, Row, T } from '@/components/ui';
import { addJournal, deleteJournal, getJournal, updateJournal, type JournalEntry } from '@/db/repo';
import { isKnownPrompt } from '@/i18n';
import { success } from '@/lib/haptics';
import { MAX_JOURNAL } from '@/lib/sanitize';
import { useSettings } from '@/lib/settings';
import { colors, fonts } from '@/theme/tokens';

export default function JournalEditorScreen() {
  return (
    <SwipeBack>
      <JournalEditor />
    </SwipeBack>
  );
}

function JournalEditor() {
  const { id, prompt: promptParam } = useLocalSearchParams<{ id: string; prompt?: string }>();
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const top = useTopInset();
  const { prefs } = useSettings();
  const isNew = id === 'new';
  const entryId = /^\d+$/.test(id ?? '') ? Number(id) : NaN;
  const [entry, setEntry] = useState<JournalEntry | null>(null);
  const [text, setText] = useState('');

  useEffect(() => {
    if (isNew || Number.isNaN(entryId)) return;
    getJournal(entryId).then((e) => {
      setEntry(e);
      setText(e?.body ?? '');
    });
  }, [entryId, isNew]);

  // a prompt can arrive via a link: only accept the app's own prompts, never arbitrary text
  const prompt = isNew ? (promptParam && isKnownPrompt(promptParam) ? promptParam : undefined) : entry?.prompt;
  const date = entry ? new Date(entry.created_at) : new Date();

  const save = async () => {
    if (!text.trim()) return;
    if (isNew) await addJournal({ body: text.trim(), prompt: prompt ?? null });
    else if (!Number.isNaN(entryId)) await updateJournal(entryId, text.trim());
    success(prefs.haptics);
    router.back();
  };

  const remove = () => {
    const go = async () => {
      if (!Number.isNaN(entryId)) await deleteJournal(entryId);
      router.back();
    };
    if (Platform.OS === 'web') return go();
    Alert.alert(t('journal.deleteConfirm'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: go },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.night }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Glow color={colors.pink} size={360} opacity={0.25} style={{ top: -150, right: -120 }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: top + 12,
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 20,
        }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <IconButton accessibilityLabel={t('common.close')} onPress={() => router.back()}>
            <IconClose />
          </IconButton>
          <T v="small">{date.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' })}</T>
          {isNew ? (
            <View style={{ width: 44 }} />
          ) : (
            <IconButton accessibilityLabel={t('common.delete')} onPress={remove}>
              <IconTrash />
            </IconButton>
          )}
        </Row>
        {prompt ? (
          <>
            <T v="eyebrow" style={{ marginTop: 20, letterSpacing: 1 }}>
              {t('journal.prompt')}
            </T>
            <T style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 33, marginTop: 6 }}>{prompt}</T>
          </>
        ) : null}
        <TextInput
          multiline
          autoFocus={isNew}
          value={text}
          onChangeText={setText}
          maxLength={MAX_JOURNAL}
          inputAccessoryViewID="journal-body"
          placeholder={t('checkin.placeholder')}
          placeholderTextColor="#8E88AA"
          textAlignVertical="top"
          style={styles.input}
          accessibilityLabel={prompt ?? t('journal.new')}
        />
        <PillButton
          tone="gradient"
          label={t('common.save')}
          onPress={save}
          disabled={!text.trim()}
          style={{ marginTop: 16 }}
        />
      </ScrollView>
      <KeyboardDone id="journal-body" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  input: {
    flex: 1,
    minHeight: 260,
    marginTop: 16,
    borderRadius: 20,
    padding: 16,
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
  },
});
