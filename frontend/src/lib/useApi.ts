"use client";

import { useCallback, useEffect, useState } from "react";
import { api, RequestError } from "./api";

type State<T> = { path: string | null; data: T | null; error: string | null };

/**
 * Loads a GET endpoint and keeps the last good data on screen while a new path loads.
 * Superseded requests are aborted, so a slow search can never overwrite a newer one.
 * Pass null to wait (for example, until an id is known).
 */
export function useApi<T>(path: string | null, fallbackError: string) {
  const [state, setState] = useState<State<T>>({ path: null, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ path, data, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const error = err instanceof RequestError ? err.message : fallbackError;
        setState((previous) => ({ path, data: previous.path === path ? previous.data : null, error }));
      });
    return () => controller.abort();
  }, [path, version, fallbackError]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  return {
    data: state.data,
    error: state.error,
    loading: path !== null && state.data === null && state.error === null,
    refreshing: path !== null && state.path !== path,
    reload,
  };
}

/** Runs one write at a time and exposes its pending and error state. Resolves to true on success. */
export function useAction(fallbackError: string) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (work: () => Promise<unknown>) => {
      setPending(true);
      setError(null);
      try {
        await work();
        return true;
      } catch (err) {
        setError(err instanceof RequestError ? err.message : fallbackError);
        return false;
      } finally {
        setPending(false);
      }
    },
    [fallbackError],
  );

  return { run, pending, error };
}
