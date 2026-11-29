"use client";

import { useEffect, useState } from "react";

export function useApi<T>(url: string | null) {
  const [attempt, setAttempt] = useState(0);
  const key = `${url}:${attempt}`;
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();

  useEffect(() => {
    if (!url) return;
    const requestUrl = url;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(requestUrl, { signal: controller.signal, cache: "no-store" });
        const body: unknown = await response.json();
        if (!response.ok) {
          const message = body && typeof body === "object" && "error" in body &&
            typeof body.error === "string" ? body.error : `Request failed (${response.status}).`;
          throw new Error(message);
        }
        if (!controller.signal.aborted) setResult({ key, data: body as T });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ key, error: error instanceof Error ? error.message : "Data could not be loaded." });
        }
      }
    }
    void load();
    return () => controller.abort();
  }, [url, key]);

  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    loading: !!url && result?.key !== key,
    retry: () => setAttempt((current) => current + 1),
  };
}
