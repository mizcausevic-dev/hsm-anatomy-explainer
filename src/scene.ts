import {
  CAPTIONS,
  CHAPTERS,
  LAST_FRAME,
  chapterAt,
  clamp,
  easeInOut,
  easeOut,
  lerp,
  seg,
  timecode,
  window01,
} from './timeline';

export const WIDTH = 1920;
export const HEIGHT = 1080;

const C = {
  stage: '#0B1019',
  neutral: '#344257',
  cyan: '#00E5FF',
  gold: '#FFD166',
  violet: '#9D4EDD',
  key: '#E8EEF7',
  text: '#D7DEE9',
  muted: '#8392A8',
  danger: '#FF6B81',
};

const FONT_UI = '"Space Grotesk", system-ui, sans-serif';
const FONT_MONO = '"JetBrains Mono", ui-monospace, monospace';

type V3 = [number, number, number];
type V2 = [number, number];

// ---------------------------------------------------------------- camera

interface CamKey {
  f: number;
  yaw: number;
  pitch: number;
  dist: number;
  t: V3;
}

const CAM_KEYS: CamKey[] = [
  { f: 0, yaw: 0, pitch: 1.12, dist: 37, t: [-3.2, 0, 0] },
  { f: 70, yaw: 0, pitch: 1.12, dist: 35.5, t: [-3.2, 0, 0] },
  { f: 149, yaw: -0.62, pitch: 0.66, dist: 23, t: [2.4, 0.6, -0.6] },
  { f: 192, yaw: -0.5, pitch: 0.8, dist: 16.5, t: [3.0, 0.6, -0.5] },
  { f: 299, yaw: -0.42, pitch: 0.82, dist: 16, t: [2.7, 0.6, -0.3] },
  { f: 340, yaw: -0.22, pitch: 0.7, dist: 26, t: [-6.2, 0.6, -0.4] },
  { f: 430, yaw: -0.16, pitch: 0.72, dist: 22, t: [-3.6, 0.6, -0.9] },
  { f: 509, yaw: -0.06, pitch: 0.74, dist: 21, t: [-1.6, 0.6, -0.9] },
  { f: 565, yaw: 0.22, pitch: 0.76, dist: 19, t: [1.6, 0.6, -0.9] },
  { f: 700, yaw: 0.28, pitch: 0.76, dist: 19.5, t: [0.6, 0.6, -0.5] },
  { f: 749, yaw: 0.16, pitch: 0.76, dist: 24, t: [-2.2, 0.6, 0] },
  { f: 845, yaw: -0.3, pitch: 0.86, dist: 41, t: [-3.4, 0, 0.2] },
  { f: LAST_FRAME, yaw: -0.3, pitch: 0.86, dist: 41, t: [-3.4, 0, 0.2] },
];

interface Camera {
  yaw: number;
  pitch: number;
  dist: number;
  t: V3;
  pos: V3;
  focal: number;
  cx: number;
  cy: number;
}

function cameraAt(f: number): Camera {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && f > CAM_KEYS[i + 1].f) i++;
  const a = CAM_KEYS[i];
  const b = CAM_KEYS[i + 1];
  const k = easeInOut(seg(f, a.f, b.f));
  const yaw = lerp(a.yaw, b.yaw, k);
  const pitch = lerp(a.pitch, b.pitch, k);
  const dist = lerp(a.dist, b.dist, k);
  const t: V3 = [lerp(a.t[0], b.t[0], k), lerp(a.t[1], b.t[1], k), lerp(a.t[2], b.t[2], k)];
  const cp = Math.cos(pitch);
  const pos: V3 = [
    t[0] + dist * cp * Math.sin(yaw),
    t[1] + dist * Math.sin(pitch),
    t[2] + dist * cp * Math.cos(yaw),
  ];
  return { yaw, pitch, dist, t, pos, focal: 1750, cx: WIDTH * 0.47, cy: HEIGHT * 0.5 };
}

function toCam(cam: Camera, p: V3): V3 {
  const x = p[0] - cam.t[0];
  const y = p[1] - cam.t[1];
  const z = p[2] - cam.t[2];
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const x1 = x * cy - z * sy;
  const z1 = x * sy + z * cy;
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const y2 = y * cp - z1 * sp;
  const z2 = y * sp + z1 * cp;
  return [x1, y2, cam.dist - z2];
}

function project(cam: Camera, p: V3): V2 {
  const [x, y, d] = toCam(cam, p);
  const dd = Math.max(d, 0.5);
  return [cam.cx + (cam.focal * x) / dd, cam.cy - (cam.focal * y) / dd];
}

function depth(cam: Camera, p: V3): number {
  return toCam(cam, p)[2];
}

// ---------------------------------------------------------------- geometry

type Id =
  | 'hostif'
  | 'access'
  | 'audit'
  | 'engine'
  | 'power'
  | 'entropy'
  | 'drbg'
  | 'keystore'
  | 'client'
  | 'verifier'
  | 'auditor';

interface Box {
  id: Id;
  label: string;
  sub: string;
  x: [number, number];
  y: [number, number];
  z: [number, number];
  accent: string;
  external?: boolean;
  labelOffset: V2;
  overviewOffset?: V2;
}

const BOXES: Box[] = [
  { id: 'hostif', label: 'Host interface', sub: 'only data path in this schematic', x: [-6.2, -4.6], y: [0.25, 1.05], z: [-0.9, 0.9], accent: C.cyan, labelOffset: [-40, -150] },
  { id: 'access', label: 'Access control & policy', sub: 'authenticates, authorizes', x: [-3.8, -1.6], y: [0.25, 0.95], z: [-3.4, -1.2], accent: C.violet, labelOffset: [-60, -140] },
  { id: 'audit', label: 'Audit log', sub: 'append-only record (conceptual)', x: [-3.8, -1.6], y: [0.25, 0.75], z: [1.4, 3.4], accent: C.violet, labelOffset: [-120, 120] },
  { id: 'engine', label: 'Cryptographic processor', sub: 'key generation, signing', x: [-0.6, 2.2], y: [0.25, 1.25], z: [-1.4, 1.4], accent: C.cyan, labelOffset: [40, -170] },
  { id: 'power', label: 'Power conditioning', sub: 'energy for compute', x: [-0.4, 2.0], y: [0.25, 0.65], z: [2.4, 3.6], accent: C.gold, labelOffset: [250, 10], overviewOffset: [30, 80] },
  { id: 'entropy', label: 'Entropy source', sub: 'physical noise (qualitative)', x: [3.4, 5.0], y: [0.25, 0.75], z: [1.6, 3.4], accent: C.cyan, labelOffset: [90, 110] },
  { id: 'drbg', label: 'DRBG', sub: 'conditions entropy into random bits', x: [3.4, 5.0], y: [0.25, 0.85], z: [-0.6, 1.0], accent: C.cyan, labelOffset: [150, -40] },
  { id: 'keystore', label: 'Protected key storage', sub: 'private keys at rest', x: [3.0, 6.0], y: [0.25, 1.05], z: [-3.8, -1.8], accent: C.violet, labelOffset: [90, -150] },
  { id: 'client', label: 'Client application', sub: 'outside the boundary', x: [-13, -10], y: [0, 1.4], z: [-1.2, 1.2], accent: C.cyan, external: true, labelOffset: [-60, -150] },
  { id: 'verifier', label: 'Verifier (relying party)', sub: 'holds the public key', x: [-13, -10], y: [0, 1.2], z: [-5.6, -3.4], accent: C.cyan, external: true, labelOffset: [-40, -140] },
  { id: 'auditor', label: 'Audit reviewer', sub: 'reads exported records', x: [-13, -10], y: [0, 1.0], z: [3.4, 5.6], accent: C.violet, external: true, labelOffset: [-40, 130] },
];

const BOX = Object.fromEntries(BOXES.map((b) => [b.id, b])) as Record<Id, Box>;

const ENCLOSURE = { x: [-6.5, 6.5] as [number, number], y: [0, 2.4] as [number, number], z: [-4.5, 4.5] as [number, number] };

const H = 1.55;
const P = (x: number, z: number, y = H): V3 => [x, y, z];

const ROUTES = {
  entropyToDrbg: [P(4.2, 2.5, 1.2), P(4.2, 0.2, 1.3)],
  drbgToEngine: [P(4.2, 0.2), P(2.8, 0.2), P(1.2, 0.2)],
  powerToEngine: [P(0.8, 3.0, 0.9), P(0.8, 1.6, 1.0), P(0.8, 0.8, 1.35)],
  engineToKeystore: [P(1.2, -0.6), P(2.6, -0.6), P(2.6, -2.8), P(4.5, -2.8)],
  keystoreToEngine: [P(4.5, -2.8), P(2.6, -2.8), P(2.6, -0.6), P(1.2, -0.6)],
  engineToHost: [P(0.4, 0.3), P(-1.0, 0.3), P(-4.4, 0.3), P(-5.4, 0.3)],
  hostToClient: [P(-5.4, 0.3), P(-7.2, 0.3), P(-11.5, 0.3)],
  clientToHost: [P(-11.5, -0.3), P(-7.2, -0.3), P(-5.4, -0.3)],
  hostToVerifier: [P(-5.4, -0.5), P(-8.6, -0.5), P(-8.6, -4.5), P(-11.5, -4.5)],
  clientToVerifier: [P(-12.2, -1.2, 1.7), P(-12.2, -3.4, 1.6)],
  hostToAccess: [P(-5.4, -0.4), P(-4.3, -0.4), P(-4.3, -2.3), P(-2.7, -2.3)],
  accessToHost: [P(-2.7, -2.3), P(-4.3, -2.3), P(-4.3, -0.4), P(-5.4, -0.4)],
  accessToEngine: [P(-2.7, -2.3), P(-1.0, -2.3), P(-1.0, -0.6), P(0.4, -0.6)],
  accessToAudit: [P(-3.2, -2.3, 1.3), P(-3.2, 2.4, 1.3)],
  engineToAudit: [P(0.2, 1.0), P(-1.0, 1.0), P(-1.0, 2.4), P(-2.7, 2.4)],
  auditToHost: [P(-3.8, 2.4), P(-5.0, 2.4), P(-5.0, 0.6), P(-5.4, 0.6)],
  hostToAuditor: [P(-5.4, 0.7), P(-8.6, 0.7), P(-8.6, 4.5), P(-11.5, 4.5)],
} satisfies Record<string, V3[]>;

type RouteName = keyof typeof ROUTES;

const GATE_POS: V3 = [-1.0, H, -1.55];

// ---------------------------------------------------------------- color utils

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, a: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${clamp(a)})`;
}

function shade(hex: string, k: number, a = 1): string {
  const [r, g, b] = hexToRgb(hex);
  const f = (v: number) => Math.round(clamp(v * k, 0, 255));
  return `rgba(${f(r)},${f(g)},${f(b)},${clamp(a)})`;
}

// ---------------------------------------------------------------- focus model

const ALL_IDS = BOXES.map((b) => b.id);
const FOCUS: Record<number, Id[]> = {
  1: ALL_IDS,
  2: ['entropy', 'drbg', 'engine', 'keystore', 'power'],
  3: ['client', 'hostif', 'access', 'engine'],
  4: ['engine', 'keystore', 'hostif', 'client', 'power'],
  5: ALL_IDS,
};

function focusWeight(id: Id, f: number): number {
  const xf = 14;
  let w = 0;
  let total = 0;
  for (const ch of CHAPTERS) {
    const a = ch.id === 1 ? -1e9 : ch.start - xf / 2;
    const b = ch.id === CHAPTERS.length ? 1e9 : ch.end + xf / 2;
    const cw = Math.min(seg(f, a, a + xf), 1 - seg(f, b - xf, b));
    if (cw <= 0) continue;
    total += cw;
    if (FOCUS[ch.id].includes(id)) w += cw;
  }
  return total > 0 ? w / total : 1;
}

/** Component highlight when an event is happening on it. */
function activity(id: Id, f: number): number {
  const spans: Record<Id, [number, number][]> = {
    entropy: [[165, 215]],
    drbg: [[185, 240]],
    engine: [[215, 270], [540, 655]],
    keystore: [[270, 300], [515, 545], [690, 715]],
    power: [[215, 265], [540, 610]],
    hostif: [[350, 385], [665, 690], [280, 292], [895, 915], [955, 975]],
    access: [[400, 480], [905, 945]],
    audit: [[478, 500], [710, 735], [935, 965]],
    client: [[300, 330], [685, 720], [790, 815]],
    verifier: [[288, 300], [830, 890]],
    auditor: [[975, 1000]],
  };
  let v = 0;
  for (const [a, b] of spans[id]) v = Math.max(v, window01(f, a, b, 8, 12));
  return v;
}

// ---------------------------------------------------------------- drawing primitives

interface Face {
  pts: V3[];
  normal: V3;
  fill: string;
  stroke: string;
  depth: number;
}

function boxFaces(b: { x: [number, number]; y: [number, number]; z: [number, number] }): { pts: V3[]; normal: V3 }[] {
  const [x0, x1] = b.x;
  const [y0, y1] = b.y;
  const [z0, z1] = b.z;
  return [
    { pts: [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], normal: [0, 1, 0] },
    { pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], normal: [0, 0, 1] },
    { pts: [[x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]], normal: [0, 0, -1] },
    { pts: [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], normal: [1, 0, 0] },
    { pts: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], normal: [-1, 0, 0] },
  ];
}

const LIGHT: V3 = (() => {
  const v: V3 = [-0.45, 0.8, 0.4];
  const m = Math.hypot(...v);
  return [v[0] / m, v[1] / m, v[2] / m];
})();

function facing(cam: Camera, pts: V3[], n: V3): boolean {
  const c = centroid(pts);
  const v: V3 = [cam.pos[0] - c[0], cam.pos[1] - c[1], cam.pos[2] - c[2]];
  return v[0] * n[0] + v[1] * n[1] + v[2] * n[2] > 0;
}

function centroid(pts: V3[]): V3 {
  const s: V3 = [0, 0, 0];
  for (const p of pts) {
    s[0] += p[0];
    s[1] += p[1];
    s[2] += p[2];
  }
  return [s[0] / pts.length, s[1] / pts.length, s[2] / pts.length];
}

function polygon(ctx: CanvasRenderingContext2D, cam: Camera, pts: V3[]) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = project(cam, p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function polyline(ctx: CanvasRenderingContext2D, cam: Camera, pts: V3[]) {
  ctx.beginPath();
  pts.forEach((p, i) => {
    const [x, y] = project(cam, p);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
}

function routeLength(path: V3[]): number[] {
  const acc = [0];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    acc.push(acc[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  return acc;
}

function along(path: V3[], t: number): V3 {
  const acc = routeLength(path);
  const L = acc[acc.length - 1] * clamp(t);
  for (let i = 1; i < path.length; i++) {
    if (L <= acc[i] || i === path.length - 1) {
      const k = (L - acc[i - 1]) / Math.max(1e-6, acc[i] - acc[i - 1]);
      const a = path[i - 1];
      const b = path[i];
      return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
    }
  }
  return path[path.length - 1];
}

function subPath(path: V3[], t0: number, t1: number, steps = 24): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= steps; i++) out.push(along(path, lerp(t0, t1, i / steps)));
  return out;
}

function concat(...names: RouteName[]): V3[] {
  const out: V3[] = [];
  for (const n of names) out.push(...ROUTES[n]);
  return out;
}

function glowDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
  g.addColorStop(0, rgba(color, 0.55 * a));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(color, a);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba('#FFFFFF', 0.85 * a);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function tag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  color: string,
  a: number,
  opts: { size?: number; align?: 'left' | 'center' | 'right'; mono?: boolean; fill?: string } = {},
) {
  if (a <= 0.01) return;
  const size = opts.size ?? 20;
  ctx.font = `500 ${size}px ${opts.mono === false ? FONT_UI : FONT_MONO}`;
  const w = ctx.measureText(text).width + 22;
  const h = size + 14;
  let left = x - w / 2;
  if (opts.align === 'left') left = x;
  if (opts.align === 'right') left = x - w;
  ctx.globalAlpha = a;
  ctx.fillStyle = opts.fill ?? 'rgba(11,16,25,0.88)';
  ctx.strokeStyle = rgba(color, 0.9);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(left, y - h / 2, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, left + 11, y + 1);
  ctx.globalAlpha = 1;
}

function keyGlyph(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number, kind: 'private' | 'public') {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(x, y);
  const stroke = kind === 'private' ? C.key : C.cyan;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
  g.addColorStop(0, rgba(stroke, 0.25));
  g.addColorStop(1, rgba(stroke, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, s * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = Math.max(2, s * 0.18);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-s * 0.55, 0, s * 0.45, 0, Math.PI * 2);
  ctx.moveTo(-s * 0.1, 0);
  ctx.lineTo(s * 1.0, 0);
  ctx.moveTo(s * 0.65, 0);
  ctx.lineTo(s * 0.65, s * 0.35);
  ctx.moveTo(s * 0.95, 0);
  ctx.lineTo(s * 0.95, s * 0.28);
  ctx.stroke();
  if (kind === 'private') {
    ctx.fillStyle = C.violet;
    ctx.strokeStyle = C.violet;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(s * 0.15, -s * 1.05, s * 0.6, s * 0.45, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.45, -s * 1.05, s * 0.2, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- scene passes

function drawFloor(ctx: CanvasRenderingContext2D, cam: Camera, a: number) {
  ctx.lineWidth = 1;
  for (let x = -16; x <= 10; x += 1) {
    ctx.strokeStyle = `rgba(131,146,168,${0.07 * a})`;
    polyline(ctx, cam, [[x, 0, -8], [x, 0, 8]]);
    ctx.stroke();
  }
  for (let z = -8; z <= 8; z += 1) {
    ctx.strokeStyle = `rgba(131,146,168,${0.07 * a})`;
    polyline(ctx, cam, [[-16, 0, z], [10, 0, z]]);
    ctx.stroke();
  }
}

function drawSolids(ctx: CanvasRenderingContext2D, cam: Camera, f: number, sceneA: number) {
  const faces: Face[] = [];
  const base = { x: ENCLOSURE.x, y: [0, 0.25] as [number, number], z: ENCLOSURE.z };
  for (const fc of boxFaces(base)) {
    if (!facing(cam, fc.pts, fc.normal)) continue;
    const l = 0.55 + 0.45 * Math.max(0, dot(fc.normal, LIGHT));
    faces.push({ pts: fc.pts, normal: fc.normal, fill: shade('#232D3D', l, sceneA), stroke: rgba('#5B6B82', 0.6 * sceneA), depth: depth(cam, centroid(fc.pts)) + 0.5 });
  }
  const portBox = { x: [-7.1, -6.5] as [number, number], y: [0.35, 0.95] as [number, number], z: [-0.55, 0.55] as [number, number] };
  for (const fc of boxFaces(portBox)) {
    if (!facing(cam, fc.pts, fc.normal)) continue;
    const l = 0.55 + 0.45 * Math.max(0, dot(fc.normal, LIGHT));
    faces.push({ pts: fc.pts, normal: fc.normal, fill: shade(C.neutral, l * 1.1, sceneA), stroke: rgba(C.cyan, 0.5 * sceneA), depth: depth(cam, centroid(fc.pts)) });
  }

  for (const b of BOXES) {
    const fw = focusWeight(b.id, f);
    const act = activity(b.id, f);
    const alpha = sceneA * lerp(0.28, 1, fw);
    for (const fc of boxFaces(b)) {
      if (!facing(cam, fc.pts, fc.normal)) continue;
      const l = 0.5 + 0.5 * Math.max(0, dot(fc.normal, LIGHT));
      const baseHex = b.external ? '#3E4C63' : C.neutral;
      faces.push({
        pts: fc.pts,
        normal: fc.normal,
        fill: shade(baseHex, l * (1 + 0.25 * act), alpha),
        stroke: rgba(act > 0.05 ? b.accent : '#7D8DA6', alpha * lerp(0.45, 1, act)),
        depth: depth(cam, centroid(fc.pts)),
      });
    }
  }

  faces.sort((p, q) => q.depth - p.depth);
  for (const fc of faces) {
    polygon(ctx, cam, fc.pts);
    ctx.fillStyle = fc.fill;
    ctx.fill();
    ctx.strokeStyle = fc.stroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  for (const b of BOXES) {
    const act = activity(b.id, f) * sceneA;
    if (act < 0.02) continue;
    const top: V3[] = [
      [b.x[0], b.y[1], b.z[0]],
      [b.x[1], b.y[1], b.z[0]],
      [b.x[1], b.y[1], b.z[1]],
      [b.x[0], b.y[1], b.z[1]],
    ];
    ctx.save();
    ctx.shadowColor = rgba(b.accent, 0.9 * act);
    ctx.shadowBlur = 28;
    polygon(ctx, cam, top);
    ctx.strokeStyle = rgba(b.accent, act);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = rgba(b.accent, 0.12 * act);
    ctx.fill();
    ctx.restore();
  }
}

function dot(a: V3, b: V3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function lidAlpha(f: number): number {
  if (f < 40) return 0.86;
  if (f < 100) return lerp(0.86, 0.34, easeInOut(seg(f, 40, 100)));
  if (f < 150) return 0.34;
  if (f < 178) return lerp(0.34, 0, easeInOut(seg(f, 150, 178)));
  return 0;
}

function drawEnclosure(ctx: CanvasRenderingContext2D, cam: Camera, f: number, sceneA: number) {
  const la = lidAlpha(f) * sceneA;
  const [x0, x1] = ENCLOSURE.x;
  const [y0, y1] = ENCLOSURE.y;
  const [z0, z1] = ENCLOSURE.z;
  if (la > 0.01) {
    const faces = boxFaces(ENCLOSURE).filter((fc) => facing(cam, fc.pts, fc.normal));
    for (const fc of faces) {
      const l = 0.55 + 0.45 * Math.max(0, dot(fc.normal, LIGHT));
      polygon(ctx, cam, fc.pts);
      ctx.fillStyle = shade(C.neutral, l, la);
      ctx.fill();
    }
  }

  // Boundary outline: traced in during the reveal, persistent afterwards.
  const trace = easeInOut(seg(f, 18, 84));
  const ring: V3[] = [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [x0, y1, z0]];
  const ringBase: V3[] = ring.map((p) => [p[0], y0 + 0.25, p[2]]);
  const verticals: V3[][] = [
    [[x0, 0.25, z0], [x0, y1, z0]],
    [[x1, 0.25, z0], [x1, y1, z0]],
    [[x1, 0.25, z1], [x1, y1, z1]],
    [[x0, 0.25, z1], [x0, y1, z1]],
  ];
  const sectionMode = seg(f, 150, 178);
  ctx.save();
  ctx.setLineDash([14, 9]);
  ctx.lineDashOffset = -f * 0.6;
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(232,238,247,${lerp(0.85, 0.45, sectionMode) * sceneA})`;
  if (trace > 0) {
    polyline(ctx, cam, subPath(ring, 0, trace, 80));
    ctx.stroke();
    polyline(ctx, cam, subPath(ringBase, 0, trace, 80));
    ctx.stroke();
    ctx.globalAlpha = trace;
    for (const v of verticals) {
      polyline(ctx, cam, v);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Hatched section cut on the front wall once the lid is removed.
  if (sectionMode > 0) {
    const cutH = lerp(y1, 0.55, sectionMode);
    const cut: V3[] = [[x0, 0.25, z1], [x1, 0.25, z1], [x1, cutH, z1], [x0, cutH, z1]];
    ctx.save();
    polygon(ctx, cam, cut);
    ctx.fillStyle = rgba('#5B6B82', 0.35 * sectionMode * sceneA);
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = rgba('#C9D4E5', 0.35 * sectionMode * sceneA);
    ctx.lineWidth = 1;
    const [ax] = project(cam, [x0, 0, z1]);
    const [bx] = project(cam, [x1, 0, z1]);
    for (let x = Math.min(ax, bx) - 200; x < Math.max(ax, bx) + 200; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 900, 900 * 1.0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Tamper-evidence mesh: a violet state overlay on the shell.
  const meshA = sceneA * Math.max(window01(f, 60, 175, 20, 25) * 0.7, window01(f, 860, LAST_FRAME + 1, 30, 1) * 0.35);
  if (meshA > 0.01) {
    ctx.save();
    ctx.strokeStyle = rgba(C.violet, meshA * 0.65);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 7]);
    for (let x = x0 + 0.5; x < x1; x += 1) {
      polyline(ctx, cam, [[x, y1 + 0.02, z0], [x, y1 + 0.02, z1]]);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- routes and packets

interface Packet {
  route: V3[];
  a: number;
  b: number;
  label?: string;
  color: string;
  hold?: number;
  kind?: 'dot' | 'private' | 'public' | 'signature';
  labelSide?: 'above' | 'below';
}

function buildPackets(): Packet[] {
  return [
    // Chapter 2: key generation
    { route: ROUTES.entropyToDrbg, a: 178, b: 206, label: 'noise samples', color: C.cyan },
    { route: ROUTES.entropyToDrbg, a: 186, b: 214, color: C.cyan },
    { route: ROUTES.entropyToDrbg, a: 194, b: 222, color: C.cyan },
    { route: ROUTES.drbgToEngine, a: 208, b: 238, label: 'random bits (seed)', color: C.cyan },
    { route: ROUTES.powerToEngine, a: 215, b: 237, label: 'energy', color: C.gold },
    { route: ROUTES.powerToEngine, a: 230, b: 252, color: C.gold },
    { route: ROUTES.powerToEngine, a: 245, b: 266, color: C.gold },
    { route: ROUTES.engineToKeystore, a: 256, b: 288, label: 'private key: non-exportable (selected)', color: C.key, kind: 'private', hold: 0 },
    { route: concat('engineToHost', 'hostToVerifier'), a: 260, b: 298, label: 'public key (exportable)', color: C.cyan, kind: 'public', labelSide: 'below' },
    // Chapter 3: authorization
    { route: concat('clientToHost', 'hostToAccess'), a: 306, b: 412, label: 'sign request: digest + key handle', color: C.cyan },
    { route: concat('clientToHost', 'hostToAccess'), a: 320, b: 426, label: 'credential', color: C.cyan, labelSide: 'below' },
    { route: ROUTES.accessToAudit, a: 474, b: 500, label: 'event: authz permit', color: C.violet },
    { route: ROUTES.accessToEngine, a: 470, b: 506, label: 'PERMIT', color: C.violet },
    { route: ROUTES.accessToEngine, a: 482, b: 512, label: 'digest', color: C.cyan, labelSide: 'below' },
    // Chapter 4: signing
    { route: ROUTES.keystoreToEngine, a: 516, b: 552, label: 'private key (internal move)', color: C.key, kind: 'private' },
    { route: ROUTES.powerToEngine, a: 545, b: 566, label: 'energy', color: C.gold },
    { route: ROUTES.powerToEngine, a: 562, b: 583, color: C.gold },
    { route: ROUTES.powerToEngine, a: 579, b: 600, color: C.gold },
    { route: concat('engineToHost', 'hostToClient'), a: 640, b: 712, label: 'signature σ (output)', color: C.cyan, kind: 'signature' },
    { route: ROUTES.engineToKeystore, a: 664, b: 702, label: 'key stays inside', color: C.key, kind: 'private', labelSide: 'below' },
    { route: ROUTES.engineToAudit, a: 704, b: 734, label: 'event: sign', color: C.violet },
    // Chapter 5: verify, refused export, audit
    { route: ROUTES.clientToVerifier, a: 790, b: 828, label: 'message + σ', color: C.cyan, kind: 'signature' },
    { route: concat('clientToHost', 'hostToAccess'), a: 870, b: 912, label: 'export(private key)?', color: C.cyan },
    { route: concat('accessToHost', 'hostToClient'), a: 918, b: 956, label: 'status: DENIED', color: C.cyan, labelSide: 'below' },
    { route: ROUTES.accessToAudit, a: 922, b: 950, label: 'event: export denied', color: C.violet },
    { route: concat('auditToHost', 'hostToAuditor'), a: 946, b: 1000, label: 'audit records', color: C.cyan },
  ];
}

const PACKETS = buildPackets();

function drawRoutes(ctx: CanvasRenderingContext2D, cam: Camera, f: number) {
  for (const p of PACKETS) {
    const ra = window01(f, p.a - 12, p.b + 14, 12, 14);
    if (ra <= 0) continue;
    const color = p.kind === 'private' ? C.key : p.color;
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = rgba(color, 0.32 * ra);
    ctx.lineWidth = 2;
    polyline(ctx, cam, p.route);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPackets(ctx: CanvasRenderingContext2D, cam: Camera, f: number) {
  for (const p of PACKETS) {
    const hold = p.hold ?? 8;
    if (f < p.a || f > p.b + hold) continue;
    const t = easeInOut(seg(f, p.a, p.b));
    const a = Math.min(seg(f, p.a, p.a + 6), 1 - seg(f, p.b, p.b + hold + 0.001));
    const pos = along(p.route, t);
    const [x, y] = project(cam, pos);

    const trail = subPath(p.route, Math.max(0, t - 0.12), t, 12);
    ctx.save();
    ctx.lineCap = 'round';
    const color = p.kind === 'private' ? C.key : p.color;
    for (let i = 1; i < trail.length; i++) {
      const [ax, ay] = project(cam, trail[i - 1]);
      const [bx, by] = project(cam, trail[i]);
      ctx.strokeStyle = rgba(color, (i / trail.length) * 0.75 * a);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.restore();

    if (p.kind === 'private' || p.kind === 'public') keyGlyph(ctx, x, y, 16, a, p.kind);
    else if (p.kind === 'signature') {
      glowDot(ctx, x, y, 9, p.color, a);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = C.stage;
      ctx.font = `700 13px ${FONT_MONO}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('σ', x, y + 1);
      ctx.restore();
    } else glowDot(ctx, x, y, 8, p.color, a);

    if (p.label) {
      const dy = p.labelSide === 'below' ? 40 : -40;
      tag(ctx, x, y + dy, p.label, color, a, { size: 18 });
    }
  }
}

function drawGate(ctx: CanvasRenderingContext2D, cam: Camera, f: number) {
  const vis = Math.max(window01(f, 300, 530, 20, 20), window01(f, 870, 960, 15, 15) * 0.9);
  if (vis <= 0) return;
  const open = easeOut(seg(f, 456, 474)) * (1 - seg(f, 512, 528));
  const actuate = window01(f, 452, 482, 4, 12);
  const lift = open * 0.9;
  const a: V3 = [GATE_POS[0] - 0.45, GATE_POS[1] + lift, GATE_POS[2]];
  const b: V3 = [GATE_POS[0] + 0.45, GATE_POS[1] + lift, GATE_POS[2]];
  const [ax, ay] = project(cam, a);
  const [bx, by] = project(cam, b);
  ctx.save();
  const color = actuate > 0.05 ? C.gold : '#7D8DA6';
  ctx.shadowColor = rgba(C.gold, actuate);
  ctx.shadowBlur = 24 * actuate;
  ctx.strokeStyle = rgba(color, vis);
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.restore();
  const [lx, ly] = project(cam, [GATE_POS[0], GATE_POS[1] + lift + 0.2, GATE_POS[2]]);
  const label = actuate > 0.05 ? 'gate actuates (permit)' : open > 0.5 ? 'gate open' : 'gate closed';
  tag(ctx, lx + 70, ly - 30, label, actuate > 0.05 ? C.gold : C.muted, vis * 0.95, { size: 17, align: 'left' });
}

// ---------------------------------------------------------------- labels

function drawLabels(ctx: CanvasRenderingContext2D, cam: Camera, f: number) {
  const ch = chapterAt(f).id;
  const baseVis =
    ch === 1 ? window01(f, 44, 150, 20, 18) : ch === 5 ? seg(f, 840, 870) : window01(f, chapterAt(f).start + 8, chapterAt(f).end + 1, 14, 6);
  if (baseVis <= 0) return;
  for (const b of BOXES) {
    const fw = focusWeight(b.id, f);
    let a = baseVis * fw;
    if (ch === 3 && b.id === 'engine') a *= 0.85;
    if (a < 0.05) continue;
    const anchor: V3 = [(b.x[0] + b.x[1]) / 2, b.y[1], (b.z[0] + b.z[1]) / 2];
    const [ax, ay] = project(cam, anchor);
    const overview = ch === 1 || ch === 5;
    const off = overview ? (b.overviewOffset ?? [b.labelOffset[0] * 0.62, b.labelOffset[1] * 0.62]) : b.labelOffset;
    const lx = ax + off[0];
    const ly = ay + off[1];
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = rgba(b.accent, 0.8);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    ctx.arc(ax, ay, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const big = !(ch === 1 || ch === 5);
    const size = big ? 22 : 17;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `600 ${size}px ${FONT_UI}`;
    const tw = ctx.measureText(b.label).width;
    ctx.font = `400 ${size - 5}px ${FONT_MONO}`;
    const sw = big ? ctx.measureText(b.sub).width : 0;
    const w = Math.max(tw, sw) + 24;
    const h = big ? size * 2 + 16 : size + 14;
    const left = lx - w / 2;
    const top = ly - h / 2;
    ctx.fillStyle = 'rgba(11,16,25,0.9)';
    ctx.strokeStyle = rgba(b.accent, 0.7);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(left, top, w, h, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = C.text;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.font = `600 ${size}px ${FONT_UI}`;
    ctx.fillText(b.label, left + 12, top + 7);
    if (big) {
      ctx.fillStyle = C.muted;
      ctx.font = `400 ${size - 5}px ${FONT_MONO}`;
      ctx.fillText(b.sub, left + 12, top + size + 10);
    }
    ctx.restore();
  }

  const boundaryA = Math.max(window01(f, 50, 175, 18, 20), seg(f, 860, 890));
  if (boundaryA > 0) {
    if (f < 600) {
      const [bx, by] = project(cam, [ENCLOSURE.x[1], ENCLOSURE.y[1], ENCLOSURE.z[0]]);
      tag(ctx, bx + 18, by - 28, 'CRYPTOGRAPHIC BOUNDARY', C.key, boundaryA, { size: 18, align: 'left' });
    } else {
      const [bx, by] = project(cam, [0, 0.25, ENCLOSURE.z[1]]);
      tag(ctx, bx, by + 34, 'CRYPTOGRAPHIC BOUNDARY', C.key, boundaryA, { size: 16 });
    }
  }
  const meshA = window01(f, 80, 170, 18, 20);
  if (meshA > 0) {
    const [mx, my] = project(cam, [ENCLOSURE.x[0] + 2, ENCLOSURE.y[1], ENCLOSURE.z[1]]);
    tag(ctx, mx, my + 34, 'tamper evidence / response: implementation-specific, not modeled', C.violet, meshA * 0.95, { size: 16 });
  }
}

// ---------------------------------------------------------------- chapter-specific overlays

function drawEntropyNoise(ctx: CanvasRenderingContext2D, cam: Camera, f: number) {
  const a = window01(f, 162, 232, 12, 18);
  if (a <= 0) return;
  const e = BOX.entropy;
  const [x, y] = project(cam, [(e.x[0] + e.x[1]) / 2, e.y[1] + 0.05, (e.z[0] + e.z[1]) / 2]);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = C.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Deterministic pseudo-noise: shape is illustrative, not a measured signal.
  for (let i = 0; i <= 60; i++) {
    const px = x - 90 + i * 3;
    const n = Math.sin(i * 1.7 + f * 0.9) * 0.6 + Math.sin(i * 4.3 - f * 1.3) * 0.4 + Math.sin(i * 0.37 + f * 0.21) * 0.5;
    const py = y - 60 + n * 14;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  tag(ctx, x - 110, y - 60, 'illustrative noise, not a measured trace', C.muted, a, { size: 15, align: 'right' });
}

function drawAuthChecks(ctx: CanvasRenderingContext2D, f: number) {
  const a = window01(f, 404, 520, 10, 14);
  const deny = window01(f, 905, 962, 8, 12);
  const x = 1440;
  const y = 512;
  const w = 440;
  if (a > 0) {
    panel(ctx, x, y, w, 220, a, 'Policy decision · control (conceptual)');
    const rows = [
      { at: 412, text: '✓ caller authenticated' },
      { at: 426, text: '✓ role permits Sign' },
      { at: 440, text: '✓ key usage includes sign' },
      { at: 454, text: '→ decision: PERMIT' },
    ];
    rows.forEach((r, i) => tag(ctx, x + 18, y + 64 + i * 40, r.text, C.violet, a * seg(f, r.at, r.at + 8), { size: 17, align: 'left' }));
  }
  if (deny > 0) {
    panel(ctx, x, y, w, 110, deny, 'Policy decision · export request');
    tag(ctx, x + 18, y + 66, '✕ DENIED: key is non-exportable', C.danger, deny, { size: 17, align: 'left' });
  }
}

function drawEngineStates(ctx: CanvasRenderingContext2D, cam: Camera, f: number) {
  const e = BOX.engine;
  const [x, y] = project(cam, [(e.x[0] + e.x[1]) / 2, e.y[1] + 0.1, (e.z[0] + e.z[1]) / 2]);
  const gen = window01(f, 232, 262, 6, 6);
  if (gen > 0) {
    keyGlyph(ctx, x - 26, y - 20, 16, gen, 'private');
    keyGlyph(ctx, x + 30, y - 20, 16, gen, 'public');
    tag(ctx, x, y - 66, 'key pair generated', C.text, gen, { size: 17 });
  }
  const busy = window01(f, 552, 642, 8, 6);
  if (busy > 0) {
    ctx.save();
    ctx.globalAlpha = busy;
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 3;
    const r = 34;
    const start = f * 0.18;
    ctx.beginPath();
    ctx.arc(x, y - 6, r, start, start + Math.PI * 1.3);
    ctx.stroke();
    ctx.restore();
    keyGlyph(ctx, x - 12, y - 6, 12, busy, 'private');
    tag(ctx, x, y - 66, 'computing signature', C.gold, busy, { size: 17 });
  }
}

function panel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: number, title: string, note?: string) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(16,22,34,0.92)';
  ctx.strokeStyle = 'rgba(131,146,168,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.muted;
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(title.toUpperCase(), x + 18, y + 16);
  if (note) {
    ctx.font = `400 13px ${FONT_MONO}`;
    ctx.fillStyle = 'rgba(131,146,168,0.85)';
    ctx.fillText(note, x + 18, y + h - 28);
  }
  ctx.restore();
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, text: string, color: string, a: number, on: number) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = rgba(color, 0.08 + 0.18 * on);
  ctx.strokeStyle = rgba(color, 0.4 + 0.6 * on);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = on > 0.5 ? '#FFFFFF' : C.text;
  ctx.font = `500 18px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.restore();
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, a: number) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  const ang = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 10 * Math.cos(ang - 0.4), y1 - 10 * Math.sin(ang - 0.4));
  ctx.lineTo(x1 - 10 * Math.cos(ang + 0.4), y1 - 10 * Math.sin(ang + 0.4));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSignInset(ctx: CanvasRenderingContext2D, f: number) {
  const a = window01(f, 566, 749, 16, 16);
  if (a <= 0) return;
  const x = 1340;
  const y = 610;
  const w = 540;
  const h = 300;
  panel(ctx, x, y, w, h, a, 'Qualitative inset · signing as a function', 'mathematical diagram; algorithm set by configuration');
  const s1 = seg(f, 580, 596);
  const s2 = seg(f, 596, 612);
  const s3 = seg(f, 612, 630);
  block(ctx, x + 24, y + 60, 200, 52, 'digest H(m)', C.cyan, a, s1);
  block(ctx, x + 24, y + 140, 200, 52, 'private key sk', C.key, a, s2);
  block(ctx, x + 300, y + 98, 100, 56, 'Sign', C.gold, a, s3);
  block(ctx, x + 420, y + 98, 96, 56, 'σ', C.cyan, a, seg(f, 628, 640));
  arrow(ctx, x + 226, y + 86, x + 296, y + 118, C.cyan, a * (0.4 + 0.6 * s1));
  arrow(ctx, x + 226, y + 166, x + 296, y + 136, C.key, a * (0.4 + 0.6 * s2));
  arrow(ctx, x + 402, y + 126, x + 418, y + 126, C.cyan, a * (0.4 + 0.6 * s3));
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = C.text;
  ctx.font = `500 20px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.fillText('σ = Sign(sk, H(m))', x + 24, y + 226);
  ctx.fillStyle = C.muted;
  ctx.font = `400 14px ${FONT_MONO}`;
  ctx.fillText('sk is an input inside the boundary only', x + 24, y + 250);
  ctx.restore();
}

function drawVerifyInset(ctx: CanvasRenderingContext2D, f: number) {
  const a = window01(f, 820, 905, 14, 14);
  if (a <= 0) return;
  const x = 1340;
  const y = 610;
  const w = 540;
  const h = 260;
  panel(ctx, x, y, w, h, a, 'Qualitative inset · verification (outside)', 'mathematical diagram, not a measured result');
  const s = seg(f, 836, 868);
  block(ctx, x + 24, y + 56, 150, 46, 'public key pk', C.cyan, a, s);
  block(ctx, x + 24, y + 112, 150, 46, 'm, σ', C.cyan, a, s);
  block(ctx, x + 240, y + 82, 120, 52, 'Verify', C.violet, a, seg(f, 852, 870));
  block(ctx, x + 390, y + 82, 126, 52, 'valid ✓', C.cyan, a, seg(f, 868, 880));
  arrow(ctx, x + 176, y + 80, x + 236, y + 100, C.cyan, a);
  arrow(ctx, x + 176, y + 134, x + 236, y + 116, C.cyan, a);
  arrow(ctx, x + 362, y + 108, x + 386, y + 108, C.cyan, a);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = C.text;
  ctx.font = `500 19px ${FONT_MONO}`;
  ctx.fillText('Verify(pk, m, σ) → valid | invalid', x + 24, y + 196);
  ctx.restore();
}

interface LedgerItem {
  at: number;
  dir: 'in' | 'out';
  label: string;
}

const LEDGER: LedgerItem[] = [
  { at: 286, dir: 'out', label: 'public key' },
  { at: 362, dir: 'in', label: 'sign request' },
  { at: 376, dir: 'in', label: 'credential' },
  { at: 676, dir: 'out', label: 'signature σ' },
  { at: 896, dir: 'in', label: 'export request' },
  { at: 938, dir: 'out', label: 'status: denied' },
  { at: 968, dir: 'out', label: 'audit records' },
];

function drawLedger(ctx: CanvasRenderingContext2D, f: number) {
  const a = seg(f, 150, 170);
  if (a <= 0) return;
  const x = 1440;
  const y = 120;
  const w = 440;
  const h = 372;
  panel(ctx, x, y, w, h, a, 'Boundary ledger · what crossed', 'count of crossings in this schematic, not traffic data');
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `600 15px ${FONT_MONO}`;
  ctx.fillStyle = C.cyan;
  ctx.fillText('IN', x + 18, y + 48);
  ctx.fillText('OUT', x + 228, y + 48);
  ctx.restore();
  let iy = 0;
  let oy = 0;
  for (const it of LEDGER) {
    const ia = a * seg(f, it.at, it.at + 8);
    if (ia <= 0) continue;
    const col = it.dir === 'in' ? x + 18 : x + 228;
    const row = it.dir === 'in' ? iy++ : oy++;
    tag(ctx, col, y + 90 + row * 38, it.label, C.cyan, ia, { size: 15, align: 'left' });
  }
  const attempted = f >= 896 ? 1 : 0;
  const denied = f >= 930 ? 1 : 0;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(131,146,168,0.3)';
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 248);
  ctx.lineTo(x + w - 18, y + 248);
  ctx.stroke();
  ctx.font = `600 16px ${FONT_MONO}`;
  ctx.fillStyle = C.key;
  ctx.fillText('private-key material out: 0', x + 18, y + 262);
  ctx.fillStyle = C.muted;
  ctx.font = `400 14px ${FONT_MONO}`;
  ctx.fillText(`export attempts: ${attempted} · denied: ${denied}`, x + 18, y + 284);
  ctx.globalAlpha = a * seg(f, 276, 290);
  ctx.fillStyle = C.violet;
  ctx.font = `600 14px ${FONT_MONO}`;
  ctx.fillText('policy: non-exportable = TRUE (selected config)', x + 18, y + 310);
  ctx.restore();
}

function drawLimits(ctx: CanvasRenderingContext2D, f: number) {
  const a = seg(f, 960, 985);
  if (a <= 0) return;
  const x = 1340;
  const y = 640;
  const w = 540;
  const h = 300;
  panel(ctx, x, y, w, h, a, 'Limits & uncertainty');
  const lines = [
    'Conceptual schematic, not a product geometry.',
    'Not to scale. Time stretched for readability;',
    '  real latency is implementation-dependent.',
    'Tamper response and key caching vary by product.',
    'An HSM controls key use. It does not judge',
    '  whether the content being signed is correct.',
    'Authorization is only as strong as credential',
    '  management outside the boundary.',
  ];
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = `400 16px ${FONT_MONO}`;
  ctx.fillStyle = C.text;
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x + 18, y + 50 + i * 28));
  ctx.restore();
}

function drawSectionTag(ctx: CanvasRenderingContext2D, f: number) {
  const a = window01(f, 160, 300, 12, 10);
  tag(ctx, 60, 214, 'SECTION VIEW · lid removed (illustrative cutaway)', C.muted, a, { size: 16, align: 'left' });
}

// ---------------------------------------------------------------- HUD

function drawHud(ctx: CanvasRenderingContext2D, f: number) {
  const ch = chapterAt(f);
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = C.muted;
  ctx.font = `600 15px ${FONT_MONO}`;
  ctx.fillText('HARDWARE SECURITY MODULE · ANATOMY EXPLAINER', 60, 48);
  ctx.fillStyle = C.text;
  ctx.font = `600 40px ${FONT_UI}`;
  ctx.fillText(`${String(ch.id).padStart(2, '0')}  ${ch.title}`, 60, 76);
  ctx.fillStyle = C.muted;
  ctx.font = `400 15px ${FONT_MONO}`;
  ctx.fillText(`${timecode(f)}  ·  F ${String(f).padStart(4, '0')} / ${LAST_FRAME}  ·  30 fps`, 60, 132);
  ctx.fillText('NOT TO SCALE · TIME NOT TO SCALE · CONCEPTUAL SCHEMATIC', 60, 160);

  // Legend
  const ly = HEIGHT - 66;
  const items: [string, string][] = [
    [C.cyan, 'transport / signal'],
    [C.gold, 'energy / actuation'],
    [C.violet, 'control / state'],
    [C.key, 'key material'],
  ];
  let lx = 60;
  ctx.font = `400 15px ${FONT_MONO}`;
  ctx.textBaseline = 'middle';
  for (const [col, text] of items) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(lx + 6, ly, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.muted;
    ctx.fillText(text, lx + 20, ly);
    lx += ctx.measureText(text).width + 52;
  }
  ctx.fillStyle = 'rgba(131,146,168,0.75)';
  ctx.fillText('colors are explanatory overlays, not literal emission', lx + 10, ly);

  // Chapter progress
  const px = 60;
  const pw = WIDTH - 120;
  const py = HEIGHT - 30;
  for (const c of CHAPTERS) {
    const x0 = px + (c.start / (LAST_FRAME + 1)) * pw + 2;
    const x1 = px + ((c.end + 1) / (LAST_FRAME + 1)) * pw - 2;
    ctx.fillStyle = 'rgba(131,146,168,0.22)';
    ctx.fillRect(x0, py, x1 - x0, 4);
    const fill = clamp((f - c.start + 1) / (c.end - c.start + 1));
    ctx.fillStyle = c.id === ch.id ? C.cyan : 'rgba(0,229,255,0.45)';
    ctx.fillRect(x0, py, (x1 - x0) * fill, 4);
  }
  ctx.restore();
}

function drawCaption(ctx: CanvasRenderingContext2D, f: number) {
  const cap = CAPTIONS.find((c) => f >= c.start && f <= c.end);
  if (!cap) return;
  const a = cap.end >= LAST_FRAME ? seg(f, cap.start, cap.start + 10) : window01(f, cap.start, cap.end + 1, 10, 8);
  ctx.save();
  ctx.font = `500 25px ${FONT_UI}`;
  const maxW = 1000;
  const words = cap.text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  lines.push(cur);
  const lh = 34;
  const boxH = lines.length * lh + 28;
  const cx = WIDTH * 0.36;
  const top = HEIGHT - 110 - boxH;
  const bw = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48;
  ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(11,16,25,0.82)';
  ctx.beginPath();
  ctx.roundRect(cx - bw / 2, top, bw, boxH, 10);
  ctx.fill();
  ctx.fillStyle = C.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, cx, top + 14 + i * lh));
  ctx.restore();
}

// ---------------------------------------------------------------- entry

export interface RenderOptions {
  hud?: boolean;
}

export function renderFrame(ctx: CanvasRenderingContext2D, frame: number, opts: RenderOptions = {}) {
  const f = Math.round(clamp(frame, 0, LAST_FRAME));
  const cam = cameraAt(f);
  const sceneA = 0.3 + 0.7 * easeOut(seg(f, 0, 20));

  ctx.save();
  ctx.fillStyle = C.stage;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const vg = ctx.createRadialGradient(WIDTH * 0.45, HEIGHT * 0.5, 100, WIDTH * 0.45, HEIGHT * 0.5, WIDTH * 0.75);
  vg.addColorStop(0, 'rgba(52,66,87,0.22)');
  vg.addColorStop(1, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawFloor(ctx, cam, sceneA);
  drawSolids(ctx, cam, f, sceneA);
  drawEnclosure(ctx, cam, f, sceneA);
  drawRoutes(ctx, cam, f);
  drawGate(ctx, cam, f);
  drawEntropyNoise(ctx, cam, f);
  drawPackets(ctx, cam, f);
  drawEngineStates(ctx, cam, f);
  drawLabels(ctx, cam, f);
  drawAuthChecks(ctx, f);
  drawSignInset(ctx, f);
  drawVerifyInset(ctx, f);
  drawLimits(ctx, f);
  drawLedger(ctx, f);
  if (opts.hud !== false) {
    drawSectionTag(ctx, f);
    drawHud(ctx, f);
    drawCaption(ctx, f);
  }
  ctx.restore();
}
