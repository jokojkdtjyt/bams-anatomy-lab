/** Downloads a file while reporting how much of it has arrived, from 0 to 100. */
export async function download(url: string, signal: AbortSignal, onProgress: (percent: number) => void) {
  const response = await fetch(url, { signal });
  if (!response.ok || !response.body) throw new Error("Download failed (" + response.status + ")");
  const total = Number(response.headers.get("content-length"));
  const reader = response.body.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let loaded = 0, shown = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    const percent = total ? Math.min(99, Math.floor((loaded / total) * 100)) : 0;
    if (percent !== shown) { shown = percent; onProgress(percent); }
  }
  return new File(parts, url.split("/").pop() || "scan.nii.gz");
}
