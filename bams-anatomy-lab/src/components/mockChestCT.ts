import type { ImagingStudy } from "./HybridRadiologyViewer";

const makeSlice = (n: number) => {
  const lungShift = Math.sin(n / 19 * Math.PI) * 9;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs><radialGradient id="bg"><stop stop-color="#555"/><stop offset="1" stop-color="#090909"/></radialGradient><filter id="blur"><feGaussianBlur stdDeviation="5"/></filter></defs>
  <rect width="512" height="512" fill="#050505"/><ellipse cx="256" cy="256" rx="190" ry="218" fill="url(#bg)" stroke="#888" stroke-width="5"/>
  <path d="M256 65 Q220 90 218 160 L225 220 Q170 175 135 212 Q95 260 135 370 Q170 435 225 395 L247 300 L265 300 L287 395 Q342 435 377 370 Q417 260 377 212 Q342 175 287 220 L294 160 Q292 90 256 65Z" fill="#111" stroke="#777" stroke-width="5"/>
  <path d="M245 92 L267 92 L276 300 L236 300Z" fill="#999" opacity=".55"/>
  <ellipse cx="256" cy="365" rx="75" ry="45" fill="#777" opacity=".4"/>
  <path d="M155 190 Q180 170 205 210 M357 190 Q332 170 307 210" stroke="#aaa" stroke-width="8" fill="none" opacity=".45"/>
  <circle cx="${300 + lungShift}" cy="244" r="10" fill="#ddd" opacity=".9"/>
  <text x="16" y="28" fill="#aaa" font-size="12">SCHEMATIC DEMO · ${n+1}</text></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
};

export const MOCK_CHEST_CT: ImagingStudy = {
  id: "demo-chest-20", title: "Chest CT · Axial teaching demo", modality: "CT", plane: "Axial",
  keySliceIndex: 9, slices: Array.from({length:20}, (_,i)=>makeSlice(i)),
  windowPresets: [{name:"Soft Tissue",brightness:1,contrast:1},{name:"Lung",brightness:1.12,contrast:1.35},{name:"Bone",brightness:1.2,contrast:1.7}],
  annotations: [{id:"demo-pe",label:"Pulmonary artery (demo marker)",description:"Illustrative marker only. This is not a real pulmonary embolism or diagnostic CT.",color:"#22c55e",sliceIndices:[8,9,10,11],polygons:[[{x:560,y:425},{x:610,y:405},{x:640,y:450},{x:590,y:475}]]}]
};
