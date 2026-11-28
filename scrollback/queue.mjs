/** A bounded work queue. Pausing dispatch preserves already-running successes. */
export async function runQueue(items, {
  concurrency = 4, signal, work, onResult = () => {}, onError = () => {}, onProgress = () => {}
}) {
  const limit = Math.max(1, Math.min(6, Math.floor(Number(concurrency)) || 4));
  let cursor = 0, active = 0, completed = 0, paused = false;
  const progress = () => {
    if (!signal?.aborted) onProgress({ completed, active, started: cursor, total: items.length });
  };
  async function worker() {
    while (!signal?.aborted && !paused && cursor < items.length) {
      const item = items[cursor++];
      active++; progress();
      try {
        const value = await work(item, signal);
        if (!signal?.aborted) onResult(value, item);
      } catch (error) {
        if (!signal?.aborted && onError(error, item) === 'pause') paused = true;
      } finally {
        active--;
        if (!signal?.aborted) { completed++; progress(); }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return { completed, started: cursor, total: items.length, paused };
}
