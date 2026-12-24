import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, CircleHelp,
  Clock3, Flame, Focus, Home, Layers3, Menu, Pause, Play, RotateCcw,
  Search, Settings, Sparkles, Tags, Volume2, VolumeX, X, Zap, Eye, EyeOff, Hand, LibraryBig, BookOpen, Network, GitBranch, BrainCircuit
} from "lucide-react";
import { LESSON7_STRUCTURES, ZAnatomyLessonViewer } from "@/components/ZAnatomyLessonViewer";
import CTExplorer from "@/components/CTExplorer";

type Level = "Basics" | "Detailed" | "Advanced";
type Mode = "type" | "find" | "choose";
type Page = "explore" | "play";
type LearningTool = "relations" | "pathways" | "teachback" | "revision";
const ANATOMY_SYSTEMS = [
{ id:"general", name:"General & locomotor", subtitle:"Skeleton · joints · muscles · fascia", units:["General anatomy","Osteology","Arthrology","Myology"], status:"building" },
{ id:"cardio", name:"Cardiovascular", subtitle:"Heart · arteries · veins · lymphatics", units:["Heart","Arterial system","Venous system","Lymphatic system"], status:"building" },
{ id:"resp", name:"Respiratory", subtitle:"Airways · lungs · pleura · mediastinum", units:["Upper airways","Lungs and pleura","Mediastinum"], status:"building" },
{ id:"digestive", name:"Digestive", subtitle:"Abdomen · peritoneum · digestive organs", units:["Abdominal region","Peritoneum","Small intestine","Large intestine","Digestive glands"], status:"available" },
{ id:"renal", name:"Urinary & renal", subtitle:"Kidneys · ureters · bladder · urethra", units:["Kidneys","Ureters","Bladder","Urethra"], status:"building" },
{ id:"reproductive", name:"Reproductive & pelvic", subtitle:"Male · female · pelvis", units:["Male reproductive system","Female reproductive system","Pelvic anatomy"], status:"building" },
{ id:"endocrine", name:"Endocrine", subtitle:"Pituitary · thyroid · adrenals · pancreas", units:["Pituitary","Thyroid and parathyroids","Adrenals","Endocrine pancreas"], status:"building" },
{ id:"nervous", name:"Nervous", subtitle:"Central · peripheral · autonomic", units:["Brain","Spinal cord","Peripheral nerves","Autonomic nervous system","Cranial nerves"], status:"building" },
{ id:"senses", name:"Sensory organs", subtitle:"Eye · ear · smell · taste", units:["Eye","Ear","Olfactory and gustatory systems"], status:"building" },
{ id:"integumentary", name:"Integumentary", subtitle:"Skin · fascia · cutaneous structures", units:["Skin","Fascia","Cutaneous structures"], status:"building" }
] as const;

type Question = {
  id: string;
  targetId?: string;
  prompt: string;
  answer: string;
  accepted?: string[];
  context: string;
  explanation: string;
  hint: string;
  options?: string[];
};

const BASIC: Question[] = [
  { id: "jejunum", targetId: "jejunum", prompt: "Name the highlighted structure.", answer: "Jejunum", accepted: ["jejunum"], context: "Proximal part of the jejuno-ileum", explanation: "The jejunum is the proximal part of the jejuno-ileum. It begins at the duodenojejunal angle.", hint: "It is the proximal segment, on the left side in the usual loop arrangement." },
  { id: "duodenum", targetId: "duodenum", prompt: "Name the highlighted structure.", answer: "Duodenum", accepted: ["duodenum"], context: "The segment before the jejuno-ileum", explanation: "The jejuno-ileum follows the duodenum at the duodenojejunal angle.", hint: "It is the fixed first part of the small intestine." },
  { id: "pancreas", targetId: "pancreas", prompt: "Name the highlighted organ.", answer: "Pancreas", accepted: ["pancreas"], context: "Mesenteric root relations", explanation: "The root of the mesentery crosses the region of the uncinate process of the pancreas.", hint: "Think of the digestive gland behind the stomach." },
  { id: "omentum", targetId: "greater-omentum", prompt: "Name the highlighted peritoneal structure.", answer: "Greater omentum", accepted: ["greater omentum", "great omentum"], context: "Anterior relation of the jejuno-ileum", explanation: "The greater omentum and anterior abdominal wall are anterior relations of the jejuno-ileum.", hint: "A large apron-like peritoneal fold." },
  { id: "transverse", targetId: "transverse-colon", prompt: "Name the highlighted part of the large intestine.", answer: "Transverse colon", accepted: ["transverse colon"], context: "Superior relation of the jejuno-ileum", explanation: "The transverse colon and its mesocolon lie superior to the jejuno-ileum.", hint: "The colon segment that crosses the abdomen horizontally." },
  { id: "sigmoid", targetId: "sigmoid-colon", prompt: "Name the highlighted part of the large intestine.", answer: "Sigmoid colon", accepted: ["sigmoid colon", "sigmoid"], context: "Inferior relation of the jejuno-ileum", explanation: "The sigmoid colon and pelvic organs are inferior relations of the jejuno-ileum.", hint: "The S-shaped segment leading to the rectum." },
  { id: "ileum-basic", prompt: "Which segment forms the distal part of the jejuno-ileum?", answer: "Ileum", accepted: ["ileum"], options: ["Ileum", "Jejunum", "Duodenum", "Caecum"], context: "The two segments", explanation: "The jejunum is proximal and the ileum is distal. There is no sharp anatomical boundary between them.", hint: "It is the segment that ends at the ileocecal valve." },
  { id: "function-basic", prompt: "What is the principal function of the jejuno-ileum?", answer: "Absorption", accepted: ["absorption", "absorbing nutrients"], options: ["Absorption", "Bile production", "Storage of faeces", "Urine formation"], context: "General features", explanation: "The principal function of the jejuno-ileum is absorption.", hint: "It takes digested nutrients into the body." },
  { id: "compartment-basic", prompt: "In which abdominal compartment is the jejuno-ileum mainly located?", answer: "Inframesocolic compartment", accepted: ["inframesocolic", "inframesocolic compartment", "infracolic compartment"], options: ["Inframesocolic compartment", "Supramesocolic compartment", "Thoracic cavity", "Pelvic cavity only"], context: "Topography", explanation: "The jejuno-ileal loops occupy the inframesocolic compartment.", hint: "Below the transverse mesocolon." },
  { id: "length-basic", prompt: "What is the approximate total length of the jejuno-ileum?", answer: "5–6 metres", accepted: ["5-6 metres", "5 to 6 metres", "5-6 m", "5 to 6 m", "5 6 m"], options: ["5–6 metres", "1–2 metres", "10–12 metres", "15 centimetres"], context: "General features", explanation: "The course gives an approximate total length of 5–6 metres.", hint: "A range of about one metre, around the middle single digits." },
  { id: "border-basic", prompt: "Is there a clear anatomical border between the jejunum and ileum?", answer: "No", accepted: ["no", "there is no clear border", "no clear anatomical border"], options: ["No", "Yes, a visible valve", "Yes, a ligament", "Yes, a sharp peritoneal fold"], context: "The two segments", explanation: "The transition from jejunum to ileum is gradual, with no clear anatomical border.", hint: "The transition is gradual." },
  { id: "diameter-basic", prompt: "What average diameter does the course give for the jejuno-ileum?", answer: "3 cm", accepted: ["3cm", "three centimetres", "three centimeters"], options: ["3 cm", "1 cm", "5 cm", "8 cm"], context: "General features", explanation: "The average diameter is approximately 3 cm.", hint: "A small single-digit centimetre value." },
];

const DETAILED: Question[] = [
  { id: "aorta", targetId: "aorta", prompt: "Name the highlighted retroperitoneal vessel.", answer: "Abdominal aorta", accepted: ["aorta", "abdominal aorta"], context: "Posterior relation of the jejuno-ileum", explanation: "The abdominal aorta is listed among the posterior retroperitoneal relations.", hint: "The large arterial trunk in front of the vertebral column." },
  { id: "ivc", targetId: "ivc", prompt: "Name the highlighted large vein.", answer: "Inferior vena cava", accepted: ["inferior vena cava", "ivc", "vena cava"], context: "Structure crossed by the root of the mesentery", explanation: "The root of the mesentery crosses the inferior vena cava after passing the third part of the duodenum.", hint: "The large vein returning blood to the right atrium." },
  { id: "ureter", targetId: "right-ureter", prompt: "Name the highlighted retroperitoneal tube.", answer: "Right ureter", accepted: ["right ureter", "ureter"], context: "Structure crossed by the mesenteric root", explanation: "The right ureter is one of the structures crossed by the root of the mesentery.", hint: "It carries urine from the kidney to the bladder." },
  { id: "sma", targetId: "sma", prompt: "Name the artery supplying the jejuno-ileum.", answer: "Superior mesenteric artery", accepted: ["superior mesenteric artery", "sma"], context: "Main arterial supply", explanation: "The intestinal branches of the superior mesenteric artery pass between the two leaves of the mesentery.", hint: "Its abbreviation is SMA." },
  { id: "smv", targetId: "smv", prompt: "Name the vein draining the jejuno-ileum.", answer: "Superior mesenteric vein", accepted: ["superior mesenteric vein", "smv"], context: "Venous drainage", explanation: "The venous drainage follows the arterial arrangement and returns through the superior mesenteric vein toward the portal system.", hint: "The venous companion of the SMA." },
  { id: "portal", targetId: "portal-vein", prompt: "Name the highlighted vein of the portal system.", answer: "Hepatic portal vein", accepted: ["portal vein", "hepatic portal vein"], context: "Final destination of intestinal venous blood", explanation: "The mesenteric venous drainage joins the splenic venous trunk to form the portal vein.", hint: "It carries nutrient-rich blood toward the liver." },
  { id: "ileal-branch", targetId: "ileal-branch", prompt: "Name the highlighted arterial branch.", answer: "Ileal branch of the ileocolic artery", accepted: ["ileal branch of ileocolic artery", "ileal branch"], context: "Terminal ileal vascularisation", explanation: "The ileal branch of the ileocolic artery is represented in the model. The full arcade pattern is taught separately.", hint: "It is the ileal branch arising from the ileocolic artery." },
  { id: "loops-detail", prompt: "How are the jejunal and ileal loops generally arranged in the abdomen?", answer: "Jejunal loops left and transverse; ileal loops right and vertical", accepted: ["jejunum left transverse ileum right vertical", "jejunal left transverse ileal right vertical"], options: ["Jejunal loops left and transverse; ileal loops right and vertical", "Jejunal loops right and vertical; ileal loops left and transverse", "Both groups are vertical on the right", "Both groups are transverse on the left"], context: "External anatomy · loop arrangement", explanation: "The course describes left-sided transverse jejunal loops and right-sided vertical ileal loops.", hint: "Jejunum: left/transverse. Ileum: right/vertical." },
  { id: "fixation-detail", prompt: "Which three points contribute to the fixation of the jejuno-ileum?", answer: "Duodenojejunal angle, ileocecal junction and mesentery", accepted: ["duodeno jejunal angle ileocecal junction mesentery", "duodenojejunal angle ileocecal junction and mesentery"], options: ["Duodenojejunal angle, ileocecal junction and mesentery", "Pylorus, hepatic flexure and greater omentum", "Stomach, spleen and transverse colon", "Pancreas, gallbladder and rectum"], context: "External anatomy · fixation", explanation: "The course lists the duodenojejunal angle, ileocecal junction and mesentery as the three fixation elements.", hint: "One attachment at each end, plus the peritoneal fold." },
  { id: "root-origin-detail", prompt: "Between which two landmarks does the root of the mesentery extend?", answer: "Duodenojejunal angle to ileocecal junction", accepted: ["from duodenojejunal angle to ileocecal junction", "duodeno jejunal angle ileocecal junction"], options: ["Duodenojejunal angle to ileocecal junction", "Pylorus to hepatic flexure", "Ileocecal junction to sigmoid colon", "Pancreatic head to splenic flexure"], context: "Mesenteric root · attachments", explanation: "The root extends from the duodenojejunal angle to the ileocecal junction.", hint: "It starts where the duodenum becomes jejunum and ends where ileum meets caecum." },
  { id: "root-direction-detail", prompt: "What is the direction of the mesenteric root?", answer: "Obliquely from left to right and superior to inferior", accepted: ["left to right and top to bottom", "from left to right and top to bottom", "obliquely from left to right and from above downwards"], options: ["Obliquely from left to right and superior to inferior", "Vertically from inferior to superior", "Horizontally from right to left", "Obliquely from right to left and inferior to superior"], context: "Mesenteric root · direction", explanation: "The root runs obliquely from left to right and from above downwards.", hint: "Think of a diagonal descending line toward the patient's right." },
  { id: "right-relation-detail", prompt: "Which large-intestine segment lies to the right of the jejuno-ileum?", answer: "Ascending colon", accepted: ["ascending colon"], options: ["Ascending colon", "Descending colon", "Sigmoid colon", "Transverse colon"], context: "Lateral relations", explanation: "The ascending colon and caecum are right-sided relations of the jejuno-ileum.", hint: "It ascends on the patient's right side." },
  { id: "left-relation-detail", prompt: "Which large-intestine segment lies to the left of the jejuno-ileum?", answer: "Descending colon", accepted: ["descending colon"], options: ["Descending colon", "Ascending colon", "Sigmoid colon", "Caecum"], context: "Lateral relations", explanation: "The descending colon is the left-sided relation of the jejuno-ileum.", hint: "It descends on the patient's left side." },
  { id: "posterior-relation-detail", prompt: "Which pair of major vessels is part of the posterior retroperitoneal relations?", answer: "Abdominal aorta and inferior vena cava", accepted: ["aorta and ivc", "abdominal aorta inferior vena cava", "aorta inferior vena cava"], options: ["Abdominal aorta and inferior vena cava", "Portal vein and hepatic artery", "Pulmonary artery and pulmonary veins", "Splenic artery and inferior mesenteric vein"], context: "Posterior relations", explanation: "The aorta and inferior vena cava are among the posterior retroperitoneal relations described in the course.", hint: "One large artery and one large vein in front of the vertebral column." },
  { id: "wall-layers-detail", prompt: "Put the four intestinal wall tunics in order from outside to inside.", answer: "Serosa, muscular, submucosa, mucosa", accepted: ["serosa muscular submucosa mucosa"], options: ["Serosa → muscular → submucosa → mucosa", "Mucosa → submucosa → muscular → serosa", "Muscular → serosa → mucosa → submucosa", "Serosa → mucosa → submucosa → muscular"], context: "Intestinal wall structure", explanation: "The four tunics are serosa, muscular, submucosa and mucosa, from outside to inside.", hint: "The mucosa is innermost; the serosa is outermost." },
  { id: "arcades-detail", prompt: "How many successive orders of arterial arcades are described?", answer: "Three orders", accepted: ["three", "3", "three orders"], options: ["Three orders", "One order", "Two orders", "Five orders"], context: "Arterial vascularisation", explanation: "The jejuno-ileal arterial branches form first-, second- and third-order arcades.", hint: "First, second, then one more order." },
  { id: "meckel-detail", prompt: "Where does the course locate Meckel's diverticulum?", answer: "On the free border of the ileum, about 80 cm from the ileocecal angle", accepted: ["free border of ileum 80 cm from ileocecal angle", "on the free ileal border about 80 cm from the ileocecal angle"], options: ["Free border of the ileum, about 80 cm from the ileocecal angle", "Mesenteric border of the jejunum, 15 cm from the duodenum", "On the caecum, 5 cm from the appendix", "On the transverse colon, 30 cm from the splenic flexure"], context: "External anatomy · Meckel's diverticulum", explanation: "The course places the diverticulum on the free ileal border, around 80 cm from the ileocecal angle.", hint: "Free border, ileum, roughly eighty centimetres." },
];

const ADVANCED: Question[] = [
  { id: "mesentery", prompt: "What is the double-layered peritoneal fold that connects the loops to the posterior abdominal wall?", answer: "Mesentery", accepted: ["the mesentery", "mesentery proper"], options: ["Mesentery", "Greater omentum", "Mesocolon", "Meso-appendix"], context: "Peritoneal relations · course concept", explanation: "The mesentery is a double-layered peritoneal fold connecting the jejuno-ileal loops to the posterior wall and carrying their vasculonervous pedicle. The available model pack does not provide it as a separate mesh, so the scene shows the intestinal region as context rather than pretending the fold is selectable.", hint: "It has a fan shape and carries vessels, nerves and lymphatics." },
  { id: "root-length", prompt: "Approximately how long is the root of the mesentery?", answer: "15 cm", accepted: ["15cm", "15 centimetres", "15 centimeters", "about 15 cm"], options: ["15 cm", "5 cm", "30 cm", "60 cm"], context: "Mesenteric root", explanation: "The root is about 15 cm long, extending obliquely from the duodenojejunal angle to the ileocecal junction.", hint: "A short root compared with the long free border of the mesentery." },
  { id: "root-sequence", prompt: "Which structure does the root cross immediately after the uncinate process?", answer: "Third part of the duodenum", accepted: ["d3", "third part of duodenum", "third part of the duodenum", "3rd part of the duodenum"], options: ["Third part of the duodenum (D3)", "Inferior vena cava", "Right ureter", "Right gonadal vessels"], context: "Mesenteric root · crossing sequence", explanation: "The sequence is: uncinate process → D3 → inferior vena cava → right ureter → right gonadal vessels.", hint: "It is the horizontal third portion of the duodenum." },
  { id: "loops", prompt: "How many intestinal loops are described in the course, approximately?", answer: "16", accepted: ["16 anses", "about 16", "approximately 16"], options: ["About 16", "About 4", "About 30", "About 50"], context: "External anatomy", explanation: "The course describes approximately 16 small-intestinal loops, with a left transverse jejunal group and a right vertical ileal group.", hint: "A number in the mid-teens." },
  { id: "length", prompt: "What is the approximate total length of the jejuno-ileum?", answer: "5 to 6 metres", accepted: ["5 6 m", "5-6 m", "5 to 6 m", "5 6 metres", "5 to 6 meters", "5-6 metres"], options: ["5–6 m", "1–2 m", "10–12 m", "15 cm"], context: "General features", explanation: "The entire jejuno-ileum measures about 5–6 metres and has an average diameter of approximately 3 cm.", hint: "The course gives a range, not one exact value." },
  { id: "arcades", prompt: "The intestinal branches form arcades of how many successive orders in the course?", answer: "Three", accepted: ["3", "three orders", "three"], options: ["Three orders", "One order", "Five orders", "Seven orders"], context: "Arterial vascularisation · course concept", explanation: "The jejuno-ileal branches form first-, second- and third-order arcades. The last arcades give rise to the straight vessels.", hint: "First, second, then one more order." },
  { id: "vasa-recta", prompt: "What are the straight terminal vessels supplying the intestinal loops called?", answer: "Vasa recta", accepted: ["vasa recta", "straight vessels"], options: ["Vasa recta", "Arterial arcades", "Portal venules", "Lymphatic trunks"], context: "Arterial vascularisation · course concept", explanation: "The terminal arcades give rise to the vasa recta, which divide into anterior and posterior branches for the intestinal loops.", hint: "Latin for straight vessels." },
  { id: "innervation", prompt: "Which plexus provides the sympathetic and parasympathetic fibres to the jejuno-ileum?", answer: "Superior mesenteric plexus", accepted: ["superior mesenteric plexus"], options: ["Superior mesenteric plexus", "Inferior hypogastric plexus", "Brachial plexus", "Pulmonary plexus"], context: "Innervation", explanation: "The nerves arise from the superior mesenteric plexus, an extension of the celiac plexus, and travel alongside the vessels.", hint: "The plexus shares its name with the main artery." },
  { id: "lymph", prompt: "Which lymph-node groups receive lymph from the jejuno-ileum first?", answer: "Juxta-intestinal, intermediate and central nodes", accepted: ["juxta intestinal intermediate and central lymph nodes", "juxta intestinal intermediate central nodes", "juxta-intestinal intermediate central"], options: ["Juxta-intestinal, intermediate and central nodes", "Cervical, axillary and inguinal nodes", "Mediastinal and hilar nodes", "Popliteal and inguinal nodes"], context: "Lymphatic drainage", explanation: "The course lists juxta-intestinal, intermediate and central lymph-node groups, then mesenteric and pre-/lateral-aortic nodes.", hint: "Three groups arranged from near the intestine toward the centre." },
  { id: "meckel", prompt: "Meckel's diverticulum is the remnant of which embryological structure?", answer: "Vitelline duct", accepted: ["vitelline duct", "omphalomesenteric duct", "yolk stalk"], options: ["Vitelline duct", "Urachus", "Allantois", "Mesonephric duct"], context: "External anatomy · ileum", explanation: "Meckel's diverticulum is a remnant of the vitelline duct. The course places it on the free border of the ileum, about 80 cm from the ileocecal angle.", hint: "It is also called the omphalomesenteric duct." },
  { id: "meckel-length", prompt: "What length does the course give for Meckel's diverticulum?", answer: "4 to 8 cm", accepted: ["4 8 cm", "4-8 cm", "4 to 8 centimeters", "4 to 8 centimetres"], options: ["4–8 cm", "1–2 cm", "10–15 cm", "20–25 cm"], context: "External anatomy · ileum", explanation: "The course describes a 4–8 cm finger-like diverticulum on the free ileal border.", hint: "A range of four centimetres." },
  { id: "tunics", prompt: "Name the four tunics of the intestinal wall from outside to inside.", answer: "Serosa, muscular, submucosa, mucosa", accepted: ["serosa muscular submucosa mucosa", "serosa, muscular, submucosa and mucosa"], options: ["Serosa → muscular → submucosa → mucosa", "Mucosa → submucosa → serosa → muscular", "Muscular → serosa → mucosa → submucosa", "Serosa → mucosa → muscular → submucosa"], context: "Structure of the intestinal wall", explanation: "The course lists four superposed tunics: serosa, muscular, submucosa and mucosa. The mucosa contains intestinal villi.", hint: "Start with the peritoneal covering and finish with the villous lining." },
  { id: "diameter", prompt: "What average diameter does the course give for the jejuno-ileum?", answer: "3 cm", accepted: ["3cm", "three centimetres", "three centimeters"], options: ["3 cm", "1 cm", "5 cm", "8 cm"], context: "General features", explanation: "The average diameter is approximately 3 cm.", hint: "A small single-digit centimetre value." },
  { id: "root-direction", prompt: "In which direction does the root of the mesentery run?", answer: "Obliquely from left to right and from above downwards", accepted: ["left to right and top to bottom", "from left to right and top to bottom", "obliquely from left to right and superior to inferior"], options: ["Left to right and top to bottom", "Right to left and bottom to top", "Vertically from superior to inferior", "Horizontally from anterior to posterior"], context: "Mesenteric root", explanation: "The root runs obliquely from left to right and from above downwards, from the duodenojejunal angle to the ileocecal junction.", hint: "It descends as it crosses toward the patient's right." },
  { id: "right-gonadal-artery", targetId: "right-gonadal-artery", prompt: "Name the highlighted right gonadal artery in this male model.", answer: "Right testicular artery", accepted: ["right testicular artery", "testicular artery"], context: "Mesenteric root · last crossing", explanation: "The course lists the right testicular or ovarian vessels among the structures crossed by the mesenteric root. This model exposes the male testicular vessel variant.", hint: "The male anatomical name for the gonadal artery." },
  { id: "right-gonadal-vein", targetId: "right-gonadal-vein", prompt: "Name the highlighted right gonadal vein in this male model.", answer: "Right testicular vein", accepted: ["right testicular vein", "testicular vein"], context: "Mesenteric root · last crossing", explanation: "The course lists the right testicular or ovarian vessels among the structures crossed by the mesenteric root. This model exposes the male testicular vessel variant.", hint: "The vein accompanying the right testicular artery." },
  { id: "root-crossing-sequence", prompt: "Give the complete sequence of structures crossed by the mesenteric root, beginning at the uncinate process.", answer: "Uncinate process, D3, inferior vena cava, right ureter, right gonadal vessels", accepted: ["uncinate process d3 inferior vena cava right ureter right gonadal vessels", "uncinate process third part of duodenum inferior vena cava right ureter right gonadal vessels"], options: ["Uncinate process → D3 → IVC → right ureter → right gonadal vessels", "Uncinate process → IVC → D3 → right gonadal vessels → right ureter", "D3 → uncinate process → right ureter → IVC → right gonadal vessels", "Right ureter → IVC → D3 → uncinate process → gonadal vessels"], context: "Integrated anatomy · mesenteric root", explanation: "The course gives this order: uncinate process → third part of the duodenum → inferior vena cava → right ureter → right gonadal vessels. Learn it as one continuous crossing sequence.", hint: "After the uncinate process: D3 → IVC → ureter → gonadal vessels." },
  { id: "venous-path-advanced", prompt: "How does venous blood from the jejuno-ileum reach the portal vein?", answer: "Superior mesenteric vein joins the splenic vein to form the portal vein", accepted: ["smv joins splenic vein to form portal vein", "superior mesenteric vein and splenic vein form portal vein"], options: ["Superior mesenteric vein + splenic vein → portal vein", "Inferior mesenteric vein + IVC → portal vein", "Splenic vein + hepatic vein → portal vein", "Superior mesenteric artery + splenic artery → portal vein"], context: "Integrated anatomy · venous drainage", explanation: "Venous drainage follows the arterial distribution. The superior mesenteric vein joins the splenic vein to form the portal vein, carrying nutrient-rich intestinal blood toward the liver.", hint: "SMV + splenic vein → portal vein." },
  { id: "lymph-path-advanced", prompt: "Arrange the first three lymph-node groups receiving lymph from the jejuno-ileum.", answer: "Juxta-intestinal, intermediate, central", accepted: ["juxta intestinal intermediate central", "juxta-intestinal then intermediate then central"], options: ["Juxta-intestinal → intermediate → central", "Central → intermediate → juxta-intestinal", "Intermediate → juxta-intestinal → central", "Juxta-intestinal → central → intermediate"], context: "Integrated anatomy · lymphatic drainage", explanation: "The sequence moves from juxta-intestinal nodes to intermediate nodes and then central nodes, before mesenteric and aortic groups.", hint: "Start beside the intestinal wall, then move centrally." },
  { id: "function-mesentery-advanced", prompt: "Why is the mesentery functionally important beyond simply suspending the loops?", answer: "It carries the vasculonervous pedicle", accepted: ["carries vessels nerves and lymphatics", "it carries the vasculonervous pedicle", "it carries the neurovascular pedicle"], options: ["It carries vessels, nerves and lymphatics to the intestinal loops", "It produces digestive enzymes", "It fixes the loops directly to the liver", "It forms the ileocecal valve"], context: "Integrated anatomy · mesentery", explanation: "The double peritoneal fold connects the loops to the posterior wall and provides a route for vessels, nerves and lymphatics to reach them.", hint: "Think of the structures travelling between its two peritoneal leaves." },
  { id: "vascular-path-advanced", prompt: "Complete the arterial route from the superior mesenteric artery to the straight terminal vessels.", answer: "SMA branches, arterial arcades, vasa recta", accepted: ["superior mesenteric artery branches arcades vasa recta", "sma branches arcades vasa recta"], options: ["SMA branches → arterial arcades → vasa recta", "SMA branches → portal vein → vasa recta", "Vasa recta → SMA branches → arcades", "SMA → IVC → intestinal arcades"], context: "Integrated anatomy · arterial supply", explanation: "Intestinal branches of the SMA form successive arterial arcades; terminal arcades give rise to the vasa recta.", hint: "Main artery → branching loops → straight terminal vessels." },
  { id: "posterior-relations-advanced", prompt: "Name four deep posterior structures or organs related to the jejuno-ileum.", answer: "Aorta, inferior vena cava, kidneys and ureters", accepted: ["aorta ivc kidneys ureters", "abdominal aorta inferior vena cava kidneys ureters"], options: ["Aorta, IVC, kidneys and ureters", "Liver, spleen, stomach and pancreas", "Lungs, pleura, heart and oesophagus", "Bladder, uterus, rectum and prostate"], context: "Integrated anatomy · posterior relations", explanation: "The posterior relation field includes the aorta, IVC, kidneys and ureters, among other retroperitoneal structures.", hint: "Two great vessels, paired urinary organs." }
];

const SETS: Record<Level, Question[]> = { Basics: BASIC, Detailed: DETAILED, Advanced: ADVANCED };
const LEVEL_DESCRIPTIONS: Record<Level, string> = {
  Basics: "Recognise the main structures and learn the simple facts: segments, position, length and function.",
  Detailed: "Understand the loops, anatomical relations, mesenteric root, fixation and vascular arrangements.",
  Advanced: "Connect the full anatomy: crossing sequences, vascular pathways, lymphatic drainage and wall layers.",
};


const RELATION_CHALLENGES = [
 { prompt:"What lies anterior to the jejuno-ileal loops?", options:["Greater omentum and anterior abdominal wall","Abdominal aorta and inferior vena cava","Descending colon","Kidneys and ureters"], answer:0, why:"The greater omentum and anterior abdominal wall are the anterior relations." },
 { prompt:"Which structure lies superior to the jejuno-ileum?", options:["Sigmoid colon","Transverse colon and its mesocolon","Caecum","Urinary bladder"], answer:1, why:"The transverse colon and transverse mesocolon form the superior relation." },
 { prompt:"Which colonic segments are on the right side?", options:["Descending and sigmoid colon","Ascending colon and caecum","Transverse and sigmoid colon","Only the rectum"], answer:1, why:"The ascending colon and caecum are the right-sided relations." },
 { prompt:"Which major vessels are posterior retroperitoneal relations?", options:["Aorta and inferior vena cava","Portal vein and hepatic artery","Pulmonary artery and veins","Splenic artery and vein"], answer:0, why:"The abdominal aorta and inferior vena cava are among the posterior relations." },
 { prompt:"What does the root of the mesentery cross after D3?", options:["Left ureter, then aorta","IVC, right ureter, right gonadal vessels","Portal vein, then pancreas","Sigmoid colon, then bladder"], answer:1, why:"The course sequence is uncinate process → D3 → IVC → right ureter → right gonadal vessels." }
];
const ANATOMICAL_PATHWAYS = [
 { id:"arterial", title:"Arterial supply", subtitle:"SMA → intestinal branches → bowel", color:"#d94b45", steps:[
  {label:"Superior mesenteric artery (SMA)",structureId:"sma"},
  {label:"Ileal branch of ileocolic artery",structureId:"ileal-branch"},
  {label:"Jejunal and ileal arterial branches",structureId:null},
  {label:"Arterial arcades (1st–3rd order)",structureId:null},
  {label:"Terminal arcades",structureId:null},
  {label:"Vasa recta",structureId:null},
  {label:"Jejuno-ileal wall",structureId:null}
 ], note:"Only the SMA and the ileal branch have individually mapped meshes in this model. The remaining steps are named study stages, not falsely highlighted anatomy." },
 { id:"venous", title:"Venous drainage", subtitle:"Intestinal tributaries → SMV → portal vein", color:"#3979c6", steps:[
  {label:"Jejuno-ileal venous tributaries",structureId:null},
  {label:"Superior mesenteric vein (SMV)",structureId:"smv"},
  {label:"Confluence with splenic vein",structureId:null},
  {label:"Hepatic portal vein",structureId:"portal-vein"},
  {label:"Liver",structureId:null}
 ], note:"The SMV and portal vein are separate named segments. The intestinal tributaries and splenic vein are not individually mapped in the current surface model." },
 { id:"lymph", title:"Lymphatic drainage", subtitle:"Juxta-intestinal → central mesenteric → cisterna chyli", color:"#29966b", steps:[
  {label:"Juxta-intestinal nodes",structureId:null},{label:"Intermediate mesenteric nodes",structureId:null},{label:"Central mesenteric nodes",structureId:null},{label:"Mesenteric and pre-/lateral-aortic nodes",structureId:null},{label:"Cisterna chyli",structureId:null}
 ], note:"This is currently a labelled learning sequence only. The surface model has no verified lymphatic meshes to highlight." },
 { id:"nerve", title:"Autonomic innervation", subtitle:"Celiac / superior mesenteric plexuses → bowel", color:"#d69a32", steps:[
  {label:"Celiac plexus",structureId:null},{label:"Superior mesenteric plexus",structureId:null},{label:"Autonomic fibres accompanying mesenteric vessels",structureId:null},{label:"Jejuno-ileal wall",structureId:null}
 ], note:"This is currently a labelled learning sequence only. The surface model has no verified autonomic nerve meshes to highlight." }
];
const TEACH_BACK_POINTS = [
 "Jejunum is proximal and ileum is distal, with no sharp boundary.",
 "The mesentery connects the loops to the posterior abdominal wall and carries their vasculonervous pedicle.",
 "The mesenteric root runs from the duodenojejunal angle to the ileocecal junction.",
 "The root crosses the uncinate process, D3, IVC, right ureter and right gonadal vessels.",
 "The SMA supplies the jejuno-ileum through intestinal branches, arcades and vasa recta.",
 "Lymph passes through juxta-intestinal, intermediate and central nodes."
];

const SECTIONS = [
  { title: "General features", summary: "Second part of the small intestine · 5–6 m · absorption", detail: "The jejunum is proximal and the ileum distal. There is no clear anatomical border between them. The jejuno-ileum follows the duodenum at the duodenojejunal angle and ends at the ileocecal valve. It is mobile and occupies the inframesocolic compartment." },
  { title: "External anatomy & fixation", summary: "About 16 loops · jejunum left/transverse · ileum right/vertical", detail: "The loops are U-shaped. Each has two convex faces and two borders: a free convex border and a mesenteric concave border. Fixity is provided by the duodenojejunal angle, the ileocecal junction and the mesentery. The Meckel diverticulum is a 4–8 cm remnant on the free ileal border, about 80 cm from the ileocecal angle." },
  { title: "Mesentery & root", summary: "Double peritoneal fold · fan-shaped · root about 15 cm", detail: "The mesentery links the loops to the posterior abdominal wall and carries their vasculonervous pedicle. Its root runs obliquely from the duodenojejunal angle to the ileocecal junction. It crosses the uncinate process, D3, IVC, right ureter and right gonadal vessels, in that order." },
  { title: "Anatomical relations", summary: "Anterior, posterior, superior, inferior, right and left", detail: "Posterior: posterior abdominal wall, aorta, IVC, kidneys, ureters and inframesocolic duodeno-pancreatic block. Anterior: greater omentum and anterior abdominal wall. Superior: transverse colon and mesocolon. Inferior: sigmoid colon and pelvic organs. Right: ascending colon and caecum. Left: descending colon." },
  { title: "Vascularisation", summary: "SMA → intestinal branches → arcades → vasa recta", detail: "The superior mesenteric artery gives intestinal branches that travel within the mesentery and form first-, second- and third-order arcades. Terminal arcades give parallel vessels and vasa recta. Venous drainage follows the arteries, reaches the superior mesenteric vein and joins the spleno-mesenteric trunk to form the portal vein." },
  { title: "Lymphatics & innervation", summary: "Juxta-intestinal → intermediate → central nodes · superior mesenteric plexus", detail: "Lymph passes through juxta-intestinal, intermediate and central nodes, then mesenteric and pre-/lateral-aortic nodes before reaching the cisterna chyli. Sympathetic and parasympathetic fibres arrive from the superior mesenteric plexus, an extension of the celiac plexus." },
];

function normalizeAnswer(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function formatTime(value: number) {
  return Math.floor(value / 60).toString().padStart(2, "0") + ":" + (value % 60).toString().padStart(2, "0");
}
function letterPattern(answer: string, lettersPerWord: number) {
  return answer.split(/(\s+)/).map((word) => {
    if (!word.trim()) return word;
    return Array.from(word).map((character, index) => {
      if (!/[a-z0-9]/i.test(character)) return character;
      return index < lettersPerWord ? character : "_";
    }).join("");
  }).join("");
}
function playTone(success: boolean, enabled: boolean) {
  if (!enabled || typeof window === "undefined" || !window.AudioContext) return;
  try {
    const ctx = new window.AudioContext();
    const notes = success ? [587.33, 739.99, 880] : [220, 196];
    notes.forEach((hz, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const at = ctx.currentTime + index * (success ? 0.09 : 0.07);
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(success ? 0.045 : 0.022, at + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.17);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(at); osc.stop(at + 0.18);
    });
    window.setTimeout(() => void ctx.close(), 600);
  } catch { /* Audio is optional. */ }
}

export default function Lesson7Experience() {
  const [page, setPage] = useState<Page>("explore");
  const [selectedStructure, setSelectedStructure] = useState("jejunum");
  const [level, setLevel] = useState<Level>("Basics");
  const [mode, setMode] = useState<Mode>("type");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [hintLevel, setHintLevel] = useState(0);
  const [showLabels, setShowLabels] = useState(false);
  const [handMode, setHandMode] = useState(false);
  const [hiddenStructures, setHiddenStructures] = useState<string[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sound, setSound] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [sessionQuestions, setSessionQuestions] = useState<Question[]>([]);
  const [requeuedIds, setRequeuedIds] = useState<string[]>([]);
  const [recallRatings, setRecallRatings] = useState({ again: 0, hard: 0, solid: 0 });
  const [showSessionSummary, setShowSessionSummary] = useState(false);
  const [search, setSearch] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [expandedSystem, setExpandedSystem] = useState("digestive");
  const [activeTool, setActiveTool] = useState<LearningTool | null>(null);
  const [rightTab, setRightTab] = useState<"lesson" | "practice" | "tools">("lesson");
  const [relationIndex, setRelationIndex] = useState(0);
  const [relationChoice, setRelationChoice] = useState<number | null>(null);
  const [pathwayId, setPathwayId] = useState("arterial");
  const [pathwaySegmentIndex, setPathwaySegmentIndex] = useState(0);
  const [viewerMode, setViewerMode] = useState<"surface" | "ct">("surface");
  const [teachBackText, setTeachBackText] = useState("");
  const [reviewState, setReviewState] = useState<Record<string, { due: number; interval: number; reviews: number }>>({});
  const [reviewSaved, setReviewSaved] = useState(false);
  const [activeSection, setActiveSection] = useState(0);
  const [viewerStatus, setViewerStatus] = useState("Loading model…");
  const inputRef = useRef<HTMLInputElement>(null);
  const nextTimer = useRef<number | null>(null);
  const allQuestions = SETS[level];
  const sourceQuestions = mode === "find" ? allQuestions.filter((item) => Boolean(item.targetId)) : allQuestions;
  const questions = sessionQuestions.length ? sessionQuestions : sourceQuestions;
  const question = questions[questionIndex] || questions[0];
  const selectedMeta = LESSON7_STRUCTURES.find((item) => item.id === selectedStructure) || LESSON7_STRUCTURES[0];
  const currentRelation = RELATION_CHALLENGES[relationIndex % RELATION_CHALLENGES.length];
  const currentPathway = ANATOMICAL_PATHWAYS.find((item) => item.id === pathwayId) || ANATOMICAL_PATHWAYS[0];
  const currentPathwayStep = currentPathway.steps[pathwaySegmentIndex] || currentPathway.steps[0];
  const pathwayMeshId = currentPathwayStep?.structureId || null;
  const reviewDueCount = Object.values(reviewState).filter((item) => item.due <= Date.now()).length;

  const filteredStructures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LESSON7_STRUCTURES.filter((item) => !q || (item.label + " " + item.group).toLowerCase().includes(q));
  }, [search]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("bams-anatomy-review-v1");
      if (saved) setReviewState(JSON.parse(saved));
    } catch { /* Review scheduling remains usable for this session if storage is unavailable. */ }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("bams-anatomy-review-v1", JSON.stringify(reviewState));
    } catch { /* Storage may be disabled by the browser. */ }
  }, [reviewState]);

  useEffect(() => {
    if (page !== "play") return;
    const timer = window.setInterval(() => setElapsed((v) => v + 1), 1000);
    return () => window.clearInterval(timer);
  }, [page]);

  useEffect(() => () => {
    if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
  }, []);

  useEffect(() => {
    const exitCT = () => setViewerMode("surface");
    window.addEventListener("bams:ct-exit", exitCT);
    return () => window.removeEventListener("bams:ct-exit", exitCT);
  }, []);

  const openPractice = (nextMode: Mode, nextLevel: Level = level) => {
    if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
    setMode(nextMode);
    setLevel(nextLevel);
    setSessionQuestions(nextMode === "find" ? SETS[nextLevel].filter((item) => Boolean(item.targetId)) : SETS[nextLevel]);
    setRequeuedIds([]);
    setRecallRatings({ again: 0, hard: 0, solid: 0 });
    setShowSessionSummary(false);
    setQuestionIndex(0);
    setTyped("");
    setFeedback(null);
    setAnswerRevealed(false);
    setHintLevel(0);
    setElapsed(0);
    setStreak(0);
    setCorrect(0);
    setHiddenStructures([]);
    setPage("play");
    window.setTimeout(() => inputRef.current?.focus(), 100);
  };

  const moveNext = () => {
    if (questionIndex + 1 >= questions.length) {
      setShowSessionSummary(true);
      return;
    }
    setQuestionIndex((v) => v + 1);
    setTyped("");
    setFeedback(null);
    setAnswerRevealed(false);
    setHintLevel(0);
    window.setTimeout(() => inputRef.current?.focus(), 80);
  };

  const advanceHint = () => setHintLevel((current) => current >= 5 ? 0 : current + 1);
  const hintLabel = hintLevel === 0 ? "Hint" : hintLevel === 1 ? "Reveal letters" : hintLevel >= 5 ? "Hide hint" : "More letters";

  const revealAnswer = () => {
    if (feedback === "correct" || answerRevealed) return;
    if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
    setFeedback(null);
    setTyped(question.answer);
    setAnswerRevealed(true);
    setHintLevel(0);
    setStreak(0);
  };

  const markCorrect = () => {
    if (feedback === "correct" || answerRevealed) return;
    setFeedback("correct");
    setCorrect((v) => v + 1);
    setStreak((v) => v + 1);
    playTone(true, sound);
    if (nextTimer.current !== null) window.clearTimeout(nextTimer.current);
  };

  const rateRecall = (rating: "again" | "hard" | "solid") => {
    if (!question) return;
    setRecallRatings((current) => ({ ...current, [rating]: current[rating] + 1 }));
    const shouldRetry = rating === "again" && !requeuedIds.includes(question.id);
    if (shouldRetry) {
      setSessionQuestions((current) => [...current, question]);
      setRequeuedIds((current) => [...current, question.id]);
    }
    setFeedback(null);
    setAnswerRevealed(false);
    setTyped("");
    setHintLevel(0);
    // If the final prompt is sent back for another pass, jump to that new
    // queue item instead of showing the completion screen prematurely.
    if (shouldRetry && questionIndex + 1 >= questions.length) {
      setQuestionIndex(questionIndex + 1);
      window.setTimeout(() => inputRef.current?.focus(), 80);
    } else {
      moveNext();
    }
  };

  const markWrong = () => {
    if (answerRevealed) return;
    setFeedback("wrong");
    setStreak(0);
    playTone(false, sound);
  };

  const checkTyped = (event: React.FormEvent) => {
    event.preventDefault();
    if (!typed.trim() || feedback === "correct" || answerRevealed) return;
    const acceptable = [question.answer, ...(question.accepted || [])].map(normalizeAnswer);
    if (acceptable.includes(normalizeAnswer(typed))) markCorrect();
    else markWrong();
  };

  const chooseAnswer = (answer: string) => {
    setTyped(answer);
    const acceptable = [question.answer, ...(question.accepted || [])].map(normalizeAnswer);
    if (acceptable.includes(normalizeAnswer(answer))) markCorrect();
    else markWrong();
  };

  const handleModelPick = (id: string) => {
    setSelectedStructure(id);
    if (page === "play" && mode === "find" && feedback !== "correct" && !answerRevealed) {
      if (id === question.targetId) markCorrect();
      else markWrong();
    }
  };

  const toggleSelectedVisibility = () => setHiddenStructures((current) =>
    current.includes(selectedStructure)
      ? current.filter((id) => id !== selectedStructure)
      : [...current, selectedStructure]
  );
  const selectedIsHidden = hiddenStructures.includes(selectedStructure);

  const currentOptions = question.options || [
    question.answer,
    ...LESSON7_STRUCTURES.filter((item) => item.id !== question.targetId).slice(0, 3).map((item) => item.label),
  ].sort((a, b) => (a === question.answer ? -1 : b === question.answer ? 1 : a.localeCompare(b)));

  const practiceTarget = question.targetId || null;
  const playViewerMode = mode === "find" ? "find" : question.targetId ? "type" : "explore";

  return (
    <div className="l7-app">
      {page === "explore" ? (libraryOpen ? (
        <div className="anatomy-library">
          <header className="anatomy-library-bar"><div className="l7-brand"><div className="l7-brand-mark">B</div><span>BAMS</span><small>ANATOMY LAB</small></div><span className="anatomy-library-label">STANDALONE ANATOMY WORKSPACE</span></header>
          <main className="anatomy-library-main">
            <div className="anatomy-library-intro"><span className="l7-caption-kicker">THE ANATOMY LIBRARY</span><h1>Explore the human body.</h1><p>Choose a body system, open a unit, and learn through interactive anatomy and active recall.</p><div className="anatomy-library-count"><strong>10</strong><span>body systems</span><i /> <strong>1</strong><span>interactive lesson prototype</span></div></div>
            <div className="anatomy-system-list">
              {ANATOMY_SYSTEMS.map((system, index) => <section className={"anatomy-system " + (expandedSystem === system.id ? "expanded" : "")} key={system.id}>
                <button className="anatomy-system-head" onClick={() => setExpandedSystem(expandedSystem === system.id ? "" : system.id)}><span className="anatomy-system-number">{String(index + 1).padStart(2, "0")}</span><span className="anatomy-system-copy"><strong>{system.name}</strong><small>{system.subtitle}</small></span><span className={system.status === "available" ? "anatomy-system-status ready" : "anatomy-system-status"}>{system.status === "available" ? "Prototype available" : "Content being built"}</span><ChevronDown size={16} /></button>
                {expandedSystem === system.id && <div className="anatomy-unit-list">{system.units.map((unit, unitIndex) => <button key={unit} className={system.id === "digestive" && unit === "Small intestine" ? "anatomy-unit active" : "anatomy-unit"} onClick={() => { if (system.id === "digestive" && unit === "Small intestine") { setLibraryOpen(false); setActiveSection(0); } }}><span>{String(unitIndex + 1).padStart(2, "0")}</span><strong>{unit}</strong>{system.id === "digestive" && unit === "Small intestine" ? <><small>Jejuno-ileum & mesentery</small><ArrowRight size={15} /></> : <small>{system.status === "available" ? "Unit overview" : "Coming as content is added"}</small>}</button>)}</div>}
              </section>)}
            </div>
            <p className="anatomy-library-footnote">The library structure is ready to grow. Only the jejuno-ileum lesson is currently connected to an interactive 3D model and practice set.</p>
          </main>
        </div>
      ) : (
        <div className={"l7-explore-shell" + (viewerMode === "ct" ? " ct-dedicated-mode" : "")}>
          <header className="l7-global-bar">
            <div className="l7-brand"><div className="l7-brand-mark">B</div><span>BAMS</span><small>ANATOMY LAB</small></div>
            <div className="l7-global-path"><button className="anatomy-back-library" onClick={() => setLibraryOpen(true)}><LibraryBig size={13} /> All systems</button><ChevronRight size={12} /><span>DIGESTIVE SYSTEM</span><ChevronRight size={12} /><strong>Jejuno-ileum & mesentery</strong></div>
            <div className="l7-global-actions"><span className="l7-live-status"><i />{viewerStatus.startsWith("3D anatomy ready") || viewerStatus.startsWith("Ready") ? "3D model ready" : "Anatomy workspace"}</span><button className="l7-primary" onClick={() => openPractice("type", level)}>Start learning <ArrowRight size={14} /></button></div>
          </header>
          <aside className="l7-sidebar">
            <div className="l7-sidebar-heading"><span>YOUR COURSE</span><strong>Digestive anatomy</strong><small>Second year · Anatomy</small></div>
            <label className="l7-search"><Search size={14} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a structure" /></label>
            {search.trim() && <div className="l7-search-results">{filteredStructures.map((item) => <button key={item.id} onClick={() => { setSelectedStructure(item.id); setSearch(""); }}>{item.label}<small>{item.group}</small></button>)}</div>}
            <div className="l7-course-tree">
              <div className="l7-tree-title"><span>UNIT 04</span><span>SMALL INTESTINE</span></div>
              <div className="l7-current-lesson"><span className="l7-lesson-index">07</span><div><strong>Jejuno-ileum</strong><small>& mesentery</small></div><span className="l7-current-dot" /></div>
              <div className="l7-tree-divider"></div>
              <div className="l7-topic-heading">LESSON CONTENTS <small>6 TOPICS</small></div>
              <nav className="l7-topic-list">
                {SECTIONS.map((section, index) => (
                  <button className={(activeSection === index ? "l7-topic-row active" : "l7-topic-row") + " tone-" + (index + 1)} key={section.title} onClick={() => setActiveSection(index)}>
                    <span className="l7-topic-index">{String(index + 1).padStart(2, "0")}</span>
                    <span>{section.title}</span>
                    {activeSection === index && <span className="l7-topic-active-mark" />}
                  </button>
                ))}
              </nav>
            </div>
            <div className="l7-sidebar-bottom">
              <div className="l7-model-key"><span className="l7-key-dot intestine" />Intestinal structures<span className="l7-key-dot vessel" />Vessels</div>
              <a href="https://github.com/jokojkdtjyt/bams-anatomy-lab/blob/main/ATTRIBUTION.md" target="_blank" rel="noreferrer">Model credits & licences <ArrowRight size={11} /></a>
            </div>
          </aside>

          <main className="l7-explore-main">
            <header className="l7-explore-header">
              <div><div className="l7-crumb">LESSON 07 <span>·</span> SMALL INTESTINE</div><h1>Jejuno-ileum <em>& mesentery</em></h1><p>Explore the loops, their mesentery and the structures around them.</p></div>
              <div className="l7-header-actions"><span className="l7-lesson-progress">6 TOPICS <i /> 17 MODEL PARTS</span><button className="l7-icon-action" onClick={() => setSettingsOpen((v) => !v)} aria-label="Settings"><Settings size={17} /></button></div>
            </header>

            <section className={"l7-model-stage" + (viewerMode === "ct" ? " ct-mode-active ct-dedicated-stage" : "")}>
              <div className="l7-viewer-switch"><button className={viewerMode === "surface" ? "active" : ""} onClick={() => setViewerMode("surface")}>3D anatomy</button><button className={viewerMode === "ct" ? "active" : ""} onClick={() => setViewerMode("ct")}>CT Explorer <span>NEW</span></button></div>
              {viewerMode === "surface" ? <>
              <div className="l7-model-topline"><span className="l7-load-dot" />{viewerStatus}</div>
              <div className="l7-model-tools">
                <button className={handMode ? "active" : ""} onClick={() => setHandMode((value) => !value)} aria-pressed={handMode}><Hand size={14} />{handMode ? "Hand: move" : "Hand"}</button>
                <button onClick={toggleSelectedVisibility}><EyeOff size={14} />{selectedIsHidden ? "Show selected" : "Hide selected"}</button>
                <button onClick={() => setHiddenStructures([])} disabled={hiddenStructures.length === 0}><Eye size={14} />Show all{hiddenStructures.length ? " (" + hiddenStructures.length + ")" : ""}</button>
                <button className={showLabels ? "active" : ""} onClick={() => setShowLabels((value) => !value)} aria-pressed={showLabels}><Tags size={14} />{showLabels ? "Hide names" : "Show names"}</button>
              </div>
              <ZAnatomyLessonViewer focusId={activeTool === "pathways" ? pathwayMeshId : selectedStructure} mode="explore" showLabels={showLabels} handMode={handMode} hiddenIds={hiddenStructures} highlightIds={activeTool === "pathways" && pathwayMeshId ? [pathwayMeshId] : []} highlightColor={currentPathway.color} onPick={handleModelPick} onStatus={setViewerStatus} className="l7-viewer-explore" />
              <div className="l7-model-help">Drag to turn · Scroll to zoom · Select a structure to inspect</div>
              </> : <CTExplorer />}
            </section>

            <div className="l7-model-caption">
              <div><span className="l7-caption-kicker">SELECTED STRUCTURE</span><strong>{selectedMeta.label}</strong><p>{selectedMeta.description}</p></div>
              <button onClick={() => openPractice("type", level)}>Practice this part <ArrowRight size={14} /></button>
            </div>
          </main>

          <aside className="l7-right-panel">
            <nav className="l7-right-tabs" aria-label="Learning workspace">
              <button className={rightTab === "lesson" ? "active" : ""} onClick={() => setRightTab("lesson")} aria-pressed={rightTab === "lesson"}>Lesson</button>
              <button className={rightTab === "practice" ? "active" : ""} onClick={() => setRightTab("practice")} aria-pressed={rightTab === "practice"}>Practice</button>
              <button className={rightTab === "tools" ? "active" : ""} onClick={() => setRightTab("tools")} aria-pressed={rightTab === "tools"}>Study tools</button>
            </nav>
            {rightTab === "lesson" && <>
            <div className="l7-reader-head">
              <span className="l7-caption-kicker">NOW EXPLORING <b>{String(activeSection + 1).padStart(2, "0")} / 06</b></span>
              <h2>{SECTIONS[activeSection].title}</h2>
              <p>{SECTIONS[activeSection].summary}</p>
              <div className={"l7-reader-rule tone-" + (activeSection + 1)} />
            </div>
            <div className="l7-reader-notes">
              <span className="l7-caption-kicker">FROM YOUR COURSE</span>
              <p>{SECTIONS[activeSection].detail}</p>
            </div>
            <div className="l7-depth-area">
              <div className="l7-depth-heading"><span className="l7-caption-kicker">LEARNING DEPTH</span><span>Choose your detail</span></div>
              <div className="l7-depth-tabs">
                {(["Basics","Detailed","Advanced"] as Level[]).map((value) => <button className={level === value ? "active" : ""} key={value} onClick={() => setLevel(value)}>{value}</button>)}
              </div>
              <p className="l7-depth-description">{LEVEL_DESCRIPTIONS[level]}</p>
            </div>

            </>}
            {rightTab === "practice" && <>
            <div className="l7-practice-panel">
              <div className="l7-practice-title"><strong>Try it yourself</strong><span>3 ways to learn</span></div>
              <div className="l7-mode-links">
                <button onClick={() => openPractice("type", level)}><span className="mode-mark type" /><span><strong>Name it</strong><small>Recall the structure</small></span><ArrowRight size={14} /></button>
                <button onClick={() => openPractice("find", level)}><span className="mode-mark find" /><span><strong>Find it</strong><small>Pick it in 3D</small></span><ArrowRight size={14} /></button>
                <button onClick={() => openPractice("choose", level)}><span className="mode-mark choose" /><span><strong>Test yourself</strong><small>Check your understanding</small></span><ArrowRight size={14} /></button>
              </div>
            </div>

            </>}
            {rightTab === "tools" && <>
            <div className="anatomy-tools">
              <div className="anatomy-tools-heading"><span className="l7-caption-kicker">ACTIVE ANATOMY TOOLS</span><small>Practice beyond naming</small></div>
              <div className="anatomy-tool-grid">
                <button className={activeTool === "relations" ? "selected" : ""} onClick={() => { setActiveTool(activeTool === "relations" ? null : "relations"); setRelationChoice(null); }}><Network size={15}/><span><strong>Relations</strong><small>Position & neighbours</small></span></button>
                <button className={activeTool === "pathways" ? "selected" : ""} onClick={() => setActiveTool(activeTool === "pathways" ? null : "pathways")}><GitBranch size={15}/><span><strong>Pathways</strong><small>Vessels, lymph, nerves</small></span></button>
                <button className={activeTool === "teachback" ? "selected" : ""} onClick={() => setActiveTool(activeTool === "teachback" ? null : "teachback")}><BookOpen size={15}/><span><strong>Teach-back</strong><small>Explain from memory</small></span></button>
                <button className={activeTool === "revision" ? "selected" : ""} onClick={() => setActiveTool(activeTool === "revision" ? null : "revision")}><BrainCircuit size={15}/><span><strong>Smart revision</strong><small>{reviewDueCount} due to review</small></span></button>
              </div>
              {activeTool === "relations" && <div className="anatomy-tool-panel">
                <div className="anatomy-tool-panel-head"><strong>Relations trainer</strong><span>{relationIndex + 1} / {RELATION_CHALLENGES.length}</span></div>
                <p>{currentRelation.prompt}</p>
                <div className="anatomy-tool-options">{currentRelation.options.map((option,index) => <button key={option} disabled={relationChoice !== null} className={relationChoice === index ? (index === currentRelation.answer ? "right" : "wrong") : relationChoice !== null && index === currentRelation.answer ? "right" : ""} onClick={() => setRelationChoice(index)}><span>{String.fromCharCode(65+index)}</span>{option}</button>)}</div>
                {relationChoice !== null && <div className="anatomy-tool-feedback"><strong>{relationChoice === currentRelation.answer ? "Correct." : "Not quite."}</strong> {currentRelation.why}<button onClick={() => { setRelationIndex((v) => (v + 1) % RELATION_CHALLENGES.length); setRelationChoice(null); }}>Next relation <ArrowRight size={12}/></button></div>}
              </div>}
              {activeTool === "pathways" && <div className="anatomy-tool-panel">
                <div className="anatomy-tool-panel-head"><strong>Anatomical pathways</strong><span>Jejuno-ileum</span></div>
                <div className="anatomy-pathway-tabs">{ANATOMICAL_PATHWAYS.map(item => <button className={pathwayId === item.id ? "active" : ""} key={item.id} onClick={() => {setPathwayId(item.id);setPathwaySegmentIndex(0);}}>{item.title.split(" ")[0]}</button>)}</div>
                <h4>{currentPathway.title}</h4><small>{currentPathway.subtitle}</small>
                <ol className="anatomy-pathway-steps">{currentPathway.steps.map((step,index)=><li key={step.label}><button className={pathwaySegmentIndex === index ? "selected" : ""} onClick={() => {setPathwaySegmentIndex(index);if(step.structureId)setSelectedStructure(step.structureId);}}><span>{index+1}</span><strong>{step.label}</strong><em>{step.structureId ? "3D mapped" : "Study step"}</em></button></li>)}</ol>
                <p className="anatomy-pathway-note">{currentPathway.note}</p>
                <p className="anatomy-pathway-active" style={{borderColor:currentPathway.color}}>{pathwayMeshId ? "Highlighted on model: " + currentPathwayStep.label : "Not separately mapped in the current 3D model: " + currentPathwayStep.label}</p>
              </div>}
              {activeTool === "teachback" && <div className="anatomy-tool-panel">
                <div className="anatomy-tool-panel-head"><strong>Teach-back</strong><span>Recall without looking</span></div>
                <p>Explain the mesentery and its root in your own words. Include its attachments, direction and the structures it crosses.</p>
                <textarea className="anatomy-teachback-input" value={teachBackText} onChange={(e) => setTeachBackText(e.target.value)} placeholder="Start explaining from memory..." rows={5}/>
                <div className="anatomy-teachback-check"><strong>Self-check your explanation</strong>{TEACH_BACK_POINTS.slice(1,4).map(point=><label key={point}><input type="checkbox"/><span>{point}</span></label>)}</div>
                <small className="anatomy-tool-disclaimer">This is a self-assessment checklist, not automated grading. Compare your explanation with the lesson notes.</small>
              </div>}
              {activeTool === "revision" && <div className="anatomy-tool-panel">
                <div className="anatomy-tool-panel-head"><strong>Smart revision</strong><span>{reviewDueCount} due now</span></div>
                <p>Schedule this lesson for another retrieval session. Your schedule is saved in this browser.</p>
                <div className="anatomy-review-buttons">
                  {[{label:"Again",days:0,interval:1},{label:"Hard",days:1,interval:2},{label:"Good",days:3,interval:4},{label:"Easy",days:7,interval:7}].map(item=><button key={item.label} onClick={() => { const previous=reviewState["jejunum-lesson"]?.interval || 1; const interval=item.label==="Again"?1:item.label==="Hard"?Math.max(1,previous+1):item.label==="Good"?Math.max(3,previous*2):Math.max(7,previous*3); const due=Date.now()+item.days*86400000; setReviewState(v=>({...v,"jejunum-lesson":{due,interval,reviews:(v["jejunum-lesson"]?.reviews||0)+1}})); setReviewSaved(true); }}><strong>{item.label}</strong><small>{item.days===0?"Today":item.days+" days"}</small></button>)}
                </div>
                {reviewSaved && <p className="anatomy-review-saved"><Check size={13}/> Review scheduled. {reviewState["jejunum-lesson"] ? new Date(reviewState["jejunum-lesson"].due).toLocaleDateString() : ""}</p>}
                <small className="anatomy-tool-disclaimer">Simple interval scheduling for this browser; it is not yet synced across devices or accounts.</small>
              </div>}
            </div>

            </>}
            <div className="l7-reader-footer"><span>LEARN BY LOOKING. REMEMBER BY DOING.</span><Sparkles size={13} /></div>
          </aside>
        </div>
      )) : (
        <div className="l7-play-screen" data-mode={mode}>
          <header className="l7-play-header">
            <button className="l7-exit" onClick={() => { setPage("explore"); setFeedback(null); }}><X size={17} /><span>Exit</span></button>
            <div className="l7-play-title"><span className="l7-live-dot" /><div><strong>Jejuno-ileum · {level} · {mode === "type" ? "Type it" : mode === "find" ? "Find it" : "Test it"}</strong><small>Digestive anatomy · Lesson 7</small></div></div>
            <div className="l7-play-stats"><span><Flame size={15} />{streak}</span><span><Focus size={15} />{questionIndex + (feedback === "correct" ? 1 : 0)} / {questions.length}</span><span><Clock3 size={15} />{formatTime(elapsed)}</span><button className="l7-play-setting" onClick={() => setSettingsOpen((v) => !v)} aria-label="Settings"><Settings size={16} /></button></div>
          </header>
          <div className="l7-play-progress"><span style={{ width: ((questionIndex + (feedback === "correct" ? 1 : 0)) / questions.length * 100) + "%" }} /></div>
          <div className="l7-play-model">
            <ZAnatomyLessonViewer focusId={practiceTarget} mode={playViewerMode} handMode={handMode} onPick={handleModelPick} onStatus={setViewerStatus} className="l7-viewer-play" />
            <button className={handMode ? "l7-play-hand active" : "l7-play-hand"} onClick={() => setHandMode((value) => !value)}><Hand size={14} />{handMode ? "Hand: move" : "Hand"}</button>
            <div className="l7-play-model-hint">{handMode ? "Drag to move the view · Scroll to zoom · Right-drag to rotate" : "Drag to rotate · Scroll to zoom · Select a structure"}</div>
          </div>
          <section className="l7-answer-area">
            <div className="l7-question-context">{question.context}</div>
            <div className="l7-question-prompt">{mode === "type" ? question.prompt : mode === "find" ? "Find the " + question.answer : question.targetId ? "Which structure is highlighted?" : question.prompt}</div>
            {(mode === "type" || answerRevealed) && (
              <form className="l7-type-form" onSubmit={checkTyped}>
                <input ref={inputRef} value={typed} onChange={(e) => { setTyped(e.target.value); if (feedback === "wrong") setFeedback(null); }} placeholder="Type the anatomical name" autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={feedback === "correct"} />
                <button type="submit" disabled={!typed.trim() || feedback === "correct"} aria-label="Check answer"><ArrowRight size={18} /></button>
              </form>
            )}
            {mode === "choose" && !answerRevealed && <div className="l7-choice-list">{(question.options || currentOptions).slice(0, 4).map((option, index) => <button key={option} onClick={() => chooseAnswer(option)} disabled={feedback === "correct" || answerRevealed}><span className="l7-choice-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span></button>)}</div>}
            {mode === "find" && !answerRevealed && <div className="l7-find-line"><Focus size={16} /><span>Click the requested structure in the floating model.</span></div>}
            {feedback && <div className={feedback === "correct" ? "l7-feedback good" : "l7-feedback bad"}>{feedback === "correct" ? <Check size={16} /> : <X size={16} />}<div><strong>{feedback === "correct" ? "Correct!" : "Not quite. Try again."}</strong>{feedback === "correct" && <p>{question.explanation}</p>}</div></div>}
            {answerRevealed && <div className="l7-feedback revealed-answer"><Eye size={18} /><div><strong>Answer revealed</strong><p>{question.explanation}</p><small>Shown in the answer field above · not counted as correct.</small></div></div>}
            {(feedback === "correct" || answerRevealed) && <div className="l7-recall-checkpoint"><div><strong>How well did you retrieve it?</strong><small>Your rating shapes this session. “Again” brings it back once.</small></div><div className="l7-recall-buttons"><button className="again" onClick={() => rateRecall("again")}>Again</button><button className="hard" onClick={() => rateRecall("hard")}>Hard</button><button className="solid" onClick={() => rateRecall("solid")}>Solid <Check size={13} /></button></div></div>}
            {hintLevel > 0 && <div className="l7-hint"><CircleHelp size={16} /><div className="l7-hint-copy">{hintLevel === 1 ? <><strong>Clue</strong><span>{question.hint}</span></> : <><strong>Letter clue</strong><span className="l7-letter-pattern">{letterPattern(question.answer, hintLevel - 1)}</span><small>Underscores show the letters still hidden.</small></>}</div></div>}
            <div className="l7-answer-bottom"><span>{questionIndex + 1} / {questions.length}</span><div className="l7-bottom-actions">{!answerRevealed && feedback !== "correct" ? <><button className="l7-hint-button" onClick={advanceHint}><CircleHelp size={16} />{hintLabel}{hintLevel > 0 && <small>{hintLevel}/5</small>}</button><button className="l7-show-answer" onClick={revealAnswer}><Eye size={16} />Show answer</button><button onClick={moveNext}>Skip <ArrowRight size={15} /></button></> : <span className="l7-next-auto">Rate your recall to continue</span>}</div></div>
            <div className="l7-bottom-progress"><span style={{ width: ((questionIndex + 1) / questions.length * 100) + "%" }} /></div>
          </section>
          {showSessionSummary && <div className="l7-session-summary"><div className="l7-session-card"><span className="l7-caption-kicker">SESSION COMPLETE</span><h2>Good work. Now make it stick.</h2><p>You completed {questions.length} prompts in {formatTime(elapsed)}.</p><div className="l7-session-metrics"><div><strong>{correct}</strong><small>Correct answers</small></div><div><strong>{recallRatings.solid}</strong><small>Solid recall</small></div><div><strong>{recallRatings.hard}</strong><small>Hard recall</small></div><div><strong>{recallRatings.again}</strong><small>Needs another pass</small></div></div><p className="l7-session-note">{requeuedIds.length ? `${requeuedIds.length} difficult prompt${requeuedIds.length===1?" was":"s were"} brought back once during this session.` : "No prompts needed an extra retry. Keep the momentum."}</p><button className="l7-primary" onClick={() => { setShowSessionSummary(false); setPage("explore"); }}>Back to lesson <ArrowRight size={14} /></button></div></div>}
          {settingsOpen && <div className="l7-settings-popover"><div className="l7-settings-head"><strong>Session settings</strong><button onClick={() => setSettingsOpen(false)}><X size={14} /></button></div><button onClick={() => setSound((v) => !v)}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}{sound ? "Sound on" : "Sound off"}</button><button onClick={advanceHint}><CircleHelp size={15} />{hintLabel}</button><button onClick={() => { setTyped(""); setFeedback(null); setAnswerRevealed(false); setHintLevel(0); setQuestionIndex(0); setElapsed(0); setStreak(0); setCorrect(0); }}><RotateCcw size={15} />Restart round</button></div>}
        </div>
      )}
      {settingsOpen && page === "explore" && <div className="l7-settings-popover l7-explore-settings"><div className="l7-settings-head"><strong>Workspace settings</strong><button onClick={() => setSettingsOpen(false)}><X size={14} /></button></div><button onClick={() => setSound((v) => !v)}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}{sound ? "Sound on" : "Sound off"}</button><div className="l7-setting-note">Camera, labels and attribution are managed in the anatomy viewer.</div></div>}
    </div>
  );
}
