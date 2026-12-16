"use client";

import { useEffect, useState } from "react";
import { call } from "./tallyApi";

export function useSharedResource<T>(path: string, token: string) {
  const [data, setData] = useState<T>();
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    call<T>(path, { token, signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) { setData(result); setState("ready"); }
    }).catch(() => {
      if (!controller.signal.aborted) { setData(undefined); setState("failed"); }
    });
    return () => controller.abort();
  }, [path, token, attempt]);
  function refresh() {
    setState("loading");
    setAttempt(value => value + 1);
  }
  return { data, state, refresh };
}
