import type { Question } from "./content";

export function normalizeAnswer(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}

/** Every question lists its right option first in the content file. */
export const rightOption = (question: Question) => question.options?.[0] ?? question.answer;

export function isRight(question: Question, value: string) {
  const given = normalizeAnswer(value);
  return [question.answer, rightOption(question), ...(question.accepted || [])].some((item) => normalizeAnswer(item) === given);
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** A slip of the keyboard, not a different structure. Short names must be exact: ileum is not ilium. */
export function isNearMiss(question: Question, value: string) {
  const given = normalizeAnswer(value);
  // "Segment VI" for "Segment VII" is another segment, not a typing slip.
  if (/^segment /.test(given)) return false;
  return [question.answer, ...(question.accepted || [])].map(normalizeAnswer).some((item) => {
    if (item.length < 7) return false;
    const gap = distance(given, item);
    return gap > 0 && gap <= (item.length > 14 ? 2 : 1);
  });
}

/** Whole sentences are picked from a list. Names are typed. */
export const isTypeable = (question: Question) =>
  !question.options || normalizeAnswer(question.answer).split(" ").length <= 4;

export function shuffled<T>(items: readonly T[]) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const letterPattern = (answer: string, letters: number) => answer.split(" ").map((word) =>
  Array.from(word).map((c, i) => !/[a-z0-9]/i.test(c) || i < letters ? c : "_").join("")).join(" ");

export const formatTime = (value: number) =>
  Math.floor(value / 60).toString().padStart(2, "0") + ":" + (value % 60).toString().padStart(2, "0");
