import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** One chest, two ways to look: the body, and the X-ray of that same body.
 *  The X-ray is worked out, not painted: for every point of the picture we add up the water, bone and air that the ray crosses. */

export type Seg = "rul-apical" | "rul-posterior" | "rul-anterior" | "ml" | "rll" | "lul-apicoposterior" | "lul-anterior" | "lingula" | "lll";
export const SEGS: Seg[] = ["rul-apical", "rul-posterior", "rul-anterior", "ml", "rll", "lul-apicoposterior", "lul-anterior", "lingula", "lll"];
export type Film = {
  yaw: number; pitch: number;
  /** 0 the body, 1 the X-ray. */
  mix: number;
  /** The tube: behind the patient (-1, normal), in front (+1). */
  tube: number;
  /** 0 is right, below is too white (not enough rays), above is too black (too many). */
  dose: number;
  /** 1 full inspiration, 0 expiration. */
  breath: number;
  /** Filled segments, from 0 to 1. */
  fill: Partial<Record<Seg, number>>;
  water: "none" | "small" | "left" | "right"; pneumo: boolean; level: boolean; bubble: boolean;
  /** Lit structures, outlined on the picture. */
  mark: string[];
  zoom: number;
  glass: boolean;
};
export const FILM: Film = { yaw: 0, pitch: 0, mix: 1, tube: -1, dose: 0, breath: 1, fill: {}, water: "none", pneumo: false, level: false, bubble: true, mark: [], zoom: 1, glass: false };

const WATER = .8, LUNG = .64; // What a centimetre of water stops, and what a centimetre of lung lacks beside it.
const COLORS: Record<string, number> = { body: 0xe3b79c, lung: 0xe7a6a3, heart: 0xb8423f, aorta: 0xc8443c, bone: 0xeee3cd, air: 0x9fc9d6, ves: 0xb65a72, liver: 0x9a4a3a, stomach: 0xd99a86, water: 0x7fb4d6 };
export const CENTRE = new THREE.Vector3(0, 1.297, 0);
const HALF = .182; // Half of the height that fits in the picture, in metres.

export const SUM_V = /* glsl */`
uniform mat3 turn; uniform vec3 centre, scale; uniform vec2 shift; uniform float tube, inset, breath; varying float deep;
void main(){
  vec3 p = position + normal * inset - centre;
  // Breathing: the bases go up when the air leaves.
  float low = (1. - smoothstep(-.1, .02, p.y)) * smoothstep(-.22, -.12, p.y); p.y += (1. - breath) * low * .042; p.xz *= 1. - (1. - breath) * .05;
  p = turn * p; float s = 1. + tube * p.z / 1.8; deep = p.z * 100.;
  gl_Position = vec4((p.xy * s + shift) / scale.xy, 0., 1.);
}`;
const SUM_F = /* glsl */`precision highp float; uniform float weight; varying float deep;
void main(){ gl_FragColor = vec4((gl_FrontFacing ? 1. : -1.) * deep * weight, 0., 0., 1.); }`;
const QUAD_V = "varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const BLUR_F = /* glsl */`precision highp float; uniform sampler2D sum; uniform vec2 stepBy; varying vec2 at;
void main(){ float t = 0., w = 0.; for (int i = -9; i <= 9; i++) { float g = exp(-float(i * i) / 36.); t += texture2D(sum, at + float(i) * stepBy).r * g; w += g; } gl_FragColor = vec4(t / w, 0., 0., 1.); }`;
const SHOW_F = /* glsl */`precision highp float; uniform sampler2D sum, soft, mark; uniform vec2 px; uniform float mixIn, dose, grain, lit, side; varying vec2 at;
float noise(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float cm(vec2 p){ return texture2D(sum, p).r; }
void main(){
  float t = cm(at) * .36 + (cm(at + vec2(px.x, 0.)) + cm(at - vec2(px.x, 0.)) + cm(at + vec2(0., px.y)) + cm(at - vec2(0., px.y))) * .16;
  float far = texture2D(soft, at).r;
  float level = t - far * .32 + (t - far) * .3;
  float bright = 1. / (1. + exp(-(level - 9.75 - side * 4.6 - dose * 4.4) / 2.3));
  bright = pow(smoothstep(.06, 1.06, bright), 1.12); bright *= smoothstep(.0, 1.4, t);
  bright += (noise(at * 811.) - .5) * grain * (.35 + bright * .4);
  vec3 film = vec3(bright) * vec3(.965, .985, 1.);
  float m = smoothstep(.02, .5, texture2D(mark, at).r), e = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7854; e = max(e, abs(m - smoothstep(.02, .5, texture2D(mark, at + vec2(cos(a), sin(a)) * px * 1.6).r))); }
  film = mix(film, vec3(.36, .86, .62), lit * (m * .13 + e * .85));
  gl_FragColor = vec4(film, mixIn);
}`;

type Part = { name: string; geometry: THREE.BufferGeometry; mesh: THREE.Mesh; kind: string };

export class Chest {
  readonly parts = new Map<string, Part>();
  film: Film = { ...FILM };
  onFrame: ((seconds: number) => void) | null = null;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 4);
  readonly model = new THREE.Group();
  /** How far each side of the chest is open now: the patient's right, then the left. */
  readonly open = { value: new THREE.Vector2() };
  private readonly renderer: THREE.WebGLRenderer;
  private sum!: THREE.WebGLRenderTarget; private a!: THREE.WebGLRenderTarget; private b!: THREE.WebGLRenderTarget; private mark!: THREE.WebGLRenderTarget;
  private readonly summing = new THREE.Scene(); private readonly marking = new THREE.Scene(); private readonly flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private readonly stage = new THREE.Scene();
  private readonly shared = { turn: { value: new THREE.Matrix3() }, centre: { value: CENTRE }, scale: { value: new THREE.Vector3() }, shift: { value: new THREE.Vector2() }, tube: { value: -1 }, breath: { value: 1 } };
  private readonly blur: THREE.ShaderMaterial; private readonly show: THREE.ShaderMaterial;
  private readonly layers: { part: string; mesh: THREE.Mesh; weigh: (film: Film) => number }[] = []; private readonly marks = new Map<string, THREE.Mesh>();
  private readonly type: THREE.TextureDataType;
  private drawn = ""; private raf = 0; private last = 0; private gone = false; private size = { w: 1, h: 1, left: 0, bottom: 0, top: 0 };
  /** What is on screen now, sliding towards the film that was asked for. */
  readonly live = { yaw: 0, pitch: 0, mix: 1, dose: 0, breath: 1, tube: -1, zoom: 1, glass: 0, fill: Object.fromEntries(SEGS.map((id) => [id, 0])) as Record<Seg, number>, small: 0, left: 0, right: 0, pneumo: 0, level: 0, bubble: 1 };
  quick = false;

  constructor(readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.autoClear = false;
    const gl = this.renderer.getContext();
    gl.getExtension("EXT_color_buffer_float"); this.type = gl.getExtension("EXT_float_blend") ? THREE.FloatType : THREE.HalfFloatType;
    const quad = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, transparent = false) => new THREE.ShaderMaterial({ vertexShader: QUAD_V, fragmentShader, uniforms, depthTest: false, depthWrite: false, transparent });
    this.blur = quad(BLUR_F, { sum: { value: null }, stepBy: { value: new THREE.Vector2() } });
    this.show = quad(SHOW_F, { sum: { value: null }, soft: { value: null }, mark: { value: null }, px: { value: new THREE.Vector2() }, mixIn: { value: 1 }, dose: { value: 0 }, grain: { value: .045 }, lit: { value: 0 }, side: { value: 0 } }, true);
    this.quad.frustumCulled = false; this.stage.add(this.quad);
    this.scene.add(this.model, new THREE.HemisphereLight(0xffffff, 0xb9c4c0, 1.9));
    const key = new THREE.DirectionalLight(0xfff4ea, 2.3); key.position.set(-.8, 1, 1.4); const rim = new THREE.DirectionalLight(0xdcefff, .9); rim.position.set(1, .2, -.6); this.scene.add(key, rim);
    this.camera.position.set(0, 0, 2);
  }

  async load(url: string, onPercent?: (value: number) => void) {
    const file = await new GLTFLoader().loadAsync(url, (event) => onPercent?.(event.total ? Math.round(event.loaded / event.total * 100) : 50));
    file.scene.updateMatrixWorld(true);
    file.scene.traverse((item) => {
      if (!(item instanceof THREE.Mesh)) return;
      const packed = item.geometry as THREE.BufferGeometry, from = packed.getAttribute("position"), at = new Float32Array(from.count * 3), p = new THREE.Vector3();
      for (let i = 0; i < from.count; i++) p.fromBufferAttribute(from, i).applyMatrix4(item.matrixWorld).toArray(at, i * 3);
      const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(at, 3)); geometry.setIndex(packed.index); geometry.computeVertexNormals();
      const name = item.name, kind = /^(rib|clav|scap|hume|spine|stern)/.test(name) ? "bone" : /^(water|level)/.test(name) ? "water" : /^(lung|seg|stump)/.test(name) ? "lung" : name.split("-")[0];
      const glassy = kind === "body" || kind === "lung" || kind === "water";
      const material = new THREE.MeshStandardMaterial({ color: COLORS[kind] ?? 0xcccccc, roughness: .62, transparent: glassy, opacity: 1, side: THREE.FrontSide });
      if (kind === "body") material.onBeforeCompile = (shader) => {
        shader.uniforms.open = this.open; shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nuniform vec2 open;").replace("#include <begin_vertex>", `#include <begin_vertex>
          float rise = smoothstep(1.1, 1.2, position.y) * smoothstep(1.46, 1.36, position.y) * smoothstep(-.05, .06, position.z + abs(position.x) * .6);
          transformed += normal * rise * mix(open.x, open.y, smoothstep(-.03, .03, position.x)) * .0085;`);
      };
      const mesh = new THREE.Mesh(geometry, material); mesh.position.copy(CENTRE).negate(); mesh.name = name; mesh.renderOrder = kind === "body" ? 3 : kind === "water" ? 2 : kind === "lung" ? 1 : 0;
      this.model.add(mesh); this.parts.set(name, { name, geometry, mesh, kind });
    });
    this.weighAll();
  }

  private sumOf(part: string, weigh: (film: Film) => number, inset = 0) {
    const from = this.parts.get(part); if (!from) return;
    const material = new THREE.ShaderMaterial({ vertexShader: SUM_V, fragmentShader: SUM_F, uniforms: { ...this.shared, weight: { value: 1 }, inset: { value: inset } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    const mesh = new THREE.Mesh(from.geometry, material); mesh.frustumCulled = false; this.summing.add(mesh); this.layers.push({ part, mesh, weigh });
  }
  private weighAll() {
    const now = this.live;
    // Water is water: the heart, the vessels, the liver, a filled lobe and pleural fluid weigh the same. That is what makes the silhouette sign.
    this.sumOf("body", () => WATER); this.sumOf("heart", () => .05); this.sumOf("aorta", () => .05); this.sumOf("liver", () => .04);
    this.sumOf("lung-left", () => -LUNG); this.sumOf("lung-right", () => -LUNG - now.pneumo * (WATER - LUNG));
    this.sumOf("air-out", () => -WATER); this.sumOf("stomach-air", () => -WATER * now.bubble);
    for (const id of SEGS) {
      const right = /^(r|m)/.test(id), here = () => (right ? 1 - now.pneumo : 1), wet = () => now.fill[id];
      this.sumOf("seg-" + id, () => wet() * (LUNG + .03) * here()); this.sumOf("ves-" + id, () => (1 - wet()) * .8 * here()); this.sumOf("air-" + id, () => (-.06 - wet() * LUNG) * here());
    }
    this.sumOf("water-left-small", () => now.small * (LUNG + .03)); this.sumOf("water-left", () => now.left * (LUNG + .03)); this.sumOf("water-right", () => now.right * (LUNG + .03));
    this.sumOf("stump-right", () => now.pneumo * .55); this.sumOf("level-right", () => now.level * WATER);
    for (const [name, part] of this.parts) if (part.kind === "bone") { const thick = /spine/.test(name) ? 1 : /scap/.test(name) ? .85 : 1.25; this.sumOf(name, () => thick * 1.05); this.sumOf(name, () => -thick * .75, -.0011); }
  }

  resize(w: number, h: number, left: number, top: number, bottom: number) {
    const ratio = Math.min(window.devicePixelRatio || 1, 2); this.size = { w, h, left, top, bottom };
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false);
    const W = Math.max(2, Math.round(w * ratio)), H = Math.max(2, Math.round(h * ratio));
    for (const target of [this.sum, this.a, this.b, this.mark]) target?.dispose();
    const make = (x: number, y: number, type: THREE.TextureDataType, filter: THREE.MagnificationTextureFilter) => new THREE.WebGLRenderTarget(x, y, { type, format: THREE.RGBAFormat, depthBuffer: false, minFilter: filter as THREE.MinificationTextureFilter, magFilter: filter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
    this.sum = make(W, H, this.type, THREE.NearestFilter); this.a = make(W >> 3 || 1, H >> 3 || 1, THREE.HalfFloatType, THREE.LinearFilter); this.b = make(W >> 3 || 1, H >> 3 || 1, THREE.HalfFloatType, THREE.LinearFilter); this.mark = make(W, H, this.type, THREE.NearestFilter);
    this.show.uniforms.px.value.set(1 / W, 1 / H); this.drawn = "";
  }

  /** Metres to screen: how big the chest is and where it sits. */
  private frame() {
    const { w, h, left, top, bottom } = this.size, wide = Math.max(80, w - left), tall = Math.max(80, h - top - bottom);
    const pixels = Math.min(tall / (HALF * 2), wide / .42) * this.live.zoom; // Pixels in a metre.
    return { x: w / 2 / pixels, y: h / 2 / pixels, dx: left / 2 / pixels, dy: (bottom - top) / 2 / pixels, pixels };
  }
  private slide(dt: number) {
    const k = this.quick ? 1 : 1 - Math.exp(-dt * 6.5), to = this.film, now = this.live, go = (key: "yaw" | "pitch" | "mix" | "dose" | "breath" | "tube" | "zoom" | "small" | "left" | "right" | "pneumo" | "level" | "bubble" | "glass", value: number) => { now[key] += (value - now[key]) * k; if (Math.abs(value - now[key]) < 1e-3) now[key] = value; };
    go("yaw", to.yaw); go("pitch", to.pitch); go("mix", to.mix); go("dose", to.dose); go("breath", to.breath); go("tube", to.tube); go("zoom", to.zoom); go("glass", to.glass ? 1 : 0);
    go("small", to.water === "small" ? 1 : 0); go("left", to.water === "left" ? 1 : 0); go("right", to.water === "right" ? 1 : 0); go("pneumo", to.pneumo ? 1 : 0); go("level", to.level ? 1 : 0); go("bubble", to.bubble ? 1 : 0);
    for (const id of SEGS) now.fill[id] += ((to.fill[id] ?? 0) - now.fill[id]) * k;
  }

  draw(dt = .016) {
    if (!this.sum || !this.parts.size) return;
    this.slide(dt);
    // Nothing moved: keep the picture, and the battery.
    const key = JSON.stringify([this.live, this.film.mark, this.open.value, this.size]); if (key === this.drawn) return; this.drawn = key;
    const now = this.live, view = this.frame(), turn = new THREE.Matrix4().makeRotationX(now.pitch).multiply(new THREE.Matrix4().makeRotationY(now.yaw)), r = this.renderer;
    this.shared.turn.value.setFromMatrix4(turn); this.shared.scale.value.set(view.x, view.y, 1); this.shared.shift.value.set(view.dx, view.dy); this.shared.tube.value = now.tube * Math.cos(now.yaw) + Math.abs(Math.sin(now.yaw));
    // On a lateral the left side is against the plate.
    this.shared.breath.value = now.breath;
    this.model.rotation.set(0, 0, 0); this.model.setRotationFromMatrix(turn); this.model.position.set(view.dx, view.dy, 0);
    this.camera.left = -view.x; this.camera.right = view.x; this.camera.top = view.y; this.camera.bottom = -view.y; this.camera.updateProjectionMatrix();
    r.setClearColor(0, 0);
    if (now.mix > .003) {
      for (const layer of this.layers) { const weight = layer.weigh(this.film); layer.mesh.visible = Math.abs(weight) > .002; (layer.mesh.material as THREE.ShaderMaterial).uniforms.weight.value = weight; }
      r.setRenderTarget(this.sum); r.clear(); r.render(this.summing, this.flat);
      const lit = this.film.mark.filter((name) => this.parts.has(name));
      for (const [name, mesh] of this.marks) mesh.visible = lit.includes(name);
      for (const name of lit) if (!this.marks.has(name)) { const mesh = new THREE.Mesh(this.parts.get(name)!.geometry, new THREE.ShaderMaterial({ vertexShader: SUM_V, fragmentShader: SUM_F, uniforms: { ...this.shared, weight: { value: 1 }, inset: { value: 0 } }, side: THREE.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor })); mesh.frustumCulled = false; this.marks.set(name, mesh); this.marking.add(mesh); }
      r.setRenderTarget(this.mark); r.clear(); if (lit.length) r.render(this.marking, this.flat);
      this.quad.material = this.blur; this.blur.uniforms.sum.value = this.sum.texture; this.blur.uniforms.stepBy.value.set(1 / this.a.width, 0); r.setRenderTarget(this.a); r.clear(); r.render(this.stage, this.flat);
      this.blur.uniforms.sum.value = this.a.texture; this.blur.uniforms.stepBy.value.set(0, 1 / this.b.height); r.setRenderTarget(this.b); r.clear(); r.render(this.stage, this.flat);
      r.setRenderTarget(null);
    }
    r.clear();
    if (now.mix < .997) {
      const soft = now.glass;
      for (const part of this.parts.values()) {
        const m = part.mesh.material as THREE.MeshStandardMaterial, n = part.name; let on = false, alpha = 1;
        if (n === "body") { on = true; alpha = 1 - soft * .8; }
        else if (soft > .03) {
          if (part.kind === "bone") on = !/humer/.test(n); else if (n === "heart" || n === "aorta" || n === "air-out") on = true;
          else if (n === "liver") on = true; else if (n === "stomach-air") on = this.film.mark.includes(n);
          else if (n === "lung-left") { on = true; alpha = .62; } else if (n === "lung-right") { on = now.pneumo < .5; alpha = .62; } else if (n === "stump-right") on = now.pneumo >= .5;
          else if (n.startsWith("seg-")) { const wet = now.fill[n.slice(4) as Seg]; on = wet > .03; alpha = wet; }
          else if (n.startsWith("water")) { const k = n === "water-left-small" ? now.small : n === "water-left" ? now.left : now.right; on = k > .03; alpha = k * .85; } else if (n === "level-right") { on = now.level > .03; alpha = .85; }
        }
        part.mesh.visible = on; m.opacity = alpha; m.depthWrite = alpha > .9;
        const lit = this.film.mark.includes(n); m.emissive.setHex(lit ? 0x0d5c40 : 0); m.emissiveIntensity = lit ? .5 : 0; m.color.setHex(lit ? 0x35b583 : n.startsWith("seg-") ? 0xf0e4c0 : COLORS[part.kind] ?? 0xcccccc);
        if (n === "stomach-air") { m.depthTest = false; part.mesh.renderOrder = 2; }
      }
      r.render(this.scene, this.camera);
    }
    if (now.mix > .003) {
      const u = this.show.uniforms; u.sum.value = this.sum.texture; u.soft.value = this.b.texture; u.mark.value = this.mark.texture; u.mixIn.value = now.mix; u.dose.value = now.dose; u.side.value = Math.sin(now.yaw) ** 2; u.lit.value = this.film.mark.length ? 1 : 0;
      this.quad.material = this.show; r.render(this.stage, this.flat);
    }
  }
  run() {
    const step = (at: number) => { if (this.gone) return; const dt = Math.min(.1, (at - this.last) / 1000); this.last = at; this.onFrame?.(at / 1000); this.draw(dt); this.raf = requestAnimationFrame(step); };
    this.last = performance.now(); this.raf = requestAnimationFrame(step);
  }
  /** Every structure under a point of the picture, from the front to the back, with how much of it the ray crosses, in centimetres. */
  through(px: number, py: number, names?: string[]) {
    const view = this.frame(), { w, h } = this.size, x = (px - w / 2) / view.pixels - view.dx, y = (h / 2 - py) / view.pixels - view.dy, s = (z: number) => 1 + (this.live.mix > .5 ? this.shared.tube.value : 0) * z / 1.8;
    const back = new THREE.Matrix3().copy(this.shared.turn.value).invert(), from = new THREE.Vector3(x / s(.4), y / s(.4), .4).applyMatrix3(back).add(CENTRE), to = new THREE.Vector3(x / s(-.4), y / s(-.4), -.4).applyMatrix3(back).add(CENTRE);
    const ray = new THREE.Raycaster(from, to.sub(from).normalize()), out: { name: string; near: number; cm: number; point: THREE.Vector3 }[] = [];
    for (const part of this.parts.values()) {
      if (names ? !names.includes(part.name) : /^(ves|water|level|stump|seg)/.test(part.name)) continue;
      const g = part.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!ray.ray.intersectsBox(g.boundingBox!)) continue;
      const mesh = new THREE.Mesh(g, BOTH), hits = ray.intersectObject(mesh, false); if (hits.length < 1) continue;
      out.push({ name: part.name, near: hits[0].distance, cm: (hits[hits.length - 1].distance - hits[0].distance) * 100, point: hits[0].point.clone() });
    }
    return out.sort((a, b) => a.near - b.near);
  }
  /** The point of the skin in front of (or behind) a place. */
  skin(x: number, y: number, back = false) {
    const part = this.parts.get("body"); if (!part) return new THREE.Vector3(x, y, back ? -.12 : .12);
    const hit = new THREE.Raycaster(new THREE.Vector3(x, y, back ? -1 : 1), new THREE.Vector3(0, 0, back ? 1 : -1)).intersectObject(new THREE.Mesh(part.geometry, BOTH), false)[0];
    return hit ? hit.point : new THREE.Vector3(x, y, back ? -.12 : .12);
  }
  /** Where a point of the body is on the screen. */
  place(point: THREE.Vector3) {
    const view = this.frame(), p = point.clone().sub(CENTRE).applyMatrix3(this.shared.turn.value), s = 1 + (this.live.mix > .5 ? this.shared.tube.value : 0) * p.z / 1.8;
    return { x: (p.x * s + view.dx) * view.pixels + this.size.w / 2, y: this.size.h / 2 - (p.y * s + view.dy) * view.pixels, z: p.z };
  }
  dispose() { this.gone = true; cancelAnimationFrame(this.raf); for (const target of [this.sum, this.a, this.b, this.mark]) target?.dispose(); for (const part of this.parts.values()) part.geometry.dispose(); this.renderer.dispose(); }
}
const BOTH = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
