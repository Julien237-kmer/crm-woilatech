// src/hooks/useFetch.js
import { useState, useEffect, useCallback, useRef } from 'react';

// Hook générique : gère loading, error, data, et refetch proprement
export function useFetch(fetchFn, deps = []) {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const abortRef = useRef(null);

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchFn();
      setData(res.data?.data ?? res.data);
    } catch (err) {
      if (err.name !== 'CanceledError') setError(err);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { execute(); }, [execute]);

  return { data, loading, error, refetch: execute };
}

// Hook avec paramètres — pour les listes avec filtres
export function usePaginatedFetch(fetchFn, params) {
  const [state, setState] = useState({
    data: [], total: 0, loading: true, error: null,
  });

  const paramsKey = JSON.stringify(params);

  const execute = useCallback(async () => {
    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const res = await fetchFn(params);
      setState({
        data:    res.data?.data    ?? [],
        total:   res.data?.total   ?? 0,
        loading: false,
        error:   null,
      });
    } catch (err) {
      setState(s => ({ ...s, loading: false, error: err }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  useEffect(() => { execute(); }, [execute]);

  return { ...state, refetch: execute };
}
