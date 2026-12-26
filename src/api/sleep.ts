// Browsers let the timers of a hidden tab fire only once per minute, and then every offer would run out unseen.
// The timers of a worker keep their speed. The page's own timer runs as well, in case the worker could not load
// or does not exist, as in the tests.
const timerWorker = typeof Worker === 'undefined' ? null : new Worker(new URL('./timer-worker.ts', import.meta.url), { type: 'module' });
const sleepers = new Map<number, () => void>();
let lastSleeperId = 0;
timerWorker?.addEventListener('message', ({ data: sleeperId }: MessageEvent<number>) => sleepers.get(sleeperId)?.());

export function sleep(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();
    const sleeperId = ++lastSleeperId;
    const forget = () => {
      clearTimeout(ownTimer);
      sleepers.delete(sleeperId);
      signal.removeEventListener('abort', stop);
    };
    const stop = () => {
      forget();
      reject(signal.reason);
    };
    const wakeUp = () => {
      forget();
      resolve();
    };
    sleepers.set(sleeperId, wakeUp);
    signal.addEventListener('abort', stop, { once: true });
    timerWorker?.postMessage({ sleeperId, milliseconds });
    const ownTimer = setTimeout(wakeUp, milliseconds);
  });
}
