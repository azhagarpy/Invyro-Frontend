import { useEffect, useRef, useState } from 'react';

export function useListResource(fetcher, deps) {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: 10, total: 0 });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const lastRunId = useRef(0);

  const refetch = () => {
    // Bump a run id so callers can force a refresh without changing dependencies.
    lastRunId.current += 1;
    setIsLoading(true);
    setError(null);
  };

  useEffect(() => {
    const controller = new AbortController();
    let ignore = false;
    const runIdAtStart = lastRunId.current;

    async function run() {
      setIsLoading(true);
      setError(null);
      try {
        const res = await fetcher({ signal: controller.signal });
        if (ignore) return;
        // Only apply if this is the latest run (avoids race conditions on fast typing).
        if (runIdAtStart !== lastRunId.current) return;
        setData(res?.data || []);
        setMeta(res?.meta || { page: 1, pageSize: (res?.data || []).length, total: (res?.data || []).length });
      } catch (e) {
        if (ignore) return;
        if (e?.name === 'AbortError') return;
        setError(e);
        setData([]);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    run();
    return () => {
      ignore = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, meta, error, isLoading, refetch };
}

