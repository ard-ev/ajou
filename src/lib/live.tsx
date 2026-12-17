import { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** False while the screen around it is not the visible tab: endless decorative animations hold still then. */
export const LiveContext = createContext(true);

let active = AppState.currentState !== 'background';
const listeners = new Set<(a: boolean) => void>();
AppState.addEventListener('change', (st) => {
  const next = st === 'active';
  if (next === active) return;
  active = next;
  listeners.forEach((l) => l(next));
});

/** True when looping animations should run: app in the foreground and their screen on top. */
export function useLive(): boolean {
  const visible = useContext(LiveContext);
  const [appActive, setAppActive] = useState(active);
  useEffect(() => {
    listeners.add(setAppActive);
    return () => {
      listeners.delete(setAppActive);
    };
  }, []);
  return visible && appActive;
}
