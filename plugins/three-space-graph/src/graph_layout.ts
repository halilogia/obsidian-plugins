import type { App, TFile } from "obsidian";

export interface SpaceNode {
  id: string;
  file: TFile;
  title: string;
  group: string;
  clusterKey: string;
  colorHex: number;
  degree: number;
  x: number;
  y: number;
  z: number;
}

export interface SpaceLink {
  source: number;
  target: number;
}

export interface SpaceGraphData {
  nodes: SpaceNode[];
  links: SpaceLink[];
  centerFile: TFile | null;
  centerLinks: number[];
}

export type SpaceFilterMode = "all" | "core" | "connected";

const GROUP_COLORS: Record<string, number> = {
  rules: 0xfacc15,       // Altın — Kurallar / Hafıza / Bilgi
  apps: 0x38bdf8,        // Camgöbeği — Uygulamalar
  games: 0xa855f7,       // Mor — Oyunlar
  extensions: 0x10b981,  // Zümrüt — Eklentiler
  tools: 0xf43f5e,       // Mercan — Araçlar
  other: 0x94a3b8,       // Gümüş Mavi — Diğer / Genel
};

function classifyFile(path: string): { group: string; clusterKey: string } {
  const norm = path.replace(/\\/g, "/");
  const lower = norm.toLowerCase();
  const base = norm.split("/").pop()?.toLowerCase() || "";

  if (
    lower.startsWith("genel_kurallar/") ||
    base === "memory.md" ||
    base === "knowledge.md" ||
    base === "agents.md" ||
    base === "design.md"
  ) {
    return { group: "rules", clusterKey: "rules" };
  }

  if (lower.startsWith("projects/")) {
    const parts = norm.split("/");
    const cat = (parts[1] || "other").toLowerCase();
    const proj = parts[2] || cat;
    const group = cat in GROUP_COLORS ? cat : "other";
    return { group, clusterKey: `${group}:${proj}` };
  }

  if (lower.startsWith("genel_sohbetler/")) {
    return { group: "other", clusterKey: "genel_sohbetler" };
  }

  return { group: "other", clusterKey: norm.split("/")[0] || "root" };
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number): () => number {
  let s = seed || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildSpaceGraphData(
  app: App,
  mode: SpaceFilterMode,
  searchQuery: string,
  excludeCenter = false
): SpaceGraphData {
  const files = app.vault.getMarkdownFiles();
  const resolved = app.metadataCache.resolvedLinks || {};
  const q = searchQuery.trim().toLowerCase();

  let centerFile: TFile | null = null;
  if (excludeCenter) {
    centerFile =
      files.find((f) => f.path.replace(/\\/g, "/").toLowerCase() === "genel_kurallar/claude.md") ??
      files.find((f) => f.name.toLowerCase() === "claude.md") ??
      null;
  }

  const rawNodes: SpaceNode[] = [];
  const pathToIdx = new Map<string, number>();

  for (const f of files) {
    if (centerFile && f.path === centerFile.path) {
      continue;
    }
    const p = f.path.replace(/\\/g, "/");
    if (mode === "core" && p.toLowerCase().includes("/sessions/")) {
      continue;
    }
    const { group, clusterKey } = classifyFile(p);
    const idx = rawNodes.length;
    pathToIdx.set(f.path, idx);
    rawNodes.push({
      id: f.path,
      file: f,
      title: f.basename,
      group,
      clusterKey,
      colorHex: GROUP_COLORS[group] ?? GROUP_COLORS.other,
      degree: 0,
      x: 0,
      y: 0,
      z: 0,
    });
  }

  const rawLinks: SpaceLink[] = [];
  const rawCenterLinks = new Set<number>();
  for (const [srcPath, targets] of Object.entries(resolved)) {
    if (!targets) continue;
    const isSrcCenter = centerFile !== null && srcPath === centerFile.path;
    const sIdx = pathToIdx.get(srcPath);
    if (!isSrcCenter && sIdx === undefined) continue;

    for (const dstPath of Object.keys(targets)) {
      const isDstCenter = centerFile !== null && dstPath === centerFile.path;
      const tIdx = pathToIdx.get(dstPath);

      if (isSrcCenter && tIdx !== undefined) {
        rawCenterLinks.add(tIdx);
        rawNodes[tIdx].degree += 1;
        continue;
      }
      if (isDstCenter && sIdx !== undefined) {
        rawCenterLinks.add(sIdx);
        rawNodes[sIdx].degree += 1;
        continue;
      }
      if (sIdx === undefined || tIdx === undefined || tIdx === sIdx) continue;
      rawLinks.push({ source: sIdx, target: tIdx });
      rawNodes[sIdx].degree += 1;
      rawNodes[tIdx].degree += 1;
    }
  }

  let nodes = rawNodes;
  let links = rawLinks;
  let centerLinks = Array.from(rawCenterLinks);

  if (mode === "connected") {
    const keepMap = new Map<number, number>();
    const filtered: SpaceNode[] = [];
    for (let i = 0; i < rawNodes.length; i++) {
      if (rawNodes[i].degree > 0) {
        keepMap.set(i, filtered.length);
        filtered.push(rawNodes[i]);
      }
    }
    links = rawLinks
      .filter((l) => keepMap.has(l.source) && keepMap.has(l.target))
      .map((l) => ({ source: keepMap.get(l.source)!, target: keepMap.get(l.target)! }));
    centerLinks = centerLinks.filter((idx) => keepMap.has(idx)).map((idx) => keepMap.get(idx)!);
    nodes = filtered;
  }

  // Galaksi / Takımyıldızı yerleşimi: her küme 3B Fibonacci küresi üzerinde bir güneş sistemi
  const clusters = Array.from(new Set(nodes.map((n) => n.clusterKey))).sort();
  const clusterCenters = new Map<string, [number, number, number]>();
  const cCount = Math.max(1, clusters.length);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const galaxyRadius = Math.min(480, 140 + Math.sqrt(nodes.length) * 9);

  for (let i = 0; i < clusters.length; i++) {
    const ck = clusters[i];
    if (ck === "rules") {
      clusterCenters.set(ck, [0, 0, 0]);
      continue;
    }
    const y = 1 - (i / Math.max(1, cCount - 1)) * 2;
    const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const shell = galaxyRadius * (0.55 + (hashStr(ck) % 45) / 100);
    clusterCenters.set(ck, [
      Math.cos(theta) * rAtY * shell,
      y * shell * 0.65,
      Math.sin(theta) * rAtY * shell,
    ]);
  }

  for (const n of nodes) {
    const rng = seededRand(hashStr(n.id));
    const [cx, cy, cz] = clusterCenters.get(n.clusterKey) || [0, 0, 0];
    const spread = n.degree > 5 ? 24 : 58 + rng() * 55;
    const a = rng() * Math.PI * 2;
    const b = (rng() - 0.5) * Math.PI;
    n.x = cx + Math.cos(a) * Math.cos(b) * spread;
    n.y = cy + Math.sin(b) * spread * 0.7;
    n.z = cz + Math.sin(a) * Math.cos(b) * spread;
  }

  // Hızlı bağlantı gevşetmesi (bağlı düğümler birbirine yaklaşır, galaksiler yumuşar)
  const iters = nodes.length > 1500 ? 18 : 32;
  for (let it = 0; it < iters; it++) {
    const pull = 0.08 * (1 - it / (iters + 4));
    for (const l of links) {
      const a = nodes[l.source];
      const b = nodes[l.target];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const targetDist = 42;
      const diff = ((dist - targetDist) / dist) * pull;
      a.x += dx * diff;
      a.y += dy * diff;
      a.z += dz * diff;
      b.x -= dx * diff;
      b.y -= dy * diff;
      b.z -= dz * diff;
    }
  }

  if (excludeCenter) {
    const minOrbitRadius = 155;
    for (const n of nodes) {
      const dist = Math.sqrt(n.x * n.x + n.y * n.y + n.z * n.z);
      if (dist < minOrbitRadius) {
        if (dist < 0.001) {
          const rng = seededRand(hashStr(n.id));
          const a = rng() * Math.PI * 2;
          const b = (rng() - 0.5) * Math.PI * 0.5;
          n.x = Math.cos(a) * Math.cos(b) * minOrbitRadius;
          n.y = Math.sin(b) * minOrbitRadius * 0.6;
          n.z = Math.sin(a) * Math.cos(b) * minOrbitRadius;
        } else {
          const scale = minOrbitRadius / dist;
          n.x *= scale;
          n.y *= scale;
          n.z *= scale;
        }
      }
    }
  }

  if (q) {
    for (const n of nodes) {
      if (n.title.toLowerCase().includes(q) || n.id.toLowerCase().includes(q)) {
        n.colorHex = 0xffffff;
      }
    }
  }

  return { nodes, links, centerFile, centerLinks };
}
