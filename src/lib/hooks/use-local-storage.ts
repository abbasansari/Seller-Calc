"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

/**
 * SSR-safe localStorage persistence hook.
 *
 * - Uses `useSyncExternalStore`, so the server render and the first client
 *   (hydration) render both see `defaultValue` — no hydration mismatch and no
 *   layout shift. Stored values are picked up immediately after hydration.
 * - Reads/writes are wrapped in try/catch (private browsing, quota errors).
 * - An optional `merge` function validates/merges parsed JSON against the
 *   default state shape so stale or corrupt data never crashes the tool.
 * - `reset()` removes the key and restores defaults.
 * - Cross-tab updates are picked up via the `storage` event.
 *
 * NOTE: pass a stable `defaultValue` (module constant or memoized) and a
 * stable `merge` function so subscriptions don't churn.
 */

export type MergeFn<T> = (stored: unknown, defaults: T) => T;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/* ------------------------------------------------------------------ */
/* Tiny per-key listener registry (same-tab writes don't fire `storage`) */
/* ------------------------------------------------------------------ */

type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

function subscribeKey(key: string, listener: Listener): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === key) listener();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    set!.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notify(key: string) {
  listeners.get(key)?.forEach((l) => l());
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

export interface LocalStorageHandle<T> {
  value: T;
  setValue: (next: T | ((prev: T) => T)) => void;
  reset: () => void;
}

export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
  merge?: MergeFn<T>,
): LocalStorageHandle<T> {
  // Cache of { raw, parsed } so getSnapshot returns a stable reference
  // (required by useSyncExternalStore) until the stored string changes.
  const cacheRef = useRef<{ key: string; raw: string | null; value: T } | null>(null);

  const parse = useCallback(
    (raw: string): T => {
      try {
        const parsed: unknown = JSON.parse(raw);
        return merge ? merge(parsed, defaultValue) : (parsed as T);
      } catch {
        return defaultValue;
      }
    },
    [defaultValue, merge],
  );

  const getSnapshot = useCallback((): T => {
    if (typeof window === "undefined") return defaultValue;

    const raw = readRaw(key);
    const cached = cacheRef.current;
    if (cached && cached.key === key && cached.raw === raw) {
      return cached.value;
    }

    const value = raw == null ? defaultValue : parse(raw);
    cacheRef.current = { key, raw, value };
    return value;
  }, [key, defaultValue, parse]);

  const getServerSnapshot = useCallback((): T => defaultValue, [defaultValue]);

  const subscribe = useCallback(
    (onStoreChange: () => void) => subscribeKey(key, onStoreChange),
    [key],
  );

  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = getSnapshot();
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(prev) : next;

      let raw: string | null = null;
      try {
        raw = JSON.stringify(resolved);
        if (raw != null) window.localStorage.setItem(key, raw);
      } catch {
        // Quota / serialization errors — keep the in-memory value anyway.
        raw = null;
      }
      cacheRef.current = { key, raw, value: resolved };
      notify(key);
    },
    [key, getSnapshot],
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
    cacheRef.current = { key, raw: null, value: defaultValue };
    notify(key);
  }, [key, defaultValue]);

  return { value, setValue, reset };
}
