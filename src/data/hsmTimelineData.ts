export interface ActSpec {
  id: number;
  slug: string;
  title: string;
  shortLabel: string;
  startFrame: number;
  endFrame: number;
  startSec: number;
  endSec: number;
  cameraPreset: {
    scale: number;
    translateX: number;
    translateY: number;
    rotateX: number;
    rotateZ: number;
    perspectiveLabel: string;
    scaleLabel: string;
    timeScaleLabel: string;
  };
  activeSubsystems: string[];
  mechanismSummary: string;
  causalEquation: string;
  accountingNote: {
    mass: string;
    charge: string;
    energy: string;
  };
  limitDisclosure: string;
}

export const TOTAL_FRAMES = 1020; // Indexed 0 to 1019
export const MAX_FRAME_INDEX = 1019;
export const FPS = 30;
export const DURATION_SECONDS = 34;

export const HSM_ACTS: ActSpec[] = [
  {
    id: 1,
    slug: 'reveal-boundary',
    title: 'Act I: Reveal Cryptographic Boundary',
    shortLabel: '01 · Reveal Boundary',
    startFrame: 0,
    endFrame: 149,
    startSec: 0,
    endSec: 5,
    cameraPreset: {
      scale: 1.08,
      translateX: -18,
      translateY: -10,
      rotateX: 11,
      rotateZ: -3,
      perspectiveLabel: 'Three-Quarter Cutaway Push → Active Core',
      scaleLabel: 'Conceptual Schematic (Not to Physical Scale)',
      timeScaleLabel: '1.0x Real-Time Reference',
    },
    activeSubsystems: [
      'CHASSIS_BOUNDARY',
      'TAMPER_MESH',
      'HOST_BUS_INTERFACE',
      'ZEROIZATION_CIRCUIT',
    ],
    mechanismSummary:
      'Establishes the physical computing enclosure that separates untrusted host application memory from the internal cryptographic boundary. The cutaway peels back the neutral structural chassis (#344257) and active violet tamper-detection mesh (#9D4EDD) to expose the isolated internal bus.',
    causalEquation:
      'Host Space (Untrusted) ──[PCIe / Network I/O Boundary]──► HSM Physical Enclosure (Isolated State)',
    accountingNote: {
      mass: 'Closed physical boundary; zero material transfer across potted enclosure.',
      charge: 'Differential signaling across isolated I/O couplers (ΔQ_net = 0 across isolation barrier).',
      energy: 'Regulated DC rail + battery-backed tamper supervisor loop maintaining continuous boundary state.',
    },
    limitDisclosure:
      'Conceptual cutaway geometry. Physical potting thickness, mesh pitch, and sensor thresholds vary by implementation and security level.',
  },
  {
    id: 2,
    slug: 'generate-key',
    title: 'Act II: Internal Entropy & Key Generation',
    shortLabel: '02 · Generate Key',
    startFrame: 150,
    endFrame: 299,
    startSec: 5,
    endSec: 10,
    cameraPreset: {
      scale: 1.48,
      translateX: 145,
      translateY: 42,
      rotateX: 4,
      rotateZ: 0,
      perspectiveLabel: 'Sectional Close-Up · Entropy Source & Key Vault',
      scaleLabel: 'Conceptual Schematic · Expanded Subsystem View',
      timeScaleLabel: 'Slow Motion (Illustrative Thermal Jitter Harvest)',
    },
    activeSubsystems: [
      'ENTROPY_SOURCE_TRNG',
      'DRBG_CONDITIONER',
      'KEY_VAULT_NVM',
      'POLICY_NON_EXPORTABLE',
    ],
    mechanismSummary:
      'Isolates only the components required for key birth: physical noise harvesting (gold actuation overlay #FFD166), deterministic conditioning, prime/curve synthesis, and storage inside non-volatile key registers with the selected configuration flag CKA_EXTRACTABLE = FALSE (#9D4EDD).',
    causalEquation:
      'Physical Noise (ΔV_thermal) ──► Conditioner ──► Key Pair (K_priv, K_pub) + Policy[Non-Exportable]',
    accountingNote: {
      mass: 'Solid-state charge trapping in internal non-volatile memory registers.',
      charge: 'Avalanche/thermal electron jitter sampled across dual physical noise diodes.',
      energy: 'Electrical actuation energy (E_in) converted to register state transitions + dissipated heat (Q_thermal).',
    },
    limitDisclosure:
      'Non-exportability is an explicit selected configuration (CKA_EXTRACTABLE=FALSE). If configured as extractable by an administrator, key wrapping export paths may be permitted by policy.',
  },
  {
    id: 3,
    slug: 'authorize-request',
    title: 'Act III: Authorize Request & Policy Gate',
    shortLabel: '03 · Authorize Request',
    startFrame: 300,
    endFrame: 509,
    startSec: 10,
    endSec: 17,
    cameraPreset: {
      scale: 1.24,
      translateX: 30,
      translateY: -18,
      rotateX: 7,
      rotateZ: -1.5,
      perspectiveLabel: 'Causal Pathway Track · Input Bus to Policy Gate',
      scaleLabel: 'Conceptual Schematic · Signal vs Control Separation',
      timeScaleLabel: 'Time-Compressed Protocol Handshake',
    },
    activeSubsystems: [
      'HOST_BUS_INTERFACE',
      'AUTH_POLICY_GATE',
      'QUORUM_TOKEN_VERIFIER',
      'KEY_VAULT_NVM',
    ],
    mechanismSummary:
      'Tracks the primary causal pathway as an external signing request (cyan #00E5FF: payload digest H(m) + Key Handle ID) arrives from the host. The violet Policy & Role Verifier (#9D4EDD) evaluates session authentication, quorum tokens, and key usage rules before gold gate actuation (#FFD166) permits internal bus traversal.',
    causalEquation:
      'Input[H(m), Handle_ID, Auth_Token] + Control[Policy_Verify == TRUE] ──► Latch_Open(Internal_Bus)',
    accountingNote: {
      mass: 'Invariant.',
      charge: 'CMOS gate switching across comparator arrays; unauthenticated packets drop to ground state.',
      energy: 'Comparator evaluation power draw; rejected requests terminate prior to crypto co-processor wake.',
    },
    limitDisclosure:
      'Authentication verifies token validity and role policy inside the boundary; it cannot verify whether the host application computed H(m) from an untampered upstream document.',
  },
  {
    id: 4,
    slug: 'sign-internally',
    title: 'Act IV: Internal Cryptographic Signing & Side-Channel Masking',
    shortLabel: '04 · Sign Internally',
    startFrame: 510,
    endFrame: 749,
    startSec: 17,
    endSec: 25,
    cameraPreset: {
      scale: 1.38,
      translateX: -65,
      translateY: 32,
      rotateX: 5,
      rotateZ: 0,
      perspectiveLabel: 'Execution Core Focus + Qualitative Inset',
      scaleLabel: 'Conceptual Schematic + Qualitative Waveform Inset',
      timeScaleLabel: 'Slow Motion (Cycle-Accurate Conceptual Sequence)',
    },
    activeSubsystems: [
      'CRYPTO_ALU_CORE',
      'KEY_VAULT_NVM',
      'SIDE_CHANNEL_MASKING',
      'EPHEMERAL_ZEROIZER',
      'HOST_BUS_INTERFACE',
    ],
    mechanismSummary:
      'Follows the internal signing execution: K_priv is fetched across the private internal bus into the Arithmetic Logic Unit (ALU) alongside H(m) and fresh blinding nonce k. Gold actuation (#FFD166) drives modular arithmetic under constant-time violet masking (#9D4EDD). Only signature σ exits via cyan transport (#00E5FF) while ephemeral registers zeroize.',
    causalEquation:
      'σ = Sign(K_priv, H(m), k_nonce) inside ALU ──► Emit(σ) & Zeroize(k_nonce, ALU_Registers)',
    accountingNote: {
      mass: 'Invariant.',
      charge: 'Balanced dummy-gate switching equalizes instantaneous current draw (I_dd) across 0/1 bit operations.',
      energy: 'Higher thermal dissipation (Q_loss) deliberately incurred by constant-time masking to flatten power traces.',
    },
    limitDisclosure:
      'Inset graph is a qualitative mathematical illustration of constant-time power balancing versus unmasked execution, not an oscilloscope measurement of a specific commercial chip.',
  },
  {
    id: 5,
    slug: 'verify-and-audit',
    title: 'Act V: System Verification, Audit Chain & Operational Limits',
    shortLabel: '05 · Verify & Audit',
    startFrame: 750,
    endFrame: 1019,
    startSec: 25,
    endSec: 34,
    cameraPreset: {
      scale: 1.0,
      translateX: 0,
      translateY: 0,
      rotateX: 8,
      rotateZ: 0,
      perspectiveLabel: 'Stable System Overview · Full Boundary & Telemetry',
      scaleLabel: 'Conceptual System Schematic · Full Enclosure',
      timeScaleLabel: '1.0x Stable Overview',
    },
    activeSubsystems: [
      'CHASSIS_BOUNDARY',
      'TAMPER_MESH',
      'HOST_BUS_INTERFACE',
      'ENTROPY_SOURCE_TRNG',
      'KEY_VAULT_NVM',
      'AUTH_POLICY_GATE',
      'CRYPTO_ALU_CORE',
      'AUDIT_LOG_ENGINE',
    ],
    mechanismSummary:
      'Pulls back to a stable system-wide overview. The signed output σ and hash-chained audit record H(Log_n || Log_{n-1}) exit over cyan transport (#00E5FF) for public key verification, while K_priv remains locked inside the violet boundary (#9D4EDD). Retains visible thermal losses, I/O latency limits, and residual threat boundaries.',
    causalEquation:
      'Verify(K_pub, H(m), σ) == TRUE  ∧  K_priv ∈ HSM_Boundary  ∧  Q_total = W_elec - ΔU_state',
    accountingNote: {
      mass: 'System mass conserved; zero physical key material egress.',
      charge: 'All ephemeral arithmetic registers returned to ground state (0x00).',
      energy: 'Electrical input balanced by continuous thermal dissipation (Q_heat) across chassis heatsink fins.',
    },
    limitDisclosure:
      'Visible system limits retained: 1) PCIe/network round-trip latency ceiling, 2) continuous thermal dissipation from active tamper & masking circuits, 3) compromised host credentials can still request authorized signatures (API abuse vs key theft).',
  },
];

export interface FrameComputedState {
  frame: number;
  timeSeconds: number;
  act: ActSpec;
  actProgress: number; // 0..1 within current act
  totalProgress: number; // 0..1 across 0..1019
  camera: {
    scale: number;
    translateX: number;
    translateY: number;
    rotateX: number;
    rotateZ: number;
  };
  cutawayOpacity: number; // 1 = sealed lid, 0.15 = full cutaway
  entropyPulse: number; // 0..1 gold actuation intensity
  keyBirthProgress: number; // 0..1
  authRequestProgress: number; // 0..1 cyan request packet
  policyGateApproved: boolean;
  signingProgress: number; // 0..1 internal ALU computation
  signatureEgressProgress: number; // 0..1 cyan response packet
  auditChainProgress: number; // 0..1
  zeroizeFlash: number; // 0..1 ephemeral register wipe
}

function clamp(v: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function computeFrameState(rawFrame: number): FrameComputedState {
  const frame = clamp(Math.floor(rawFrame), 0, MAX_FRAME_INDEX);
  const timeSeconds = frame / FPS;
  const totalProgress = frame / MAX_FRAME_INDEX;

  const act =
    HSM_ACTS.find((a) => frame >= a.startFrame && frame <= a.endFrame) ||
    HSM_ACTS[HSM_ACTS.length - 1];

  const actSpan = act.endFrame - act.startFrame;
  const actProgress = actSpan > 0 ? clamp((frame - act.startFrame) / actSpan) : 1;

  // Smooth camera transitions across the 5 acts
  let scale = 1.0;
  let translateX = 0;
  let translateY = 0;
  let rotateX = 8;
  let rotateZ = 0;

  if (frame <= 149) {
    // Act 1: 0..149 — Establish full assembly (0..45), then measured 3/4 push toward active region (45..149)
    const pushT = smoothstep(35, 145, frame);
    scale = lerp(0.96, 1.12, pushT);
    translateX = lerp(0, -18, pushT);
    translateY = lerp(0, -10, pushT);
    rotateX = lerp(6, 12, pushT);
    rotateZ = lerp(0, -3.2, pushT);
  } else if (frame <= 299) {
    // Act 2: 150..299 — Sectional close-up on Entropy + Key Vault (top-left/center-left region)
    const transT = smoothstep(150, 195, frame);
    scale = lerp(1.12, 1.44, transT);
    translateX = lerp(-18, 120, transT);
    translateY = lerp(-10, 36, transT);
    rotateX = lerp(12, 4, transT);
    rotateZ = lerp(-3.2, 0, transT);
  } else if (frame <= 509) {
    // Act 3: 300..509 — Track primary causal pathway from Host I/O through Policy Gate
    const transT = smoothstep(300, 350, frame);
    const panT = smoothstep(350, 495, frame);
    scale = lerp(1.44, 1.24, transT);
    translateX = lerp(120, 65 - panT * 75, transT);
    translateY = lerp(36, -16, transT);
    rotateX = lerp(4, 7, transT);
    rotateZ = lerp(0, -1.5, transT);
  } else if (frame <= 749) {
    // Act 4: 510..749 — Follow resulting response inside ALU Core & Outbound Bus
    const transT = smoothstep(510, 555, frame);
    scale = lerp(1.24, 1.34, transT);
    translateX = lerp(-10, -58, transT);
    translateY = lerp(-16, 26, transT);
    rotateX = lerp(7, 4.5, transT);
    rotateZ = lerp(-1.5, 0, transT);
  } else {
    // Act 5: 750..1019 — Pull back to stable system overview
    const transT = smoothstep(750, 815, frame);
    scale = lerp(1.34, 1.0, transT);
    translateX = lerp(-58, 0, transT);
    translateY = lerp(26, 0, transT);
    rotateX = lerp(4.5, 7.5, transT);
    rotateZ = 0;
  }

  // Cutaway lid peel: starts sealed at frame 0..30, peels open 30..115, stays open in cutaway
  const cutawayOpacity =
    frame < 30
      ? 0.92
      : frame < 115
        ? lerp(0.92, 0.16, smoothstep(30, 115, frame))
        : 0.16;

  // Act 2 metrics (Frames 150..299)
  const entropyPulse =
    frame >= 150 && frame <= 299
      ? 0.4 + 0.6 * Math.abs(Math.sin((frame - 150) * 0.18))
      : 0.15;
  const keyBirthProgress = smoothstep(175, 275, frame);

  // Act 3 metrics (Frames 300..509)
  const authRequestProgress = smoothstep(310, 475, frame);
  const policyGateApproved = frame >= 415;

  // Act 4 metrics (Frames 510..749)
  const signingProgress = smoothstep(520, 665, frame);
  const signatureEgressProgress = smoothstep(650, 740, frame);
  const zeroizeFlash =
    frame >= 665 && frame <= 725 ? Math.sin(((frame - 665) / 60) * Math.PI) : 0;

  // Act 5 metrics (Frames 750..1019)
  const auditChainProgress = smoothstep(760, 940, frame);

  return {
    frame,
    timeSeconds,
    act,
    actProgress,
    totalProgress,
    camera: {
      scale,
      translateX,
      translateY,
      rotateX,
      rotateZ,
    },
    cutawayOpacity,
    entropyPulse,
    keyBirthProgress,
    authRequestProgress,
    policyGateApproved,
    signingProgress,
    signatureEgressProgress,
    auditChainProgress,
    zeroizeFlash,
  };
}
