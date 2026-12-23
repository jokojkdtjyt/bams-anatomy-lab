import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";

export type LessonStructure = {
  id: string;
  label: string;
  model: "visceral" | "cardiovascular";
  aliases: string[];
  group: string;
  description: string;
};

export const LESSON7_STRUCTURES: LessonStructure[] = [
  { id: "jejunum", label: "Jejunum", model: "visceral", aliases: ["Jejunum", "jejunum"], group: "Jejuno-ileum", description: "Proximal part of the jejuno-ileum, following the duodenojejunal angle." },
  { id: "duodenum", label: "Duodenum", model: "visceral", aliases: ["Duodenum", "duodenum"], group: "Neighbouring structures", description: "The fixed first part of the small intestine, ending at the duodenojejunal angle." },
  { id: "pancreas", label: "Pancreas", model: "visceral", aliases: ["Pancreas"], group: "Mesenteric root relations", description: "The root of the mesentery crosses the region of the uncinate process." },
  { id: "greater-omentum", label: "Greater omentum", model: "visceral", aliases: ["Greater omentum"], group: "Peritoneal relations", description: "An anterior relation of the jejuno-ileum." },
  { id: "transverse-colon", label: "Transverse colon", model: "visceral", aliases: ["Transverse colon", "transverse-colon"], group: "Peritoneal relations", description: "Superior relation of the jejuno-ileum, with its mesocolon." },
  { id: "ascending-colon", label: "Ascending colon", model: "visceral", aliases: ["Ascending colon", "ascending-colon"], group: "Peritoneal relations", description: "Right-sided relation of the jejuno-ileum." },
  { id: "descending-colon", label: "Descending colon", model: "visceral", aliases: ["Descending colon", "descending-colon"], group: "Peritoneal relations", description: "Left-sided relation of the jejuno-ileum." },
  { id: "sigmoid-colon", label: "Sigmoid colon", model: "visceral", aliases: ["Sigmoid colon", "sigmoid-colon"], group: "Peritoneal relations", description: "Inferior relation, with the pelvic organs." },
  { id: "ileum", label: "Ileum", model: "visceral", aliases: ["Ileum", "ileum"], group: "Jejuno-ileum", description: "Distal part of the small intestine, joining the caecum at the ileocecal junction." },
  { id: "appendix", label: "Appendix", model: "visceral", aliases: ["Appendix", "appendix"], group: "Neighbouring structures", description: "Narrow diverticulum arising from the caecum." },
  { id: "rectum", label: "Rectum", model: "visceral", aliases: ["Rectum", "rectum"], group: "Peritoneal relations", description: "Terminal pelvic part of the large intestine." },
  { id: "mesocolic-taenia", label: "Mesocolic taenia", model: "visceral", aliases: ["Mesocolic taenia", "mesocolic-taenia"], group: "Large intestine", description: "One of the longitudinal muscle bands of the colon." },
  { id: "omental-taenia", label: "Omental taenia", model: "visceral", aliases: ["Omental taenia", "omental-taenia"], group: "Large intestine", description: "Longitudinal muscle band associated with the omental attachment." },
  { id: "free-taenia", label: "Free taenia", model: "visceral", aliases: ["Free taenia", "free-taenia"], group: "Large intestine", description: "Free longitudinal muscle band of the colon." },
  { id: "aorta", label: "Abdominal aorta", model: "cardiovascular", aliases: ["Abdominal aorta"], group: "Posterior relations", description: "A major retroperitoneal structure posterior to the jejuno-ileum." },
  { id: "ivc", label: "Inferior vena cava", model: "cardiovascular", aliases: ["Inferior vena cava (abdominal part)", "Inferior vena cava"], group: "Mesenteric root relations", description: "Crossed by the root of the mesentery, posterior to the duodenum." },
  { id: "right-ureter", label: "Right ureter", model: "visceral", aliases: ["Ureter.r", "Right ureter"], group: "Mesenteric root relations", description: "One of the retroperitoneal structures crossed by the mesenteric root." },
  { id: "sma", label: "Superior mesenteric artery", model: "cardiovascular", aliases: ["Superior mesenteric artery"], group: "Vascularisation", description: "Main arterial supply of the jejuno-ileum; its intestinal branches form arcades." },
  { id: "smv", label: "Superior mesenteric vein", model: "cardiovascular", aliases: ["Superior mesenteric vein"], group: "Vascularisation", description: "Venous drainage follows the arterial arrangement toward the portal system." },
  { id: "portal-vein", label: "Hepatic portal vein", model: "cardiovascular", aliases: ["Hepatic portal vein"], group: "Vascularisation", description: "Receives venous blood from the mesenteric drainage." },
  { id: "ileal-branch", label: "Ileal branch of ileocolic artery", model: "cardiovascular", aliases: ["Ileal branch of ileocolic artery"], group: "Vascularisation", description: "A terminal ileal arterial branch represented in the source model." },
  { id: "right-gonadal-artery", label: "Right testicular artery", model: "cardiovascular", aliases: ["Right testicular artery.r", "Right testicular artery"], group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal artery." },
  { id: "right-gonadal-vein", label: "Right testicular vein", model: "cardiovascular", aliases: ["Right testicular vein"], group: "Mesenteric root relations", description: "Male anatomical model representation of the right gonadal vein." },
];

type Props = {
  focusId?: string | null;
  mode?: "explore" | "type" | "find" | "choose";
  onPick?: (id: string) => void;
  onStatus?: (status: string) => void;
  showLabels?: boolean;
  handMode?: boolean;
  hiddenIds?: string[];
  highlightIds?: string[];
  highlightColor?: string;
  className?: string;
};

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\.\d{3,}$/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function nodeNames(object: THREE.Object3D): string[] {
  const userData = object.userData as Record<string, unknown>;
  const extras = userData.extras && typeof userData.extras === "object" ? userData.extras as Record<string, unknown> : {};
  return [object.name, userData.name, userData.originalName, userData.objectName, userData.structureId, extras.name, extras.originalName, extras.structureId]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0);
}

export function ZAnatomyLessonViewer({
  focusId = null,
  mode = "explore",
  onPick,
  onStatus,
  showLabels = false,
  handMode = false,
  hiddenIds = [],
  highlightIds = [],
  highlightColor = "#d94b45",
  className = "",
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    objectMap: Map<string, THREE.Object3D>;
    meshes: THREE.Mesh[];
    labels: CSS2DObject[];
    labelRenderer: CSS2DRenderer;
    frame: (id: string | null) => void;
  } | null>(null);
  const pickRef = useRef(onPick);
  const modeRef = useRef(mode);
  const focusRef = useRef(focusId);
  const statusRef = useRef(onStatus);
  const labelsRef = useRef(showLabels);
  const hiddenIdsRef = useRef(hiddenIds);
  const highlightIdsRef = useRef(highlightIds);
  const highlightColorRef = useRef(highlightColor);

  useEffect(() => { pickRef.current = onPick; }, [onPick]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { focusRef.current = focusId; }, [focusId]);
  useEffect(() => { statusRef.current = onStatus; }, [onStatus]);
  useEffect(() => { labelsRef.current = showLabels; }, [showLabels]);
  useEffect(() => { hiddenIdsRef.current = hiddenIds; }, [hiddenIds]);
  useEffect(() => { highlightIdsRef.current = highlightIds; }, [highlightIds]);
  useEffect(() => { highlightColorRef.current = highlightColor; }, [highlightColor]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let raf = 0;
    const scene = new THREE.Scene();
    scene.background = null;
    const camera = new THREE.PerspectiveCamera(33, 1, 0.01, 100);
    camera.position.set(0, 0.5, 3.2);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
    renderer.setClearColor(0xffffff, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.className = "z-anatomy-canvas";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.background = "transparent";
    host.appendChild(renderer.domElement);

    const labelRenderer = new CSS2DRenderer();
    labelRenderer.setSize(Math.max(1, host.clientWidth), Math.max(1, host.clientHeight));
    labelRenderer.domElement.style.position = "absolute";
    labelRenderer.domElement.style.inset = "0";
    labelRenderer.domElement.style.pointerEvents = "none";
    labelRenderer.domElement.style.zIndex = "2";
    labelRenderer.domElement.className = "z-anatomy-label-layer";
    host.appendChild(labelRenderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x98a1ad, 2.0));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
    keyLight.position.set(-3, 5, 6);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0xdde7f2, 1.0);
    fillLight.position.set(4, 1, -4);
    scene.add(fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = handMode;
    controls.mouseButtons.LEFT = handMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.mouseButtons.RIGHT = handMode ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    controls.touches.ONE = handMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    controls.minDistance = 0.08;
    controls.maxDistance = 8;
    controls.rotateSpeed = 0.62;
    controls.zoomSpeed = 0.75;

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);
    const objectMap = new Map<string, THREE.Object3D>();
    const meshes: THREE.Mesh[] = [];
    const labels: CSS2DObject[] = [];
    const visceralMeshes: THREE.Mesh[] = [];
    let mappingFallback = false;
    const structureByName = new Map<string, string>();
    LESSON7_STRUCTURES.forEach((item) => item.aliases.forEach((alias) => structureByName.set(normalize(alias), item.id)));
    const loader = new GLTFLoader();

    let cameraTween: {
      start: number;
      duration: number;
      fromPosition: THREE.Vector3;
      toPosition: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
    } | null = null;

    const styleMeshes = (target: string | null) => {
      for (const mesh of meshes) {
        const id = mesh.userData.structureId as string | undefined;
        const isTarget = Boolean(target && id === target);
        const isKnown = Boolean(id);
        const originals = mesh.userData.lessonMaterials as THREE.Material[] | undefined;
        if (!originals) continue;
        const currentMaterials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        currentMaterials.forEach((material, index) => {
          const original = originals[index] as THREE.MeshStandardMaterial | undefined;
          const mat = material as THREE.MeshStandardMaterial;
          if (!original || !mat.color) return;
          if (modeRef.current === "explore" && highlightIdsRef.current.length && highlightIdsRef.current.includes(String(id))) {
            mat.color.set(highlightColorRef.current);
            mat.opacity = 1;
            mat.transparent = false;
            mat.emissive.set(highlightColorRef.current);
            mat.emissiveIntensity = 0.32;
          } else if (modeRef.current === "explore" && highlightIdsRef.current.length) {
            mat.color.copy(original.color);
            mat.opacity = 0.16;
            mat.transparent = true;
            mat.emissive.set(0x000000);
          } else if (modeRef.current === "explore") {
            mat.color.copy(original.color);
            mat.opacity = 0.92;
            mat.transparent = false;
            mat.emissive.set(0x000000);
          } else if (mappingFallback && !isTarget) {
            mat.color.copy(original.color);
            mat.opacity = modeRef.current === "find" ? 0.82 : 0.16;
            mat.transparent = modeRef.current !== "find";
            mat.emissive.set(0x000000);
          } else if (modeRef.current === "find") {
            mat.color.set(isKnown ? 0xb8bec7 : 0xd4d8df);
            mat.opacity = isKnown ? 0.78 : 0.1;
            mat.transparent = !isKnown;
            mat.emissive.set(0x000000);
          } else if (isTarget) {
            mat.color.set(0xf2a72e);
            mat.opacity = 1;
            mat.transparent = false;
            mat.emissive.set(0x8a4a08);
            mat.emissiveIntensity = 0.28;
          } else {
            mat.color.set(0xb6bec8);
            mat.opacity = isKnown ? 0.19 : 0.05;
            mat.transparent = true;
            mat.emissive.set(0x000000);
          }
          mat.depthWrite = mat.opacity > 0.7;
          mat.needsUpdate = true;
        });
      }
    };

    const frame = (id: string | null) => {
      const targetObject = id ? objectMap.get(id) : null;
      const bounds = targetObject
        ? new THREE.Box3().setFromObject(targetObject)
        : new THREE.Box3().setFromObject(modelRoot);
      if (bounds.isEmpty()) return;
      const center = bounds.getCenter(new THREE.Vector3());
      const size = bounds.getSize(new THREE.Vector3());
      const maxDimension = Math.max(size.x, size.y, size.z, 0.04);
      const viewDirection = camera.position.clone().sub(controls.target).normalize();
      if (viewDirection.lengthSq() < 0.001) viewDirection.set(0, 0, 1);
      const distance = Math.max(maxDimension * (id ? 2.25 : 2.05), id ? 0.34 : 0.9);
      const toPosition = center.clone().add(viewDirection.multiplyScalar(distance));
      cameraTween = {
        start: performance.now(),
        duration: 850,
        fromPosition: camera.position.clone(),
        toPosition,
        fromTarget: controls.target.clone(),
        toTarget: center,
      };
    };

    const resize = () => {
      if (!host || disposed) return;
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      labelRenderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDown: { x: number; y: number } | null = null;
    const onPointerDown = (event: PointerEvent) => {
      pointerDown = { x: event.clientX, y: event.clientY };
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!pointerDown || Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 5) {
        pointerDown = null;
        return;
      }
      pointerDown = null;
      if (modeRef.current === "type") return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes, true);
      const hit = hits.find((entry) => entry.object.visible && entry.object.userData.structureId);
      if (hit?.object.userData.structureId) pickRef.current?.(String(hit.object.userData.structureId));
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const animate = () => {
      if (disposed) return;
      raf = requestAnimationFrame(animate);
      if (cameraTween) {
        const t = Math.min(1, (performance.now() - cameraTween.start) / cameraTween.duration);
        const eased = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(cameraTween.fromPosition, cameraTween.toPosition, eased);
        controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, eased);
        if (t >= 1) cameraTween = null;
      }
      controls.update();
      renderer.render(scene, camera);
      labelRenderer.render(scene, camera);
    };
    animate();

    const loadModels = async () => {
      try {
        const loadGlb = async (file: string) => {
          const baseUrl = new URL(import.meta.env.BASE_URL, window.location.href);
          const assetUrl = new URL("models/" + file, baseUrl);
          statusRef.current?.("Loading " + file.replace(".glb", "").replaceAll("_", " ") + "…");
          const response = await fetch(assetUrl.href, { cache: "force-cache" });
          if (!response.ok) throw new Error("Model request failed (" + response.status + "): " + assetUrl.pathname);
          const buffer = await response.arrayBuffer();
          if (buffer.byteLength < 20) throw new Error("Model file is empty: " + assetUrl.pathname);
          return loader.parseAsync(buffer, assetUrl.href.slice(0, assetUrl.href.lastIndexOf("/") + 1));
        };
        // Prefer the full local Z-Anatomy assets. If they are absent from the
        // repository, load the licensed OrganUI intestines model as a real,
        // usable fallback instead of leaving the viewer empty.
        const scenes: { name: string; scene: THREE.Group }[] = [];
        let organUiFallback = false;
        try {
          const visceral = await loadGlb("08_visceral.glb");
          if (disposed) return;
          scenes.push({ name: "visceral", scene: visceral.scene });
        } catch (error) {
          console.warn("Local visceral GLB unavailable; trying OrganUI intestines model.", error);
          const url = "https://cdn.jsdelivr.net/gh/organui/intestines-3d@8386b2327715f32b2ec62b403b94a3e5f6a307e2/public/models/intestines.glb";
          statusRef.current?.("Loading licensed OrganUI intestines model…");
          const response = await fetch(url, { mode: "cors", cache: "force-cache" });
          if (!response.ok) throw new Error("OrganUI model request failed (" + response.status + ")");
          const buffer = await response.arrayBuffer();
          const gltf = await loader.parseAsync(buffer, url.slice(0, url.lastIndexOf("/") + 1));
          scenes.push({ name: "visceral", scene: gltf.scene });
          organUiFallback = true;
        }
        try {
          const cardiovascular = await loadGlb("05_cardiovascular.glb");
          if (disposed) return;
          scenes.push({ name: "cardiovascular", scene: cardiovascular.scene });
        } catch (error) {
          console.info("Cardiovascular Z-Anatomy GLB is not installed; continuing with available visceral anatomy.", error);
        }
        if (disposed) return;
        for (const entry of scenes) {
          entry.scene.traverse((object) => {
            const names = nodeNames(object);
            const id = names.map((name) => structureByName.get(normalize(name))).find((value): value is string => Boolean(value));
            if (id && !objectMap.has(id)) {
              object.userData.structureId = id;
              objectMap.set(id, object);
            }
            if ((object as THREE.Mesh).isMesh) {
              const mesh = object as THREE.Mesh;
              mesh.visible = false;
              mesh.castShadow = true;
              mesh.frustumCulled = true;
              const hadMaterialArray = Array.isArray(mesh.material);
              const sourceMaterials: THREE.Material[] = hadMaterialArray
                ? mesh.material as THREE.Material[]
                : [mesh.material as THREE.Material];
              const clonedMaterials: THREE.Material[] = sourceMaterials.map((material: THREE.Material) => material.clone());
              mesh.userData.lessonMaterials = clonedMaterials;
              // Preserve Three.js's single-material shape. Turning every
              // single material into an array makes ungrouped GLTF geometry invisible.
              mesh.material = hadMaterialArray ? clonedMaterials : clonedMaterials[0];
              meshes.push(mesh);
              if (entry.name === "visceral") visceralMeshes.push(mesh);
            }
          });
          modelRoot.add(entry.scene);
        }

        for (const item of LESSON7_STRUCTURES) {
          const root = objectMap.get(item.id);
          if (!root) continue;
          root.traverse((object) => {
            const mesh = object as THREE.Mesh;
            if (!mesh.isMesh) return;
            mesh.visible = true;
            mesh.userData.structureId = item.id;
          });
        }

        // Keep the scene focused on Lesson 7 when names map correctly. If the
        // upstream GLB has a different node-name variant, show the visceral
        // scene rather than leaving students with an empty canvas.
        const visibleNames = new Set(LESSON7_STRUCTURES.map((item) => item.id));
        for (const mesh of meshes) {
          if (!mesh.userData.structureId || !visibleNames.has(String(mesh.userData.structureId))) mesh.visible = false;
        }
        mappingFallback = organUiFallback || objectMap.size < 8;
        if (mappingFallback) {
          for (const mesh of visceralMeshes) mesh.visible = true;
        }

        const visibleBounds = new THREE.Box3();
        for (const mesh of meshes) {
          if (mesh.visible) visibleBounds.expandByObject(mesh);
        }
        const bounds = visibleBounds.isEmpty() ? new THREE.Box3().setFromObject(modelRoot) : visibleBounds;
        if (!bounds.isEmpty()) {
          const center = bounds.getCenter(new THREE.Vector3());
          modelRoot.position.sub(center);
          modelRoot.updateMatrixWorld(true);
          const overallSize = bounds.getSize(new THREE.Vector3());
          controls.target.set(0, 0, 0);
          camera.position.set(0, overallSize.y * 0.1, Math.max(overallSize.length() * 1.2, 1.0));
          camera.near = Math.max(overallSize.length() / 1000, 0.001);
          camera.far = Math.max(overallSize.length() * 20, 20);
          camera.updateProjectionMatrix();
        }

        // Add floating structure-name labels, anchored to each real mapped
        // object. They can be toggled in Explore and stay hidden in challenges.
        for (const item of LESSON7_STRUCTURES) {
          const targetObject = objectMap.get(item.id);
          if (!targetObject) continue;
          const objectBounds = new THREE.Box3().setFromObject(targetObject);
          if (objectBounds.isEmpty()) continue;
          const anchor = objectBounds.getCenter(new THREE.Vector3());
          modelRoot.worldToLocal(anchor);
          const element = document.createElement("div");
          const labelTone = item.group === "Vascularisation" ? "tone-vessel"
            : item.group === "Jejuno-ileum" ? "tone-intestine"
            : item.group === "Peritoneal relations" ? "tone-peritoneal"
            : item.group === "Mesenteric root relations" ? "tone-root"
            : item.group === "Posterior relations" ? "tone-posterior"
            : "tone-neighbour";
          element.className = "z-anatomy-name-tag " + labelTone;
          element.textContent = item.label;
          element.title = item.description;
          const label = new CSS2DObject(element);
          label.position.copy(anchor);
          label.userData.structureId = item.id;
          label.visible = labelsRef.current && !hiddenIdsRef.current.includes(item.id);
          modelRoot.add(label);
          labels.push(label);
        }

        styleMeshes(focusRef.current);
        if (focusRef.current) frame(focusRef.current);
        statusRef.current?.(organUiFallback
          ? "OrganUI intestines model loaded · " + objectMap.size + " structures mapped. BodyParts3D / Anatomography, © DBCLS · CC BY-SA 2.1 Japan · adapted by OrganUI."
          : mappingFallback
            ? "Model loaded · " + objectMap.size + "/" + LESSON7_STRUCTURES.length + " names mapped; showing visceral anatomy."
            : "3D anatomy ready · " + objectMap.size + "/" + LESSON7_STRUCTURES.length + " Lesson 7 structures mapped");
      } catch (error) {
        console.error("Z-Anatomy model load failed", error);
        const message = error instanceof Error ? error.message : String(error);
        statusRef.current?.("3D load error · " + message.slice(0, 110));
      }
    };
    void loadModels();

    engineRef.current = { scene, camera, controls, renderer, objectMap, meshes, labels, labelRenderer, frame };

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      labelRenderer.domElement.remove();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    for (const mesh of engine.meshes) {
      const id = mesh.userData.structureId as string | undefined;
      if (!id) continue;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((material) => {
        const mat = material as THREE.MeshStandardMaterial;
        const isTarget = Boolean(focusId && id === focusId);
        if (mode === "explore" && highlightIds.length && highlightIds.includes(String(id))) {
          mat.color.set(highlightColor);
          mat.opacity = 1;
          mat.transparent = false;
          mat.emissive.set(highlightColor);
          mat.emissiveIntensity = 0.32;
        } else if (mode === "explore" && highlightIds.length) {
          const original = (mesh.userData.lessonMaterials as THREE.MeshStandardMaterial[] | undefined)?.[materials.indexOf(material)];
          if (original?.color) mat.color.copy(original.color);
          mat.opacity = 0.16;
          mat.transparent = true;
          mat.emissive.set(0x000000);
        } else if (mode === "explore") {
          const original = (mesh.userData.lessonMaterials as THREE.MeshStandardMaterial[] | undefined)?.[materials.indexOf(material)];
          if (original?.color) mat.color.copy(original.color);
          mat.opacity = 0.92;
          mat.transparent = false;
          mat.emissive.set(0x000000);
        } else if (mode === "find") {
          mat.color.set(0xb8bec7);
          mat.opacity = 0.78;
          mat.transparent = false;
          mat.emissive.set(0x000000);
        } else if (isTarget) {
          mat.color.set(0xf2a72e);
          mat.opacity = 1;
          mat.transparent = false;
          mat.emissive.set(0x8a4a08);
          mat.emissiveIntensity = 0.28;
        } else {
          mat.color.set(0xb6bec8);
          mat.opacity = 0.19;
          mat.transparent = true;
          mat.emissive.set(0x000000);
        }
        mat.depthWrite = mat.opacity > 0.7;
        mat.needsUpdate = true;
      });
    }
    if (focusId) engine.frame(focusId);
  }, [focusId, mode, highlightIds, highlightColor]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.controls.enablePan = handMode;
    engine.controls.mouseButtons.LEFT = handMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    engine.controls.mouseButtons.RIGHT = handMode ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN;
    engine.controls.touches.ONE = handMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    engine.controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    engine.controls.update();
  }, [handMode]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const hidden = new Set(hiddenIds);
    engine.meshes.forEach((mesh) => {
      const id = mesh.userData.structureId as string | undefined;
      if (id) mesh.visible = !hidden.has(id);
    });
    engine.labels.forEach((label) => {
      const id = label.userData.structureId as string | undefined;
      label.visible = showLabels && mode === "explore" && (!id || !hidden.has(id));
    });
  }, [hiddenIds, showLabels, mode]);

  return <div ref={hostRef} className={"z-anatomy-viewport " + (handMode ? "hand-navigation " : "") + className} aria-label="Interactive Lesson 7 anatomical model" />;
}
