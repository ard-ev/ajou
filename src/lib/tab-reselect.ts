/**
 * Tapping the tab you are already on: the tab bar announces it here, and the visible page scrolls to the top
 * and reloads (same as pulling down).
 */
type Listener = () => void;
const listeners = new Set<Listener>();

export function emitTabReselect() {
  listeners.forEach((l) => l());
}

export function onTabReselect(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
