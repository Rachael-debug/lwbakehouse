/** Loads pictures two at a time, in order, and tries again when the connection drops. */
export function loadStrips(urls: string[], order: number[]) {
  const done: HTMLImageElement[] = [],
    queue = [...order],
    tries = new Map<number, number>();
  const next = () => {
    const i = queue.shift();
    if (i === undefined) return;
    const img = new Image();
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(slow);
      if (ok) done[i] = img;
      else {
        const n = (tries.get(i) ?? 0) + 1;
        tries.set(i, n);
        // 1s, 2s, 4s, then every 8s
        setTimeout(
          () => {
            queue.unshift(i);
            next();
          },
          Math.min(8000, 500 * 2 ** n),
        );
        return;
      }
      next();
    };
    // a stalled download can hang without ever reporting an error
    const slow = setTimeout(() => finish(false), 25000);
    img.onload = () => finish(img.naturalWidth > 0);
    img.onerror = () => finish(false);
    img.src = urls[i];
  };
  next();
  next();
  return {
    /** The strip asked for, or the closest one that has arrived. */
    near(i: number): [HTMLImageElement, number] | null {
      for (let d = 0; d < urls.length; d++)
        for (const j of [i - d, i + d]) if (done[j]) return [done[j], j];
      return null;
    },
  };
}
export type Strips = ReturnType<typeof loadStrips>;
