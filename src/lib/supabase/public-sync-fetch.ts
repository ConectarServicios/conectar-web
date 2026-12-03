/** Read-only retries share the enclosing transport signal and total deadline. */
export function createPublicSyncFetch(fetchImpl: typeof fetch = fetch): typeof fetch {
  return async (input, init) => {
    const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
    const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    if (method !== "GET" && method !== "HEAD") return fetchImpl(input, init);
    for (let attempt = 0; ; attempt++) {
      signal?.throwIfAborted();
      try {
        const response = await fetchImpl(input, init);
        if (attempt || ![408, 429, 500, 502, 503, 504].includes(response.status)) return response;
        const retryAfter = Number(response.headers.get("retry-after") ?? 0);
        // Do not hammer rate-limited services or wait outside the aggregate budget.
        if (retryAfter > 1 || !Number.isFinite(retryAfter)) return response;
        await response.body?.cancel();
        await pause(Math.max(150 + Math.random() * 150, retryAfter * 1000), signal);
      } catch (error) {
        if (signal?.aborted || attempt || !(error instanceof TypeError)) throw error;
        await pause(150 + Math.random() * 150, signal);
      }
    }
  };
}
function pause(ms: number, signal?: AbortSignal | null) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { clearTimeout(timer); reject(signal?.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", abort); resolve(); }, ms);
    if (signal?.aborted) abort(); else signal?.addEventListener("abort", abort, { once: true });
  });
}
