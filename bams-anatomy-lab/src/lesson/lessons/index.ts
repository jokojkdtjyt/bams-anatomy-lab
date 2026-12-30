import type { Lesson } from "../types";
import { abdominalWall } from "./abdominal-wall";
import { duodenumPancreasSpleen } from "./duodenum-pancreas-spleen";
import { liver } from "./liver";
import { oesophagus } from "./oesophagus";
import { oralCavity } from "./oral-cavity";
import { pharynx } from "./pharynx";
import { smallIntestine } from "./small-intestine";
import { stomach } from "./stomach";

/** To add a lesson: its 3D pieces in ../models.json, its content in a file like liver.ts, then a line here. */
export const LESSONS: Lesson[] = [oralCavity, pharynx, oesophagus, abdominalWall, stomach, duodenumPancreasSpleen, liver, smallIntestine];
export const lessonById = (id: string | null) => LESSONS.find((lesson) => lesson.id === id) ?? smallIntestine;
