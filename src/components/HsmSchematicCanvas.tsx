import React from 'react';
import { FrameState, lerp } from '../model/hsmTimeline';

interface HsmSchematicCanvasProps {
  state: FrameState;
  nonExportableSelected: boolean;
  showCutaway: boolean;
  selectedSubsystem: string | null;
  onSelectSubsystem: (id: string | null) => void;
}

export const SUBSYSTEM_METADATA: Record<
  string,
  {
    name: string;
    category: 'boundary' | 'energy' | 'signal' | 'control';
    role: string;
    causalInput: string;
    causalOutput: string;
    nonExportabilityRelation: string;
  }
> = {
  'tamper-boundary': {
    name: 'Physical Tamper-Responsive Enclosure & Zeroization Mesh',
    category: 'boundary',
    role: 'Defines the physical cryptographic perimeter. Monitors continuity, voltage, and temperature envelopes; triggers active zeroization of key registers upon intrusion.',
    causalInput: 'Standby battery bias (V_bat) + intact conductive serpentine mesh',
    causalOutput: 'Boundary ARMED state; zeroization strobe if continuity breaks',
    nonExportabilityRelation: 'Prevents physical probing or decapsulation of Key Slot #04.',
  },
  'trng-entropy': {
    name: 'Physical Entropy Source (TRNG) & Health Conditioning',
    category: 'energy',
    role: 'Converts physical thermal/avalanche noise into raw entropy bits, applies continuous repetition/adaptive proportion health checks, and seeds the internal DRBG.',
    causalInput: 'Thermal/avalanche junction bias energy (#FFD166)',
    causalOutput: 'Conditioned seed material to Key Pair Generator & Nonce Register',
    nonExportabilityRelation: 'Ensures key material originates inside the boundary rather than being imported from an untrusted host.',
  },
  'key-slot': {
    name: 'Internal Key Storage Register (Slot #04: K_priv)',
    category: 'control',
    role: 'Holds the generated private key inside battery-backed / tamper-zeroizable memory with policy attributes bound to the key object.',
    causalInput: 'DRBG private scalar output + Policy Flag CKA_EXTRACTABLE=FALSE',
    causalOutput: 'Internal-only read path to Cryptographic ALU; zeroization sink',
    nonExportabilityRelation: 'Hardware/firmware bus physically and logically blocks K_priv from routing to the host egress parser.',
  },
  'ingress-bus': {
    name: 'Host Ingress Command Parser & Digest Channel',
    category: 'signal',
    role: 'Receives the 32-byte message digest H(m), key handle reference (#04), and operator authentication tokens across the PCIe/network boundary.',
    causalInput: 'Host payload digest H(m) + M-of-N session credentials',
    causalOutput: 'Validated signing request frame + auth tokens to Policy Gate',
    nonExportabilityRelation: 'Accepts data to be signed inward so the key never needs to move outward.',
  },
  'policy-gate': {
    name: 'Access Control, Quorum & Attribute Policy Gate',
    category: 'control',
    role: 'Evaluates M-of-N operator quorum tokens, session state, key usage flags (SIGN_ONLY), and exportability locks before enabling the internal ALU cycle.',
    causalInput: 'Operator tokens + Key Slot #04 attribute descriptor',
    causalOutput: 'Violet control enable strobe (#9D4EDD) to Cryptographic ALU',
    nonExportabilityRelation: 'Rejects any command attempting C_WrapKey or raw readout when CKA_EXTRACTABLE=FALSE.',
  },
  'crypto-alu': {
    name: 'Side-Channel Masked Cryptographic ALU',
    category: 'energy',
    role: 'Executes modular arithmetic (ECDSA / EdDSA / RSA signing) combining H(m), internal K_priv, and fresh nonce k, then immediately zeroes ephemeral working registers.',
    causalInput: 'Digest H(m) + Internal K_priv + Ephemeral Nonce k + Gate Enable',
    causalOutput: 'Signature tuple (r, s) to Egress Buffer + Waste Heat (ΔQ)',
    nonExportabilityRelation: 'Computes the mathematical proof of possession internally and clears intermediate state.',
  },
  'verifier-audit': {
    name: 'External Public Verifier & Hash-Chained Audit Sink',
    category: 'signal',
    role: 'Verifies signature (r, s) outside the boundary using K_pub while committing a signed, hash-chained event record to the tamper-evident audit log.',
    causalInput: 'Signature (r, s) + Public Key K_pub + Previous Log Hash H_{n-1}',
    causalOutput: 'Verification boolean (VALID) + Chained Audit Record H_n',
    nonExportabilityRelation: 'Proves the signature was produced by Slot #04 without ever exposing K_priv.',
  },
};

export const HsmSchematicCanvas: React.FC<HsmSchematicCanvasProps> = ({
  state,
  nonExportableSelected,
  showCutaway,
  selectedSubsystem,
  onSelectSubsystem,
}) => {
  const {
    frame,
    phase,
    camera,
    boundaryRevealProgress,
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
  } = state;

  // Phase spotlighting: in Phase 2 (150-299), dim non-essential host/verifier elements so only key-gen components stand out
  const isPhase1 = phase.id === 'reveal-boundary';
  const isPhase2 = phase.id === 'generate-key';
  const isPhase3 = phase.id === 'authorize-request';
  const isPhase4 = phase.id === 'sign-internally';
  const isPhase5 = phase.id === 'verify-audit';

  const hostSectionOpacity = isPhase2 ? 0.22 : isPhase4 ? 0.45 : 1;
  const entropySectionOpacity = isPhase3 ? 0.35 : 1;
  const verifierSectionOpacity = isPhase2 || isPhase3 ? 0.25 : 1;

  const viewBoxStr = `${camera.viewBoxX} ${camera.viewBoxY} ${camera.viewBoxW} ${camera.viewBoxH}`;

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-[#344257]/80 bg-[#0B1019] shadow-2xl">
      {/* Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#344257]/60 bg-[#0B1019]/95 px-4 py-2.5 text-xs font-mono">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#344257]/40 px-2 py-0.5 text-[#00E5FF] border border-[#00E5FF]/30">
            <span className="h-2 w-2 rounded-full bg-[#00E5FF]" />
            FRAME {String(frame).padStart(4, '0')} / 1019
          </span>
          <span className="text-slate-300">
            T = {state.timeSec.toFixed(2)}s / 34.00s (30 FPS)
          </span>
          <span className="hidden md:inline-block text-slate-400">|</span>
          <span className="hidden md:inline-block text-[#FFD166]">
            {phase.shortLabel}: {phase.startFrame}–{phase.endFrame}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded bg-[#162032] px-2 py-0.5 text-[11px] text-slate-300 border border-[#344257]/70">
            SCALE: {camera.zoomRatio.toFixed(2)}× ({phase.scaleNote.split('(')[0].trim()})
          </span>
          <span className="rounded bg-[#162032] px-2 py-0.5 text-[11px] text-[#9D4EDD] border border-[#9D4EDD]/40">
            CONFIG: CKA_EXTRACTABLE = {nonExportableSelected ? 'FALSE (LOCKED)' : 'TRUE (WRAP_ALLOWED)'}
          </span>
        </div>
      </div>

      {/* Main SVG Schematic Stage */}
      <div className="relative aspect-[16/9] w-full bg-[#0B1019]">
        <svg
          id="hsm-anatomy-svg"
          viewBox={viewBoxStr}
          className="h-full w-full select-none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Code-driven anatomy schematic of a Hardware Security Module across 1,020 frames"
        >
          <defs>
            {/* Technical Stage Grid */}
            <pattern id="tech-grid-minor" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="#344257"
                strokeWidth="0.4"
                strokeOpacity="0.32"
              />
            </pattern>
            <pattern id="tech-grid-major" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="url(#tech-grid-minor)" />
              <path
                d="M 120 0 L 0 0 0 120"
                fill="none"
                stroke="#344257"
                strokeWidth="0.9"
                strokeOpacity="0.55"
              />
            </pattern>

            {/* Tamper-responsive serpentine mesh pattern */}
            <pattern id="tamper-mesh" width="16" height="16" patternUnits="userSpaceOnUse">
              <path
                d="M 0 4 L 12 4 L 12 12 L 4 12 L 4 16"
                fill="none"
                stroke="#9D4EDD"
                strokeWidth="0.85"
                strokeOpacity="0.28"
              />
            </pattern>

            {/* Arrow markers */}
            <marker
              id="arrow-cyan"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#00E5FF" />
            </marker>
            <marker
              id="arrow-gold"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#FFD166" />
            </marker>
            <marker
              id="arrow-violet"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" fill="#9D4EDD" />
            </marker>
          </defs>

          {/* Background Stage (#0B1019) + Technical Grid */}
          <rect x="-200" y="-200" width="1600" height="1100" fill="#0B1019" />
          <rect x="0" y="0" width="1200" height="680" fill="url(#tech-grid-major)" />

          {/* Coordinate fiducials & conceptual scale bar */}
          <g opacity="0.65" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#94A3B8">
            <text x="24" y="26">
              REF: NIST CSRC HSM CONCEPTUAL SCHEMATIC · STAGE #0B1019 · NOT PRODUCT GEOMETRY
            </text>
            <text x="24" y="40">
              TEMPORAL MODE: {phase.temporalNote.toUpperCase()}
            </text>
            <line x1="1020" y1="26" x2="1160" y2="26" stroke="#344257" strokeWidth="2" />
            <line x1="1020" y1="21" x2="1020" y2="31" stroke="#344257" strokeWidth="1.5" />
            <line x1="1160" y1="21" x2="1160" y2="31" stroke="#344257" strokeWidth="1.5" />
            <text x="1030" y="39">
              SCHEMATIC SCALE (NON-METRIC)
            </text>
          </g>

          {/* ===================================================================== */}
          {/* ZONE 1: UNTRUSTED HOST ENVIRONMENT (LEFT, x: 25..205)                 */}
          {/* ===================================================================== */}
          <g
            opacity={hostSectionOpacity}
            onClick={() => onSelectSubsystem('ingress-bus')}
            className="cursor-pointer"
          >
            <rect
              x="28"
              y="105"
              width="172"
              height="445"
              rx="8"
              fill="#111927"
              stroke={selectedSubsystem === 'ingress-bus' ? '#00E5FF' : '#344257'}
              strokeWidth={selectedSubsystem === 'ingress-bus' ? 2.2 : 1.4}
              strokeDasharray="6 3"
            />
            <text
              x="42"
              y="128"
              fontFamily="Space Grotesk, sans-serif"
              fontSize="12"
              fontWeight="700"
              fill="#E2E8F0"
            >
              HOST SYSTEM (UNTRUSTED)
            </text>
            <text x="42" y="143" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#94A3B8">
              OS / Hypervisor / App Memory
            </text>

            {/* Application Payload Digest Box */}
            <rect
              x="42"
              y="168"
              width="144"
              height="88"
              rx="6"
              fill="#182234"
              stroke="#00E5FF"
              strokeOpacity={0.35 + 0.65 * requestIngressProgress}
              strokeWidth="1.3"
            />
            <text x="52" y="188" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#00E5FF">
              INPUT PAYLOAD DIGEST
            </text>
            <text x="52" y="204" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#CBD5E1">
              H(m) = SHA-256(msg)
            </text>
            <text x="52" y="220" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#94A3B8">
              0x8f4b...c921 (32 Bytes)
            </text>
            <text x="52" y="236" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#00E5FF">
              Key Handle: SLOT_04_ID
            </text>

            {/* Operator Quorum Credentials Box */}
            <rect
              x="42"
              y="278"
              width="144"
              height="96"
              rx="6"
              fill="#182234"
              stroke="#9D4EDD"
              strokeOpacity={0.35 + 0.65 * quorumAuthProgress}
              strokeWidth="1.3"
            />
            <text x="52" y="298" fontFamily="JetBrains Mono, monospace" fontSize="9.5" fill="#9D4EDD">
              QUORUM CREDENTIALS
            </text>
            <text x="52" y="315" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#CBD5E1">
              Policy: M-of-N (2 of 2)
            </text>
            <g transform="translate(52, 326)">
              <rect
                x="0"
                y="0"
                width="58"
                height="20"
                rx="3"
                fill={quorumAuthProgress > 0.2 ? '#9D4EDD' : '#263246'}
                fillOpacity={quorumAuthProgress > 0.2 ? 0.28 : 0.5}
                stroke="#9D4EDD"
                strokeWidth="1"
              />
              <text x="6" y="13" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#E2E8F0">
                TOKEN A ✓
              </text>
              <rect
                x="66"
                y="0"
                width="58"
                height="20"
                rx="3"
                fill={quorumAuthProgress > 0.55 ? '#9D4EDD' : '#263246'}
                fillOpacity={quorumAuthProgress > 0.55 ? 0.28 : 0.5}
                stroke="#9D4EDD"
                strokeWidth="1"
              />
              <text x="72" y="13" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#E2E8F0">
                TOKEN B ✓
              </text>
            </g>
            <text x="52" y="362" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#94A3B8">
              Role: CRYPTO_OFFICER_SIGN
            </text>

            {/* Host Threats / Compromise Note */}
            <rect
              x="42"
              y="394"
              width="144"
              height="136"
              rx="6"
              fill="#141C2B"
              stroke="#344257"
              strokeWidth="1"
            />
            <text x="52" y="414" fontFamily="Space Grotesk, sans-serif" fontSize="10" fontWeight="600" fill="#CBD5E1">
              Threat Surface Outside HSM
            </text>
            <text x="52" y="432" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#94A3B8">
              • Memory dump / cold boot
            </text>
            <text x="52" y="447" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#94A3B8">
              • Rootkit / kernel read
            </text>
            <text x="52" y="462" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#94A3B8">
              • Snapshot key cloning
            </text>
            <text x="52" y="485" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#00E5FF">
              Mitigation: K_priv never
            </text>
            <text x="52" y="498" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#00E5FF">
              enters host RAM.
            </text>
          </g>

          {/* ===================================================================== */}
          {/* ZONE 2: HSM PHYSICAL & LOGICAL CRYPTOGRAPHIC BOUNDARY (x: 235..915)   */}
          {/* ===================================================================== */}
          <g>
            {/* Outer Tamper-Responsive Chassis (#344257 neutral material) */}
            <rect
              x="235"
              y="64"
              width="680"
              height="528"
              rx="14"
              fill="#1B2434"
              stroke={selectedSubsystem === 'tamper-boundary' ? '#9D4EDD' : '#344257'}
              strokeWidth="3.5"
              onClick={() => onSelectSubsystem('tamper-boundary')}
              className="cursor-pointer"
            />

            {/* Tamper-Responsive Mesh Overlay Layer */}
            <rect
              x="243"
              y="72"
              width="664"
              height="512"
              rx="10"
              fill="url(#tamper-mesh)"
              stroke="#9D4EDD"
              strokeWidth={1.2 + 0.8 * boundaryRevealProgress}
              strokeDasharray="10 4"
              strokeOpacity={0.35 + 0.55 * boundaryRevealProgress}
              pointerEvents="none"
            />

            {/* Inner Shielded Substrate Cavity */}
            <rect
              x="256"
              y="108"
              width="638"
              height="444"
              rx="8"
              fill="#0E1522"
              stroke="#344257"
              strokeWidth="1.5"
            />

            {/* Boundary Header Banner */}
            <g
              onClick={() => onSelectSubsystem('tamper-boundary')}
              className="cursor-pointer"
            >
              <rect
                x="256"
                y="78"
                width="638"
                height="24"
                rx="4"
                fill="#232F42"
                stroke="#344257"
                strokeWidth="1"
              />
              <text
                x="268"
                y="94"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="11"
                fontWeight="700"
                fill="#E2E8F0"
              >
                CRYPTOGRAPHIC BOUNDARY — TAMPER-RESPONSIVE ENCLOSURE (PHYSICAL & LOGICAL PERIMETER)
              </text>
              <circle
                cx="876"
                cy="90"
                r="5"
                fill={boundaryRevealProgress > 0.3 ? '#9D4EDD' : '#344257'}
              />
            </g>

            {/* ------------------------------------------------------------------- */}
            {/* SUBSYSTEM A: PHYSICAL ENTROPY (TRNG) & DRBG (x: 274..540, y: 124..284) */}
            {/* ------------------------------------------------------------------- */}
            <g
              opacity={entropySectionOpacity}
              onClick={() => onSelectSubsystem('trng-entropy')}
              className="cursor-pointer"
            >
              <rect
                x="274"
                y="124"
                width="268"
                height="156"
                rx="8"
                fill="#151F30"
                stroke={
                  selectedSubsystem === 'trng-entropy' || isPhase2 ? '#FFD166' : '#344257'
                }
                strokeWidth={selectedSubsystem === 'trng-entropy' || isPhase2 ? 2.2 : 1.4}
              />
              <text
                x="288"
                y="145"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="11"
                fontWeight="700"
                fill="#FFD166"
              >
                1. PHYSICAL ENTROPY & DRBG ENGINE
              </text>
              <text
                x="288"
                y="159"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fill="#94A3B8"
              >
                Avalanche Noise + Health Check → Seed
              </text>

              {/* TRNG Noise Waveform Box */}
              <rect
                x="288"
                y="168"
                width="118"
                height="58"
                rx="4"
                fill="#0B1019"
                stroke="#FFD166"
                strokeOpacity={0.4 + 0.6 * entropyPulse}
                strokeWidth="1.1"
              />
              <text x="295" y="181" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#FFD166">
                TRNG RAW NOISE
              </text>
              {/* Dynamic deterministic jitter waveform */}
              <path
                d={`M 294 204 Q 306 ${192 - 10 * Math.sin(frame * 0.7)} 318 204 T 342 ${
                  204 + 11 * Math.cos(frame * 0.9)
                } T 366 ${202 - 9 * Math.sin(frame * 0.5)} T 398 204`}
                fill="none"
                stroke="#FFD166"
                strokeWidth="1.6"
              />
              <text x="295" y="220" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#94A3B8">
                ΔE_thermal → bit stream
              </text>

              {/* Arrow TRNG -> Health & DRBG */}
              <line
                x1="406"
                y1="197"
                x2="424"
                y2="197"
                stroke="#FFD166"
                strokeWidth="1.6"
                markerEnd="url(#arrow-gold)"
              />

              {/* Health Conditioning & DRBG Box */}
              <rect
                x="426"
                y="168"
                width="102"
                height="58"
                rx="4"
                fill="#0B1019"
                stroke="#9D4EDD"
                strokeOpacity={0.45 + 0.55 * keyGenProgress}
                strokeWidth="1.1"
              />
              <text x="433" y="182" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#9D4EDD">
                HEALTH + DRBG
              </text>
              <text x="433" y="196" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#E2E8F0">
                RCT / APT: PASS
              </text>
              <text x="433" y="210" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#00E5FF">
                H_min ≥ Target
              </text>
              <text x="433" y="221" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#94A3B8">
                Deterministic Seed
              </text>

              {/* Key Pair Generation Bar */}
              <rect
                x="288"
                y="236"
                width="240"
                height="32"
                rx="4"
                fill="#101826"
                stroke="#344257"
                strokeWidth="1"
              />
              <rect
                x="290"
                y="238"
                width={Math.max(4, 236 * keyGenProgress)}
                height="28"
                rx="3"
                fill="#FFD166"
                fillOpacity="0.18"
              />
              <text x="298" y="251" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#FFD166">
                KEYGEN ACTUATION: {Math.round(keyGenProgress * 100)}%
              </text>
              <text x="298" y="262" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
                Deriving (K_priv, K_pub = K_priv · G)
              </text>
            </g>

            {/* ------------------------------------------------------------------- */}
            {/* SUBSYSTEM B: INTERNAL KEY STORAGE SLOT #04 (x: 568..874, y: 124..284) */}
            {/* ------------------------------------------------------------------- */}
            <g
              onClick={() => onSelectSubsystem('key-slot')}
              className="cursor-pointer"
            >
              <rect
                x="568"
                y="124"
                width="306"
                height="156"
                rx="8"
                fill="#151F30"
                stroke={
                  selectedSubsystem === 'key-slot' || isPhase2 || isPhase4 ? '#9D4EDD' : '#344257'
                }
                strokeWidth={selectedSubsystem === 'key-slot' || isPhase2 || isPhase4 ? 2.2 : 1.4}
              />
              <text
                x="582"
                y="145"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="11"
                fontWeight="700"
                fill="#E2E8F0"
              >
                2. INTERNAL KEY REGISTER (SLOT #04)
              </text>
              <text
                x="582"
                y="159"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fill="#9D4EDD"
              >
                Selected Config: Non-Exportable Hardware Binding
              </text>

              {/* Private Key Register Cell */}
              <rect
                x="582"
                y="168"
                width="176"
                height="68"
                rx="5"
                fill="#0B1019"
                stroke={keyLockedState > 0.5 ? '#9D4EDD' : '#344257'}
                strokeWidth="1.5"
              />
              <text x="592" y="184" fontFamily="JetBrains Mono, monospace" fontSize="8.5" fill="#FFD166">
                PRIVATE KEY (K_priv)
              </text>
              <text x="592" y="199" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#CBD5E1">
                {keyGenProgress > 0.4
                  ? 'd = [REDACTED_INTERNAL_SCALAR]'
                  : 'd = [UNINITIALIZED_REGISTER]'}
              </text>
              <text x="592" y="214" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#9D4EDD">
                CKA_SENSITIVE = TRUE
              </text>
              <text x="592" y="227" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#00E5FF">
                CKA_EXTRACTABLE = {nonExportableSelected ? 'FALSE (LOCKED)' : 'TRUE'}
              </text>

              {/* Non-Exportability Diode / Barrier Symbol */}
              <rect
                x="768"
                y="168"
                width="92"
                height="68"
                rx="5"
                fill="#1A1426"
                stroke="#9D4EDD"
                strokeWidth={1.2 + 0.8 * nonExportableGuardIntensity}
              />
              <text
                x="776"
                y="184"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8"
                fontWeight="700"
                fill="#9D4EDD"
              >
                EXPORT GATE
              </text>
              {nonExportableSelected ? (
                <>
                  <circle cx="814" cy="204" r="11" fill="none" stroke="#9D4EDD" strokeWidth="2" />
                  <line x1="806" y1="196" x2="822" y2="212" stroke="#FFD166" strokeWidth="2" />
                  <text
                    x="775"
                    y="228"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                    fill="#FFD166"
                  >
                    RAW EGRESS BLOCKED
                  </text>
                </>
              ) : (
                <>
                  <text
                    x="775"
                    y="206"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7.5"
                    fill="#FFD166"
                  >
                    WRAPPED EXPORT
                  </text>
                  <text
                    x="775"
                    y="220"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="7"
                    fill="#94A3B8"
                  >
                    (Policy Opt-In)
                  </text>
                </>
              )}

              {/* Zeroization Latch Line */}
              <rect
                x="582"
                y="244"
                width="278"
                height="24"
                rx="4"
                fill="#101826"
                stroke="#344257"
                strokeWidth="1"
              />
              <text x="592" y="259" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#94A3B8">
                TAMPER ZEROIZATION CROWBAR: ARMED (V_bat = Nominal)
              </text>
            </g>

            {/* Seed Bus from DRBG to Key Slot #04 */}
            <path
              d="M 542 200 L 568 200"
              fill="none"
              stroke="#FFD166"
              strokeWidth={1.5 + 1.5 * keyGenProgress}
              strokeOpacity={0.35 + 0.65 * keyGenProgress}
              markerEnd="url(#arrow-gold)"
            />

            {/* ------------------------------------------------------------------- */}
            {/* SUBSYSTEM C: INGRESS PARSER & ACCESS CONTROL POLICY GATE (x: 274..540, y: 312..490) */}
            {/* ------------------------------------------------------------------- */}
            <g
              onClick={() => onSelectSubsystem('policy-gate')}
              className="cursor-pointer"
            >
              <rect
                x="274"
                y="312"
                width="268"
                height="176"
                rx="8"
                fill="#151F30"
                stroke={
                  selectedSubsystem === 'policy-gate' || isPhase3 ? '#9D4EDD' : '#344257'
                }
                strokeWidth={selectedSubsystem === 'policy-gate' || isPhase3 ? 2.2 : 1.4}
              />
              <text
                x="288"
                y="333"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="11"
                fontWeight="700"
                fill="#9D4EDD"
              >
                3. AUTHORIZATION & POLICY GATE
              </text>
              <text
                x="288"
                y="347"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fill="#94A3B8"
              >
                Separates Signal Input from Control State
              </text>

              {/* Command Parser Input Buffer (Cyan Signal) */}
              <rect
                x="288"
                y="358"
                width="240"
                height="48"
                rx="4"
                fill="#0B1019"
                stroke="#00E5FF"
                strokeOpacity={0.35 + 0.65 * requestIngressProgress}
                strokeWidth="1.2"
              />
              <text x="298" y="374" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#00E5FF">
                SIGNAL INGRESS: C_SignInit + Digest H(m)
              </text>
              <text x="298" y="388" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
                Target: SLOT_04 · Mech: ECDSA_SHA256
              </text>
              <text x="298" y="400" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#94A3B8">
                Ingress Progress: {Math.round(requestIngressProgress * 100)}%
              </text>

              {/* Policy & Quorum Evaluator (Violet Control) */}
              <rect
                x="288"
                y="416"
                width="240"
                height="58"
                rx="4"
                fill="#0B1019"
                stroke="#9D4EDD"
                strokeOpacity={0.35 + 0.65 * quorumAuthProgress}
                strokeWidth="1.3"
              />
              <text x="298" y="432" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#9D4EDD">
                CONTROL STATE: QUORUM & ACL MATRIX
              </text>
              <text x="298" y="446" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#E2E8F0">
                Quorum (2/2): {quorumAuthProgress > 0.6 ? 'VERIFIED' : 'AWAITING TOKENS'}
              </text>
              <text
                x="298"
                y="461"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8"
                fill={policyGateOpen > 0.5 ? '#00E5FF' : '#FFD166'}
              >
                GATE STATE: {policyGateOpen > 0.5 ? 'AUTHORIZED (ALU ENABLED)' : 'LOCKED (BLOCKING)'}
              </text>
            </g>

            {/* ------------------------------------------------------------------- */}
            {/* SUBSYSTEM D: CRYPTOGRAPHIC ALU & INTERNAL SIGNING ENGINE (x: 568..874, y: 312..490) */}
            {/* ------------------------------------------------------------------- */}
            <g
              onClick={() => onSelectSubsystem('crypto-alu')}
              className="cursor-pointer"
            >
              <rect
                x="568"
                y="312"
                width="306"
                height="176"
                rx="8"
                fill="#151F30"
                stroke={
                  selectedSubsystem === 'crypto-alu' || isPhase4 ? '#FFD166' : '#344257'
                }
                strokeWidth={selectedSubsystem === 'crypto-alu' || isPhase4 ? 2.2 : 1.4}
              />
              <text
                x="582"
                y="333"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="11"
                fontWeight="700"
                fill="#FFD166"
              >
                4. INTERNAL SIGNING ENGINE (ALU)
              </text>
              <text
                x="582"
                y="347"
                fontFamily="JetBrains Mono, monospace"
                fontSize="8.5"
                fill="#94A3B8"
              >
                Constant-Time Masked Modular Arithmetic
              </text>

              {/* Ephemeral Nonce & Masking Unit */}
              <rect
                x="582"
                y="358"
                width="136"
                height="58"
                rx="4"
                fill="#0B1019"
                stroke="#FFD166"
                strokeOpacity={0.35 + 0.65 * aluSigningProgress}
                strokeWidth="1.1"
              />
              <text x="590" y="373" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#FFD166">
                EPHEMERAL NONCE (k)
              </text>
              <text x="590" y="387" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
                {ephemeralZeroizeProgress > 0.6
                  ? 'k = 0x0000...0000 (ZEROED)'
                  : aluSigningProgress > 0.1
                  ? 'k ← TRNG_Stream (Fresh)'
                  : 'k = [IDLE]'}
              </text>
              <text x="590" y="402" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#9D4EDD">
                Blinding: d&apos; = d + r·n
              </text>

              {/* Modular Signing Core */}
              <rect
                x="726"
                y="358"
                width="134"
                height="58"
                rx="4"
                fill="#0B1019"
                stroke="#00E5FF"
                strokeOpacity={0.35 + 0.65 * aluSigningProgress}
                strokeWidth="1.2"
              />
              <text x="734" y="373" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#00E5FF">
                SIGNATURE COMPUTE
              </text>
              <text x="734" y="387" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#E2E8F0">
                r = (k·G)_x mod n
              </text>
              <text x="734" y="401" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#E2E8F0">
                s = k⁻¹(H(m) + r·K_priv)
              </text>

              {/* Output Signature Buffer & Thermal Accounting Bar */}
              <rect
                x="582"
                y="424"
                width="278"
                height="50"
                rx="4"
                fill="#0B1019"
                stroke="#00E5FF"
                strokeOpacity={0.3 + 0.7 * signatureEgressProgress}
                strokeWidth="1.2"
              />
              <text x="592" y="440" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#00E5FF">
                EGRESS BUFFER: σ = (r, s) ONLY · K_priv BLOCKED
              </text>
              <text x="592" y="454" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
                {signatureEgressProgress > 0.1
                  ? 'r=0x4a91..e2, s=0x9c18..07 (64B Public Tuple)'
                  : 'Awaiting ALU completion...'}
              </text>
              <text x="592" y="467" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#FFD166">
                Energy Accounting: E_in = E_signal_out + ΔQ_thermal (Load: {Math.round(qualitativePowerLoad * 100)}%)
              </text>
            </g>

            {/* ------------------------------------------------------------------- */}
            {/* CAUSAL BUS PATHWAYS INSIDE BOUNDARY                                 */}
            {/* ------------------------------------------------------------------- */}

            {/* 1. Host Digest Ingress (Cyan #00E5FF) */}
            <path
              d="M 186 212 L 250 212 L 250 375 L 288 375"
              fill="none"
              stroke="#00E5FF"
              strokeWidth="2.4"
              strokeOpacity={0.25 + 0.75 * requestIngressProgress}
              markerEnd="url(#arrow-cyan)"
            />
            {requestIngressProgress > 0.05 && requestIngressProgress < 0.98 && (
              <circle
                cx={lerp(186, 288, requestIngressProgress)}
                cy={requestIngressProgress < 0.45 ? 212 : 375}
                r="4.5"
                fill="#00E5FF"
              />
            )}

            {/* 2. Host Auth Tokens Ingress (Violet #9D4EDD) */}
            <path
              d="M 186 326 L 238 326 L 238 442 L 288 442"
              fill="none"
              stroke="#9D4EDD"
              strokeWidth="2.2"
              strokeDasharray="4 2"
              strokeOpacity={0.25 + 0.75 * quorumAuthProgress}
              markerEnd="url(#arrow-violet)"
            />

            {/* 3. Policy Gate -> ALU Authorized Digest + Control Enable */}
            <path
              d="M 528 382 L 582 382"
              fill="none"
              stroke="#00E5FF"
              strokeWidth="2.2"
              strokeOpacity={0.2 + 0.8 * policyGateOpen}
              markerEnd="url(#arrow-cyan)"
            />
            <path
              d="M 528 445 L 556 445 L 556 402 L 582 402"
              fill="none"
              stroke="#9D4EDD"
              strokeWidth="2.2"
              strokeOpacity={0.2 + 0.8 * policyGateOpen}
              markerEnd="url(#arrow-violet)"
            />

            {/* 4. Internal-Only Key Read Bus: Slot #04 -> ALU (Gold/Violet Protected) */}
            <path
              d="M 670 236 L 670 358"
              fill="none"
              stroke="#FFD166"
              strokeWidth="2.6"
              strokeOpacity={0.25 + 0.75 * internalKeyBusProgress}
              markerEnd="url(#arrow-gold)"
            />
            <text
              x="677"
              y="300"
              fontFamily="JetBrains Mono, monospace"
              fontSize="7.5"
              fill="#FFD166"
              opacity={0.45 + 0.55 * internalKeyBusProgress}
            >
              INTERNAL-ONLY KEY BUS (K_priv)
            </text>

            {/* 5. TRNG Fresh Nonce Line to ALU */}
            <path
              d="M 347 226 L 347 296 L 615 296 L 615 358"
              fill="none"
              stroke="#FFD166"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              strokeOpacity={0.25 + 0.7 * aluSigningProgress}
              markerEnd="url(#arrow-gold)"
            />

            {/* 6. Public Key (K_pub) Export Path at Key Generation */}
            <path
              d="M 758 182 L 948 182"
              fill="none"
              stroke="#00E5FF"
              strokeWidth="1.8"
              strokeDasharray="5 3"
              strokeOpacity={0.25 + 0.75 * keyGenProgress}
              markerEnd="url(#arrow-cyan)"
            />
            <text
              x="778"
              y="162"
              fontFamily="JetBrains Mono, monospace"
              fontSize="7.5"
              fill="#00E5FF"
              opacity={0.35 + 0.65 * keyGenProgress}
            >
              K_pub EXPORT ALLOWED
            </text>

            {/* 7. Signature Egress Path (r, s) out of HSM Boundary */}
            <path
              d="M 860 448 L 948 448"
              fill="none"
              stroke="#00E5FF"
              strokeWidth="2.6"
              strokeOpacity={0.25 + 0.75 * signatureEgressProgress}
              markerEnd="url(#arrow-cyan)"
            />

            {/* Bottom Internal Telemetry / Boundary Footer */}
            <rect
              x="274"
              y="502"
              width="600"
              height="38"
              rx="5"
              fill="#121A28"
              stroke="#344257"
              strokeWidth="1"
            />
            <text x="286" y="518" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#CBD5E1">
              CAUSAL FORMULA: {phase.causalFormula}
            </text>
            <text x="286" y="532" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#FFD166">
              ACCOUNTING: {phase.accountingNote}
            </text>

            {/* Optional Cutaway Armor Plate (When showCutaway is toggled false, shows semi-opaque lid) */}
            {!showCutaway && (
              <g pointerEvents="none">
                <rect
                  x="256"
                  y="108"
                  width="638"
                  height="444"
                  rx="8"
                  fill="#1E293B"
                  fillOpacity="0.82"
                  stroke="#344257"
                  strokeWidth="2"
                />
                <text
                  x="575"
                  y="325"
                  textAnchor="middle"
                  fontFamily="Space Grotesk, sans-serif"
                  fontSize="16"
                  fontWeight="700"
                  fill="#E2E8F0"
                >
                  EPOXIED TAMPER SHIELD ACTIVE (CUTAWAY CLOSED)
                </text>
                <text
                  x="575"
                  y="348"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="10"
                  fill="#00E5FF"
                >
                  Toggle &quot;Sectional Cutaway&quot; to inspect internal key generation &amp; signing buses
                </text>
              </g>
            )}
          </g>

          {/* ===================================================================== */}
          {/* ZONE 3: EXTERNAL VERIFICATION & AUDIT LEDGER (RIGHT, x: 948..1172)    */}
          {/* ===================================================================== */}
          <g
            opacity={verifierSectionOpacity}
            onClick={() => onSelectSubsystem('verifier-audit')}
            className="cursor-pointer"
          >
            <rect
              x="948"
              y="105"
              width="224"
              height="445"
              rx="8"
              fill="#111927"
              stroke={
                selectedSubsystem === 'verifier-audit' || isPhase5 ? '#00E5FF' : '#344257'
              }
              strokeWidth={selectedSubsystem === 'verifier-audit' || isPhase5 ? 2.2 : 1.4}
            />
            <text
              x="962"
              y="128"
              fontFamily="Space Grotesk, sans-serif"
              fontSize="12"
              fontWeight="700"
              fill="#E2E8F0"
            >
              EXTERNAL VERIFIER & AUDIT
            </text>
            <text x="962" y="143" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#94A3B8">
              Relying Party / Public Trust Anchor
            </text>

            {/* Public Key Verification Box */}
            <rect
              x="962"
              y="158"
              width="196"
              height="118"
              rx="6"
              fill="#182234"
              stroke="#00E5FF"
              strokeOpacity={0.35 + 0.65 * publicVerifyProgress}
              strokeWidth="1.3"
            />
            <text x="972" y="176" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#00E5FF">
              PUBLIC VERIFICATION
            </text>
            <text x="972" y="192" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#CBD5E1">
              Input 1: K_pub (0x04a7..9b)
            </text>
            <text x="972" y="206" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#CBD5E1">
              Input 2: Digest H(m)
            </text>
            <text x="972" y="220" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#CBD5E1">
              Input 3: Signature σ = (r, s)
            </text>
            <rect
              x="972"
              y="232"
              width="176"
              height="32"
              rx="4"
              fill={publicVerifyProgress > 0.65 ? '#00E5FF' : '#0B1019'}
              fillOpacity={publicVerifyProgress > 0.65 ? 0.18 : 0.8}
              stroke="#00E5FF"
              strokeWidth="1"
            />
            <text
              x="980"
              y="252"
              fontFamily="JetBrains Mono, monospace"
              fontSize="8.5"
              fontWeight="700"
              fill="#00E5FF"
            >
              {publicVerifyProgress > 0.65
                ? 'Verify(K_pub, H(m), σ) = TRUE'
                : 'AWAITING EGRESS SIGNATURE...'}
            </text>

            {/* Tamper-Evident Hash-Chained Audit Log */}
            <rect
              x="962"
              y="290"
              width="196"
              height="122"
              rx="6"
              fill="#182234"
              stroke="#9D4EDD"
              strokeOpacity={0.35 + 0.65 * auditLogCommitProgress}
              strokeWidth="1.3"
            />
            <text x="972" y="308" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#9D4EDD">
              HASH-CHAINED AUDIT LOG
            </text>
            <text x="972" y="324" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#94A3B8">
              Log_n = Sign_Audit(H(Log_n-1 ∥ Evt))
            </text>
            <text x="972" y="342" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
              #1041: KEYGEN_SLOT_04 [OK]
            </text>
            <text x="972" y="357" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
              #1042: QUORUM_2_OF_2 [OK]
            </text>
            <text
              x="972"
              y="372"
              fontFamily="JetBrains Mono, monospace"
              fontSize="7.5"
              fill={auditLogCommitProgress > 0.5 ? '#00E5FF' : '#64748B'}
            >
              #1043: SIGN_ECDSA_04 [{auditLogCommitProgress > 0.5 ? 'COMMITTED' : 'PENDING'}]
            </text>
            <text x="972" y="396" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#FFD166">
              H_1043: 0x7e31...99a4 (Immutable)
            </text>

            {/* Visible Losses, Limits & Uncertainty Panel (Highlighted in Phase 5) */}
            <rect
              x="962"
              y="424"
              width="196"
              height="114"
              rx="6"
              fill="#191624"
              stroke="#FFD166"
              strokeOpacity={0.4 + 0.6 * uncertaintyOverlayOpacity}
              strokeWidth="1.3"
            />
            <text
              x="972"
              y="442"
              fontFamily="Space Grotesk, sans-serif"
              fontSize="9.5"
              fontWeight="700"
              fill="#FFD166"
            >
              LOSSES, LIMITS & UNCERTAINTY
            </text>
            <text x="972" y="458" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
              • Bus Latency: PCIe/Net RTT
            </text>
            <text x="972" y="472" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
              • Thermal Loss: ΔQ dissipation
            </text>
            <text x="972" y="486" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#CBD5E1">
              • Throughput Limit: Op/s cap
            </text>
            <text x="972" y="502" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#9D4EDD">
              • Boundary Limit: Signs any
            </text>
            <text x="972" y="514" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#9D4EDD">
              authorized H(m) if host lies.
            </text>
          </g>

          {/* ===================================================================== */}
          {/* QUALITATIVE MATHEMATICAL INSET (PHASE 4: FRAMES 510–749)              */}
          {/* ===================================================================== */}
          {isPhase4 && (
            <g transform="translate(325, 148)">
              <rect
                x="0"
                y="0"
                width="235"
                height="115"
                rx="6"
                fill="#0B1019"
                fillOpacity="0.94"
                stroke="#00E5FF"
                strokeWidth="1.5"
              />
              <text
                x="10"
                y="18"
                fontFamily="Space Grotesk, sans-serif"
                fontSize="9.5"
                fontWeight="700"
                fill="#00E5FF"
              >
                QUALITATIVE INSET: ONE-WAY SIGNING
              </text>
              <text x="10" y="33" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#94A3B8">
                Mathematical Diagram (Not Measured Trace)
              </text>
              <text x="10" y="50" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#FFD166">
                1. Nonce: k ← TRNG (ephemeral)
              </text>
              <text x="10" y="65" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#E2E8F0">
                2. Point: (x₁, y₁) = k · G
              </text>
              <text x="10" y="80" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#00E5FF">
                3. Scalar: s = k⁻¹(H(m) + r·K_priv) mod n
              </text>
              <text x="10" y="96" fontFamily="JetBrains Mono, monospace" fontSize="7.5" fill="#9D4EDD">
                4. Zeroize(k) → Emit (r, s) Only
              </text>
            </g>
          )}

          {/* ===================================================================== */}
          {/* BOTTOM COLOR OVERLAY LEGEND & PHASE TIMELINE BAR                      */}
          {/* ===================================================================== */}
          <g transform="translate(28, 608)">
            <rect
              x="0"
              y="0"
              width="1144"
              height="52"
              rx="6"
              fill="#111826"
              stroke="#344257"
              strokeWidth="1.2"
            />
            <text
              x="16"
              y="20"
              fontFamily="Space Grotesk, sans-serif"
              fontSize="11"
              fontWeight="700"
              fill="#E2E8F0"
            >
              {phase.title}
            </text>
            <text x="16" y="38" fontFamily="JetBrains Mono, monospace" fontSize="9" fill="#94A3B8">
              {phase.cameraDescription}
            </text>

            {/* Explanatory Overlay Color Legend */}
            <g transform="translate(650, 12)" fontFamily="JetBrains Mono, monospace" fontSize="8.5">
              <rect x="0" y="2" width="10" height="10" rx="2" fill="#344257" />
              <text x="15" y="10" fill="#CBD5E1">
                #344257 Structure
              </text>

              <rect x="122" y="2" width="10" height="10" rx="2" fill="#00E5FF" />
              <text x="137" y="10" fill="#00E5FF">
                #00E5FF Transport/Signal
              </text>

              <rect x="275" y="2" width="10" height="10" rx="2" fill="#FFD166" />
              <text x="290" y="10" fill="#FFD166">
                #FFD166 Energy/Actuation
              </text>

              <rect x="0" y="20" width="10" height="10" rx="2" fill="#9D4EDD" />
              <text x="15" y="28" fill="#9D4EDD">
                #9D4EDD Control/Policy State
              </text>

              <text x="175" y="28" fill="#94A3B8">
                *Colors are explanatory overlays, not literal optical emission
              </text>
            </g>
          </g>

          {/* Phase 1 Three-Quarter Reticle Indicator */}
          {isPhase1 && (
            <g opacity={0.4 + 0.5 * state.threeQuarterPushProgress} pointerEvents="none">
              <rect
                x="230"
                y="58"
                width="690"
                height="540"
                rx="16"
                fill="none"
                stroke="#00E5FF"
                strokeWidth="1.2"
                strokeDasharray="12 6"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
