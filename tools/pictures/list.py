import json
J=[]
def L(lesson,pre,title,rows):
    for slug,sec,at,*rest in rows:
        j={"name":f"3d-{pre}-{slug}","lesson":lesson,"section":sec,"in":title,"at":at}
        if rest: j["replaces"]=rest[0]
        J.append(j)
L("oesophagus","oe","Anatomy of the oesophagus",[("parts","Four parts",1),("narrow","Four narrowings",1),("neck","Neck",3),("above","Chest: above the arches",4,"oe-above"),("between","Chest: between the arches",4),("below","Chest: below the arches",4,"oe-below"),("hiatus","Hiatus and abdomen",5),("vessels","Vessels",6)])
L("abdominal-wall","aw","Abdominal wall",[("edges","Edges and landmarks",1),("rectus","Rectus and its sheath",3),("canal","Inguinal canal",6),("back","The back wall",7),("arteries","Arteries",8),("nerves","Nerves",8)])
L("colon","co","Anatomy of the colon",[("parts","Limits and parts",1,"co-parts"),("signs","Outside signs",2),("wall","The wall",2),("caecum","Caecum and appendix",3),("appendix","Finding the appendix",4),("fixed","Attachments",6),("relations","Relations",7),("arteries","Arteries",8,"co-arteries"),("veins","Veins",9),("lymph","Lymph and nerves",10)])
L("pharynx","ph","Anatomy of the pharynx",[("position","Position",1),("naso","Nasopharynx",2),("oro","Oropharynx",2),("laryngo","Laryngopharynx",2),("muscles","Constrictors and elevators",3,"ph-muscles"),("neighbours","Neighbours",4,"ph-neighbours"),("vessels","Vessels and lymph",5),("nerves","Nerves",6)])
L("rectum-anal-canal","ra","Anatomy of the rectum and anal canal",[("limits","Limits, curves and size",1),("wall","The wall of the rectum",2),("folds","Inside the rectum",3),("peritoneum","Peritoneum and fasciae",4),("men","In front, in men",5),("women","In front, in women",5,"ra-women"),("behind","Behind and at the sides",5),("canal","Inside the anal canal",6,"ra-canal"),("sphincters","Sphincters",7,"ra-sphincters"),("arteries","Arteries",9),("veins","Veins",10),("nerves","Lymph and nerves",11)])
L("stomach","st","Anatomy of the stomach",[("position","Position",1),("parts","Shape and parts",2,"st-parts"),("wall","The wall",3),("ligaments","Attachments",4),("front","Front",5),("behind","Behind",6,"st-behind"),("arteries","Arteries",8,"st-arteries"),("nerves","Veins, lymph and nerves",9)])
L("duodenum-pancreas-spleen","dp","Duodeno-pancreatic block and spleen",[("block","Relations",1,"dp-block"),("duodenum","The duodenum",2),("pancreas","The pancreas",3,"dp-pancreas"),("ducts","The ducts",3),("vessels","Arteries and veins",4,"dp-arteries"),("spleen","Around the spleen",6,"dp-spleen")])
L("liver","lv","Liver and bile ducts",[("position","Position and surfaces",1),("under","Visceral surface",2),("ligaments","Attachments",3),("bare","Attachments",3),("portal","Portal system and vessels",4,"lv-portal"),("segments","Segments",6,"lv-segments"),("bile","Bile ducts",7,"lv-bile")])
L("peritoneum","pe","Peritoneum and peritoneal cavity",[("layers","Two layers and a closed sac",1),("folds","Folds of the anterior wall",2),("mesos","Mesos",3),("fasciae","Fasciae and ligaments",3),("omenta","The four omenta",4),("above","Above the transverse mesocolon",5),("below","Below the transverse mesocolon",5,"pe-spaces"),("men","Pelvis in men",5),("women","Pelvis in women",5),("bursa","Omental bursa",6)])
L("salivary-glands","sg","Salivary glands",[("glands","Minor and main glands",1),("bed","The parotid bed",2),("parotid","Lobes and Stensen's duct",3,"sg-parotid"),("inside","Inside the parotid",4),("behind","Behind the parotid",4),("nerves","Nerves of the glands",5),("submandibular","Submandibular gland",6),("sublingual","Sublingual gland",7)])
L("small-intestine","si","Small intestine",[("parts","General features",1,),("root","Mesentery & root",3),("relations","Anatomical relations",4),("vessels","Vascularisation",5),("lymph","Lymphatics & innervation",6)])
L("oral-cavity","oc","The oral cavity",[("limits","Limits and relations",1),("vestibule","Vestibule and dental arches",2),("teeth","Teeth",3),("palate","Palate and throat",4),("floor","Floor of the mouth",5),("tongue","Tongue",6),("nerves","Nerves and vessels of the tongue",6)])
O=dict(
pe_bursa=dict(ghosts=['pancreas'],side=[-.15,.25,1]),pe_above=dict(ghosts=[]),dp_ducts=dict(ghosts=['d2'],frame=['opened-duodenum','sphincter','bile-duct','papilla-minor'],room=1.15),st_wall=dict(ghosts=[]),co_wall=dict(ghosts=['ascending-colon']),lv_bare=dict(ids=['liver','falciform','coronary','triangular','bare-area','ivc'],side=[.1,.9,-1],ghosts=[]),lv_ligaments=dict(ids=['liver','falciform','round-ligament','coronary','triangular'],side=[.1,.45,1],ghosts=[]),
pe_below=dict(ghosts=[]),pe_layers=dict(glass={"anterior-peritoneum":.3,"diaphragm":.3}),pe_folds=dict(ghosts=[]),aw_arteries=dict(drop=["femoral-artery"]), aw_back=dict(side=[0.25,.05,-1],ghosts=["hip-bones","lumbar-spine","lower-ribs"]), aw_nerves=dict(ghosts=["lower-ribs","cartilages","hip-bones","rectus"]),
aw_canal=dict(ghosts=[]),
co_fixed=dict(drop=["greater-omentum","gastrocolic"],add=["sigmoid-mesocolon"],ghosts=["caecum","ascending-colon","transverse-colon","descending-colon","iliac-colon","sigmoid-colon","right-angle","left-angle"]),
co_relations=dict(ids=["liver","stomach","spleen","duodenum","kidneys","ureters","bladder","ascending-colon","transverse-colon","descending-colon","sigmoid-colon","caecum","gallbladder"],ghosts=[]),
dp_block=dict(ids=["duodenum","pancreas","spleen","aorta","ivc","sma","smv","kidneys","gallbladder","coeliac-trunk","bile-duct"],side=[.05,.08,1],frame=["duodenum","pancreas","spleen","kidneys"],ghosts=[]),
dp_spleen=dict(ids=["spleen","pancreas","splenic-artery","splenic-vein","left-kidney","stomach","left-flexure","left-adrenal"],glass={"stomach":.28},side=[.1,.1,1],frame=["spleen","stomach","left-kidney"],ghosts=[]),
lv_position=dict(ids=["liver","gallbladder","stomach","diaphragm"],glass={"diaphragm":.12},ghosts=["duodenum"],side=[0,.03,1]),
lv_under=dict(ids=["segment-1","segment-2","segment-3","segment-4","segment-5","segment-6","segment-7","segment-8","gallbladder","portal-vein","ivc","round-ligament","proper-hepatic-artery","common-hepatic-duct"],quiet=["segment-2","segment-7","segment-6","segment-8"],drop=["common-hepatic-duct"],room=1.3,labels={"segment-1":"Caudate lobe (I)","segment-4":"Quadrate lobe (IV)","segment-5":"Right lobe","segment-3":"Left lobe"},colors={"segment-2":"#b5574a","segment-3":"#b5574a","segment-5":"#b5574a","segment-6":"#b5574a","segment-7":"#b5574a","segment-8":"#b5574a","segment-1":"#d99a4a","segment-4":"#d9b45a"},frame=["segment-2","segment-3","segment-5","segment-6","segment-7","segment-8"],side=[0,-1,-.45],ghosts=[]),
oc_nerves=dict(frame=["tongue","lingual-vein","lingual-artery","glossopharyngeal"],ghosts=["mandible","hyoid"],frame_top=1),
oe_above=dict(frame=["trachea","left-subclavian","svc","left-common-carotid"],ghosts=["oesophagus","trachea"]),
oe_between=dict(side=[-.55,.15,-.9],add=["azygos-arch","azygos"],frame=["trachea","aortic-arch","left-bronchus","inter-part"],ghosts=["oesophagus"],drop=["t4"]),
oe_hiatus=dict(add=["diaphragm","left-crus","infra-part","vagus"],glass={"diaphragm":.22},frame=["hiatus-part","abdominal-part"],room=5,ghosts=[]),
oe_below=dict(add=["vagus"],frame=["thoracic-aorta","left-atrium"]),
ph_naso=dict(side=[-.75,.12,-.75],glass={"nasopharynx":.3},ghosts=[],add=["nasal-cavity"],quiet=["nasal-cavity"]),
ph_neighbours=dict(side=[.9,.05,.5],add=["oropharynx","laryngopharynx","nasopharynx","thyroid-cartilage"],quiet=["nasopharynx"],ghosts=[]),
ra_arteries=dict(add=["rectum","anal-canal"],glass={"rectum":.3,"anal-canal":.3},frame=["superior-rectal-artery","internal-pudendal-artery","inferior-rectal-artery"],ghosts=["sacrum","hip-bones"],room=1.05),
ra_veins=dict(add=["rectum","anal-canal"],glass={"rectum":.3,"anal-canal":.3},frame=["internal-pudendal-vein","inferior-rectal-vein","internal-iliac-vein"],ghosts=["sacrum","hip-bones"],room=1.15),
ra_nerves=dict(ghosts=["rectum","anal-canal","hip-bones","sacrum"],add=["rectum"],glass={"rectum":.3},side=[.5,.1,.85]),
ra_men=dict(frame=["rectum","bladder","prostate","bulb-of-penis"],ghosts=["sacrum","coccyx","anal-canal"]),
ra_women=dict(drop=["posterior-fornix"],ghosts=["sacrum"]),
ra_peritoneum=dict(ghosts=['sacrum']), st_nerves=dict(drop=['vagus'],add=['stomach','right-vagus'],quiet=['right-vagus'],glass={'stomach':.25},frame=['stomach','splenic-nodes','portal-vein','right-gastric-nodes'],ghosts=['spleen','duodenum']),
st_arteries=dict(add=['stomach'],glass={'stomach':.25},frame=['stomach','gastroduodenal-artery','coeliac-trunk'],ghosts=['spleen','duodenum']),
pe_men=dict(ghosts=[]), pe_women=dict(ghosts=[]),
pe_fasciae=dict(ghosts=[],glass={'liver':.55}),
sg_glands=dict(ids=["parotid","submandibular","sublingual","minor-glands","parotid-duct","submandibular-duct","mandible","lips","tongue","palate"],glass={"mandible":.2,"lips":.35,"tongue":.4,"palate":.3},side=[.85,.05,.6],ghosts=[]),
si_relations=dict(drop=["greater-omentum","sigmoid-colon"],add=["jejunum","duodenum","bladder","liver"],colors={"bladder":"#e3cf6a","duodenum":"#e0a05a","ascending-colon":"#d9a06a","transverse-colon":"#d9a06a","descending-colon":"#d9a06a"},ghosts=[]),
si_lymph=dict(drop=["aortic-nodes"]),
)
U={"aw-arteries":"arterial","aw-nerves":"^Nerves","oe-narrow":"narrow","oe-parts":"^The parts","oe-above":"^Above","oe-between":"^Between","oe-below":"^Below","ph-naso":"^1","ph-oro":"^2","ph-laryngo":"^3","ra-men":"^In front","ra-women":"^In front","ra-behind":"^Behind","dp-ducts":"ducts","pe-folds":"folds","pe-mesos":"mesos","pe-fasciae":"fusion","pe-above":"^Above","pe-below":"^Below","pe-men":"pelvis","pe-women":"pelvis","pe-bursa":"rooms","sg-behind":"other relations","sg-bed":"three walls","oc-nerves":"^Nerves","si-root":"root"}
for j in J:
    if j["name"][3:] in U: j["under"]=U[j["name"][3:]]
for j in J:
    o=O.get(j["name"][3:].replace("-","_"))
    if o: j.update({k:v for k,v in o.items() if k!="frame_top"})
T="Intestinal phase - small intestine and colon"
# made by rectum.py
J+=[{"name":"3d-ip-rectum","lesson":"door","in":T,"at":14,"replaces":"ip-rectum","side":[0,0,1]},{"name":"3d-ip-rectum-full","lesson":"door","in":T,"at":15,"side":[0,0,1]}]
# histology and biochemistry: the pictures are written in the lessons themselves
H,B="Generalities on the digestive tube","Macro and trace elements"
for n,sec,o in (("organs","Who gives what",dict(quiet=["pharynx"],glass={"liver":.3,"transverse-right":.5})),("embryo","The gut of the embryo",{}),("wall","The five layers",dict(side=[.55,.72,1],drop=["lymph-vessel"])),("mucosa","The mucosa, close up",{}),("squamous","The oesophagus is different",{}),("submucosa","Submucosa",dict(ghosts=["epithelium","circular-muscle","longitudinal-muscle","lamina-propria"],side=[.55,.55,1],room=1.05)),("outside","Serosa or adventitia",dict(side=[.1,.5,1])),("cajal","The cells of Cajal",{})):
    J.append({"name":"3d-hw-"+n,"lesson":"digestive-wall","section":sec,"in":H,"ghosts":[],**o})
for n,sec,o in (("salts","Two families",dict(add=["sodium-pump","potassium-channel"])),("enzymes","What trace elements do",{}),("body","Iron: where it is",dict(add=["pancreas","bile-duct"],quiet=["bile-duct","pancreas"])),("door","Iron through the gut cell",dict(quiet=["gut-cell","door-vessel"],add=["gut-cell-nucleus","lysosome","door-blood"])),("hepcidin","Who opens and closes the door",dict(ids=["hepcidin","ferroportin","lysosome","basal-membrane","door-ferritin","iron-2"],add=["gut-cell","hephaestin"],quiet=["gut-cell"],frame=["basal-membrane","lysosome","hepcidin"],room=1.0)),("macrophage","The macrophage recycles",{}),("ferritin","Ferritin, the store",{}),("transferrin","Transferrin, the taxi",{}),("copper","Copper",dict(quiet=["copper-membranes"]))):
    J.append({"name":"3d-te-"+n,"lesson":"trace-elements","section":sec,"in":B,"ghosts":[],**o})
json.dump(J,open("pictures.json","w"),indent=1);print(len(J))
