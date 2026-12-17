import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import { AudioManager, PlaybackNotificationManager } from 'react-native-audio-api';

import { addSession } from '@/db/repo';
import i18n from '@/i18n';
import { useSettings } from '@/lib/settings';

import { AudioEngine, type BeatMode, type Mix } from './engine';
import { headphonesConnected, onRouteChange } from './output';
import { beatAt, solfeggioAt, type BackgroundId, type Program } from './programs';

export type ModeChoice = 'auto' | BeatMode;

type PlayerState = {
  program: Program | null;
  playing: boolean;
  elapsed: number;
  /** Seconds; 0 = endless. */
  total: number;
  beat: number;
  solfeggio: number[];
  background: BackgroundId;
  modeChoice: ModeChoice;
  mode: BeatMode;
  headphones: boolean;
  mix: Mix;
  /** Seconds of the session that just finished, for the "done" screen. */
  finishedSeconds: number | null;
  /** colour of the program that just ended, for the done screen */
  finishedColor: string | null;
};

type PlayerApi = PlayerState & {
  start: (p: Program, minutes?: number) => Promise<void>;
  togglePause: () => Promise<void>;
  stop: () => Promise<void>;
  setModeChoice: (m: ModeChoice) => void;
  setMix: (m: Mix) => void;
  setBackground: (b: BackgroundId) => void;
  setBeat: (hz: number) => void;
  clearFinished: () => void;
};

const PlayerContext = createContext<PlayerApi | null>(null);

/** What most screens need: changes only when a session starts, pauses or ends — not on every clock tick. */
type PlayerLite = Pick<PlayerApi, 'program' | 'playing' | 'start'>;
const PlayerLiteContext = createContext<PlayerLite | null>(null);

const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

export function PlayerProvider({ children }: { children: ReactNode }) {
  const { prefs } = useSettings();
  const [engine] = useState(() => new AudioEngine());
  const [s, setS] = useState<PlayerState>({
    program: null,
    playing: false,
    elapsed: 0,
    total: 0,
    beat: 6,
    solfeggio: [],
    background: 'none',
    modeChoice: 'auto',
    mode: 'binaural',
    headphones: false,
    mix: prefs.mix,
    finishedSeconds: null,
    finishedColor: null,
  });
  const stateRef = useRef(s);
  useEffect(() => {
    stateRef.current = s;
  }, [s]);

  // Wall-clock bookkeeping so elapsed time is right after the app was in the background.
  const clock = useRef({ startedAt: new Date(), accumulated: 0, resumedAt: 0 });

  const resolveMode = useCallback((choice: ModeChoice, headphones: boolean): BeatMode => {
    if (choice !== 'auto') return choice;
    return headphones ? 'binaural' : 'isochronic';
  }, []);

  // What Settings says: "pick automatically", or the fixed mode chosen there.
  const defaultChoice: ModeChoice = prefs.autoMode ? 'auto' : prefs.preferredMode;

  // Changing the setting also switches a session that is already playing.
  const [seenDefault, setSeenDefault] = useState(defaultChoice);
  if (seenDefault !== defaultChoice) {
    setSeenDefault(defaultChoice);
    setS((p) => ({ ...p, modeChoice: defaultChoice, mode: resolveMode(defaultChoice, p.headphones) }));
  }
  // keep the engine on the mode in state (cross-fades only when it actually changes)
  useEffect(() => {
    if (s.program) engine.setMode(s.mode);
  }, [s.mode, s.program, engine]);

  // Headphones in/out: cross-fade to the other mode without a pause.
  useEffect(() => {
    if (!isNative) return;
    headphonesConnected().then((h) => setS((p) => ({ ...p, headphones: h })));
    return onRouteChange((headphones) => {
      setS((p) => {
        const mode = resolveMode(p.modeChoice, headphones);
        if (mode !== p.mode) engine.setMode(mode);
        return { ...p, headphones, mode };
      });
    });
  }, [engine, resolveMode]);

  const finishing = useRef(false);
  const finish = useCallback(
    async (completed: boolean) => {
      const cur = stateRef.current;
      // stop can arrive twice during the fade-out (button + lock-screen control): end the session only once
      if (!cur.program || finishing.current) return;
      finishing.current = true;
      const program = cur.program;
      const seconds = elapsedNow(clock.current, cur.playing);
      if (completed) engine.gong();
      await engine.stop(completed ? 6 : 3);
      if (isNative) PlaybackNotificationManager.hide().catch(() => {});
      await addSession({
        program_id: cur.program.id,
        seconds,
        mode: cur.mode,
        startedAt: clock.current.startedAt,
      }).catch((e) => console.warn('session save failed', e));
      setS((p) => ({
        ...p,
        finishedColor: program.color,
        program: null,
        playing: false,
        elapsed: 0,
        finishedSeconds: seconds,
      }));
    },
    [engine],
  );

  // Tick: elapsed time, beat glide, solfeggio stages, timer end.
  useEffect(() => {
    if (!s.program || !s.playing) return;
    const id = setInterval(() => {
      const cur = stateRef.current;
      if (!cur.program) return;
      const elapsed = elapsedNow(clock.current, true);
      if (cur.total > 0 && elapsed >= cur.total) {
        finish(true);
        return;
      }
      const beat = beatAt(cur.program, elapsed, cur.total);
      if (Math.abs(beat - cur.beat) > 0.01) engine.setBeat(beat, 1);
      const solf = solfeggioAt(cur.program, elapsed);
      if (solf.join() !== cur.solfeggio.join()) engine.setSolfeggio(solf);
      setS((p) => ({ ...p, elapsed, beat, solfeggio: solf }));
    }, 1000);
    return () => clearInterval(id);
  }, [s.program, s.playing, engine, finish]);

  const start = useCallback(
    async (program: Program, minutes?: number) => {
      finishing.current = false;
      const headphones = isNative ? await headphonesConnected() : true;
      // every new session starts from the Settings choice; the switch in the player overrides it for that session
      const choice = defaultChoice;
      const mode = resolveMode(choice, headphones);
      const total = (minutes ?? program.minutes) * 60;
      const mix = prefs.mix;
      if (isNative) {
        AudioManager.setSystemOptions({ ios: { category: 'playback', mode: 'default', options: [] } });
        await AudioManager.setAudioSessionActivity(true).catch(() => {});
      }
      await engine.start({
        carrier: program.carrier,
        beat: program.beat,
        mode,
        solfeggio: solfeggioAt(program, 0),
        background: program.background,
        mix,
        bowl: program.bowl,
        noBeat: program.noBeat,
      });
      clock.current = { startedAt: new Date(), accumulated: 0, resumedAt: Date.now() };
      setS((p) => ({
        ...p,
        program,
        modeChoice: choice,
        playing: true,
        elapsed: 0,
        total,
        beat: program.beat,
        solfeggio: solfeggioAt(program, 0),
        background: program.background,
        mode,
        headphones,
        mix,
        finishedSeconds: null,
      }));
      if (isNative) {
        const name = i18n.t(`programs.${program.id}.name`, { defaultValue: program.id });
        PlaybackNotificationManager.show({
          title: name,
          artist: 'Aujou',
          duration: total || undefined,
          state: 'playing',
        }).catch(() => {});
      }
    },
    [engine, prefs.mix, resolveMode, defaultChoice],
  );

  const togglePause = useCallback(async () => {
    const cur = stateRef.current;
    if (!cur.program) return;
    if (cur.playing) {
      clock.current.accumulated += (Date.now() - clock.current.resumedAt) / 1000;
      await engine.pause();
    } else {
      clock.current.resumedAt = Date.now();
      await engine.resume();
    }
    setS((p) => ({ ...p, playing: !p.playing }));
    if (isNative) {
      PlaybackNotificationManager.show({
        state: cur.playing ? 'paused' : 'playing',
        elapsedTime: elapsedNow(clock.current, !cur.playing),
      }).catch(() => {});
    }
  }, [engine]);

  // Lock-screen / notification controls.
  useEffect(() => {
    if (!isNative) return;
    const subs = [
      PlaybackNotificationManager.addEventListener('playbackNotificationPlay', () => {
        if (!stateRef.current.playing) togglePause();
      }),
      PlaybackNotificationManager.addEventListener('playbackNotificationPause', () => {
        if (stateRef.current.playing) togglePause();
      }),
      PlaybackNotificationManager.addEventListener('playbackNotificationStop', () => finish(false)),
    ];
    return () => subs.forEach((x) => x.remove());
  }, [togglePause, finish]);

  const api = useMemo<PlayerApi>(
    () => ({
      ...s,
      start,
      togglePause,
      stop: () => finish(false),
      setModeChoice: (choice) => {
        const mode = resolveMode(choice, stateRef.current.headphones);
        engine.setMode(mode);
        setS((p) => ({ ...p, modeChoice: choice, mode }));
      },
      setMix: (mix) => {
        engine.setMix(mix);
        setS((p) => ({ ...p, mix }));
      },
      setBackground: (background) => {
        engine.setBackground(background);
        setS((p) => ({ ...p, background }));
      },
      setBeat: (hz) => {
        engine.setBeat(hz);
        setS((p) => (p.program ? { ...p, beat: hz, program: { ...p.program, beat: hz, beatEnd: undefined } } : p));
      },
      clearFinished: () => setS((p) => ({ ...p, finishedSeconds: null })),
    }),
    [s, start, togglePause, finish, resolveMode, engine],
  );

  const lite = useMemo<PlayerLite>(
    () => ({ program: s.program, playing: s.playing, start }),
    [s.program, s.playing, start],
  );

  return (
    <PlayerContext.Provider value={api}>
      <PlayerLiteContext.Provider value={lite}>{children}</PlayerLiteContext.Provider>
    </PlayerContext.Provider>
  );
}

function elapsedNow(c: { accumulated: number; resumedAt: number }, playing: boolean) {
  return c.accumulated + (playing ? (Date.now() - c.resumedAt) / 1000 : 0);
}

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer outside PlayerProvider');
  return ctx;
}

/** Program, playing and start only: use this unless the screen shows the running time or the mixer. */
export function usePlayerLite(): PlayerLite {
  const ctx = useContext(PlayerLiteContext);
  if (!ctx) throw new Error('usePlayerLite outside PlayerProvider');
  return ctx;
}
