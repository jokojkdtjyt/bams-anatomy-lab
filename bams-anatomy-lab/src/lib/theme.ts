import { useSyncExternalStore } from "react";

/** Light or dark. The student's choice here wins, then the choice made in BAMS (same site), then the device. */
export type Theme = "light" | "dark";
const KEY = "bams-lab-theme", device = window.matchMedia("(prefers-color-scheme: dark)");

const read = (key: string) => { try { return window.localStorage.getItem(key); } catch { return null; } };
function chosen(): Theme {
  const own = read(KEY);
  if (own === "light" || own === "dark") return own;
  try {
    const theme = JSON.parse(read("pc_state") || "{}")?.set?.theme;
    if (theme === "light" || theme === "dark") return theme;
  } catch { /* Not chosen in BAMS. */ }
  return device.matches ? "dark" : "light";
}

let theme = chosen();
const listeners = new Set<() => void>();
function apply() {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#101513" : "#f6faf8");
  listeners.forEach((listener) => listener());
}
apply();
device.addEventListener("change", () => { theme = chosen(); apply(); });

export function setTheme(next: Theme) {
  try { window.localStorage.setItem(KEY, next); } catch { /* Optional. */ }
  theme = next;
  const root = document.documentElement;
  root.classList.add("turning");
  apply();
  window.setTimeout(() => root.classList.remove("turning"), 500);
}

export const useTheme = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => theme);
