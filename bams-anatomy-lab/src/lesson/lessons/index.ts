import type { Lesson } from "../types";
import { liver } from "./liver";
import { oralCavity } from "./oral-cavity";
import { smallIntestine } from "./small-intestine";

/** To add a lesson: its 3D pieces in ../models.json, its content in a file like liver.ts, then a line here. */
export const LESSONS: Lesson[] = [liver, oralCavity, smallIntestine];
export const lessonById = (id: string | null) => LESSONS.find((lesson) => lesson.id === id) ?? smallIntestine;
