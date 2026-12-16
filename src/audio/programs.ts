import { dayOfYear } from '@/lib/date';
/**
 * Sound programs are pure numbers: no audio files are shipped.
 * New programs can be added here and shipped with an update.
 */

export type BandId = 'delta' | 'theta' | 'alpha' | 'beta' | 'gamma';

export type BackgroundId = 'none' | 'white' | 'pink' | 'brown' | 'rain' | 'ocean' | 'forest' | 'cafe' | 'night' | 'bowls' | 'pad' | 'bells';

export type Band = {
  id: BandId;
  min: number;
  max: number;
  default: number;
  color: string;
};

export const BANDS: Band[] = [
  { id: 'delta', min: 0.5, max: 4, default: 2, color: '#5EEAD4' },
  { id: 'theta', min: 4, max: 8, default: 6, color: '#A78BFA' },
  { id: 'alpha', min: 8, max: 13, default: 10, color: '#F472B6' },
  { id: 'beta', min: 13, max: 30, default: 18, color: '#FF7A3D' },
  { id: 'gamma', min: 30, max: 100, default: 40, color: '#F0ABFC' },
];

export const SOLFEGGIO = [174, 285, 396, 417, 432, 528, 639, 741, 852, 963] as const;

export const BACKGROUNDS: BackgroundId[] = [
  'none',
  'rain',
  'ocean',
  'forest',
  'night',
  'cafe',
  'bowls',
  'pad',
  'bells',
  'white',
  'pink',
  'brown',
];

export const TIMER_OPTIONS = [5, 10, 15, 20, 30, 60, 0] as const; // 0 = endless

export type Stage = {
  /** Minute at which this stage starts. */
  at: number;
  solfeggio: number[];
};

export type Program = {
  id: string;
  /** Beat frequency at the start, in Hz. */
  beat: number;
  /** Optional beat frequency at the end; the beat glides linearly. */
  beatEnd?: number;
  /** brainwave layer switched off (custom mix with only Solfeggio and/or background) */
  noBeat?: boolean;
  /** Carrier tone in Hz (binaural: centre of left/right). */
  carrier: number;
  solfeggio: number[];
  stages?: Stage[];
  background: BackgroundId;
  /** Minutes; 0 means endless. */
  minutes: number;
  color: string;
  category: 'sleep' | 'meditate' | 'manifest' | 'focus' | 'chakra';
  /** Singing-bowl note in Hz when the background is 'bowls'. */
  bowl?: number;
};

/** Root to crown. Note = singing-bowl / carrier pitch (C3 to B3), beat rises from deep to light theta. */
export const CHAKRAS = [
  { id: 'root', solfeggio: 396, note: 130.81, beat: 3.5, color: '#EF4444' },
  { id: 'sacral', solfeggio: 417, note: 146.83, beat: 4.5, color: '#F97316' },
  { id: 'solar', solfeggio: 528, note: 164.81, beat: 5.5, color: '#FACC15' },
  { id: 'heart', solfeggio: 639, note: 174.61, beat: 7.83, color: '#22C55E' },
  { id: 'throat', solfeggio: 741, note: 196.0, beat: 10, color: '#38BDF8' },
  { id: 'brow', solfeggio: 852, note: 220.0, beat: 6.3, color: '#6366F1' },
  { id: 'crown', solfeggio: 963, note: 246.94, beat: 7, color: '#C084FC' },
] as const;

export const PROGRAMS: Program[] = [
  // 3rd Eye Opening: its own meditation, not part of the chakra row (852 Hz + 936 Hz over theta, bowl on A)
  {
    id: 'third-eye',
    beat: 7,
    beatEnd: 6.3,
    carrier: 220,
    solfeggio: [852, 936],
    background: 'bowls',
    bowl: 220,
    minutes: 20,
    color: '#6366F1',
    category: 'meditate',
  },
  { id: 'theta-drift', beat: 6, carrier: 200, solfeggio: [], background: 'rain', minutes: 10, color: '#A78BFA', category: 'meditate' },
  { id: 'deep-sleep', beat: 2, carrier: 150, solfeggio: [174], background: 'brown', minutes: 60, color: '#5EEAD4', category: 'sleep' },
  {
    id: 'sleep-meditation',
    beat: 6,
    beatEnd: 2,
    carrier: 180,
    solfeggio: [432],
    background: 'rain',
    minutes: 30,
    color: '#5EEAD4',
    category: 'sleep',
  },
  { id: 'love', beat: 10, carrier: 220, solfeggio: [528, 639], background: 'pad', minutes: 15, color: '#F472B6', category: 'manifest' },
  { id: 'abundance', beat: 8, carrier: 220, solfeggio: [888], background: 'bells', minutes: 15, color: '#FF7A3D', category: 'manifest' },
  {
    id: 'happiness',
    beat: 10,
    carrier: 220,
    solfeggio: [417, 528],
    background: 'forest',
    minutes: 10,
    color: '#F0ABFC',
    category: 'manifest',
  },
  {
    id: 'anxiety-release',
    beat: 10,
    beatEnd: 6,
    carrier: 200,
    solfeggio: [396],
    background: 'ocean',
    minutes: 15,
    color: '#5EEAD4',
    category: 'meditate',
  },
  { id: 'self-love', beat: 12, carrier: 220, solfeggio: [639], background: 'pad', minutes: 10, color: '#F472B6', category: 'manifest' },
  {
    id: 'lucid-dreaming',
    beat: 7,
    beatEnd: 4,
    carrier: 180,
    solfeggio: [852],
    background: 'night',
    minutes: 30,
    color: '#A78BFA',
    category: 'sleep',
  },
  { id: 'focus-flow', beat: 18, carrier: 240, solfeggio: [741], background: 'cafe', minutes: 25, color: '#FF7A3D', category: 'focus' },
  { id: 'gamma-clarity', beat: 40, carrier: 260, solfeggio: [], background: 'white', minutes: 15, color: '#F0ABFC', category: 'focus' },
  // The seven chakras, each with its traditional colour, Solfeggio tone and singing-bowl note (C D E F G A B).
  ...CHAKRAS.map(
    (c): Program => ({
      id: `chakra-${c.id}`,
      beat: c.beat,
      carrier: c.note,
      solfeggio: [c.solfeggio],
      background: 'bowls',
      bowl: c.note,
      minutes: 10,
      color: c.color,
      category: 'chakra',
    }),
  ),
  {
    id: 'chakra-reset',
    beat: 5,
    carrier: 200,
    solfeggio: [396],
    stages: CHAKRAS.map((c, i) => ({ at: i * 3, solfeggio: [c.solfeggio] })),
    background: 'bowls',
    bowl: 130.81,
    minutes: 21,
    color: '#8B5CF6',
    category: 'chakra',
  },
];

/** The "frequency of the day" on Home and in the widgets. */
export function todaysProgram(day = dayOfYear()): Program {
  const pool = PROGRAMS.filter((p) => p.category !== 'sleep' && p.minutes <= 20);
  return pool[day % pool.length];
}

export function getProgram(id: string): Program | undefined {
  return PROGRAMS.find((p) => p.id === id);
}

export function bandFor(hz: number): BandId {
  if (hz < 4) return 'delta';
  if (hz < 8) return 'theta';
  if (hz < 13) return 'alpha';
  if (hz < 30) return 'beta';
  return 'gamma';
}

/** Builds an ad-hoc program from a single band, used by the mixer. */
export function customProgram(opts: {
  beat: number;
  solfeggio: number[];
  background: BackgroundId;
  minutes: number;
  carrier?: number;
  noBeat?: boolean;
}): Program {
  const band = BANDS.find((b) => b.id === bandFor(opts.beat))!;
  return {
    id: 'custom',
    beat: opts.beat,
    noBeat: opts.noBeat || undefined,
    carrier: opts.carrier ?? 200,
    solfeggio: opts.solfeggio,
    background: opts.background,
    minutes: opts.minutes,
    color: band.color,
    category: 'meditate',
  };
}

/** Beat frequency at a point in a session (linear glide when beatEnd is set). */
export function beatAt(p: Program, elapsedSec: number, totalSec: number): number {
  if (p.beatEnd == null || totalSec <= 0) return p.beat;
  const t = Math.min(1, Math.max(0, elapsedSec / totalSec));
  return p.beat + (p.beatEnd - p.beat) * t;
}

/** Solfeggio layer at a point in a session (stages switch at their minute). */
export function solfeggioAt(p: Program, elapsedSec: number): number[] {
  if (!p.stages?.length) return p.solfeggio;
  const min = elapsedSec / 60;
  let current = p.stages[0].solfeggio;
  for (const s of p.stages) if (min >= s.at) current = s.solfeggio;
  return current;
}
