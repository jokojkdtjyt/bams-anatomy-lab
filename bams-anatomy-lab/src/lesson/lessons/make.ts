import type { Question } from "../content";
import type { LessonStructure } from "../types";

/** Short ways to write a structure and a question. */
export const part = (id: string, label: string, group: string, color: string, description: string, more: Partial<LessonStructure> = {}): LessonStructure => ({ id, label, group, color, description, ...more });
/** "Name the highlighted structure": the answer is typed. */
export const name = (id: string, targetId: string, answer: string, accepted: string[], context: string, explanation: string, hint: string, prompt = "Name the highlighted structure."): Question => ({ id, targetId, prompt, answer, accepted, context, explanation, hint });
/** Four answers, the right one first. */
export const pick = (id: string, prompt: string, options: [string, string, string, string], context: string, explanation: string, hint: string, targetId?: string): Question => ({ id, prompt, answer: options[0], options, context, explanation, hint, ...(targetId ? { targetId } : {}) });
