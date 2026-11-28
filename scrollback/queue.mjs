export function abortableDelay(ms, signal) {
  return new Promise((resolve, reject) => {
    let timer;
    const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); };
    const abort = () => { cleanup(); reject(new DOMException('Aborted', 'AbortError')); };
    if (signal?.aborted) return abort();
    signal?.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => { cleanup(); resolve(); }, Math.max(0, ms));
  });
}

/** Bounded workers share one request-start gate and one provider cooldown. */
export async function runQueue(items, {
  concurrency = 4, signal, work, onResult = () => {}, onError = () => {}, onProgress = () => {},
  startIntervalMs = 0, maxAttempts = 1, now = Date.now, sleep = abortableDelay, onCooldown = () => {}, notBefore = 0
}) {
  const limit = Math.max(1, Math.min(6, Math.floor(Number(concurrency)) || 4));
  const attempts = Math.max(1, Math.min(6, Math.floor(Number(maxAttempts)) || 1));
  let cursor = 0, active = 0, completed = 0, paused = false;
  let intervalMs = Math.max(0, Number(startIntervalMs) || 0), nextStartAt = 0, blockedUntil = Math.max(0, Number(notBefore) || 0);
  const gateAbort = new AbortController();
  const cancelGate = () => gateAbort.abort();
  signal?.addEventListener('abort', cancelGate, { once: true });
  if (signal?.aborted) cancelGate();
  const progress = () => {
    if (!signal?.aborted) onProgress({ completed, active, started: cursor, total: items.length });
  };
  async function acquire() {
    while (!paused && !signal?.aborted) {
      const delayMs = Math.max(nextStartAt, blockedUntil) - now();
      if (delayMs <= 0) { nextStartAt = now() + intervalMs; return true; }
      try { await sleep(delayMs, gateAbort.signal); }
      catch (error) { if (gateAbort.signal.aborted) return false; throw error; }
    }
    return false;
  }
  async function worker() {
    while (!signal?.aborted && !paused && cursor < items.length) {
      const item = items[cursor++];
      for (let attempt = 1; attempt <= attempts; attempt++) {
        if (!await acquire()) return;
        let finished = false;
        active++; progress();
        try {
          const value = await work(item, signal, attempt);
          if (!signal?.aborted) { onResult(value, item); finished = true; }
        } catch (error) {
          if (!signal?.aborted) {
            const action = onError(error, item, { attempt, maxAttempts: attempts, canRetry: attempt < attempts });
            if (action === 'pause') { paused = true; gateAbort.abort(); finished = true; }
            else {
              if (action && typeof action === 'object') {
                intervalMs = Math.max(intervalMs, Math.min(6000, Number(action.intervalMs) || 0));
                const delayMs = Math.max(0, Math.min(300000, Number(action.cooldownMs) || 0));
                if (delayMs) {
                  blockedUntil = Math.max(blockedUntil, now() + delayMs);
                  onCooldown({ until: blockedUntil, delayMs: blockedUntil - now(), intervalMs, kind: action.kind || '', attempt });
                }
              }
              finished = !action?.retry || attempt >= attempts;
            }
          }
        } finally {
          active--;
          if (!signal?.aborted) { if (finished) completed++; progress(); }
        }
        if (finished || paused || signal?.aborted) break;
      }
    }
  }
  try {
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    return { completed, started: cursor, total: items.length, paused };
  } finally { signal?.removeEventListener('abort', cancelGate); }
}
