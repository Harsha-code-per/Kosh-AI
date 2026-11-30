"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { invalidate, revalidate } from "../../lib/cache";
import { tallySignOutEvent } from "../../lib/tallyFlow";

export function useTallyResource<T>(key: string, load: () => Promise<T>, enabled: boolean) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string; done: boolean }>();
  const request = useRef(0);
  const activeKey = useRef<string | undefined>(undefined);

  const refresh = useCallback(async (discardCache = false) => {
    if (discardCache) invalidate(key);
    if (!enabled || activeKey.current !== key) return;
    const id = ++request.current;
    setResult(current => ({ key, data: current?.key === key ? current.data : undefined, done: false }));
    try {
      await revalidate(key, async () => {
        const data = await load();
        if (request.current !== id) throw new Error("List request superseded");
        return data;
      }, (data, fromCache) => {
        if (request.current === id) setResult({ key, data, done: !fromCache });
      });
    } catch (error) {
      if (request.current === id) {
        setResult(current => ({
          key, data: current?.data, done: true,
          error: error instanceof Error ? error.message : "Could not load the list. Try again.",
        }));
      }
    }
  }, [enabled, key, load]);

  useEffect(() => {
    activeKey.current = enabled ? key : undefined;
    void refresh();
    const cancel = () => { request.current++; activeKey.current = undefined; };
    window.addEventListener(tallySignOutEvent, cancel);
    return () => {
      cancel();
      window.removeEventListener(tallySignOutEvent, cancel);
    };
  }, [enabled, key, refresh]);

  const update = useCallback((transform: (current: T | undefined) => T | undefined) => {
    if (activeKey.current !== key) return;
    setResult(current => ({
      key, data: transform(current?.key === key ? current.data : undefined), done: current?.done ?? false,
    }));
  }, [key]);

  const current = result?.key === key ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: enabled && !current?.done && current?.data === undefined,
    refresh,
    update,
  };
}
