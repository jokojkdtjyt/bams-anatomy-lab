import { useCallback, useEffect, useRef, useState } from "react";

export function useStackPreloader(urls: string[], keyIndex: number, enabled: boolean) {
  const cache = useRef<Map<number, HTMLImageElement>>(new Map());
  const [loaded, setLoaded] = useState(0);
  const [failed, setFailed] = useState<number[]>([]);
  const load = useCallback((index: number) => {
    if (index < 0 || index >= urls.length || cache.current.has(index)) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { cache.current.set(index, img); setLoaded(v => v + 1); };
    img.onerror = () => setFailed(v => v.includes(index) ? v : [...v, index]);
    img.src = urls[index];
    cache.current.set(index, img);
  }, [urls]);
  useEffect(() => {
    cache.current.clear(); setLoaded(0); setFailed([]);
    if (!urls.length) return;
    load(keyIndex);
  }, [urls, keyIndex, load]);
  useEffect(() => {
    if (!enabled) return;
    const order = Array.from({length: urls.length}, (_, i) => i).sort((a,b) =>
      Math.abs(a-keyIndex)-Math.abs(b-keyIndex));
    order.forEach((index, rank) => window.setTimeout(() => load(index), rank < 5 ? 0 : rank * 35));
  }, [enabled, urls, keyIndex, load]);
  return { cache, loaded, failed, load, progress: urls.length ? loaded / urls.length : 0 };
}
