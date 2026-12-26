// Waits outside the page. See sleep.ts.
onmessage = ({ data: { sleeperId, milliseconds } }: MessageEvent<{ sleeperId: number; milliseconds: number }>) => {
  setTimeout(() => postMessage(sleeperId), milliseconds);
};
