import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: string };

export const IconHome = ({ size = 22, color = '#A9A3C4' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 11l8-7 8 7v9H4z" fill={color} />
  </Svg>
);
export const IconWave = ({ size = 22, color = '#A9A3C4' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M3 12h3l2-6 4 12 3-9 2 3h4"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
export const IconJournal = ({ size = 22, color = '#A9A3C4' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="5" y="3" width="14" height="18" rx="3" fill="none" stroke={color} strokeWidth={1.8} />
    <Path d="M9 8h6M9 12h6M9 16h3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);
export const IconChart = ({ size = 22, color = '#A9A3C4' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 19V9M10 19V5M16 19v-7M22 19H2" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);
export const IconUser = ({ size = 22, color = '#A9A3C4' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="8" r="4" fill="none" stroke={color} strokeWidth={1.8} />
    <Path d="M4 21c1-4 4-6 8-6s7 2 8 6" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);
export const IconPlay = ({ size = 14, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M7 4l13 8-13 8z" fill={color} />
  </Svg>
);
export const IconPause = ({ size = 26, color = '#0B0A14' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="6" y="5" width="4" height="14" rx="1.5" fill={color} />
    <Rect x="14" y="5" width="4" height="14" rx="1.5" fill={color} />
  </Svg>
);
export const IconStop = ({ size = 20, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Rect x="6" y="6" width="12" height="12" rx="2.5" fill={color} />
  </Svg>
);
export const IconBackspace = ({ size = 28, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7 6-7z"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
    <Path d="M11.5 9.5l5 5M16.5 9.5l-5 5" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);
export const IconBack = ({ size = 18, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M15 5l-7 7 7 7" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
export const IconClose = ({ size = 16, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M6 6l12 12M18 6L6 18" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </Svg>
);
export const IconPen = ({ size = 20, color = '#0B0A14' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 20l4-1 11-11-3-3L5 16z" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
  </Svg>
);
export const IconPlus = ({ size = 24, color = '#0B0A14' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 5v14M5 12h14" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
  </Svg>
);
export const IconSpark = ({ size = 20, color = '#0B0A14' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 3l2.2 6.3L20.5 12l-6.3 2.2L12 20.5l-2.2-6.3L3.5 12l6.3-2.7z" fill={color} />
  </Svg>
);
export const IconFlame = ({ size = 16, color = '#FF7A3D' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z" fill={color} />
  </Svg>
);
export const IconBreath = ({ size = 20, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="12" cy="12" r="3" fill="none" stroke={color} strokeWidth={1.8} />
    <Circle cx="12" cy="12" r="8" fill="none" stroke={color} strokeWidth={1.8} strokeDasharray="3 3" />
  </Svg>
);
/** Phone with vibration marks: haptic feedback. Crossed out when off. */
export const IconHaptic = ({ size = 20, color = '#F4F2FF', off = false }: P & { off?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M9 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
    />
    {off ? (
      <Path d="M4 4l16 16" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    ) : (
      <Path d="M4.5 9v6M2 10.5v3M19.5 9v6M22 10.5v3" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    )}
  </Svg>
);
export const IconHeart = ({ size = 18, color = '#F4F2FF', filled = false }: P & { filled?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={1.8}
    />
  </Svg>
);
export const IconHeadphones = ({ size = 16, color = '#C9C3E6' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 15v-3a8 8 0 0 1 16 0v3" fill="none" stroke={color} strokeWidth={1.8} />
    <Rect x="3" y="14" width="5" height="7" rx="2" fill={color} />
    <Rect x="16" y="14" width="5" height="7" rx="2" fill={color} />
  </Svg>
);
export const IconSpeaker = ({ size = 16, color = '#C9C3E6' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path d="M4 9h4l5-4v14l-5-4H4z" fill={color} />
    <Path
      d="M16 8c1.5 1.2 1.5 6.8 0 8M19 6c3 2.5 3 9.5 0 12"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
    />
  </Svg>
);
export const IconSearch = ({ size = 18, color = '#A9A3C4' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Circle cx="11" cy="11" r="6" fill="none" stroke={color} strokeWidth={1.8} />
    <Path d="M16 16l4 4" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
  </Svg>
);
export const IconTrash = ({ size = 18, color = '#F4F2FF' }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24">
    <Path
      d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** The Aujou mark: orb + wave turning into a pen stroke. */
export const Logo = ({ size = 28 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 28 28">
    <Path
      d="M2 14h4l3-8 4 16 4-12 3 4h6"
      fill="none"
      stroke="#A78BFA"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);
