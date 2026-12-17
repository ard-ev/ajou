import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { usePlayerLite } from '@/audio/player';
import { getProgram } from '@/audio/programs';
import { colors } from '@/theme/tokens';

/** Deep link from a widget: aujou://play/<program id> starts that program and shows the session. */
export default function Play() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const player = usePlayerLite();
  const program = typeof id === 'string' ? getProgram(id) : undefined;
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!program) return;
    let alive = true;
    (async () => {
      if (player.program?.id !== program.id) await player.start(program);
      if (alive) setStarted(true);
    })();
    return () => {
      alive = false;
    };
    // start once per link
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [program?.id]);

  if (!program) return <Redirect href="/" />;
  if (started) return <Redirect href="/session" />;
  return <View style={{ flex: 1, backgroundColor: colors.night }} />;
}
