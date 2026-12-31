import type { Lesson } from "./types";
import { WORDS } from "./lessons/words";
import { LIVING } from "./lessons/living";

/** One stretch of a text. With ids, it names something that can be shown on the model. */
export type Bit = { text: string; ids?: string[] };
type Book = { find: RegExp | null; ids: (string[] | undefined)[] };

const books = new Map<string, Book>();
const plain = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
const safe = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");

/** "Omental appendages" is also written "omental appendage", and the other way round. */
function forms(name: string) {
  const list = new Set([name]);
  if (/ies$/.test(name)) list.add(name.replace(/ies$/, "y"));
  else if (/(ss|us|is|x)$/.test(name)) list.add(name);
  else if (/s$/.test(name)) list.add(name.slice(0, -1));
  else if (/[^aeiou]y$/.test(name)) list.add(name.replace(/y$/, "ies"));
  else list.add(name + "s");
  return [...list];
}

/** "{the} anterior {and posterior pillars}": only the word outside the braces is the name. */
function pattern(entry: string) {
  const [, before = "", name, after = ""] = entry.match(/^(?:\{([^}]*)\})?\s*([^{}]+?)\s*(?:\{([^}]*)\})?$/)!;
  const left = before && safe(before) + (before.endsWith("(") ? "" : "\\s+");
  const right = after && (/^[.,;:)]/.test(after) ? "" : "\\s+") + safe(after);
  return (left ? `(?<=${left})` : "") + `(?<![\\p{L}\\p{N}-])(${safe(name)})(?![\\p{L}\\p{N}-])` + (right ? `(?=${right})` : "");
}

function bookOf(lesson: Lesson): Book {
  const known = books.get(lesson.id);
  if (known) return known;
  const entries = new Map<string, string[] | undefined>();
  for (const item of lesson.structures) {
    const name = plain(item.label.replace(/\(.*?\)/g, ""));
    for (const form of [...forms(name), ...forms(name.replace(/ (muscles?|bones?)$/, ""))]) if (!entries.has(form)) entries.set(form, [item.id]);
  }
  // The names written by hand win: they know the other names, and which part "the left one" is here.
  for (const [names, target] of Object.entries(WORDS[lesson.id] ?? LIVING[lesson.id]?.words ?? {})) for (const name of names.split(" | ")) entries.set(plain(name), target ? target.split(" ") : undefined);
  // The longest wins: "left gastric artery" before "gastric", a name with its neighbours before the name alone.
  const list = [...entries].sort((a, b) => b[0].length - a[0].length);
  const book = { find: list.length ? new RegExp(list.map(([name]) => pattern(name)).join("|"), "giu") : null, ids: list.map(([, ids]) => ids) };
  books.set(lesson.id, book);
  return book;
}

/** Cuts a text at every anatomical name. */
export function split(lesson: Lesson, text: string): Bit[] {
  const { find, ids } = bookOf(lesson);
  if (!find) return [{ text }];
  const bits: Bit[] = [];
  let at = 0;
  // Accents are looked up without their marks. The length stays the same, so the places match.
  const flat = text.replace(/\p{L}/gu, (letter) => letter.normalize("NFD")[0]);
  for (const match of flat.matchAll(find)) {
    const found = ids[match.slice(1).findIndex((group) => group !== undefined)];
    if (!found) continue;
    if (match.index > at) bits.push({ text: text.slice(at, match.index) });
    bits.push({ text: text.slice(match.index, match.index + match[0].length), ids: found });
    at = match.index + match[0].length;
  }
  if (at < text.length) bits.push({ text: text.slice(at) });
  return bits;
}
