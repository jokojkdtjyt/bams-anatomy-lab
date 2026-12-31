import { lazy, Suspense } from "react";
import Lesson7Experience from "./Lesson7Experience";
import { PHYSIOLOGY } from "./physiology/gastric";
import { throat } from "./throat/content";
import { bile } from "./bile/content";
import { gut } from "./gut/content";
import { transit } from "./transit/content";
import { principles } from "./principles/content";
import { named } from "./lesson/lessons/living";
import { CLINIC } from "./clinic/content";

const ThroatExperience = lazy(() => import("./throat/ThroatExperience"));
const GutExperience = lazy(() => import("./gut/GutExperience"));
const TransitExperience = lazy(() => import("./transit/TransitExperience"));
const PrinciplesExperience = lazy(() => import("./principles/PrinciplesExperience"));
const ClinicExperience = lazy(() => import("./clinic/ClinicExperience"));
const BileExperience = lazy(() => import("./bile/BileExperience"));
const PhysiologyExperience = lazy(() => import("./physiology/PhysiologyExperience"));

export default function App() {
  const id = new URLSearchParams(window.location.search).get("lesson");
  if (id === throat.id) return <Suspense fallback={<div className="lab" />}><ThroatExperience lesson={named(throat)} /></Suspense>;
  if (id === gut.id) return <Suspense fallback={<div className="lab" />}><GutExperience lesson={named(gut)} /></Suspense>;
  if (id === transit.id) return <Suspense fallback={<div className="lab" />}><TransitExperience lesson={named(transit)} /></Suspense>;
  if (id === principles.id) return <Suspense fallback={<div className="lab" />}><PrinciplesExperience lesson={named(principles)} /></Suspense>;
  if (id === bile.id) return <Suspense fallback={<div className="lab" />}><BileExperience lesson={named(bile)} /></Suspense>;
  const clinic = CLINIC.find((lesson) => lesson.id === id);
  if (clinic) return <Suspense fallback={<div className="lab" />}><ClinicExperience lesson={clinic} /></Suspense>;
  const living = PHYSIOLOGY.find((lesson) => lesson.id === id);
  if (living) return <Suspense fallback={<div className="lab" />}><PhysiologyExperience lesson={named(living)} /></Suspense>;
  return <Lesson7Experience />;
}
