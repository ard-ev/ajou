import { useEffect, useRef, useState } from 'react';

import { subscribe } from './repo';

/** Runs an async query and re-runs it whenever `deps` or local data change. */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[], initial: T): T {
  const [data, setData] = useState<T>(initial);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const key = JSON.stringify(deps);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fnRef
        .current()
        .then((d) => alive && setData(d))
        .catch((e) => console.warn('query failed', e));
    load();
    const unsub = subscribe(load);
    return () => {
      alive = false;
      unsub();
    };
  }, [key]);
  return data;
}
