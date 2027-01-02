import type { Lesson } from "@/lesson/types";
import type { Drive } from "./sim";

/** What reaches the wall of the stomach. */
export type Wall = { smell?: boolean; food?: boolean; duodenum?: boolean; cut?: boolean; noHistamine?: boolean; noBrake?: boolean };
export type Overlay = "beat" | "places" | "race";
export type Show = { view?: "stomach" | "wall"; drive?: Partial<Drive>; wall?: Wall; focus?: string[]; overlay?: Overlay };

/** The student answers first. Then the stomach shows what really happens, and only then comes the reason. */
export type Bet = { id: string; ask: string; options: string[]; why: string; before?: Show; after: Show };
export type Chapter = { id: string; title: string; bets: Bet[]; keep: string[]; exam?: string; note?: string };
export type Goal = { id: string; title: string; hint: string; done: string; view: "stomach" | "wall" };
export type PhysiologyLesson = Lesson & { chapters: Chapter[]; goals: Goal[]; viewFor?: Record<string, string> };
