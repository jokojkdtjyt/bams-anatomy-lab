import type { Question } from "../content";
import type { Lesson, LessonStructure } from "../types";

// Written from "Anatomy of the pharynx", General Anatomy Laboratory, Algiers.
// Exam points: UEI 2 exam of 03/12/2026 and earlier years. The exam questions themselves stay in BAMS.
// The source model places the palatine tonsils too high, so ours (tools/make_parts.py) are used instead.

const BONE = "#e3d6b8";
const CARTILAGE = "#c9d6d2";
const ARTERY = "#c9342f";
const VEIN = "#3f6fb5";
const NERVE = "#dcb72f";
const BEHIND: [number, number, number] = [0.25, 0.1, -1];
const SIDE: [number, number, number] = [1, 0.08, 0.3];
const FRONT_SIDE: [number, number, number] = [0.8, 0.15, 0.8];

const structures: LessonStructure[] = [
  { id: "nasopharynx", label: "Nasopharynx", group: "The three levels", description: "Also called rhinopharynx or cavum. Behind the nasal cavities, from the base of the skull to the soft palate.", color: "#e0a08c", layer: 2, side: SIDE },
  { id: "oropharynx", label: "Oropharynx", group: "The three levels", description: "Behind the oral cavity, from the soft palate to the upper border of the epiglottis.", color: "#d0766a", layer: 2, side: SIDE },
  { id: "laryngopharynx", label: "Laryngopharynx", group: "The three levels", description: "Also called hypopharynx. Behind the larynx, from the upper border of the epiglottis to the lower border of the cricoid.", color: "#a85a72", layer: 2, side: SIDE },
  { id: "superior-constrictor", label: "Superior constrictor", group: "Muscles", description: "The highest of the three constrictors.", color: "#c4675a", layer: 1, side: BEHIND },
  { id: "middle-constrictor", label: "Middle constrictor", group: "Muscles", description: "Fans out from the hyoid bone to the median raphe.", color: "#b8504a", layer: 1, side: BEHIND },
  { id: "inferior-constrictor", label: "Inferior constrictor", group: "Muscles", description: "The lowest constrictor. Its lowest fibres close the entrance of the oesophagus.", color: "#d17b68", layer: 1, side: BEHIND },
  { id: "stylopharyngeus", label: "Stylopharyngeus", group: "Muscles", description: "An elevator: it lifts the pharynx and the larynx.", color: "#8f4a66", layer: 2, side: BEHIND },
  { id: "palatopharyngeus", label: "Palatopharyngeus", group: "Muscles", description: "An elevator. It raises the posterior pillar of the soft palate.", color: "#a5607f", layer: 2, side: BEHIND },
  { id: "soft-palate", label: "Soft palate", group: "Landmarks", description: "Floor of the nasopharynx and roof of the oropharynx.", color: "#d98a94" },
  { id: "epiglottis", label: "Epiglottis", group: "Landmarks", description: "Its upper border separates the oropharynx from the laryngopharynx.", color: "#e6c86e", layer: 3 },
  { id: "hyoid", label: "Hyoid bone", group: "Landmarks", description: "The lateral relations change above and below it.", color: BONE },
  { id: "thyroid-cartilage", label: "Thyroid cartilage", group: "Landmarks", description: "The large cartilage of the larynx. It is not the lower limit of the pharynx.", color: CARTILAGE, front: true },
  { id: "cricoid", label: "Cricoid cartilage", group: "Landmarks", description: "Its lower border, at C6, is where the pharynx ends.", color: "#9fc0b8" },
  { id: "cervical-spine", label: "Cervical spine, C1 to C6", group: "Landmarks", description: "Behind the pharynx. C2 and C3 face the oropharynx.", color: BONE, rest: 0.45 },
  { id: "skull-base", label: "Base of the skull", group: "Landmarks", description: "The upper limit. The pharynx hangs from it.", color: BONE, front: true, rest: 0.1 },
  { id: "nasal-cavity", label: "Nasal cavities", group: "Neighbours", description: "They open into the nasopharynx through the choanae.", color: "#e3b8a4" },
  { id: "auditory-tube", label: "Auditory tube", group: "Neighbours", description: "Also called Eustachian tube. It joins the lateral wall of the nasopharynx to the middle ear.", color: "#7fae9a", side: BEHIND },
  { id: "tongue", label: "Tongue", group: "Neighbours", description: "In the oral cavity, in front of the oropharynx.", color: "#cf6f6a" },
  { id: "mandible", label: "Mandible", group: "Neighbours", description: "In front of the pharynx, around the oral cavity.", color: BONE, front: true, rest: 0.22 },
  { id: "thyroid-gland", label: "Thyroid gland", group: "Neighbours", description: "Its lobes lie beside the pharynx, below the hyoid bone.", color: "#b5574a", front: true },
  { id: "trachea", label: "Trachea", group: "Neighbours", description: "Starts below the cricoid, in front of the oesophagus.", color: "#bcd0cb" },
  { id: "oesophagus", label: "Oesophagus", group: "Neighbours", description: "Follows the pharynx at C6.", color: "#d49a86" },
  { id: "common-carotid", label: "Common carotid artery", group: "Vessels", description: "In the carotid region, beside the lower pharynx.", color: ARTERY },
  { id: "internal-carotid", label: "Internal carotid artery", group: "Vessels", description: "Runs up beside and behind the upper pharynx.", color: "#d64a3a" },
  { id: "external-carotid", label: "External carotid artery", group: "Vessels", description: "Gives the ascending pharyngeal artery.", color: "#e0503e" },
  { id: "ascending-pharyngeal", label: "Ascending pharyngeal artery", group: "Vessels", description: "A branch of the external carotid artery that climbs along the lateral wall of the pharynx.", color: "#ea6a4e", side: BEHIND },
  { id: "maxillary-artery", label: "Maxillary artery", group: "Vessels", description: "Gives the pterygopalatine artery.", color: "#d2402f", side: SIDE },
  { id: "facial-artery", label: "Facial artery", group: "Vessels", description: "Gives the ascending palatine artery.", color: "#d64a3a", side: SIDE },
  { id: "internal-jugular", label: "Internal jugular vein", group: "Vessels", description: "Receives the venous blood of the pharynx.", color: VEIN },
  { id: "glossopharyngeal", label: "Glossopharyngeal nerve (IX)", group: "Nerves and nodes", description: "With the vagus, it moves the pharynx and carries its sensation.", color: NERVE, side: BEHIND },
  { id: "vagus", label: "Vagus nerve (X)", group: "Nerves and nodes", description: "Motor, sensory and autonomic for the pharynx. It runs in the carotid region.", color: "#c99a2e", side: BEHIND },
  { id: "sympathetic", label: "Sympathetic trunk", group: "Nerves and nodes", description: "Shares the autonomic supply with the vagus.", color: "#a8923a", side: BEHIND },
  { id: "retropharyngeal-nodes", label: "Retropharyngeal lymph nodes", group: "Nerves and nodes", description: "Receive the posterior group of lymph vessels.", color: "#7f9a4a", side: BEHIND },
  // Drawn by BAMS (tools/make_parts.py), or taken from the source files.
  { id: "choanae", label: "Choanae", group: "Nasopharynx", description: "The two posterior openings of the nasal cavities.", color: "#2f8fa0", onDemand: true, side: BEHIND },
  { id: "torus", label: "Tubal torus", group: "Nasopharynx", description: "A ridge made by the cartilage of the auditory tube, around its opening.", color: "#6a8fd0", side: [-0.9, 0.1, 0.6] },
  { id: "pharyngeal-recess", label: "Pharyngeal recess", group: "Nasopharynx", description: "The hollow behind the torus, or Rosenmüller's fossa.", color: "#5a4a8a", side: [-0.9, 0.1, 0.6] },
  { id: "pharyngeal-tonsil", label: "Pharyngeal tonsil", group: "Nasopharynx", description: "In the mucosa of the roof. Called adenoids when it is enlarged in a child.", color: "#c98fb0", side: SIDE },
  { id: "palatine-tonsils", label: "Palatine tonsils", group: "Oropharynx", description: "In the tonsillar fossa, between the two pillars.", color: "#d9828f", side: FRONT_SIDE },
  { id: "anterior-pillar", label: "Anterior pillar", group: "Oropharynx", description: "The fold raised by the palatoglossus, in front of the tonsil.", color: "#c9705f", side: FRONT_SIDE },
  { id: "superior-thyroid-artery", label: "Superior thyroid artery", group: "Vessels", description: "From the external carotid artery.", color: "#e0503e" },
  { id: "ascending-palatine", label: "Ascending palatine artery", group: "Vessels", description: "A branch of the facial artery.", color: "#ee7f62", side: BEHIND },
  { id: "pterygopalatine", label: "Pharyngeal branch of the maxillary artery", group: "Vessels", description: "For the roof of the pharynx. The course calls it the pterygopalatine artery.", color: "#f0946e", side: BEHIND },
];

const name = "Name the highlighted structure.";
const level = "Name the highlighted level of the pharynx.";
const muscle = "Name the highlighted muscle.";

const basics: Question[] = [
  { id: "ph-naso", targetId: "nasopharynx", prompt: level, answer: "Nasopharynx", accepted: ["rhinopharynx", "cavum", "naso pharynx", "epipharynx"], context: "Behind the nasal cavities", explanation: "The nasopharynx goes from the base of the skull to the soft palate.", hint: "Its name comes from the nose." },
  { id: "ph-oro", targetId: "oropharynx", prompt: level, answer: "Oropharynx", accepted: ["oro pharynx", "buccopharynx", "bucco pharynx"], context: "Behind the mouth", explanation: "The oropharynx goes from the soft palate to the upper border of the epiglottis.", hint: "Its name comes from the mouth." },
  { id: "ph-laryngo", targetId: "laryngopharynx", prompt: level, answer: "Laryngopharynx", accepted: ["hypopharynx", "laryngo pharynx"], context: "Behind the larynx", explanation: "The laryngopharynx goes from the upper border of the epiglottis to the lower border of the cricoid cartilage.", hint: "Its name comes from the larynx." },
  { id: "ph-soft", targetId: "soft-palate", prompt: name, answer: "Soft palate", accepted: ["velum", "soft palate and uvula", "palate"], context: "Between two levels", explanation: "It is the floor of the nasopharynx and the roof of the oropharynx.", hint: "It moves up when you swallow." },
  { id: "ph-epi", targetId: "epiglottis", prompt: name, answer: "Epiglottis", context: "A leaf of cartilage", explanation: "Its upper border is the limit between oropharynx and laryngopharynx.", hint: "It covers the larynx when you swallow." },
  { id: "ph-hyoid", targetId: "hyoid", prompt: name, answer: "Hyoid bone", accepted: ["hyoid"], context: "Above the larynx", explanation: "The middle constrictor starts from it.", hint: "A bone shaped like a U." },
  { id: "ph-cricoid", targetId: "cricoid", prompt: name, answer: "Cricoid cartilage", accepted: ["cricoid"], context: "The lower limit", explanation: "The pharynx ends at its lower border, at the level of C6.", hint: "The ring of the larynx." },
  { id: "ph-tongue", targetId: "tongue", prompt: name, answer: "Tongue", context: "In front of the oropharynx", explanation: "The tongue fills the oral cavity, in front of the oropharynx.", hint: "It pushes the food backward." },
  { id: "ph-oeso", targetId: "oesophagus", prompt: name, answer: "Oesophagus", accepted: ["esophagus"], context: "It follows the pharynx", explanation: "The oesophagus follows the pharynx at C6.", hint: "The next part of the tube." },
  { id: "ph-spine", targetId: "cervical-spine", prompt: name, answer: "Cervical spine", accepted: ["cervical vertebrae", "vertebral column", "spine", "cervical vertebral column"], context: "Behind the pharynx", explanation: "The pharynx lies in front of the cervical spine, from C1 to C6.", hint: "Bones of the neck." },
  { id: "ph-length", prompt: "How long is the pharynx?", answer: "15 cm", accepted: ["15", "15 cms"], options: ["15 cm", "5 cm", "25 cm", "40 cm"], context: "Size", explanation: "15 cm long, 5 cm wide at the top and 2 cm wide at the bottom.", hint: "Shorter than the oesophagus." },
  { id: "ph-shape", prompt: "What shape is the pharynx?", answer: "A groove open toward the front", options: ["A groove open toward the front", "A closed tube", "A groove open toward the back", "A ring"], context: "Asked in the exam", explanation: "It is open in front toward the nose, the mouth and the larynx. The exam calls it closed as a trap.", hint: "Three cavities open into it." },
];

const detailed: Question[] = [
  { id: "ph-sup", targetId: "superior-constrictor", prompt: muscle, answer: "Superior constrictor", accepted: ["superior pharyngeal constrictor", "superior constrictor of the pharynx", "superior constrictor muscle"], context: "Outer, circular layer", explanation: "The highest of the three constrictors.", hint: "One of three with the same name." },
  { id: "ph-mid", targetId: "middle-constrictor", prompt: muscle, answer: "Middle constrictor", accepted: ["middle pharyngeal constrictor", "middle constrictor of the pharynx", "middle constrictor muscle"], context: "Outer, circular layer", explanation: "It starts from the hyoid bone and fans out to the raphe.", hint: "It starts from the hyoid bone." },
  { id: "ph-inf", targetId: "inferior-constrictor", prompt: muscle, answer: "Inferior constrictor", accepted: ["inferior pharyngeal constrictor", "inferior constrictor of the pharynx", "inferior constrictor muscle"], context: "Outer, circular layer", explanation: "Its lowest fibres form the upper oesophageal sphincter.", hint: "The lowest one." },
  { id: "ph-stylo", targetId: "stylopharyngeus", prompt: muscle, answer: "Stylopharyngeus", accepted: ["stylo pharyngeus", "stylopharyngeal muscle", "stylopharyngeus muscle"], context: "Inner, longitudinal layer", explanation: "It is an elevator. It lifts the pharynx and the larynx.", hint: "It comes from the styloid process." },
  { id: "ph-palato", targetId: "palatopharyngeus", prompt: muscle, answer: "Palatopharyngeus", accepted: ["palato pharyngeus", "palatopharyngeus muscle"], context: "Inner, longitudinal layer", explanation: "It is an elevator and forms the posterior pillar.", hint: "It comes from the palate." },
  { id: "ph-tube", targetId: "auditory-tube", prompt: name, answer: "Auditory tube", accepted: ["eustachian tube", "eustachian", "pharyngotympanic tube"], context: "It opens on the lateral wall of the nasopharynx", explanation: "It joins the nasopharynx to the middle ear and balances the pressure there.", hint: "Your ears pop through it." },
  { id: "ph-ix", targetId: "glossopharyngeal", prompt: name, answer: "Glossopharyngeal nerve (IX)", accepted: ["glossopharyngeal nerve", "glossopharyngeal", "ix", "nerve ix", "cranial nerve ix"], context: "Motor and sensory", explanation: "With the vagus, it moves the pharynx and carries its sensation.", hint: "Its name joins tongue and pharynx." },
  { id: "ph-x", targetId: "vagus", prompt: name, answer: "Vagus nerve (X)", accepted: ["vagus nerve", "vagus", "x", "nerve x", "cranial nerve x"], context: "Motor, sensory and autonomic", explanation: "The vagus takes part in all three kinds of innervation of the pharynx.", hint: "The tenth cranial nerve." },
  { id: "ph-asc", targetId: "ascending-pharyngeal", prompt: name, answer: "Ascending pharyngeal artery", accepted: ["ascending pharyngeal"], context: "Main artery of the lateral wall", explanation: "It comes from the external carotid artery and climbs along the lateral wall.", hint: "Its name says where it goes." },
  { id: "ph-ijv", targetId: "internal-jugular", prompt: name, answer: "Internal jugular vein", accepted: ["internal jugular", "jugular vein"], context: "Venous drainage", explanation: "The submucosal plexus drains into a superficial plexus, then into the internal jugular vein.", hint: "The large vein of the neck." },
  { id: "ph-ecca", targetId: "external-carotid", prompt: name, answer: "External carotid artery", accepted: ["external carotid"], context: "Origin of the ascending pharyngeal artery", explanation: "The ascending pharyngeal artery is one of its branches.", hint: "It feeds the face, not the brain." },
  { id: "ph-choanae", prompt: "Through which openings do the nasal cavities reach the nasopharynx?", answer: "The choanae", accepted: ["choanae", "choana"], options: ["The choanae", "The isthmus of the fauces", "The piriform recesses", "The auditory tubes"], context: "Asked in the exam", explanation: "The choanae are the posterior openings of the nasal cavities.", hint: "A Greek word for funnels." },
  { id: "ph-fossa", prompt: "What is the depression behind the tubal torus called?", answer: "Pharyngeal recess", accepted: ["rosenmuller fossa", "rosenmullers fossa", "fossa of rosenmuller", "rosenmuller"], options: ["Pharyngeal recess", "Piriform recess", "Tonsillar fossa", "Killian's triangle"], context: "Lateral wall of the nasopharynx", explanation: "The pharyngeal recess, or Rosenmüller's fossa, lies behind the torus made by the cartilage of the auditory tube.", hint: "Named after Rosenmüller." },
];

const advanced: Question[] = [
  { id: "ph-a-lower", targetId: "cricoid", prompt: "What is the lower limit of the pharynx?", answer: "The lower border of the cricoid cartilage, at C6", options: ["The lower border of the cricoid cartilage, at C6", "The lower border of the thyroid cartilage, at C4", "The hyoid bone, at C3", "The soft palate"], context: "Comes back almost every year", explanation: "The exam changes cricoid into thyroid, or C6 into C4 or C7.", hint: "The ring, not the shield." },
  { id: "ph-a-upper", targetId: "skull-base", prompt: "What is the upper limit of the pharynx?", answer: "The base of the skull", options: ["The base of the skull", "The first cervical vertebra", "The soft palate", "The hard palate"], context: "Comes back often", explanation: "It hangs from the base of the skull through the pharyngobasilar fascia. The bank offers C1 as a trap.", hint: "Higher than the first vertebra." },
  { id: "ph-a-tube", targetId: "auditory-tube", prompt: "What does the auditory tube join?", answer: "The nasopharynx and the middle ear", options: ["The nasopharynx and the middle ear", "The nasopharynx and the inner ear", "The oropharynx and the middle ear", "The laryngopharynx and the outer ear"], context: "Two traps in one", explanation: "Nasopharynx, not oropharynx. Middle ear, not inner ear.", hint: "Behind the nose, behind the eardrum." },
  { id: "ph-a-epi", targetId: "epiglottis", prompt: "Where does the laryngopharynx begin?", answer: "At the upper border of the epiglottis", options: ["At the upper border of the epiglottis", "At the lower border of the epiglottis", "At the hyoid bone", "At the upper border of the cricoid"], context: "Asked in the exam", explanation: "From the upper border of the epiglottis to the lower border of the cricoid. The exam writes lower border of the epiglottis.", hint: "Upper, then lower." },
  { id: "ph-a-tonsil", prompt: "Where are the palatine tonsils?", answer: "In the lateral walls of the oropharynx", options: ["In the lateral walls of the oropharynx", "In the lateral walls of the nasopharynx", "In the roof of the nasopharynx", "In the piriform recesses"], context: "Asked in the exam", explanation: "They lie in the tonsillar fossa, between the two pillars. The pharyngeal tonsil is the one in the nasopharynx.", hint: "You see them when you open your mouth." },
  { id: "ph-a-adenoid", targetId: "nasopharynx", prompt: "A child snores and breathes badly through the nose. Which tonsil has grown?", answer: "The pharyngeal tonsil", accepted: ["pharyngeal tonsil"], options: ["The pharyngeal tonsil", "The palatine tonsil", "The lingual tonsil", "None, it is the uvula"], context: "Clinical point", explanation: "Adenoid vegetations are an overgrown pharyngeal tonsil, in the nasopharynx.", hint: "The one behind the nose." },
  { id: "ph-a-raphe", targetId: "inferior-constrictor", prompt: "Where do the constrictors of both sides meet?", answer: "Behind, on the median raphe", options: ["Behind, on the median raphe", "In front, on the hyoid bone", "On the base of the tongue", "On the cricoid cartilage"], context: "Comes back often", explanation: "They run backward and join on the midline. The elevators do not end on the raphe.", hint: "Look at the model from behind." },
  { id: "ph-a-elev", targetId: "stylopharyngeus", prompt: "What does the stylopharyngeus do?", answer: "It lifts the pharynx", options: ["It lifts the pharynx", "It narrows the pharynx", "It lowers the pharynx", "It closes the auditory tube"], context: "Comes back often", explanation: "It is an elevator. The bank calls it a constrictor or a depressor.", hint: "It pulls toward the skull." },
  { id: "ph-a-layers", prompt: "How are the two muscle layers of the pharynx arranged?", answer: "Constrictors outside, elevators inside", options: ["Constrictors outside, elevators inside", "Elevators outside, constrictors inside", "Both in one layer", "Constrictors above, elevators below"], context: "The opposite of the oesophagus", explanation: "In the pharynx the circular layer is outside. In the oesophagus the circular layer is inside.", hint: "Which layer do you see from behind?" },
  { id: "ph-a-sens", prompt: "Which nerves carry the sensation of the pharynx?", answer: "Glossopharyngeal and vagus", options: ["Glossopharyngeal and vagus", "Vagus only", "Trigeminal and facial", "Hypoglossal only"], context: "Comes back often", explanation: "The same two nerves, IX and X, are motor and sensory. \"Only the vagus\" is a trap.", hint: "Nine and ten." },
  { id: "ph-a-c23", targetId: "cervical-spine", prompt: "Which vertebrae lie behind the oropharynx?", answer: "C2 and C3", options: ["C2 and C3", "C1 only", "C4 and C5", "C6 and C7"], context: "Relations", explanation: "The posterior wall of the oropharynx matches the bodies of C2 and C3.", hint: "The second and the third." },
  { id: "ph-a-fasc", prompt: "Which fascia attaches the pharynx to the base of the skull?", answer: "The pharyngobasilar fascia", accepted: ["pharyngobasilar fascia"], options: ["The pharyngobasilar fascia", "The fascia of Treitz", "The buccinator fascia", "The transversalis fascia"], context: "Wall of the pharynx", explanation: "The outer fascia covers the constrictors and reaches the skull through the pharyngobasilar fascia.", hint: "Pharynx plus base." },
];

export const pharynx: Lesson = {
  id: "pharynx",
  title: "The pharynx",
  short: "Pharynx",
  eyebrow: "1 question in the last exam",
  structures,
  home: ["nasopharynx", "oropharynx", "laryngopharynx", "cricoid", "nasal-cavity"],
  veil: 0.5,
  sections: [
    { title: "Position", ids: ["nasopharynx", "oropharynx", "laryngopharynx", "cervical-spine"], side: SIDE, summary: "From the base of the skull to C6, in front of the spine", detail: "The pharynx is unpaired, median and vertical. It lies behind the nasal cavities, the mouth and the larynx, and in front of the cervical spine. It is a groove open toward the front, 15 cm long, 5 cm wide at the top and 2 cm at the bottom. Food and air cross here.", exam: "It ends at the lower border of the cricoid cartilage, C6. Not the thyroid cartilage, not C4 and not C7." },
    { title: "Nasopharynx", ids: ["nasopharynx", "choanae", "auditory-tube", "torus", "pharyngeal-recess", "pharyngeal-tonsil", "soft-palate"], side: FRONT_SIDE, summary: "Behind the nose, down to the soft palate", detail: "The nasal cavities open into it through the choanae. Its mucosa holds the pharyngeal tonsil. On each lateral wall opens the auditory tube, edged by the tubal torus. Behind the torus is the pharyngeal recess, Rosenmüller's fossa.", exam: "The auditory tube opens in the nasopharynx and leads to the middle ear.", missing: "Drawn by BAMS and simplified: the choanae, the torus, the recess and the pharyngeal tonsil." },
    { title: "Oropharynx", ids: ["oropharynx", "soft-palate", "anterior-pillar", "palatine-tonsils", "tongue", "epiglottis"], side: SIDE, summary: "Behind the mouth, down to the epiglottis", detail: "Its roof is the soft palate. In front, it opens into the mouth. Behind are C2 and C3. On each side, the anterior and posterior pillars frame the tonsillar fossa, which holds the palatine tonsil.", exam: "Palatine tonsil: oropharynx. Pharyngeal tonsil: nasopharynx.", missing: "Drawn by BAMS and simplified: the anterior pillar and the palatine tonsils." },
    { title: "Laryngopharynx", ids: ["laryngopharynx", "epiglottis", "cricoid", "thyroid-cartilage", "oesophagus"], side: SIDE, summary: "Behind the larynx, down to the oesophagus", detail: "It goes from the upper border of the epiglottis to the lower border of the cricoid cartilage. On each side are the piriform recesses. At the bottom is the entrance of the oesophagus, the mouth of Killian.", exam: "Upper border of the epiglottis, lower border of the cricoid." },
    { title: "Constrictors and elevators", ids: ["superior-constrictor", "middle-constrictor", "inferior-constrictor", "stylopharyngeus", "palatopharyngeus"], side: BEHIND, summary: "Circular outside, longitudinal inside", detail: "Three constrictors overlap from top to bottom. They run backward and meet on the median raphe. The elevators are inside and longitudinal: stylopharyngeus and palatopharyngeus. From outside to inside, the wall has an outer fascia, the muscles, an inner fascia and the mucosa.", exam: "The stylopharyngeus is an elevator, not a constrictor. The constrictors join behind." },
    { title: "Neighbours", ids: ["cervical-spine", "thyroid-gland", "common-carotid", "internal-jugular", "vagus", "hyoid"], side: BEHIND, summary: "Spine behind, carotid region on the sides", detail: "Behind are the retropharyngeal space and the spine from C1 to C6. On the sides, above the hyoid bone, is the maxillopharyngeal space. Below it are the lobes of the thyroid gland and the carotid region, with the common carotid artery, the internal jugular vein and the vagus nerve." },
    { title: "Vessels and lymph", ids: ["ascending-pharyngeal", "superior-thyroid-artery", "pterygopalatine", "ascending-palatine", "external-carotid", "maxillary-artery", "facial-artery", "internal-jugular", "retropharyngeal-nodes"], side: BEHIND, summary: "External carotid artery, internal jugular vein", detail: "Four arteries: ascending pharyngeal, superior thyroid, pterygopalatine (from the maxillary artery) and ascending palatine (from the facial artery). The veins go to the internal jugular vein. Lymph goes to the retropharyngeal, internal jugular and recurrent nodes.", missing: "Drawn by BAMS and simplified: the superior thyroid, pterygopalatine and ascending palatine arteries." },
    { title: "Nerves", ids: ["glossopharyngeal", "vagus", "sympathetic"], side: BEHIND, summary: "IX and X for movement and sensation", detail: "The glossopharyngeal and vagus nerves are both motor and sensory. The autonomic supply comes from the vagus and the sympathetic nerves.", exam: "Sensation is never from the vagus alone." },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: {
    Basics: "The three levels, their limits and the neighbours.",
    Detailed: "Muscles, nerves, vessels and the openings.",
    Advanced: "The limits and the words that the exam likes to change.",
  },
  relations: [
    { prompt: "What lies in front of the laryngopharynx?", options: ["The nasal cavities", "The oral cavity", "The larynx", "The spine"], answer: 2, why: "Nose, mouth, larynx: each level has its own cavity in front." },
    { prompt: "What lies directly behind the pharynx?", options: ["The trachea", "The retropharyngeal space and the spine", "The thyroid gland", "The hyoid bone"], answer: 1, why: "Behind are the retropharyngeal space and the cervical spine, C1 to C6." },
    { prompt: "Below the hyoid bone, what lies beside the pharynx?", options: ["The thyroid lobes and the carotid region", "The maxillopharyngeal space", "The auditory tube", "The parotid gland only"], answer: 0, why: "Above the hyoid bone it is the maxillopharyngeal space. Below it, the thyroid lobes and the carotid region." },
    { prompt: "Which level opens into the middle ear?", options: ["Laryngopharynx", "Oropharynx", "Nasopharynx", "None"], answer: 2, why: "The auditory tube opens on the lateral wall of the nasopharynx." },
  ],
  pathways: [
    { id: "food", title: "Food", note: "From the mouth to the oesophagus.", steps: [{ label: "Tongue", structureId: "tongue" }, { label: "Oropharynx", structureId: "oropharynx" }, { label: "Laryngopharynx", structureId: "laryngopharynx" }, { label: "Oesophagus", structureId: "oesophagus" }] },
    { id: "air", title: "Air", note: "Air crosses the path of food in the pharynx.", steps: [{ label: "Nasal cavities", structureId: "nasal-cavity" }, { label: "Choanae", structureId: "choanae" }, { label: "Nasopharynx", structureId: "nasopharynx" }, { label: "Oropharynx", structureId: "oropharynx" }, { label: "Larynx", structureId: "thyroid-cartilage" }, { label: "Trachea", structureId: "trachea" }] },
    { id: "squeeze", title: "The squeeze", note: "The constrictors act from top to bottom.", steps: [{ label: "Superior constrictor", structureId: "superior-constrictor" }, { label: "Middle constrictor", structureId: "middle-constrictor" }, { label: "Inferior constrictor", structureId: "inferior-constrictor" }] },
  ],
  teach: { prompt: "Describe the three levels of the pharynx: limits, what is in front, and one thing found in each.", points: ["Nasopharynx: base of the skull to soft palate, behind the nose, with the pharyngeal tonsil and the auditory tubes.", "Oropharynx: soft palate to upper border of the epiglottis, behind the mouth, with the palatine tonsils.", "Laryngopharynx: upper border of the epiglottis to lower border of the cricoid at C6, behind the larynx, with the piriform recesses."] },
  reviewKey: "pharynx-lesson",
};
