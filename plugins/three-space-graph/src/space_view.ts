import { ItemView, WorkspaceLeaf } from "obsidian";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { createGargantuaBlackHole, type BlackHoleRig } from "./blackhole";
import { buildSpaceGraphData, type SpaceGraphData, type SpaceNode } from "./graph_layout";
import type { SpaceGraphTheme } from "./settings";

export const SPACE_GRAPH_VIEW_TYPE = "three-space-graph-view";

function createNebulaTexture(r: number, g: number, b: number): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.32)`);
  grad.addColorStop(0.4, `rgba(${r},${g},${b},0.10)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export class SpaceGraphView extends ItemView {
  private wrapEl!: HTMLElement;
  private tooltipEl!: HTMLElement;

  private getTheme: () => SpaceGraphTheme;
  private currentTheme: SpaceGraphTheme = "blackhole";
  private autoRotate = true;

  private renderer: THREE.WebGLRenderer | null = null;
  private composer: EffectComposer | null = null;
  private composerRenderTarget: THREE.WebGLRenderTarget | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private outputPass: OutputPass | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private graphGroup: THREE.Group | null = null;
  private nodePoints: THREE.Points | null = null;
  private edgeLines: THREE.LineSegments | null = null;
  private starPoints: THREE.Points | null = null;
  private nebulaSprites: THREE.Sprite[] = [];
  private blackHole: BlackHoleRig | null = null;
  private graphData: SpaceGraphData = { nodes: [], links: [], centerFile: null, centerLinks: [] };

  private animId = 0;
  private clock = new THREE.Clock();
  private simElapsed = 0;
  private isPaused = false;
  private resizeObs: ResizeObserver | null = null;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2(-999, -999);
  private hoveredIdx = -1;
  private downPos = { x: 0, y: 0 };

  constructor(leaf: WorkspaceLeaf, getTheme: () => SpaceGraphTheme = () => "blackhole") {
    super(leaf);
    this.getTheme = getTheme;
  }

  getViewType(): string {
    return SPACE_GRAPH_VIEW_TYPE;
  }

  getDisplayText(): string {
    return "3D Uzay Grafiği";
  }

  getIcon(): string {
    return "orbit";
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("tsg-root");
    this.wrapEl = this.contentEl.createDiv("tsg-canvas-wrap");
    this.tooltipEl = this.contentEl.createDiv("tsg-tooltip");

    this.initThree();
    this.rebuildGraph();

    this.registerDomEvent(window, "keydown", (ev: KeyboardEvent) => {
      if (ev.key.toLowerCase() !== "p") return;
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if (!this.contentEl.isShown()) return;
      this.isPaused = !this.isPaused;
      if (this.controls) {
        this.controls.autoRotate = this.isPaused ? false : this.autoRotate;
      }
    });

    this.animate();
  }

  async onClose(): Promise<void> {
    if (this.animId) cancelAnimationFrame(this.animId);
    if (this.resizeObs) this.resizeObs.disconnect();
    this.disposeGraphMeshes();
    this.disposeBlackHole();
    this.disposeNebulas();
    if (this.starPoints) {
      this.scene?.remove(this.starPoints);
      this.starPoints.geometry.dispose();
      (this.starPoints.material as THREE.Material).dispose();
      this.starPoints = null;
    }
    this.controls?.dispose();
    this.bloomPass?.dispose();
    this.bloomPass = null;
    this.outputPass?.dispose();
    this.outputPass = null;
    this.renderPass?.dispose();
    this.renderPass = null;
    this.composer?.dispose();
    this.composer = null;
    this.composerRenderTarget?.dispose();
    this.composerRenderTarget = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
  }

  public setTheme(theme: SpaceGraphTheme): void {
    const changed = theme !== this.currentTheme;
    this.applyTheme(theme, true);
    if (changed) {
      if (this.graphGroup) {
        this.graphGroup.rotation.y = 0;
      }
      this.rebuildGraph();
    }
  }

  private initThree(): void {
    const w = this.wrapEl.clientWidth || 800;
    const h = this.wrapEl.clientHeight || 600;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020307, 0.00055);
    this.scene = scene;

    this.currentTheme = this.getTheme();
    const fov = this.currentTheme === "blackhole" ? 50 : 55;
    const camera = new THREE.PerspectiveCamera(fov, w / h, 1, 4500);
    if (this.currentTheme === "blackhole") {
      camera.position.set(0, 30, 415);
    } else {
      camera.position.set(0, 140, 520);
    }
    this.camera = camera;

    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h);
    renderer.setClearColor(0x020307, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.wrapEl.appendChild(renderer.domElement);
    this.renderer = renderer;

    const gl = renderer.getContext();
    const supportsHalfFloat =
      renderer.capabilities.isWebGL2 || !!gl.getExtension("OES_texture_half_float");
    const renderTarget = new THREE.WebGLRenderTarget(w * pixelRatio, h * pixelRatio, {
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      samples: renderer.capabilities.isWebGL2 ? 4 : 0,
    });
    renderTarget.texture.name = "SpaceGraph.HDR";
    this.composerRenderTarget = renderTarget;

    const composer = new EffectComposer(renderer, renderTarget);
    composer.setPixelRatio(pixelRatio);
    composer.setSize(w, h);

    const renderPass = new RenderPass(scene, camera);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.38, 0.50, 0.90);
    const outputPass = new OutputPass();

    composer.addPass(renderPass);
    composer.addPass(bloomPass);
    composer.addPass(outputPass);

    this.composer = composer;
    this.renderPass = renderPass;
    this.bloomPass = bloomPass;
    this.outputPass = outputPass;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = this.autoRotate;
    controls.autoRotateSpeed = 0.35;
    controls.minDistance = 25;
    controls.maxDistance = 1800;
    this.controls = controls;

    this.graphGroup = new THREE.Group();
    scene.add(this.graphGroup);

    this.addBackdropStars(scene);
    this.applyTheme(this.currentTheme, false);

    const dom = renderer.domElement;
    dom.addEventListener("pointermove", (ev) => this.onPointerMove(ev));
    dom.addEventListener("pointerdown", (ev) => {
      this.downPos = { x: ev.clientX, y: ev.clientY };
    });
    dom.addEventListener("pointerup", (ev) => this.onPointerUp(ev));

    this.resizeObs = new ResizeObserver(() => {
      if (!this.renderer || !this.camera) return;
      const nw = this.wrapEl.clientWidth || 1;
      const nh = this.wrapEl.clientHeight || 1;
      const pr = Math.min(window.devicePixelRatio || 1, 2);
      this.camera.aspect = nw / nh;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(pr);
      this.renderer.setSize(nw, nh);
      this.composer?.setPixelRatio(pr);
      this.composer?.setSize(nw, nh);
      this.bloomPass?.setSize(nw, nh);
      if (this.starPoints) {
        const mat = this.starPoints.material as THREE.ShaderMaterial;
        if (mat.uniforms?.uPixelRatio) mat.uniforms.uPixelRatio.value = pr;
      }
      if (this.nodePoints) {
        const mat = this.nodePoints.material as THREE.ShaderMaterial;
        if (mat.uniforms?.uPixelRatio) mat.uniforms.uPixelRatio.value = pr;
      }
    });
    this.resizeObs.observe(this.wrapEl);
  }

  private addBackdropStars(scene: THREE.Scene): void {
    // 2.600 çok ölçekli derin uzay yıldızı
    const starCount = 2600;
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const brights = new Float32Array(starCount);
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xdbeafe),
      new THREE.Color(0xbae6fd),
      new THREE.Color(0xfef3c7),
      new THREE.Color(0xe9d5ff),
    ];
    for (let i = 0; i < starCount; i++) {
      const r = 950 + Math.random() * 1450;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = r * Math.cos(phi);
      const c = palette[i % palette.length];
      const bright = 0.28 + Math.pow(Math.random(), 1.6) * 0.72;
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      sizes[i] = 1.1 + Math.pow(Math.random(), 3.2) * 3.0;
      brights[i] = bright;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute("aBright", new THREE.BufferAttribute(brights, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uOpacity: { value: 0.65 },
      },
      vertexShader: `
        attribute float aSize;
        attribute float aBright;
        varying vec3 vColor;
        varying float vBright;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vBright = aBright;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (1050.0 / max(100.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vBright;
        uniform float uOpacity;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.06, d);
          float alpha = pow(core, 2.1) * vBright * uOpacity;
          gl_FragColor = vec4(vColor * (0.85 + 0.35 * core), alpha);
        }
      `,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
    });
    this.starPoints = new THREE.Points(geo, mat);
    this.starPoints.renderOrder = 0;
    scene.add(this.starPoints);
  }

  private addNebulas(scene: THREE.Scene): void {
    if (this.nebulaSprites.length > 0) return;
    const nebulas: Array<{ rgb: [number, number, number]; pos: [number, number, number]; scale: number }> = [
      { rgb: [56, 189, 248], pos: [-260, 110, -240], scale: 720 },
      { rgb: [168, 85, 247], pos: [280, -90, -260], scale: 760 },
      { rgb: [16, 185, 129], pos: [-120, -200, 220], scale: 580 },
      { rgb: [234, 179, 8], pos: [60, 180, 180], scale: 500 },
    ];
    for (const nb of nebulas) {
      const tex = createNebulaTexture(nb.rgb[0], nb.rgb[1], nb.rgb[2]);
      const spMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.55,
      });
      const sp = new THREE.Sprite(spMat);
      sp.position.set(nb.pos[0], nb.pos[1], nb.pos[2]);
      sp.scale.set(nb.scale, nb.scale, 1);
      scene.add(sp);
      this.nebulaSprites.push(sp);
    }
  }

  private disposeNebulas(): void {
    for (const sp of this.nebulaSprites) {
      this.scene?.remove(sp);
      sp.material.map?.dispose();
      sp.material.dispose();
    }
    this.nebulaSprites = [];
  }

  private disposeBlackHole(): void {
    if (!this.blackHole) return;
    this.scene?.remove(this.blackHole.group);
    this.blackHole.dispose();
    this.blackHole = null;
  }

  private applyTheme(theme: SpaceGraphTheme, repositionCamera: boolean): void {
    this.currentTheme = theme;
    if (!this.scene) return;

    if (theme === "blackhole") {
      this.disposeNebulas();
      if (!this.blackHole) {
        this.blackHole = createGargantuaBlackHole();
        this.blackHole.group.position.set(0, 0, 0);
        this.scene.add(this.blackHole.group);
      }
      if (this.starPoints) {
        const mat = this.starPoints.material as THREE.ShaderMaterial;
        if (mat.uniforms?.uOpacity) mat.uniforms.uOpacity.value = 0.65;
      }
      if (this.bloomPass) {
        this.bloomPass.threshold = 0.90;
        this.bloomPass.strength = 0.38;
        this.bloomPass.radius = 0.50;
      }
      if (this.camera && this.camera.fov !== 50) {
        this.camera.fov = 50;
        this.camera.updateProjectionMatrix();
      }
      if (repositionCamera && this.camera && this.controls) {
        this.camera.position.set(0, 30, 415);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
      }
    } else {
      this.disposeBlackHole();
      this.addNebulas(this.scene);
      if (this.starPoints) {
        const mat = this.starPoints.material as THREE.ShaderMaterial;
        if (mat.uniforms?.uOpacity) mat.uniforms.uOpacity.value = 0.80;
      }
      if (this.bloomPass) {
        this.bloomPass.threshold = 0.80;
        this.bloomPass.strength = 0.32;
        this.bloomPass.radius = 0.55;
      }
      if (this.camera && this.camera.fov !== 55) {
        this.camera.fov = 55;
        this.camera.updateProjectionMatrix();
      }
      if (repositionCamera && this.camera && this.controls) {
        this.camera.position.set(0, 140, 520);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
      }
    }
  }

  private disposeGraphMeshes(): void {
    if (this.nodePoints) {
      this.graphGroup?.remove(this.nodePoints);
      this.nodePoints.geometry.dispose();
      (this.nodePoints.material as THREE.Material).dispose();
      this.nodePoints = null;
    }
    if (this.edgeLines) {
      this.graphGroup?.remove(this.edgeLines);
      this.edgeLines.geometry.dispose();
      (this.edgeLines.material as THREE.Material).dispose();
      this.edgeLines = null;
    }
  }

  private rebuildGraph(): void {
    if (!this.scene || !this.graphGroup) return;
    this.disposeGraphMeshes();

    const isBlackHole = this.currentTheme === "blackhole";
    this.graphData = buildSpaceGraphData(this.app, "all", "", isBlackHole);
    const { nodes, links, centerLinks } = this.graphData;

    // 1. Parlayan yıldız düğümleri (custom ShaderMaterial)
    const positions = new Float32Array(nodes.length * 3);
    const colors = new Float32Array(nodes.length * 3);
    const sizes = new Float32Array(nodes.length);
    const c = new THREE.Color();

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      positions[i * 3] = n.x;
      positions[i * 3 + 1] = n.y;
      positions[i * 3 + 2] = n.z;
      c.setHex(n.colorHex);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = Math.min(26, 6.5 + Math.sqrt(n.degree) * 3.4);
    }

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    nodeGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    nodeGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

    const nodeMat = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: `
        attribute float aSize;
        varying vec3 vColor;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (340.0 / max(40.0, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.24, 0.0, d);
          float glow = pow(1.0 - d * 2.0, 2.2);
          vec3 col = mix(vColor, vec3(1.0), core * 0.78);
          gl_FragColor = vec4(col, glow);
        }
      `,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
    });

    this.nodePoints = new THREE.Points(nodeGeo, nodeMat);
    this.nodePoints.renderOrder = 11;
    this.graphGroup.add(this.nodePoints);

    // 2. Takımyıldızı bağlantıları (+ merkez karadeliğe bağlı bağlantılar)
    const totalEdges = links.length + centerLinks.length;
    if (totalEdges > 0) {
      const edgePos = new Float32Array(totalEdges * 6);
      const edgeCol = new Float32Array(totalEdges * 6);
      const ca = new THREE.Color();
      const cb = new THREE.Color();
      for (let i = 0; i < links.length; i++) {
        const a = nodes[links[i].source];
        const b = nodes[links[i].target];
        edgePos[i * 6] = a.x;
        edgePos[i * 6 + 1] = a.y;
        edgePos[i * 6 + 2] = a.z;
        edgePos[i * 6 + 3] = b.x;
        edgePos[i * 6 + 4] = b.y;
        edgePos[i * 6 + 5] = b.z;
        ca.setHex(a.colorHex);
        cb.setHex(b.colorHex);
        edgeCol[i * 6] = ca.r * 0.55;
        edgeCol[i * 6 + 1] = ca.g * 0.55;
        edgeCol[i * 6 + 2] = ca.b * 0.55;
        edgeCol[i * 6 + 3] = cb.r * 0.55;
        edgeCol[i * 6 + 4] = cb.g * 0.55;
        edgeCol[i * 6 + 5] = cb.b * 0.55;
      }
      for (let j = 0; j < centerLinks.length; j++) {
        const idx = links.length + j;
        const a = nodes[centerLinks[j]];
        edgePos[idx * 6] = a.x;
        edgePos[idx * 6 + 1] = a.y;
        edgePos[idx * 6 + 2] = a.z;
        edgePos[idx * 6 + 3] = 0;
        edgePos[idx * 6 + 4] = 0;
        edgePos[idx * 6 + 5] = 0;
        ca.setHex(a.colorHex);
        edgeCol[idx * 6] = ca.r * 0.55;
        edgeCol[idx * 6 + 1] = ca.g * 0.55;
        edgeCol[idx * 6 + 2] = ca.b * 0.55;
        edgeCol[idx * 6 + 3] = 1.0;
        edgeCol[idx * 6 + 4] = 0.78;
        edgeCol[idx * 6 + 5] = 0.35;
      }
      const edgeGeo = new THREE.BufferGeometry();
      edgeGeo.setAttribute("position", new THREE.BufferAttribute(edgePos, 3));
      edgeGeo.setAttribute("color", new THREE.BufferAttribute(edgeCol, 3));
      const edgeMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.22,
        depthTest: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      this.edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      this.edgeLines.renderOrder = 10;
      this.graphGroup.add(this.edgeLines);
    }
  }

  private pickTarget(ev: PointerEvent): { type: "blackhole" } | { type: "node"; index: number } | null {
    if (!this.renderer || !this.camera) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    this.raycaster.params.Points.threshold = 8;

    const coreHits =
      this.currentTheme === "blackhole" && this.blackHole?.coreMesh
        ? this.raycaster.intersectObject(this.blackHole.coreMesh, false)
        : [];
    const nodeHits = this.nodePoints ? this.raycaster.intersectObject(this.nodePoints) : [];

    if (coreHits.length > 0 && (nodeHits.length === 0 || coreHits[0].distance <= nodeHits[0].distance)) {
      return { type: "blackhole" };
    }
    if (nodeHits.length > 0 && nodeHits[0].index !== undefined) {
      return { type: "node", index: nodeHits[0].index };
    }
    return null;
  }

  private onPointerMove(ev: PointerEvent): void {
    const hit = this.pickTarget(ev);
    const dom = this.renderer?.domElement;
    const rect = this.contentEl.getBoundingClientRect();

    if (hit?.type === "blackhole") {
      this.hoveredIdx = -1;
      if (dom) dom.style.cursor = "pointer";
      this.tooltipEl.empty();
      this.tooltipEl.createDiv({ text: this.graphData.centerFile?.name ?? "CLAUDE.md" });
      this.tooltipEl.createDiv({
        cls: "tsg-tooltip-sub",
        text: "Çekim Merkezi · Merkez Karadelik",
      });
      this.tooltipEl.style.display = "block";
      this.tooltipEl.style.left = `${ev.clientX - rect.left + 14}px`;
      this.tooltipEl.style.top = `${ev.clientY - rect.top + 14}px`;
    } else if (hit?.type === "node" && hit.index >= 0 && hit.index < this.graphData.nodes.length) {
      this.hoveredIdx = hit.index;
      const n: SpaceNode = this.graphData.nodes[hit.index];
      if (dom) dom.style.cursor = "pointer";
      this.tooltipEl.empty();
      this.tooltipEl.createDiv({ text: n.title });
      this.tooltipEl.createDiv({
        cls: "tsg-tooltip-sub",
        text: `${n.clusterKey} · ${n.degree} bağlantı`,
      });
      this.tooltipEl.style.display = "block";
      this.tooltipEl.style.left = `${ev.clientX - rect.left + 14}px`;
      this.tooltipEl.style.top = `${ev.clientY - rect.top + 14}px`;
    } else {
      this.hoveredIdx = -1;
      if (dom) dom.style.cursor = "grab";
      this.tooltipEl.style.display = "none";
    }
  }

  private onPointerUp(ev: PointerEvent): void {
    const moved = Math.hypot(ev.clientX - this.downPos.x, ev.clientY - this.downPos.y);
    if (moved > 5) return;
    const hit = this.pickTarget(ev);
    if (hit?.type === "blackhole" && this.graphData.centerFile) {
      void this.app.workspace.getLeaf(false).openFile(this.graphData.centerFile);
    } else if (hit?.type === "node" && hit.index >= 0 && hit.index < this.graphData.nodes.length) {
      const node = this.graphData.nodes[hit.index];
      void this.app.workspace.getLeaf(false).openFile(node.file);
    }
  }

  private animate = (): void => {
    this.animId = requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.1);
    if (!this.isPaused) {
      this.simElapsed += delta;
      if (this.starPoints) {
        this.starPoints.rotation.y += 0.00018;
      }
      if (this.currentTheme === "blackhole" && this.graphGroup) {
        this.graphGroup.rotation.y += delta * 0.06;
      }
    }
    if (this.blackHole && this.camera) {
      this.blackHole.update(this.simElapsed, this.camera);
    }
    this.controls?.update();
    if (this.composer) {
      this.composer.render();
    } else if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  };
}
