import { lazy, Suspense } from "react";
import Lesson7Experience from "./Lesson7Experience";
import { PHYSIOLOGY } from "./physiology/gastric";

const PhysiologyExperience = lazy(() => import("./physiology/PhysiologyExperience"));

export default function App() {
  const id = new URLSearchParams(window.location.search).get("lesson");
  const living = PHYSIOLOGY.find((lesson) => lesson.id === id);
  if (living) return <Suspense fallback={<div className="lab" />}><PhysiologyExperience lesson={living} /></Suspense>;
  return <Lesson7Experience />;
}
