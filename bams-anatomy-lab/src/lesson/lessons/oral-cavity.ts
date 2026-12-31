import type { Question } from "../content";
import type { Lesson, LessonStructure } from "../types";

// Written from "The oral cavity", General Anatomy Laboratory, Algiers.
// Exam points: UEI 2 exam of 03/12/2026. The exam questions themselves stay in BAMS.
// The source model places the palatine tonsils too high, so ours (tools/make_parts.py) are used instead.

const BONE = "#e3d6b8";
const TOOTH = "#f3ecd9";
const MUSCLE = "#b8584e";
const NERVE = "#dcb72f";
const GLAND = "#dba468";
const SIDE: [number, number, number] = [1, 0.12, 0.45];
const UNDER: [number, number, number] = [0.25, -0.9, 0.6];
const ROOF: [number, number, number] = [0.15, -1, 0.35];

const structures: LessonStructure[] = [
  { id: "maxilla", label: "Maxilla", group: "Bones", description: "Its palatine processes form the anterior three quarters of the hard palate.", color: BONE, front: true },
  { id: "mandible", label: "Mandible", group: "Bones", description: "The lower jaw. It carries the lower dental arch.", color: BONE, front: true },
  { id: "palatine-bones", label: "Palatine bones", group: "Bones", description: "Their horizontal plates form the posterior quarter of the hard palate.", color: "#cfa75c", side: ROOF },
  { id: "hyoid", label: "Hyoid bone", group: "Bones", description: "Part of the skeleton of the tongue, and the posterior limit of the floor of the mouth.", color: "#d3c194", side: UNDER },
  { id: "incisors", label: "Incisors", group: "Teeth", description: "4 in each arch, 2 in each half-jaw.", color: TOOTH, front: true, side: [0, 0.03, 1] },
  { id: "canines", label: "Canines", group: "Teeth", description: "2 in each arch, 1 in each half-jaw.", color: TOOTH, front: true, side: [0.35, 0.03, 1] },
  { id: "premolars", label: "Premolars", group: "Teeth", description: "4 in each arch, 2 in each half-jaw.", color: TOOTH, front: true, side: [0.8, 0.05, 0.8] },
  { id: "molars", label: "Molars", group: "Teeth", description: "6 in each arch, 3 in each half-jaw. The third ones here are copies of the second ones.", color: TOOTH, front: true, side: [1, 0.05, 0.5] },
  { id: "gingiva", label: "Gums", group: "Mouth", description: "The oral mucosa where it covers the dental arches.", color: "#d98583", front: true },
  { id: "lips", label: "Lips (orbicularis oris)", group: "Mouth", description: "The muscle of the lips. They close the vestibule in front.", color: MUSCLE, front: true, rest: 0.14 },
  { id: "tongue", label: "Tongue", group: "Tongue", description: "An ovoid organ with its larger end behind. It fills most of the oral cavity.", color: "#d8737c", side: SIDE },
  { id: "genioglossus", label: "Genioglossus", group: "Tongue", description: "An extrinsic muscle of the tongue.", color: MUSCLE, side: SIDE },
  { id: "hyoglossus", label: "Hyoglossus", group: "Tongue", description: "An extrinsic muscle of the tongue, from the hyoid bone.", color: "#c56a55", side: SIDE },
  { id: "soft-palate", label: "Soft palate", group: "Palate and throat", description: "A mobile fibromuscular septum between the oropharynx and the nasopharynx.", color: "#d98f88", side: [1, -0.1, 0.35] },
  { id: "uvula", label: "Uvula", group: "Palate and throat", description: "Continues the soft palate downward in the midline.", color: "#cf6f72", side: [0.8, 0, 0.8] },
  { id: "palatopharyngeus", label: "Palatopharyngeus", group: "Palate and throat", description: "The muscle of the posterior pillar, or palatopharyngeal arch.", color: MUSCLE, side: SIDE },
  { id: "oropharynx", label: "Oropharynx", group: "Palate and throat", description: "Behind the mouth, through the isthmus of the fauces.", color: "#cf9a8c", rest: 0.3, side: SIDE },
  { id: "nasopharynx", label: "Nasopharynx", group: "Palate and throat", description: "Above the soft palate.", color: "#c9a08f", rest: 0.3, side: SIDE },
  { id: "mylohyoid", label: "Mylohyoid", group: "Floor of the mouth", description: "One of the three paired muscles of the floor.", color: "#b4524a", side: UNDER },
  { id: "geniohyoid", label: "Geniohyoid", group: "Floor of the mouth", description: "One of the three paired muscles of the floor.", color: "#cf7a5e", side: UNDER },
  { id: "digastric", label: "Digastric, anterior belly", group: "Floor of the mouth", description: "One of the three paired muscles of the floor.", color: "#a3423e", side: UNDER },
  { id: "parotid", label: "Parotid gland", group: "Salivary glands", description: "Its saliva opens into the vestibule.", color: GLAND, front: true, side: SIDE },
  { id: "parotid-duct", label: "Parotid duct", group: "Salivary glands", description: "Carries the saliva of the parotid gland to the vestibule.", color: "#b9793a", side: SIDE },
  { id: "submandibular", label: "Submandibular gland", group: "Salivary glands", description: "A salivary gland under the mandible.", color: "#cf9250", side: [0.8, -0.5, 0.5] },
  { id: "sublingual", label: "Sublingual gland", group: "Salivary glands", description: "A salivary gland under the tongue.", color: "#e0b684", side: [0.8, -0.5, 0.7] },
  { id: "masseter", label: "Masseter", group: "Neighbours", description: "The masseteric region is the lateral relation of the mouth.", color: MUSCLE, front: true, rest: 0.14, side: SIDE },
  { id: "hypoglossal", label: "Hypoglossal nerve (XII)", group: "Nerves and vessels", description: "The motor nerve of the tongue.", color: NERVE, side: SIDE },
  { id: "lingual-nerve", label: "Lingual nerve (V3)", group: "Nerves and vessels", description: "Sensation of the mucosa in front of the lingual V.", color: "#e8cf5e", side: SIDE },
  { id: "glossopharyngeal", label: "Glossopharyngeal nerve (IX)", group: "Nerves and vessels", description: "The mucosa of the tongue behind the lingual V.", color: "#c79a1f", side: SIDE },
  { id: "external-carotid", label: "External carotid artery", group: "Nerves and vessels", description: "Gives the lingual artery, which supplies the tongue.", color: "#c9342f", side: SIDE },
  { id: "lingual-vein", label: "Lingual vein", group: "Nerves and vessels", description: "Drains the tongue into the internal jugular vein.", color: "#3f6fb5", side: SIDE },
  // Drawn by BAMS (tools/make_parts.py), or taken from the source files.
  { id: "palatoglossus", label: "Palatoglossus", group: "Muscles", description: "From the soft palate to the side of the tongue. It raises the anterior pillar.", color: "#c9705f", side: [0.9, 0.1, 0.9] },
  { id: "palatine-tonsils", label: "Palatine tonsils", group: "Palate and throat", description: "Between the anterior and the posterior pillar.", color: "#d9828f", side: [0.8, 0.1, 1] },
  { id: "styloglossus", label: "Styloglossus", group: "Muscles", description: "From the styloid process to the side of the tongue.", color: "#a5484a", side: SIDE },
  { id: "chondroglossus", label: "Chondroglossus", group: "Muscles", description: "A small muscle from the lesser horn of the hyoid bone.", color: "#d08a5a", side: SIDE },
  { id: "tongue-intrinsic", label: "Intrinsic muscles of the tongue", group: "Muscles", description: "Fibres in three directions inside the tongue.", color: "#8f3a4a", onDemand: true, side: [0.7, 0.5, 1] },
  { id: "lingual-artery", label: "Lingual artery", group: "Nerves and vessels", description: "From the external carotid artery, deep to the hyoglossus.", color: "#c9342f", side: SIDE },
];

const name = "Name the highlighted structure.";

const basics: Question[] = [
  { id: "m-tongue", targetId: "tongue", prompt: name, answer: "Tongue", context: "It fills most of the oral cavity", explanation: "The tongue lies below the palate, above the floor of the mouth and in front of the pharynx.", hint: "The organ of taste." },
  { id: "m-mandible", targetId: "mandible", prompt: name, answer: "Mandible", accepted: ["lower jaw"], context: "It carries the lower dental arch", explanation: "The mouth lies between the upper facial mass and the mandible.", hint: "The lower jaw." },
  { id: "m-maxilla", targetId: "maxilla", prompt: name, answer: "Maxilla", accepted: ["maxillae", "maxillary bone", "upper jaw"], context: "It carries the upper dental arch", explanation: "The palatine processes of the two maxillae form the anterior three quarters of the hard palate.", hint: "The upper jaw." },
  { id: "m-incisors", targetId: "incisors", prompt: "Name the highlighted type of teeth.", answer: "Incisors", accepted: ["incisor"], context: "4 in each arch", explanation: "Each arch has 4 incisors, 2 in each half-jaw.", hint: "They cut." },
  { id: "m-canines", targetId: "canines", prompt: "Name the highlighted type of teeth.", answer: "Canines", accepted: ["canine"], context: "2 in each arch", explanation: "Each arch has 2 canines, 1 in each half-jaw.", hint: "The pointed ones." },
  { id: "m-premolars", targetId: "premolars", prompt: "Name the highlighted type of teeth.", answer: "Premolars", accepted: ["premolar"], context: "4 in each arch", explanation: "Each arch has 4 premolars, 2 in each half-jaw.", hint: "Just before the molars." },
  { id: "m-molars", targetId: "molars", prompt: "Name the highlighted type of teeth.", answer: "Molars", accepted: ["molar"], context: "6 in each arch", explanation: "Each arch has 6 molars, 3 in each half-jaw. The third ones here are copies of the second ones, one step further back.", hint: "The largest, at the back." },
  { id: "m-soft", targetId: "soft-palate", prompt: name, answer: "Soft palate", accepted: ["velum"], context: "The mobile part of the palate", explanation: "The soft palate separates the oropharynx from the nasopharynx.", hint: "Behind the hard palate." },
  { id: "m-uvula", targetId: "uvula", prompt: name, answer: "Uvula", accepted: ["uvula of palate"], context: "In the midline", explanation: "The uvula continues the soft palate downward. Two pairs of folds, the pillars, start from it.", hint: "It hangs at the back of the mouth." },
  { id: "m-gums", targetId: "gingiva", prompt: name, answer: "Gums", accepted: ["gum", "gingiva", "gingivae"], context: "Mucosa over the dental arches", explanation: "The oral mucosa becomes the gums over the dental arches.", hint: "It surrounds the teeth." },
  { id: "m-32", prompt: "How many teeth does an adult normally have?", answer: "32", accepted: ["thirty two", "32 teeth"], options: ["32", "28", "30", "24"], context: "Teeth", explanation: "32 teeth, 16 in each arch.", hint: "16 in each arch." },
];

const detailed: Question[] = [
  { id: "m-tonsil", prompt: "What lies in the tonsillar fossa, between the two pillars?", answer: "Palatine tonsil", accepted: ["palatine tonsils", "tonsils", "tonsil", "the palatine tonsil"], options: ["Palatine tonsil", "Lingual tonsil", "Uvula", "Sublingual gland"], context: "Side of the throat", explanation: "The anterior and posterior pillars bound the tonsillar fossa, which holds the palatine tonsil.", hint: "Lymphoid tissue on each side of the throat." },
  { id: "m-hyoid", targetId: "hyoid", prompt: name, answer: "Hyoid bone", accepted: ["hyoid"], context: "Skeleton of the tongue", explanation: "The skeleton of the tongue has the hyoid bone, the hyoglossal membrane and the lingual septum.", hint: "The posterior limit of the floor of the mouth." },
  { id: "m-palatine", targetId: "palatine-bones", prompt: name, answer: "Palatine bones", accepted: ["palatine bone", "palatine"], context: "The posterior quarter of the hard palate", explanation: "The horizontal plates of the two palatine bones form the posterior quarter of the hard palate.", hint: "Behind the maxillae." },
  { id: "m-mylo", targetId: "mylohyoid", prompt: name, answer: "Mylohyoid", accepted: ["mylohyoid muscle", "mylohyoideus"], context: "Floor of the mouth", explanation: "The floor has three main paired muscles: mylohyoid, geniohyoid and the anterior belly of the digastric.", hint: "Its name ends with the bone it reaches." },
  { id: "m-genio", targetId: "geniohyoid", prompt: name, answer: "Geniohyoid", accepted: ["geniohyoid muscle", "geniohyoideus"], context: "Floor of the mouth", explanation: "The geniohyoid is one of the three paired muscles of the floor.", hint: "From the chin to the hyoid." },
  { id: "m-dig", targetId: "digastric", prompt: name, answer: "Anterior belly of the digastric", accepted: ["digastric", "digastric muscle", "anterior belly of digastric", "digastric anterior belly", "anterior digastric"], context: "Floor of the mouth", explanation: "Only the anterior belly belongs to the floor of the mouth.", hint: "A muscle with two bellies." },
  { id: "m-gg", targetId: "genioglossus", prompt: name, answer: "Genioglossus", accepted: ["genioglossus muscle"], context: "An extrinsic muscle of the tongue", explanation: "The extrinsic muscles are the genioglossus, hyoglossus, chondroglossus, styloglossus and palatoglossus.", hint: "From the chin to the tongue." },
  { id: "m-hg", targetId: "hyoglossus", prompt: name, answer: "Hyoglossus", accepted: ["hyoglossus muscle"], context: "An extrinsic muscle of the tongue", explanation: "The hyoglossus goes from the hyoid bone to the tongue.", hint: "From the hyoid to the tongue." },
  { id: "m-parotid", targetId: "parotid", prompt: name, answer: "Parotid gland", accepted: ["parotid"], context: "Its saliva reaches the vestibule", explanation: "The vestibule receives saliva from the parotid gland and the labial glands.", hint: "The gland in front of the ear." },
  { id: "m-roof", prompt: "What forms the roof of the oral cavity proper?", answer: "Palate", accepted: ["the palate"], options: ["Palate", "Tongue", "Floor of the mouth", "Isthmus of the fauces"], context: "Asked in the exam", explanation: "The palate is the roof, not the floor. The hard palate is in front and the soft palate behind.", hint: "Hard in front, soft behind." },
  { id: "m-v", prompt: "What do the papillae form where the anterior two thirds meet the posterior third of the tongue?", answer: "Lingual V", accepted: ["the lingual v", "v", "lingual v shape"], options: ["Lingual V", "Lingual tonsil", "Frenulum", "Lingual septum"], context: "Dorsal surface of the tongue", explanation: "The lingual V separates the oral, mobile part from the pharyngeal, fixed part. The foramen cecum is just behind its tip.", hint: "It has the shape of a letter." },
];

const advanced: Question[] = [
  { id: "m-xii", targetId: "hypoglossal", prompt: name, answer: "Hypoglossal nerve", accepted: ["hypoglossal", "hypoglossal nerve xii", "xii", "cranial nerve xii", "nerve xii", "12"], context: "Motor nerve of the tongue", explanation: "The hypoglossal nerve (XII) is the motor nerve of the tongue.", hint: "The twelfth cranial nerve." },
  { id: "m-v3", targetId: "lingual-nerve", prompt: name, answer: "Lingual nerve", accepted: ["lingual", "lingual nerve v3"], context: "In front of the lingual V", explanation: "The lingual nerve, from V3, gives sensation to the mucosa in front of the lingual V.", hint: "A branch of V3." },
  { id: "m-ix", targetId: "glossopharyngeal", prompt: name, answer: "Glossopharyngeal nerve", accepted: ["glossopharyngeal", "glossopharyngeal nerve ix", "ix", "nerve ix", "cranial nerve ix", "9"], context: "Asked in the exam", explanation: "The glossopharyngeal nerve (IX) supplies the mucosa behind the lingual V.", hint: "The ninth cranial nerve." },
  { id: "m-a-behind", prompt: "Which nerve supplies the mucosa behind the lingual V?", answer: "Glossopharyngeal nerve", accepted: ["glossopharyngeal", "ix"], options: ["Glossopharyngeal nerve", "Lingual nerve", "Hypoglossal nerve", "Facial nerve"], context: "Asked in the exam", explanation: "Behind the V: IX. In front of it: the lingual nerve (V3). Movement: XII.", hint: "Its name joins the tongue and the pharynx." },
  { id: "m-a-molars", targetId: "molars", prompt: "How many molars does each adult arch have?", answer: "6", accepted: ["six", "6 molars"], options: ["6", "4", "2", "8"], context: "Asked in the exam", explanation: "Each arch of 16 teeth has 4 incisors, 2 canines, 4 premolars and 6 molars. Read carefully whether a question says arch or half-jaw.", hint: "3 in each half-jaw." },
  { id: "m-a-soft", targetId: "soft-palate", prompt: "What does the soft palate separate?", answer: "The oropharynx from the nasopharynx", options: ["The oropharynx from the nasopharynx", "The oral cavity from the maxillary sinus", "The vestibule from the oral cavity proper", "The oropharynx from the larynx"], context: "Asked in the exam", explanation: "It is a mobile fibromuscular septum. It contains no bone: that is the hard palate.", hint: "Think of the two levels of the pharynx." },
  { id: "m-a-hard", targetId: "palatine-bones", prompt: "What forms the posterior quarter of the hard palate?", answer: "The horizontal plates of the palatine bones", options: ["The horizontal plates of the palatine bones", "The palatine processes of the maxillae", "The alveolar bone of the mandible", "The hyoid bone"], context: "Asked in the exam", explanation: "Anterior three quarters: the maxillae. Posterior quarter: the palatine bones. The exam swaps the two.", hint: "The bones that carry the name of the palate." },
  { id: "m-a-muscles", prompt: "Which muscle of the tongue is unpaired and median?", answer: "Superior longitudinal", accepted: ["superior longitudinal muscle", "the superior longitudinal muscle"], options: ["Superior longitudinal", "Inferior longitudinal", "Genioglossus", "Transverse"], context: "Asked in the exam", explanation: "The tongue has 17 muscles. All are paired except the superior longitudinal.", hint: "17 is an odd number, so one is alone." },
  { id: "m-a-shape", targetId: "tongue", prompt: "Which part of the tongue is mobile?", answer: "The anterior, oral part", options: ["The anterior, oral part", "The posterior, pharyngeal part", "The base", "The whole tongue"], context: "Asked in the exam", explanation: "The anterior part is oral and mobile. The posterior part is pharyngeal and fixed. The larger end of the tongue is behind.", hint: "The part you can see." },
  { id: "m-a-vest", prompt: "How does the vestibule communicate with the oral cavity proper?", answer: "Through the interdental and retromolar spaces", options: ["Through the interdental and retromolar spaces", "Through the isthmus of the fauces", "Through the choanae", "Through the foramen cecum"], context: "Asked in the exam", explanation: "The isthmus of the fauces opens into the oropharynx, not into the vestibule.", hint: "Between and behind the teeth." },
  { id: "m-a-proper", prompt: "Where is the oral cavity proper?", answer: "Inside the dental arches", options: ["Inside the dental arches", "Between the lips and the teeth", "Behind the soft palate", "Below the mylohyoid"], context: "Asked in the exam", explanation: "The arches divide the mouth: the vestibule outside, the oral cavity proper inside, with the tongue.", hint: "The tongue lies in it." },
  { id: "m-a-lymph", prompt: "Where does the lymph from the tip of the tongue go?", answer: "To the submental and submandibular nodes", options: ["To the submental and submandibular nodes", "To the coeliac nodes", "To the axillary nodes", "Only to the internal jugular chain"], context: "Lymph", explanation: "The tip drains to the submental and submandibular nodes. The body and base drain to the internal jugular chain.", hint: "The nodes under the chin and jaw." },
  { id: "m-a-artery", prompt: "Which artery supplies the tongue?", answer: "Lingual artery", accepted: ["the lingual artery", "lingual"], options: ["Lingual artery", "Facial artery", "Maxillary artery", "Superior thyroid artery"], context: "Vessels", explanation: "The lingual artery comes from the external carotid. The lingual veins drain into the internal jugular vein.", hint: "A branch of the external carotid." },
];

export const oralCavity: Lesson = {
  id: "oral-cavity",
  title: "The oral cavity",
  short: "The oral cavity",
  eyebrow: "4 questions in the last exam",
  structures,
  home: ["mandible", "maxilla"],
  veil: 0.4,
  sections: [
    { title: "Limits and relations", ids: ["maxilla", "mandible", "tongue", "soft-palate", "oropharynx"], side: [0.9, 0.05, 0.7], summary: "First part of the digestive tract, an irregular cavity", detail: "It lies between the upper facial mass and the mandible. In front: the lips and dental arches. Below: the floor, where the tongue rests. On the sides: the cheeks. Above: the palate. Behind: the isthmus of the fauces and the tonsils. Beyond them are the nasal cavities and maxillary sinus above, the masseteric region on the sides and the pharynx behind.", exam: "Above the mouth are the nasal cavities and the maxillary sinus, not the cranial cavity." },
    { title: "Vestibule and dental arches", ids: ["lips", "gingiva", "incisors", "canines", "premolars", "molars", "parotid-duct"], side: [0.55, 0.05, 1], summary: "Outside the arches: the vestibule. Inside: the oral cavity proper", detail: "The vestibule is a horseshoe-shaped space between the lips and cheeks outside and the dental arches inside. It opens into the oral cavity proper through the interdental and retromolar spaces, and receives saliva from the parotid and labial glands.", exam: "The oral cavity proper is inside the dental arches and contains the tongue. The vestibule does not open through the isthmus of the fauces." },
    { title: "Teeth", ids: ["incisors", "canines", "premolars", "molars"], side: [0.55, 0.03, 1], summary: "32 in the adult, 16 in each arch", detail: "In each arch: 4 incisors, 2 canines, 4 premolars and 6 molars. In each half-jaw: 2, 1, 2 and 3. They sit in the sockets of the upper and lower jaws.", exam: "Each arch has 6 molars. Count by arch, not by half-jaw.", missing: "The third molars are copies of the second molars, one step further back." },
    { title: "Palate and throat", ids: ["palatine-bones", "soft-palate", "uvula", "palatoglossus", "palatine-tonsils", "palatopharyngeus"], side: [0.9, -0.25, 0.7], summary: "Hard palate in front, soft palate behind", detail: "The maxillae form the anterior three quarters of the hard palate and the palatine bones the posterior quarter. The soft palate is a mobile fibromuscular septum. It ends in the uvula, from which the anterior (palatoglossal) and posterior (palatopharyngeal) pillars start. Between them is the tonsillar fossa, with the palatine tonsil.", exam: "The soft palate separates the oropharynx from the nasopharynx. The palate is the roof of the mouth, not its floor.", missing: "Drawn by BAMS and simplified: the anterior pillar (palatoglossus) and the palatine tonsils." },
    { title: "Floor of the mouth", ids: ["mylohyoid", "geniohyoid", "digastric", "hyoid"], side: UNDER, summary: "Soft tissues between the mandible and the hyoid bone", detail: "It has three main paired muscles: the mylohyoid, the geniohyoid and the anterior belly of the digastric." },
    { title: "Tongue", ids: ["tongue", "genioglossus", "hyoglossus", "styloglossus", "palatoglossus", "chondroglossus", "tongue-intrinsic", "hyoid"], side: SIDE, summary: "17 muscles around a bony and fibrous skeleton", detail: "The oral part is in front and mobile, the pharyngeal part is behind and fixed, and the lingual V separates them. The foramen cecum is just behind the tip of the V. The lingual tonsil covers the base, and the frenulum is on the lower surface. The skeleton is the hyoid bone, the hyoglossal membrane and the lingual septum. There are 5 pairs of extrinsic muscles, and the superior longitudinal is the only unpaired muscle.", exam: "The larger end of the tongue is behind. Only one of its muscles is unpaired.", missing: "Drawn by BAMS and simplified: the styloglossus, palatoglossus, chondroglossus and intrinsic muscles." },
    { title: "Nerves and vessels of the tongue", ids: ["tongue", "hypoglossal", "lingual-nerve", "glossopharyngeal", "external-carotid", "lingual-artery", "lingual-vein"], side: SIDE, summary: "XII moves it, V3 and IX feel it", detail: "The hypoglossal nerve (XII) is motor. The lingual nerve (V3) supplies the mucosa in front of the lingual V, and the glossopharyngeal nerve (IX) the mucosa behind it. The lingual artery comes from the external carotid, and the lingual veins go to the internal jugular vein. Lymph from the tip goes to the submental and submandibular nodes, and from the body and base to the internal jugular chain.", exam: "Behind the lingual V: the glossopharyngeal nerve. In front of it: the lingual nerve.", missing: "Drawn by BAMS and simplified: the lingual artery." },
  ],
  sets: { Basics: basics, Detailed: detailed, Advanced: advanced },
  levels: {
    Basics: "Recognise the jaws, the types of teeth, the tongue and the soft palate.",
    Detailed: "The floor of the mouth, the muscles of the tongue and the palate.",
    Advanced: "The nerves of the tongue, the counts and limits, and the traps set in the exam.",
  },
  relations: [
    { prompt: "What lies above the oral cavity?", options: ["The cranial cavity", "The nasal cavities and the maxillary sinus", "The pharynx", "The orbit"], answer: 1, why: "The palate separates the mouth from the nasal cavities. The maxillary sinus is also above." },
    { prompt: "What closes the mouth behind?", options: ["The choanae", "The epiglottis", "The isthmus of the fauces and the tonsillar region", "The hyoid bone"], answer: 2, why: "The isthmus of the fauces opens into the oropharynx." },
    { prompt: "Which region lies on the sides of the oral cavity?", options: ["The masseteric region", "The infrahyoid region", "The temporal region", "The occipital region"], answer: 0, why: "Laterally: the masseteric region. Below: the infrahyoid region. Behind: the pharynx." },
    { prompt: "What bounds the tonsillar fossa?", options: ["The two alveolar arches", "The palatoglossal and palatopharyngeal arches", "The mylohyoid and geniohyoid", "The lips and cheeks"], answer: 1, why: "The anterior pillar is palatoglossal, the posterior pillar is palatopharyngeal." },
  ],
  pathways: [
    { id: "food", title: "Food", note: "Follow a mouthful through the oral cavity.", steps: [{ label: "Lips", structureId: "lips" }, { label: "Dental arches", structureId: "incisors" }, { label: "Oral cavity proper, on the tongue", structureId: "tongue" }, { label: "Isthmus of the fauces, under the uvula", structureId: "uvula" }, { label: "Oropharynx", structureId: "oropharynx" }] },
    { id: "saliva", title: "Saliva", note: "Parotid saliva reaches the vestibule first.", steps: [{ label: "Parotid gland", structureId: "parotid" }, { label: "Parotid duct", structureId: "parotid-duct" }, { label: "Vestibule, beside the upper teeth", structureId: "molars" }] },
    { id: "nerves", title: "Nerves", note: "Three nerves, three jobs.", steps: [{ label: "Movement: hypoglossal (XII)", structureId: "hypoglossal" }, { label: "In front of the V: lingual (V3)", structureId: "lingual-nerve" }, { label: "Behind the V: glossopharyngeal (IX)", structureId: "glossopharyngeal" }] },
  ],
  teach: { prompt: "Explain which nerve does what for the tongue, using the lingual V as your landmark.", points: ["The hypoglossal nerve (XII) moves the tongue.", "The lingual nerve (V3) supplies the mucosa in front of the lingual V.", "The glossopharyngeal nerve (IX) supplies the mucosa behind the lingual V."] },
  reviewKey: "oral-cavity-lesson",
};
