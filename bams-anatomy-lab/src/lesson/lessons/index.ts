import type { Lesson } from "../types";
import { abdominalWall } from "./abdominal-wall";
import { colon } from "./colon";
import { duodenumPancreasSpleen } from "./duodenum-pancreas-spleen";
import { liver } from "./liver";
import { oesophagus } from "./oesophagus";
import { oralCavity } from "./oral-cavity";
import { peritoneum } from "./peritoneum";
import { pharynx } from "./pharynx";
import { rectumAnalCanal } from "./rectum-anal-canal";
import { salivaryGlands } from "./salivary-glands";
import { smallIntestine } from "./small-intestine";
import { stomach } from "./stomach";

/** To add a lesson: its 3D pieces in ../models.json, its content in a file like liver.ts, then a line here. */
export const LESSONS: Lesson[] = [oralCavity, salivaryGlands, pharynx, oesophagus, abdominalWall, peritoneum, stomach, duodenumPancreasSpleen, liver, smallIntestine, colon, rectumAnalCanal];
export const lessonById = (id: string | null) => LESSONS.find((lesson) => lesson.id === id) ?? smallIntestine;
