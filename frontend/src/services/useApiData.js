import { useEffect, useReducer, useState } from 'react';

export const dataUpdatedEvent = 'stockwise:data-updated';

export default function useApiData(load, enabled = true) {
  const [version, refresh] = useReducer(count => count + 1, 0);
  const [state, setState] = useState({ data: null, error: null, loading: enabled });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    setState(previous => ({ ...previous, error: null, loading: true }));
    load(signal).then(data => {
      if (!signal.aborted) setState({ data, error: null, loading: false });
    }).catch(error => {
      if (!signal.aborted) setState(previous => ({ ...previous, error, loading: false }));
    });
    return () => controller.abort();
  }, [enabled, load, version]);

  return { ...state, refresh };
}
