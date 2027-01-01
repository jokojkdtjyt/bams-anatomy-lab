import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { Lesson } from "@/lesson/types";
import type { LoadState, ViewerHandle } from "./ZAnatomyLessonViewer";
import { zonesOf, type Zone } from "@/lesson/lessons/living";
import { respond } from "@/lib/feel";

type Spot = { view: string; ids: string[]; /** The open picture does not show it now: a fresh copy of the same picture does. */ fresh?: boolean };
const drawn = (id: string) => [...document.querySelectorAll(`.face.own [data-part="${id}"]`)].some((part) => { const { width, height } = part.getBoundingClientRect(); return width * height > 4 && Number(getComputedStyle(part).opacity) > 0.2; });
type Living = Lesson & { viewFor?: Record<string, string> };

/**
 * Names that light up, in a lesson with one living 3D model and several flat pictures.
 * Pointing at a name shows the picture that holds it, then gives back the one that was there.
 */
export function useNames({ lesson, view, solid, load, viewer, moment, tray, extra }: {
  lesson: Living;
  view: string;
  /** The view that holds the 3D model. */
  solid: string;
  load: LoadState;
  viewer: RefObject<ViewerHandle | null>;
  /** Changes when the lesson moves on: a name that was held is then let go. */
  moment: string;
  /** The parts to pull apart, when all of them at once would be too many. */
  tray?: string[];
  /** A second 3D model, in a view of its own. If it cannot load, that view is a flat picture. */
  extra?: { view: string; load: LoadState; viewer: RefObject<ViewerHandle | null> };
}) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const [held, setHeld] = useState<string[] | null>(null);
  const [apart, setApart] = useState(false);
  const timer = useRef(0);
  const zones = useMemo(() => zonesOf(lesson.id), [lesson]);
  const at = spot?.view ?? view;
  const state = useRef({ at, view, held }); state.current = { at, view, held };

  const second = extra && extra.load.phase !== "error" ? extra : undefined;
  const is3D = (where: string) => where === solid || where === second?.view;
  const flatOf = useCallback((id: string) => zones[id]?.view ?? lesson.viewFor?.[id], [zones, lesson]);
  const inPicture = (id: string, where: string) => where === solid ? load.ids.includes(id)
    : where === second?.view ? (second.load.ids.length ? second.load.ids.includes(id) : flatOf(id) === where)
    : flatOf(id) === where || Boolean(document.querySelector(`.face.own [data-part="${id}"]`));
  const has = useCallback((id: string) => load.ids.includes(id) || Boolean(flatOf(id)), [load.ids, flatOf]);

  /** The picture that is open wins, then the 3D model, then the flat picture that holds the first name. */
  const placeOf = (ids: string[]): Spot => {
    const { at: now, view: base } = state.current;
    for (const where of [base, now, solid]) {
      const here = ids.filter((id) => inPicture(id, where));
      if (here.length) return { view: where, ids: here, fresh: where === base && !is3D(where) && !here.some((id) => zones[id] || drawn(id)) };
    }
    const where = flatOf(ids[0]) ?? solid;
    return { view: where, ids: ids.filter((id) => inPicture(id, where)) };
  };
  const light = (next: Spot | null) => { state.current.at = next?.view ?? state.current.view; setSpot(next); viewer.current?.peek(next?.view === solid ? next.ids : null); extra?.viewer.current?.peek(next && next.view === second?.view ? next.ids : null); };
  // A model that was still loading when its name was pointed at.
  useEffect(() => { if (spot && spot.view === second?.view) second.viewer.current?.peek(spot.ids); }, [second?.load.phase, spot]);
  const peek = (ids: string[] | null) => {
    window.clearTimeout(timer.current);
    if (!ids && state.current.held) ids = state.current.held;
    // The mouse crosses many names on its way: another picture only opens when it stays on one.
    if (!ids) { timer.current = window.setTimeout(() => light(null), state.current.at === state.current.view ? 0 : 300); return; }
    const next = placeOf(ids);
    if (next.view === state.current.at && !next.fresh) light(next); else timer.current = window.setTimeout(() => light(next), 170);
  };
  const choose = (ids: string[]) => {
    window.clearTimeout(timer.current);
    const again = held?.join() === ids.join();
    setHeld(again ? null : ids);
    light(again ? null : placeOf(ids));
    respond("tap");
  };
  const free = () => { window.clearTimeout(timer.current); setHeld(null); light(null); };
  useEffect(() => { free(); setApart(false); }, [moment, view]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const act = useRef({ peek, choose }); act.current = { peek, choose };
  const talk = useMemo(() => ({ lesson, has, peek: (ids: string[] | null) => act.current.peek(ids), choose: (ids: string[]) => act.current.choose(ids) }), [lesson, has]);
  const whole = useMemo(() => second && view === second.view ? second.load.ids : load.ids.filter((id) => tray ? tray.includes(id) : !lesson.structures.find((item) => item.id === id)?.word), [load.ids, lesson, tray, view, second?.load.ids]);
  return {
    talk,
    /** The view on the screen now: the open one, or the one a name points to. */
    at,
    /** Names lit in a flat picture. */
    lit: spot && !is3D(spot.view) ? spot.ids : null,
    /** The first name pointed at. */
    first: spot?.ids[0],
    /** The flat pictures to draw: the open one stays ready behind the one a name points to. */
    flats: [{ flat: view, own: true }, ...(spot && (spot.view !== view || spot.fresh) ? [{ flat: spot.view, own: false }] : [])].filter((item) => !is3D(item.flat)).map((item, _, all) => ({ ...item, front: item.flat === at && item === all[all.length - 1] })),
    held: Boolean(held),
    free,
    apart: apart ? whole : undefined,
    detach: () => { free(); setApart((value) => !value); respond("tap"); },
  };
}

/** Lights parts of a flat picture and writes their names above them. */
export function Spotlight({ lesson, ids }: { lesson: Lesson; ids: string[] }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = host.current!, face = layer.parentElement!, zones = zonesOf(lesson.id);
    const lit = new Set<Element>();
    const items = ids.map((id) => {
      const zone: Zone | undefined = zones[id], tag = document.createElement("div");
      tag.className = "viewer-tag on";
      tag.textContent = lesson.structures.find((item) => item.id === id)?.label ?? id;
      const frames = (zone?.boxes ?? []).map(() => { const frame = document.createElement("i"); layer.append(frame); return frame; });
      layer.append(tag);
      return { id, zone, tag, frames };
    });
    const draw = () => {
      const svg = face.querySelector("svg.wall") as SVGSVGElement | null, matrix = svg?.getScreenCTM(), base = layer.getBoundingClientRect(), box = svg?.getBoundingClientRect();
      if (!svg || !matrix || !box) return;
      const taken: { x: number; y: number; w: number }[] = [];
      items.forEach(({ id, zone, tag, frames }) => {
        let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
        const add = (a: number, b: number, c: number, d: number) => { left = Math.min(left, a); right = Math.max(right, b); top = Math.min(top, c); bottom = Math.max(bottom, d); };
        zone?.boxes.forEach(([x, y, w, h], k) => {
          const a = matrix.a * x + matrix.e, b = matrix.d * y + matrix.f, wide = w * matrix.a, tall = h * matrix.d;
          Object.assign(frames[k].style, { left: a - base.left + "px", top: b - base.top + "px", width: wide + "px", height: tall + "px" });
          add(a, a + wide, b, b + tall);
        });
        if (!zone) face.querySelectorAll(`[data-part="${id}"]`).forEach((part) => {
          part.setAttribute("data-lit", ""); lit.add(part);
          // Of two halves, the name goes above one: between them it would cover something else.
          const halves = part.children.length === 2 ? [...part.children].map((half) => half.getBoundingClientRect()) : [];
          const area = halves.length && halves[0].width && halves[1].width && (halves[0].right < halves[1].left || halves[1].right < halves[0].left) ? halves[0] : part.getBoundingClientRect();
          if (area.width && area.height) add(area.left, area.right, area.top, area.bottom);
        });
        tag.classList.toggle("on", left <= right);
        if (left > right) return;
        const w = tag.offsetWidth;
        const x = Math.max(box.left + w / 2, Math.min(box.right - w / 2, (left + right) / 2)) - base.left;
        let y = Math.max(box.top + 16, top - 18) - base.top;
        for (let k = 0; k < 6 && taken.some((one) => Math.abs(one.y - y) < 30 && Math.abs(one.x - x) < (one.w + w) / 2 + 6); k++) y += 32;
        taken.push({ x, y, w });
        tag.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
      });
    };
    draw();
    // The picture is alive: follow it.
    const timer = window.setInterval(draw, 120);
    return () => { window.clearInterval(timer); lit.forEach((part) => part.removeAttribute("data-lit")); layer.replaceChildren(); };
  }, [lesson, ids.join()]);
  return <div ref={host} className="spotlight" aria-hidden="true" />;
}
