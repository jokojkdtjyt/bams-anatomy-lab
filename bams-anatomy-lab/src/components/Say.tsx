import { createContext, useContext, useMemo } from "react";
import type { Lesson } from "@/lesson/types";
import { split } from "@/lesson/words";

type Talk = {
  lesson: Lesson;
  /** What the 3D model really holds. */
  has: (id: string) => boolean;
  /** Lights a part up while the mouse is on its name. */
  peek: (ids: string[] | null) => void;
  choose: (ids: string[]) => void;
};
export const TalkContext = createContext<Talk | null>(null);

/** A text whose anatomical names light up on the model: point at one, or tap it. */
export default function Say({ children }: { children: string }) {
  const talk = useContext(TalkContext);
  const lesson = talk?.lesson;
  const bits = useMemo(() => lesson ? split(lesson, children) : [{ text: children }], [lesson, children]);
  if (!talk) return children;
  return <>{bits.map((bit, index) => {
    const ids = bit.ids?.filter(talk.has);
    if (!ids?.length) return bit.text;
    return <button key={index} type="button" className="word"
      // Only when the mouse itself moves: a page that slides under a still mouse says nothing.
      onPointerMove={(event) => { if (event.pointerType === "mouse" && (event.movementX || event.movementY)) talk.peek(ids); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") talk.peek(null); }}
      onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) talk.peek(ids); }}
      onBlur={() => talk.peek(null)}
      onClick={() => talk.choose(ids)}>{bit.text}</button>;
  })}</>;
}
