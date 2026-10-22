export const TOTAL_FRAMES = 1020; // Indexed 0..1019
export const FPS = 30;
export const DURATION_SECONDS = 34;

export type PhaseId =
  | 'reveal-boundary'
  | 'generate-key'
  | 'authorize-request'
  | 'sign-internally'
  | 'verify-audit';

export interface PhaseDefinition {
  id: PhaseId;
  index: number;
  title: string;
  shortLabel: string;
  startFrame: number;
  endFrame: number;
  startSec: number;
  endSec: number;
  cameraDescription: string;
  scaleNote: string;
  temporalNote: string;
  mechanismSummary: string;
  activeComponents: string[];
  causalFormula: string;
  accountingNote: string;
  uncertaintyOrLimit: string;
}

export const PHASES: PhaseDefinition[] = [
  {
    id: 'reveal-boundary',
    index: 1,
    title: 'Phase 1: Reveal Cryptographic Boundary',
    shortLabel: '01 · Reveal Boundary',
    startFrame: 0,
    endFrame: 149,
    startSec: 0,
    endSec: 5,
    cameraDescription: 'Establish full assembly, then measured three-quarter push toward active region.',
    scaleNote: '1:1 Conceptual Assembly Scale (Illustrative Schematic)',
    temporalNote: 'Real-time structural reveal (1.0x)',
    mechanismSummary:
      'Establishes the physical and logical perimeter separating untrusted host memory from the tamper-responsive cryptographic enclosure.',
    activeComponents: [
      'Host Application Bus (Untrusted Zone)',
      'Physical Tamper-Responsive Mesh & Epoxied Enclosure',
      'Cryptographic Boundary Interface / Command Parser',
      'Zeroization Battery & Voltage/Temperature Sensor Loop',
    ],
    causalFormula: 'Boundary_State = (Tamper_Mesh_Intact ∧ V_Supply_Nominal) → ARMED',
    accountingNote:
      'Continuous standby sensing current maintains zeroization latch stability; no plaintext private key crosses the perimeter.',
    uncertaintyOrLimit:
      'Conceptual schematic only: physical mesh pitch, potting compound geometry, and sensor thresholds are implementation-specific.',
  },
  {
    id: 'generate-key',
    index: 2,
    title: 'Phase 2: Generate Key Inside Boundary',
    shortLabel: '02 · Generate Key',
    startFrame: 150,
    endFrame: 299,
    startSec: 5,
    endSec: 10,
    cameraDescription: 'Sectional close-up isolating physical entropy source, DRBG, and key storage register.',
    scaleNote: 'Sectional Close-Up (~2.3x Magnification on Entropy & Key Core)',
    temporalNote: 'Slow-motion conceptual capture of entropy harvesting & conditioning',
    mechanismSummary:
      'Harvests physical thermal/avalanche noise, evaluates health tests, seeds a deterministic random bit generator (DRBG), and writes the private key into internal non-volatile/battery-backed registers with CKA_EXTRACTABLE = FALSE.',
    activeComponents: [
      'Physical Entropy Source (TRNG Noise Diode / Ring Oscillator)',
      'Continuous Health Test & Conditioning Unit',
      'DRBG & Key Pair Generator',
      'Internal Key Slot #04 (CKA_SENSITIVE=TRUE, CKA_EXTRACTABLE=FALSE)',
    ],
    causalFormula: 'Entropy_Raw → Health_Check → Seed_DRBG → (K_priv [Locked], K_pub [Exportable])',
    accountingNote:
      'Charge/energy pulse drives physical noise source and register latch; private key bits remain strictly inside Key Slot #04.',
    uncertaintyOrLimit:
      'Selected Configuration: Non-exportability (CKA_EXTRACTABLE=FALSE) is an explicit policy flag set at key creation; if disabled by an administrator, key wrapping export could occur.',
  },
  {
    id: 'authorize-request',
    index: 3,
    title: 'Phase 3: Authorize Signing Request',
    shortLabel: '03 · Authorize Request',
    startFrame: 300,
    endFrame: 509,
    startSec: 10,
    endSec: 17,
    cameraDescription: 'Track primary causal pathway from host ingress through policy & quorum gate.',
    scaleNote: 'Causal Pathway Tracking (~1.75x Focus on Ingress & Control Plane)',
    temporalNote: 'Time-compressed authentication handshake & policy evaluation',
    mechanismSummary:
      'Host sends a payload digest and M-of-N operator authentication tokens over the command bus. The Control & Policy Engine verifies session state, role permissions, and key-usage attributes before unlocking the internal signing datapath.',
    activeComponents: [
      'Host Ingress Channel (SHA-256 Digest + Session Auth Token)',
      'Ingress Command Parser & Input Validator',
      'Access Control & Quorum Policy Gate (M-of-N State Verification)',
      'Internal Control Bus (Violet State Enable Signal)',
    ],
    causalFormula: 'Auth_Valid(Token_A, Token_B) ∧ Policy(Key_04 == SIGN_ONLY) → Gate_OPEN',
    accountingNote:
      'Input payload is a fixed-length message digest (32 bytes for SHA-256), avoiding bulk data transfer bottlenecks across the boundary.',
    uncertaintyOrLimit:
      'Authorized callers can still submit arbitrary digests if host-side application logic is compromised; HSM enforces key confinement, not host intent.',
  },
  {
    id: 'sign-internally',
    index: 4,
    title: 'Phase 4: Sign Internally (Non-Exportable Key)',
    shortLabel: '04 · Sign Internally',
    startFrame: 510,
    endFrame: 749,
    startSec: 17,
    endSec: 25,
    cameraDescription: 'Follow internal cryptographic execution, ephemeral nonce generation, and signature egress.',
    scaleNote: 'Internal Execution Focus (~2.05x + Qualitative Mathematical Inset)',
    temporalNote: 'Slow-motion arithmetic cycle (~10³× conceptual expansion of modular ops)',
    mechanismSummary:
      'The Cryptographic ALU fetches the private key over an internal-only bus, combines the authorized digest with a fresh TRNG nonce k, computes signature (r, s) with constant-time/masked execution, and zeroes ephemeral registers before emitting only (r, s).',
    activeComponents: [
      'Internal Key Slot #04 (Read-Only Internal Bus to ALU)',
      'Cryptographic ALU (Side-Channel Masked Modular Arithmetic)',
      'Ephemeral Nonce Register k (Immediate Post-Op Zeroization)',
      'Egress Output Buffer (Public Signature Tuple (r, s) Only)',
    ],
    causalFormula: 'σ = Sign(K_priv, H(m), k_ephemeral) → Output (r, s); Zeroize(k_ephemeral)',
    accountingNote:
      'Energy dissipation spikes during modular exponentiation/scalar multiplication; side-channel masking equalizes instantaneous power draw.',
    uncertaintyOrLimit:
      'Non-exportability barrier actively blocks raw K_priv from reaching the egress bus; ephemeral registers are actively cleared to prevent remanence.',
  },
  {
    id: 'verify-audit',
    index: 5,
    title: 'Phase 5: Verify Signature & Audit Ledger',
    shortLabel: '05 · Verify & Audit',
    startFrame: 750,
    endFrame: 1019,
    startSec: 25,
    endSec: 34,
    cameraDescription: 'Pull back to stable full-system overview; retain visible losses, limits, and uncertainty.',
    scaleNote: '1:1 Full System Overview (Host Verifier + HSM Boundary + Audit Sink)',
    temporalNote: 'Real-time verification & hash-chained log commit (1.0x)',
    mechanismSummary:
      'The signature (r, s) exits the boundary to the external relying party for public-key verification, while the HSM appends a cryptographically signed, hash-chained audit record. Thermal losses, I/O latency, and residual operational risks remain explicitly visible.',
    activeComponents: [
      'External Verifier Node (Validates (r, s) with Public Key K_pub)',
      'Hash-Chained Tamper-Evident Audit Log (Log_n = H(Log_{n-1} || Event))',
      'Thermal Dissipation & Bus Serialization Latency Indicators',
      'Residual Risk & Limit Overlay (Compromised Host / Side-Channel Envelope)',
    ],
    causalFormula: 'Verify(K_pub, H(m), σ) == TRUE ∧ Audit_Chain_n = Sign_Audit(H(Chain_{n-1} ∥ Op))',
    accountingNote:
      'System energy balances into electrical I/O signal output plus waste heat (ΔQ_thermal); mass and charge conserved across boundary.',
    uncertaintyOrLimit:
      'Visible Limits: Latency serialization overhead, thermal dissipation envelope, and residual risk that a valid credential holder signs malicious host payloads.',
  },
];

export interface CameraTransform {
  viewBoxX: number;
  viewBoxY: number;
  viewBoxW: number;
  viewBoxH: number;
  isoPitchDeg: number;
  isoYawDeg: number;
  zoomRatio: number;
}

export interface FrameState {
  frame: number;
  timeSec: number;
  normalizedTime: number;
  phase: PhaseDefinition;
  phaseProgress: number; // 0..1 within current phase
  camera: CameraTransform;
  // Sub-signals (0..1)
  boundaryRevealProgress: number;
  threeQuarterPushProgress: number;
  entropyPulse: number;
  keyGenProgress: number;
  keyLockedState: number;
  nonExportableGuardIntensity: number;
  requestIngressProgress: number;
  quorumAuthProgress: number;
  policyGateOpen: number;
  internalKeyBusProgress: number;
  aluSigningProgress: number;
  ephemeralZeroizeProgress: number;
  signatureEgressProgress: number;
  publicVerifyProgress: number;
  auditLogCommitProgress: number;
  uncertaintyOverlayOpacity: number;
  // Qualitative telemetry (normalized 0..1, explicitly qualitative)
  qualitativePowerLoad: number;
  qualitativeEntropyRate: number;
  qualitativeBusSignal: number;
  qualitativeThermalLoss: number;
}

export function clamp(val: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, val));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function getPhaseForFrame(frame: number): PhaseDefinition {
  const f = clamp(Math.floor(frame), 0, TOTAL_FRAMES - 1);
  for (const phase of PHASES) {
    if (f >= phase.startFrame && f <= phase.endFrame) {
      return phase;
    }
  }
  return PHASES[PHASES.length - 1];
}

/**
 * Deterministic camera trajectory across 1,020 frames.
 * Canvas nominal coordinate space: 1200 x 680.
 */
export function computeCameraForFrame(frame: number): CameraTransform {
  const f = clamp(frame, 0, TOTAL_FRAMES - 1);

  // Keyframes in (x, y, w, h, pitch, yaw, zoom)
  // Frame 0..60: Wide full assembly establish (0, 0, 1200, 680)
  // Frame 60..149: Measured three-quarter push toward active HSM enclosure (135, 65, 930, 526)
  // Frame 150..299: Sectional close-up on Entropy + DRBG + Key Slot (250, 110, 540, 306)
  // Frame 300..509: Track causal pathway from Ingress Bus through Policy Gate (150, 125, 680, 385)
  // Frame 510..749: Internal signing close-up on Key Slot + Crypto ALU + Egress Barrier (310, 145, 590, 334)
  // Frame 750..1019: Pull back to stable full-system overview (0, 0, 1200, 680)

  let x = 0;
  let y = 0;
  let w = 1200;
  let h = 680;
  let pitch = 0;
  let yaw = 0;

  if (f <= 149) {
    const tPush = smoothstep(45, 145, f);
    x = lerp(0, 135, tPush);
    y = lerp(0, 65, tPush);
    w = lerp(1200, 930, tPush);
    h = lerp(680, 527, tPush);
    pitch = lerp(0, 6, tPush);
    yaw = lerp(0, -5, tPush);
  } else if (f <= 299) {
    const tEnter = smoothstep(150, 195, f);
    x = lerp(135, 255, tEnter);
    y = lerp(65, 108, tEnter);
    w = lerp(930, 530, tEnter);
    h = lerp(527, 300, tEnter);
    pitch = lerp(6, 4, tEnter);
    yaw = lerp(-5, -2, tEnter);
  } else if (f <= 509) {
    const tEnter = smoothstep(300, 350, f);
    const tPan = smoothstep(360, 495, f);
    const baseX = lerp(255, 120, tEnter);
    const baseY = lerp(108, 125, tEnter);
    const baseW = lerp(530, 690, tEnter);
    const baseH = lerp(300, 391, tEnter);
    x = lerp(baseX, 210, tPan);
    y = lerp(baseY, 138, tPan);
    w = baseW;
    h = baseH;
    pitch = lerp(4, 3, tEnter);
    yaw = lerp(-2, 2, tPan);
  } else if (f <= 749) {
    const tEnter = smoothstep(510, 555, f);
    const tFollow = smoothstep(620, 735, f);
    const baseX = lerp(210, 315, tEnter);
    const baseY = lerp(138, 142, tEnter);
    const baseW = lerp(690, 585, tEnter);
    const baseH = lerp(391, 331, tEnter);
    x = lerp(baseX, 385, tFollow);
    y = lerp(baseY, 152, tFollow);
    w = baseW;
    h = baseH;
    pitch = lerp(3, 5, tEnter);
    yaw = lerp(2, -3, tFollow);
  } else {
    const tPullback = smoothstep(750, 820, f);
    x = lerp(385, 0, tPullback);
    y = lerp(152, 0, tPullback);
    w = lerp(585, 1200, tPullback);
    h = lerp(331, 680, tPullback);
    pitch = lerp(5, 0, tPullback);
    yaw = lerp(-3, 0, tPullback);
  }

  const zoomRatio = Number((1200 / w).toFixed(2));

  return {
    viewBoxX: Number(x.toFixed(2)),
    viewBoxY: Number(y.toFixed(2)),
    viewBoxW: Number(w.toFixed(2)),
    viewBoxH: Number(h.toFixed(2)),
    isoPitchDeg: Number(pitch.toFixed(2)),
    isoYawDeg: Number(yaw.toFixed(2)),
    zoomRatio,
  };
}

export function computeFrameState(frameInput: number): FrameState {
  const frame = clamp(Math.floor(frameInput), 0, TOTAL_FRAMES - 1);
  const timeSec = Number((frame / FPS).toFixed(2));
  const normalizedTime = frame / (TOTAL_FRAMES - 1);
  const phase = getPhaseForFrame(frame);
  const phaseSpan = Math.max(1, phase.endFrame - phase.startFrame);
  const phaseProgress = clamp((frame - phase.startFrame) / phaseSpan, 0, 1);
  const camera = computeCameraForFrame(frame);

  // Phase 1 signals (0..149)
  const boundaryRevealProgress = smoothstep(5, 85, frame);
  const threeQuarterPushProgress = smoothstep(45, 145, frame);

  // Phase 2 signals (150..299)
  const entropyActiveWindow = smoothstep(152, 175, frame) * (1 - smoothstep(690, 740, frame) * 0.4);
  const entropyPulse =
    entropyActiveWindow * (0.55 + 0.45 * Math.sin(frame * 0.35) * Math.cos(frame * 0.19));
  const keyGenProgress = smoothstep(170, 265, frame);
  const keyLockedState = smoothstep(245, 285, frame);
  const nonExportableGuardIntensity = smoothstep(235, 280, frame);

  // Phase 3 signals (300..509)
  const requestIngressProgress = smoothstep(305, 395, frame);
  const quorumAuthProgress = smoothstep(365, 455, frame);
  const policyGateOpen = smoothstep(440, 495, frame);

  // Phase 4 signals (510..749)
  const internalKeyBusProgress = smoothstep(515, 575, frame);
  const aluSigningProgress = smoothstep(555, 675, frame);
  const ephemeralZeroizeProgress = smoothstep(670, 715, frame);
  const signatureEgressProgress = smoothstep(685, 745, frame);

  // Phase 5 signals (750..1019)
  const publicVerifyProgress = smoothstep(775, 885, frame);
  const auditLogCommitProgress = smoothstep(825, 935, frame);
  const uncertaintyOverlayOpacity = smoothstep(865, 955, frame);

  // Qualitative telemetry curves (0..1)
  const baseStandbyPower = 0.18;
  const keyGenPowerBump = 0.38 * smoothstep(160, 200, frame) * (1 - smoothstep(265, 295, frame));
  const authPowerBump = 0.24 * smoothstep(340, 410, frame) * (1 - smoothstep(480, 508, frame));
  const signPowerBump = 0.68 * smoothstep(535, 595, frame) * (1 - smoothstep(690, 735, frame));
  const verifyPowerBump = 0.22 * smoothstep(770, 840, frame) * (1 - smoothstep(920, 980, frame));
  const qualitativePowerLoad = clamp(
    baseStandbyPower + keyGenPowerBump + authPowerBump + signPowerBump + verifyPowerBump,
    0.15,
    0.96
  );

  const qualitativeEntropyRate = clamp(
    0.12 +
      0.78 * smoothstep(155, 190, frame) * (1 - smoothstep(275, 305, frame)) +
      0.52 * smoothstep(525, 565, frame) * (1 - smoothstep(635, 670, frame)),
    0.1,
    0.95
  );

  const qualitativeBusSignal = clamp(
    0.08 +
      0.72 * smoothstep(305, 365, frame) * (1 - smoothstep(445, 490, frame)) +
      0.84 * smoothstep(680, 725, frame) * (1 - smoothstep(855, 910, frame)),
    0.08,
    0.95
  );

  const qualitativeThermalLoss = clamp(
    0.14 +
      0.22 * smoothstep(180, 290, frame) +
      0.38 * smoothstep(540, 740, frame) -
      0.18 * smoothstep(840, 1000, frame),
    0.14,
    0.82
  );

  return {
    frame,
    timeSec,
    normalizedTime,
    phase,
    phaseProgress,
    camera,
    boundaryRevealProgress,
    threeQuarterPushProgress,
    entropyPulse,
    keyGenProgress,
    keyLockedState,
    nonExportableGuardIntensity,
    requestIngressProgress,
    quorumAuthProgress,
    policyGateOpen,
    internalKeyBusProgress,
    aluSigningProgress,
    ephemeralZeroizeProgress,
    signatureEgressProgress,
    publicVerifyProgress,
    auditLogCommitProgress,
    uncertaintyOverlayOpacity,
    qualitativePowerLoad,
    qualitativeEntropyRate,
    qualitativeBusSignal,
    qualitativeThermalLoss,
  };
}
