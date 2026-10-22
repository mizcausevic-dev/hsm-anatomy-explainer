export const FPS = 30;
export const TOTAL_FRAMES = 1020;
export const LAST_FRAME = TOTAL_FRAMES - 1;

export interface Chapter {
  id: number;
  title: string;
  start: number;
  end: number;
  summary: string;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    title: 'Reveal boundary',
    start: 0,
    end: 149,
    summary: 'Full assembly, then a three-quarter push toward the active region.',
  },
  {
    id: 2,
    title: 'Generate key',
    start: 150,
    end: 299,
    summary: 'Sectional close-up: entropy, DRBG, processor, protected storage.',
  },
  {
    id: 3,
    title: 'Authorize request',
    start: 300,
    end: 509,
    summary: 'Input, policy decision, and actuation stay visually distinct.',
  },
  {
    id: 4,
    title: 'Sign internally',
    start: 510,
    end: 749,
    summary: 'Key use stays inside the boundary; only the signature leaves.',
  },
  {
    id: 5,
    title: 'Verify and audit',
    start: 750,
    end: 1019,
    summary: 'Stable overview with verification, a refused export, and limits.',
  },
];

export interface Caption {
  start: number;
  end: number;
  text: string;
}

export const CAPTIONS: Caption[] = [
  { start: 8, end: 80, text: 'An HSM is a physical computing device that safeguards and manages cryptographic keys and provides cryptographic processing (NIST SP 800-57 Pt. 2 Rev. 1).' },
  { start: 80, end: 149, text: 'Sensitive key material stays inside the cryptographic boundary. The host interface is the only data path shown.' },
  { start: 150, end: 205, text: 'Entropy source to DRBG: raw noise is conditioned into random bits before use. Qualitative only, no rates shown.' },
  { start: 205, end: 252, text: 'The cryptographic processor generates a key pair inside the boundary.' },
  { start: 252, end: 299, text: 'The private key goes to protected storage, marked non-exportable by explicit configuration. The public key may leave.' },
  { start: 300, end: 372, text: 'Input: a signing request and a credential cross the host interface. Inputs are cyan.' },
  { start: 372, end: 452, text: 'Control: access control checks identity, role, and key-usage policy. Control is violet.' },
  { start: 452, end: 509, text: 'Actuation: only a permit opens the path to the key operation. Actuation is gold.' },
  { start: 510, end: 572, text: 'The private key moves only between internal components. It never reaches the host interface.' },
  { start: 572, end: 642, text: 'The processor computes a signature over the digest. The inset is a mathematical diagram, not measured data.' },
  { start: 642, end: 749, text: 'Output: only the signature and a status cross back out of the boundary.' },
  { start: 750, end: 842, text: 'Verification happens outside the HSM, using the public key distributed earlier.' },
  { start: 842, end: 935, text: 'An attempt to export the private key is refused by the selected policy, and the refusal is logged.' },
  { start: 935, end: 1019, text: 'Audit records leave for review. The panel lists what this schematic does not model.' },
];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const seg = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
export const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Fade in over `fin` frames after `a`, fade out over `fout` frames before `b`. */
export function window01(f: number, a: number, b: number, fin = 10, fout = 10): number {
  if (f < a || f > b) return 0;
  return Math.min(seg(f, a, a + fin), 1 - seg(f, b - fout, b));
}

export function chapterAt(f: number): Chapter {
  return CHAPTERS.find((c) => f >= c.start && f <= c.end) ?? CHAPTERS[CHAPTERS.length - 1];
}

export function timecode(f: number): string {
  const totalSeconds = Math.floor(f / FPS);
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  const ff = String(f % FPS).padStart(2, '0');
  return `${mm}:${ss}:${ff}`;
}
