import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFeel, useTyped } from "@/lib/feel";
import { setTheme, useTheme } from "@/lib/theme";

export type Tab = "3d" | "ct" | "xray" | "mri";
const TABS: { id: Tab; label: string }[] = [
  { id: "3d", label: "3D model" }, { id: "ct", label: "CT" }, { id: "xray", label: "X-ray" }, { id: "mri", label: "MRI" },
];

export function Nav({ tab, onTab, onLibrary, action }: { tab: Tab; onTab: (tab: Tab) => void; onLibrary: () => void; action?: ReactNode }) {
  return <header className="nav">
    <button className="logo" onClick={onLibrary} aria-label="BAMS, all systems">BAMS</button>
    <nav className="nav-links" aria-label="Viewer">
      {TABS.map((item) => <button key={item.id} className="link" aria-current={tab === item.id ? "page" : undefined} onClick={() => onTab(item.id)}>{item.label}</button>)}
    </nav>
    <div className="nav-side"><FeelMenu />{action}</div>
  </header>;
}

export function FeelMenu() {
  const [open, setOpen] = useState(false);
  const [feel, setFeel] = useFeel();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !ref.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", away);
    return () => { window.removeEventListener("pointerdown", away); window.removeEventListener("keydown", away); };
  }, [open]);
  return <><ThemeButton /><div className="feel" ref={ref}>
    <button className="quiet" aria-expanded={open} onClick={() => setOpen((value) => !value)}>Settings</button>
    {open && <div className="feel-card">
      <Switch label="Sound" on={feel.sound} onChange={(sound) => setFeel({ sound })} />
      <Switch label="Vibration" on={feel.vibration} onChange={(vibration) => setFeel({ vibration })} />
      <p>Vibration works on Android phones</p>
    </div>}
  </div></>;
}

/** One press between light and dark. The word says what the press gives. */
function ThemeButton() {
  const dark = useTheme() === "dark";
  return <button className="quiet theme" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Use the light theme" : "Use the dark theme"}>{dark ? "Light" : "Dark"}</button>;
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (on: boolean) => void }) {
  return <button className="switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}><span>{label}</span><i /></button>;
}

/** One line of a list: big title, thin line, and the explanation unfolding underneath. */
export function Row({ title, note, open, onClick, children, testId }: { title: string; note?: ReactNode; open: boolean; onClick: () => void; children?: ReactNode; testId?: string }) {
  return <div className={open ? "row on" : "row"}>
    <button className="row-head" aria-expanded={children ? open : undefined} onClick={onClick} data-testid={testId}>
      <span className="row-title">{title}</span>{note && <span className="row-note">{note}</span>}
    </button>
    {children && <div className="row-body" inert={!open}><div><div className="row-in">{children}</div></div></div>}
  </div>;
}

/** The full sentence is always in the page for screen readers and keeps its final size. */
export function TypedTitle({ text }: { text: string }) {
  const count = useTyped(text);
  return <h1 className="title ask" aria-label={text}><span aria-hidden="true">{text.slice(0, count)}{count < text.length && <i className="caret" />}<span className="unseen">{text.slice(count)}</span></span></h1>;
}
