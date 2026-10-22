import React, { useRef, useState, useEffect } from 'react';
import { animate } from 'motion';
import {
  type FrameComputedState,
  FPS,
  MAX_FRAME_INDEX,
} from '../data/hsmTimelineData';
import { emitCanonicalEvent } from '../utils/telemetry';
import {
  ShieldAlert,
  Lock,
  Unlock,
  Cpu,
  Activity,
  AlertTriangle,
  Eye,
  Zap,
} from 'lucide-react';

interface HsmAnatomyStageProps {
  state: FrameComputedState;
  nonExportableConfig: boolean;
  onToggleNonExportable: (next: boolean) => void;
  exportAttemptState: 'idle' | 'blocked' | 'wrapped_warning';
  onTriggerExportTest: () => void;
}

export const HsmAnatomyStage: React.FC<HsmAnatomyStageProps> = ({
  state,
  nonExportableConfig,
  onToggleNonExportable,
  exportAttemptState,
  onTriggerExportTest,
}) => {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const cursorFollowerRef = useRef<HTMLDivElement>(null);
  const frameReadoutRef = useRef<HTMLSpanElement>(null);
  const prevFrameRef = useRef<number>(state.frame);
  const [hoveredModule, setHoveredModule] = useState<string | null>(null);

  // Pattern B: Motion core animate() value interpolator for smooth numeric counter feedback
  useEffect(() => {
    const node = frameReadoutRef.current;
    if (!node) return;
    const prev = prevFrameRef.current;
    const next = state.frame;
    prevFrameRef.current = next;

    if (Math.abs(next - prev) <= 2) {
      node.textContent = String(next).padStart(4, '0');
      return;
    }

    const controls = animate(prev, next, {
      duration: 0.18,
      ease: 'easeOut',
      onUpdate: (latest) => {
        if (frameReadoutRef.current) {
          frameReadoutRef.current.textContent = String(
            Math.round(latest)
          ).padStart(4, '0');
        }
      },
    });
    return () => controls.stop();
  }, [state.frame]);

  // Pattern C: Damped spring pointer follower on the technical stage
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = stageContainerRef.current;
    const follower = cursorFollowerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    container.style.setProperty('--mx', `${(x / rect.width) * 100}%`);
    container.style.setProperty('--my', `${(y / rect.height) * 100}%`);

    if (follower) {
      animate(
        follower,
        {
          x: x - 18,
          y: y - 18,
          opacity: 1,
        },
        {
          type: 'spring',
          stiffness: 420,
          damping: 28,
        }
      );
    }
  };

  const handlePointerLeave = () => {
    const follower = cursorFollowerRef.current;
    if (follower) {
      animate(follower, { opacity: 0 }, { duration: 0.2 });
    }
  };

  const { frame, act, camera } = state;
  const actId = act.id;

  // Component opacity helpers so Act II ("identify only the components required for this mechanism")
  // dims non-essential subsystems cleanly while keeping structural orientation clear
  const isSubsystemHighlighted = (id: string) => {
    if (actId === 2) {
      return (
        id === 'ENTROPY' ||
        id === 'KEY_VAULT' ||
        id === 'POLICY_CONFIG' ||
        id === 'BOUNDARY'
      );
    }
    if (actId === 3) {
      return (
        id === 'HOST_IO' ||
        id === 'POLICY_GATE' ||
        id === 'KEY_VAULT' ||
        id === 'BOUNDARY'
      );
    }
    if (actId === 4) {
      return (
        id === 'ALU_CORE' ||
        id === 'KEY_VAULT' ||
        id === 'HOST_IO' ||
        id === 'BOUNDARY'
      );
    }
    return true;
  };

  const subsystemOpacity = (id: string) => {
    if (actId === 2 && !isSubsystemHighlighted(id)) return 0.16;
    if (actId === 3 && !isSubsystemHighlighted(id)) return 0.25;
    if (actId === 4 && !isSubsystemHighlighted(id)) return 0.24;
    return 1;
  };

  // Format SMPTE-like frame timestamp: SS:FF (30 fps)
  const wholeSec = Math.floor(frame / FPS);
  const remFrames = frame % FPS;
  const timecode = `${String(wholeSec).padStart(2, '0')}s:${String(
    remFrames
  ).padStart(2, '0')}f`;

  return (
    <div
      ref={stageContainerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full rounded-xl border border-[#344257] bg-[#0B1019] bg-stage-grid overflow-hidden shadow-2xl select-none"
      style={{ minHeight: '590px' }}
    >
      {/* Damped Spring Reticle Follower (Pattern C) */}
      <div
        ref={cursorFollowerRef}
        className="pointer-events-none absolute top-0 left-0 z-30 h-9 w-9 rounded-full border border-[#00E5FF]/40 opacity-0 flex items-center justify-center"
        style={{ willChange: 'transform, opacity' }}
      >
        <div className="h-1.5 w-1.5 rounded-full bg-[#00E5FF]" />
      </div>

      {/* Top HUD Telemetry Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-[#344257]/80 bg-[#0B1019]/90 px-4 py-2.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#344257]/40 px-2.5 py-1 text-xs font-mono-tech text-[#00E5FF] border border-[#00E5FF]/30">
            <Activity className="h-3.5 w-3.5" />
            FRAME{' '}
            <span ref={frameReadoutRef} className="font-bold">
              {String(frame).padStart(4, '0')}
            </span>{' '}
            / {MAX_FRAME_INDEX}
          </span>
          <span className="rounded bg-[#1E293B] px-2.5 py-1 text-xs font-mono-tech text-[#FFD166] border border-[#FFD166]/30">
            {timecode} @ 30 FPS
          </span>
          <span className="rounded bg-[#9D4EDD]/15 px-2.5 py-1 text-xs font-mono-tech text-[#E9D5FF] border border-[#9D4EDD]/40">
            {act.shortLabel.toUpperCase()} ({act.startFrame}–{act.endFrame})
          </span>
        </div>

        {/* Scale, Time-Scale & Reference Scope Badges (Mandatory Factual Rules) */}
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tech text-[#94A3B8]">
          <span className="rounded bg-[#111927] px-2 py-0.5 border border-[#344257]">
            SCALE: {act.cameraPreset.scaleLabel}
          </span>
          <span className="rounded bg-[#111927] px-2 py-0.5 border border-[#344257] text-[#FFD166]">
            TIME: {act.cameraPreset.timeScaleLabel}
          </span>
        </div>
      </div>

      {/* Explanatory Color Legend Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#344257]/50 bg-[#0E1522]/90 px-4 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-[11px] font-mono-tech uppercase tracking-wider text-[#94A3B8]">
            Explanatory Overlays (Non-Emissive):
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#CBD5E1]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#344257] border border-[#64748B]" />
            <code className="text-[11px] text-[#94A3B8]">#344257</code> Neutral Physical Structure
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#00E5FF]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#00E5FF]" />
            <code className="text-[11px]">#00E5FF</code> Primary Transport / Signal
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#FFD166]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#FFD166]" />
            <code className="text-[11px]">#FFD166</code> Energy / Actuation / Noise
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#C084FC]">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#9D4EDD]" />
            <code className="text-[11px]">#9D4EDD</code> Control / Policy / Boundary State
          </span>
        </div>

        {/* Explicit Configuration Control: Non-Exportability */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !nonExportableConfig;
              onToggleNonExportable(next);
              emitCanonicalEvent('content_engagement_click', {
                content_type: 'policy_toggle',
                cta_target: next
                  ? 'set_non_exportable_true'
                  : 'set_non_exportable_false',
                frame_index: frame,
                act_slug: act.slug,
              });
            }}
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-mono-tech transition-colors cursor-pointer border ${
              nonExportableConfig
                ? 'bg-[#9D4EDD]/25 border-[#9D4EDD] text-[#F3E8FF]'
                : 'bg-[#FFD166]/20 border-[#FFD166] text-[#FEF08A]'
            }`}
            title="Technical Limit: Non-exportability is an explicit selected configuration"
          >
            {nonExportableConfig ? (
              <Lock className="h-3.5 w-3.5 text-[#C084FC]" />
            ) : (
              <Unlock className="h-3.5 w-3.5 text-[#FFD166]" />
            )}
            CONFIG: CKA_EXTRACTABLE = {nonExportableConfig ? 'FALSE (LOCKED)' : 'TRUE (WRAPPABLE)'}
          </button>

          <button
            type="button"
            onClick={() => {
              onTriggerExportTest();
              emitCanonicalEvent('content_engagement_click', {
                content_type: 'probe_export_boundary',
                cta_target: 'attempt_c_getattributevalue',
                frame_index: frame,
                act_slug: act.slug,
              });
            }}
            className="inline-flex items-center gap-1 rounded bg-[#1E293B] hover:bg-[#344257] text-[#00E5FF] border border-[#00E5FF]/50 px-2.5 py-1 text-xs font-mono-tech transition-colors cursor-pointer"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Probe Key Export
          </button>
        </div>
      </div>

      {/* Main Cutaway Viewport Stage */}
      <div
        className="relative w-full flex items-center justify-center overflow-hidden py-4 px-2"
        style={{ perspective: '1400px', minHeight: '460px' }}
      >
        {/* Camera Transform Rig */}
        <div
          className="w-full max-w-[980px] transition-transform duration-150 ease-out"
          style={{
            willChange: 'transform',
            transform: `scale(${camera.scale}) translate3d(${camera.translateX}px, ${camera.translateY}px, 0px) rotateX(${camera.rotateX}deg) rotateZ(${camera.rotateZ}deg)`,
            transformStyle: 'preserve-3d',
          }}
        >
          <svg
            viewBox="0 0 1000 520"
            className="w-full h-auto overflow-visible"
            role="img"
            aria-label={`Hardware Security Module Anatomy Schematic at frame ${frame}, ${act.title}`}
          >
            <defs>
              {/* Neutral Physical Brushed Chassis Gradient (#344257) */}
              <linearGradient id="neutralChassis" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#3B4B62" />
                <stop offset="50%" stopColor="#344257" />
                <stop offset="100%" stopColor="#253041" />
              </linearGradient>

              <linearGradient id="substrateDark" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#141D2B" />
                <stop offset="100%" stopColor="#0D131E" />
              </linearGradient>

              {/* Tamper Mesh Pattern (#9D4EDD Control Overlay) */}
              <pattern
                id="tamperMeshPattern"
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 0 12 L 12 0 L 24 12 L 12 24 Z"
                  fill="none"
                  stroke="#9D4EDD"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                />
                <circle cx="12" cy="12" r="1.3" fill="#9D4EDD" fillOpacity="0.55" />
              </pattern>

              {/* Marker Arrows */}
              <marker
                id="arrowCyan"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#00E5FF" />
              </marker>
              <marker
                id="arrowGold"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFD166" />
              </marker>
              <marker
                id="arrowViolet"
                viewBox="0 0 10 10"
                refX="6"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#9D4EDD" />
              </marker>
            </defs>

            {/* ==============================================================
                ZONE 0: EXTERNAL UNTRUSTED HOST ENVIRONMENT (LEFT X: 15..205)
               ============================================================== */}
            <g
              opacity={actId === 2 ? 0.22 : 1}
              onMouseEnter={() => setHoveredModule('HOST_IO')}
              onMouseLeave={() => setHoveredModule(null)}
            >
              <rect
                x="18"
                y="65"
                width="175"
                height="390"
                rx="8"
                fill="#0F1724"
                stroke="#344257"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <text
                x="32"
                y="92"
                fill="#94A3B8"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
                fontWeight="700"
              >
                HOST ENVIRONMENT
              </text>
              <text
                x="32"
                y="108"
                fill="#64748B"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                (Untrusted OS / RAM Space)
              </text>

              {/* Host Application Caller Box */}
              <rect
                x="32"
                y="130"
                width="146"
                height="86"
                rx="6"
                fill="#162133"
                stroke="#344257"
                strokeWidth="1.5"
              />
              <text
                x="44"
                y="152"
                fill="#E2E8F0"
                fontSize="10.5"
                fontFamily="Space Grotesk, sans-serif"
                fontWeight="600"
              >
                Host Application
              </text>
              <text
                x="44"
                y="169"
                fill="#00E5FF"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                PKCS#11 / KMIP / CNG
              </text>
              <text
                x="44"
                y="186"
                fill="#94A3B8"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                H(m) = SHA256(payload)
              </text>
              <text
                x="44"
                y="201"
                fill="#C084FC"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                KeyRef = 0x7F04 (Handle)
              </text>

              {/* Public Verifier & Audit Collector Box (Bottom Left) */}
              <rect
                x="32"
                y="310"
                width="146"
                height="125"
                rx="6"
                fill="#162133"
                stroke={actId === 5 ? '#00E5FF' : '#344257'}
                strokeWidth={actId === 5 ? '2' : '1.5'}
              />
              <text
                x="44"
                y="332"
                fill="#E2E8F0"
                fontSize="10.5"
                fontFamily="Space Grotesk, sans-serif"
                fontWeight="600"
              >
                Verifier & SIEM Audit
              </text>
              <text
                x="44"
                y="350"
                fill="#00E5FF"
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
              >
                Verify(K_pub, H(m), σ)
              </text>
              <text
                x="44"
                y="368"
                fill={frame >= 690 ? '#00E5FF' : '#64748B'}
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                Status: {frame >= 690 ? 'VALID SIGNATURE' : 'AWAITING σ...'}
              </text>
              <line
                x1="44"
                y1="380"
                x2="165"
                y2="380"
                stroke="#344257"
                strokeWidth="1"
              />
              <text
                x="44"
                y="397"
                fill="#94A3B8"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                K_priv Exposure: 0 bits
              </text>
              <text
                x="44"
                y="413"
                fill="#FFD166"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
              >
                I/O Bus Latency: +Δt_bus
              </text>
            </g>

            {/* ==============================================================
                ZONE 1: HSM PHYSICAL & CRYPTOGRAPHIC BOUNDARY (X: 235..975)
               ============================================================== */}
            <g>
              {/* Outer Neutral Structural Chassis (#344257) with Cooling Fins */}
              <rect
                x="235"
                y="38"
                width="740"
                height="444"
                rx="14"
                fill="url(#neutralChassis)"
                stroke="#4A5D7A"
                strokeWidth="3"
              />

              {/* Top & Bottom Structural Heatsink Fins (#344257) */}
              {Array.from({ length: 18 }).map((_, idx) => {
                const finX = 275 + idx * 38;
                const thermalGlow =
                  actId >= 4 ? 0.35 + 0.35 * Math.sin(frame * 0.1 + idx) : 0.1;
                return (
                  <g key={idx}>
                    <rect
                      x={finX}
                      y="26"
                      width="18"
                      height="12"
                      rx="2"
                      fill="#344257"
                      stroke="#4A5D7A"
                      strokeWidth="1"
                    />
                    <rect
                      x={finX}
                      y="482"
                      width="18"
                      height="12"
                      rx="2"
                      fill="#344257"
                      stroke="#4A5D7A"
                      strokeWidth="1"
                    />
                    {/* Thermal Dissipation Indicators in Act 4 & 5 (#FFD166 energy accounting) */}
                    {(actId === 4 || actId === 5) && idx % 3 === 0 && (
                      <path
                        d={`M ${finX + 9} 22 Q ${finX + 4} 13 ${finX + 11} 5`}
                        fill="none"
                        stroke="#FFD166"
                        strokeWidth="1.5"
                        strokeOpacity={thermalGlow}
                      />
                    )}
                  </g>
                );
              })}

              {/* Inner Sealed Cavity Substrate */}
              <rect
                x="255"
                y="58"
                width="700"
                height="404"
                rx="10"
                fill="url(#substrateDark)"
                stroke="#9D4EDD"
                strokeWidth="2.5"
              />

              {/* Active Tamper-Detection Serpentine Mesh Border (#9D4EDD Control Overlay) */}
              <rect
                x="261"
                y="64"
                width="688"
                height="392"
                rx="8"
                fill="none"
                stroke="#9D4EDD"
                strokeWidth="1.5"
                strokeDasharray="10 5"
                strokeOpacity={actId === 1 || actId === 5 ? 0.85 : 0.4}
              />

              {/* Header Callout on Physical Enclosure */}
              <g transform="translate(275, 82)">
                <text
                  x="0"
                  y="0"
                  fill="#F1F5F9"
                  fontSize="12"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  HSM CRYPTOGRAPHIC BOUNDARY (NIST CSRC CONCEPTUAL SCHEMATIC)
                </text>
                <text
                  x="505"
                  y="0"
                  fill="#C084FC"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  [TAMPER MESH & ZEROIZATION: ARMED]
                </text>
              </g>

              {/* ============================================================
                  SUBSYSTEM A: PHYSICAL I/O TRANSCEIVER & DMA FIREWALL
                 ============================================================ */}
              <g
                opacity={subsystemOpacity('HOST_IO')}
                onMouseEnter={() => setHoveredModule('HOST_IO')}
                onMouseLeave={() => setHoveredModule(null)}
              >
                <rect
                  x="275"
                  y="140"
                  width="115"
                  height="285"
                  rx="6"
                  fill="#1C2636"
                  stroke="#344257"
                  strokeWidth="2"
                />
                <text
                  x="287"
                  y="162"
                  fill="#E2E8F0"
                  fontSize="10.5"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="700"
                >
                  1. Host Bus I/O
                </text>
                <text
                  x="287"
                  y="177"
                  fill="#94A3B8"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Physical Isolation
                </text>

                {/* Inbound Channel Box */}
                <rect
                  x="287"
                  y="195"
                  width="91"
                  height="64"
                  rx="4"
                  fill="#111927"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeOpacity="0.6"
                />
                <text
                  x="295"
                  y="213"
                  fill="#00E5FF"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  RX: Command
                </text>
                <text
                  x="295"
                  y="228"
                  fill="#CBD5E1"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  • Digest H(m)
                </text>
                <text
                  x="295"
                  y="242"
                  fill="#CBD5E1"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  • Handle ID
                </text>

                {/* DMA Block / Export Firewall */}
                <rect
                  x="287"
                  y="272"
                  width="91"
                  height="56"
                  rx="4"
                  fill="#19132B"
                  stroke="#9D4EDD"
                  strokeWidth="1.5"
                />
                <text
                  x="295"
                  y="290"
                  fill="#C084FC"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  DMA FIREWALL
                </text>
                <text
                  x="295"
                  y="304"
                  fill="#E9D5FF"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Direct Key Read:
                </text>
                <text
                  x="295"
                  y="317"
                  fill="#C084FC"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  DENIED AT BUS
                </text>

                {/* Outbound Channel Box */}
                <rect
                  x="287"
                  y="342"
                  width="91"
                  height="66"
                  rx="4"
                  fill="#111927"
                  stroke="#00E5FF"
                  strokeWidth="1.2"
                  strokeOpacity="0.6"
                />
                <text
                  x="295"
                  y="360"
                  fill="#00E5FF"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  TX: Response
                </text>
                <text
                  x="295"
                  y="375"
                  fill="#CBD5E1"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  • Signature σ
                </text>
                <text
                  x="295"
                  y="389"
                  fill="#CBD5E1"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  • Audit Hash
                </text>
              </g>

              {/* ============================================================
                  SUBSYSTEM B: ENTROPY SOURCE (TRNG) & DRBG CONDITIONER
                  (Primary focus in Act II: Frames 150..299)
                 ============================================================ */}
              <g
                opacity={subsystemOpacity('ENTROPY')}
                onMouseEnter={() => setHoveredModule('ENTROPY')}
                onMouseLeave={() => setHoveredModule(null)}
              >
                <rect
                  x="422"
                  y="102"
                  width="245"
                  height="148"
                  rx="8"
                  fill="#1C2636"
                  stroke={actId === 2 ? '#FFD166' : '#344257'}
                  strokeWidth={actId === 2 ? '2.5' : '2'}
                />
                <text
                  x="436"
                  y="124"
                  fill="#F1F5F9"
                  fontSize="11"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="700"
                >
                  2. Physical Entropy Core (TRNG)
                </text>
                <text
                  x="436"
                  y="139"
                  fill="#FFD166"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Avalanche / Thermal Jitter Source
                </text>

                {/* Live Thermal Noise Waveform Box (#FFD166 Energy/Actuation) */}
                <rect
                  x="436"
                  y="148"
                  width="112"
                  height="56"
                  rx="4"
                  fill="#0B1019"
                  stroke="#FFD166"
                  strokeWidth="1.2"
                  strokeOpacity={0.5 + state.entropyPulse * 0.5}
                />
                <path
                  d={`M 442 176 Q 452 ${155 + Math.sin(frame * 0.7) * 16} 462 176 T 482 ${
                    176 + Math.cos(frame * 0.9) * 15
                  } T 502 ${176 - Math.sin(frame * 1.1) * 16} T 522 ${
                    176 + Math.sin(frame * 0.5) * 14
                  } T 542 176`}
                  fill="none"
                  stroke="#FFD166"
                  strokeWidth="2"
                />
                <text
                  x="442"
                  y="198"
                  fill="#FFD166"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ΔV_noise (Gold Actuation)
                </text>

                {/* Health Test & Conditioner */}
                <rect
                  x="558"
                  y="148"
                  width="96"
                  height="56"
                  rx="4"
                  fill="#111927"
                  stroke="#9D4EDD"
                  strokeWidth="1.3"
                />
                <text
                  x="565"
                  y="165"
                  fill="#C084FC"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  HEALTH CHECK
                </text>
                <text
                  x="565"
                  y="179"
                  fill="#CBD5E1"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  RCT / APT Pass
                </text>
                <text
                  x="565"
                  y="193"
                  fill="#00E5FF"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  DRBG Seed Ready
                </text>

                {/* Output Entropy Stream Indicator */}
                <text
                  x="436"
                  y="224"
                  fill="#94A3B8"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Seed Stream:{' '}
                  <tspan fill="#00E5FF">
                    {frame >= 160
                      ? '0x9F4A...E82C (256-bit High-Entropy)'
                      : 'STANDBY'}
                  </tspan>
                </text>
                <text
                  x="436"
                  y="239"
                  fill="#FFD166"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Actuation: Internal Diode Bias + Sampler Clock
                </text>
              </g>

              {/* ============================================================
                  SUBSYSTEM C: NON-VOLATILE KEY VAULT & ATTRIBUTE LOCK
                  (Focus in Act II, III, IV, V)
                 ============================================================ */}
              <g
                opacity={subsystemOpacity('KEY_VAULT')}
                onMouseEnter={() => setHoveredModule('KEY_VAULT')}
                onMouseLeave={() => setHoveredModule(null)}
              >
                <rect
                  x="700"
                  y="102"
                  width="238"
                  height="148"
                  rx="8"
                  fill="#1C2636"
                  stroke={
                    exportAttemptState === 'blocked'
                      ? '#9D4EDD'
                      : actId === 2
                        ? '#00E5FF'
                        : '#344257'
                  }
                  strokeWidth={
                    exportAttemptState === 'blocked' || actId === 2 ? '2.8' : '2'
                  }
                />
                <text
                  x="714"
                  y="124"
                  fill="#F1F5F9"
                  fontSize="11"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="700"
                >
                  3. Internal Key Vault (NVM)
                </text>
                <text
                  x="714"
                  y="139"
                  fill="#94A3B8"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Zero-Export Register Slot #0x7F04
                </text>

                {/* Private Key Slot Visualization */}
                <rect
                  x="714"
                  y="149"
                  width="210"
                  height="46"
                  rx="5"
                  fill="#0B1019"
                  stroke={frame >= 185 ? '#00E5FF' : '#344257'}
                  strokeWidth="1.5"
                />
                <text
                  x="724"
                  y="167"
                  fill={frame >= 185 ? '#00E5FF' : '#64748B'}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  {frame >= 185
                    ? 'K_priv [GENERATED ON-BOARD]'
                    : 'K_priv [UNALLOCATED SLOT]'}
                </text>
                <text
                  x="724"
                  y="184"
                  fill="#CBD5E1"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {frame >= 185
                    ? 'Handle: 0x7F04 | Raw Bytes: HIDDEN'
                    : 'Awaiting internal TRNG seed...'}
                </text>

                {/* Explicit Selected Configuration Badge (#9D4EDD Control State) */}
                <rect
                  x="714"
                  y="203"
                  width="210"
                  height="36"
                  rx="4"
                  fill={nonExportableConfig ? '#27153D' : '#332811'}
                  stroke={nonExportableConfig ? '#9D4EDD' : '#FFD166'}
                  strokeWidth="1.5"
                />
                <text
                  x="724"
                  y="218"
                  fill={nonExportableConfig ? '#E9D5FF' : '#FEF08A'}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  SELECTED CONFIG ATTRIBUTE:
                </text>
                <text
                  x="724"
                  y="231"
                  fill={nonExportableConfig ? '#C084FC' : '#FFD166'}
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {nonExportableConfig
                    ? 'CKA_EXTRACTABLE=FALSE · SENSITIVE=TRUE'
                    : 'CKA_EXTRACTABLE=TRUE (Key Wrap Only)'}
                </text>
              </g>

              {/* ============================================================
                  SUBSYSTEM D: POLICY & ROLE AUTHORIZATION GATE
                  (Primary focus in Act III: Frames 300..509)
                 ============================================================ */}
              <g
                opacity={subsystemOpacity('POLICY_GATE')}
                onMouseEnter={() => setHoveredModule('POLICY_GATE')}
                onMouseLeave={() => setHoveredModule(null)}
              >
                <rect
                  x="422"
                  y="278"
                  width="245"
                  height="150"
                  rx="8"
                  fill="#1C2636"
                  stroke={actId === 3 ? '#9D4EDD' : '#344257'}
                  strokeWidth={actId === 3 ? '2.5' : '2'}
                />
                <text
                  x="436"
                  y="300"
                  fill="#F1F5F9"
                  fontSize="11"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="700"
                >
                  4. Authorization & Policy Gate
                </text>
                <text
                  x="436"
                  y="315"
                  fill="#C084FC"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Control State & Role Verification (#9D4EDD)
                </text>

                {/* 3 Verification Check Pills */}
                <g transform="translate(436, 325)">
                  <rect
                    x="0"
                    y="0"
                    width="216"
                    height="24"
                    rx="4"
                    fill="#111927"
                    stroke={frame >= 340 ? '#9D4EDD' : '#344257'}
                    strokeWidth="1.2"
                  />
                  <circle
                    cx="14"
                    cy="12"
                    r="4"
                    fill={frame >= 340 ? '#9D4EDD' : '#475569'}
                  />
                  <text
                    x="26"
                    y="15"
                    fill="#E2E8F0"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    Session Token & Quorum (m-of-n)
                  </text>
                </g>

                <g transform="translate(436, 355)">
                  <rect
                    x="0"
                    y="0"
                    width="216"
                    height="24"
                    rx="4"
                    fill="#111927"
                    stroke={frame >= 380 ? '#9D4EDD' : '#344257'}
                    strokeWidth="1.2"
                  />
                  <circle
                    cx="14"
                    cy="12"
                    r="4"
                    fill={frame >= 380 ? '#9D4EDD' : '#475569'}
                  />
                  <text
                    x="26"
                    y="15"
                    fill="#E2E8F0"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    Key Usage Policy: CKA_SIGN == TRUE
                  </text>
                </g>

                {/* Physical Gate Actuator Latch (#FFD166 Gold Actuation) */}
                <g transform="translate(436, 386)">
                  <rect
                    x="0"
                    y="0"
                    width="216"
                    height="28"
                    rx="4"
                    fill={state.policyGateApproved ? '#292211' : '#111927'}
                    stroke={state.policyGateApproved ? '#FFD166' : '#344257'}
                    strokeWidth="1.5"
                  />
                  <text
                    x="12"
                    y="18"
                    fill={state.policyGateApproved ? '#FFD166' : '#94A3B8'}
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    GATE LATCH:{' '}
                    {state.policyGateApproved
                      ? 'ACTUATED (BUS UNLOCKED)'
                      : 'CLOSED (AWAITING AUTH)'}
                  </text>
                </g>
              </g>

              {/* ============================================================
                  SUBSYSTEM E: ISOLATED CRYPTOGRAPHIC EXECUTION ALU & AUDIT
                  (Primary focus in Act IV & V: Frames 510..1019)
                 ============================================================ */}
              <g
                opacity={subsystemOpacity('ALU_CORE')}
                onMouseEnter={() => setHoveredModule('ALU_CORE')}
                onMouseLeave={() => setHoveredModule(null)}
              >
                <rect
                  x="700"
                  y="278"
                  width="238"
                  height="150"
                  rx="8"
                  fill="#1C2636"
                  stroke={actId === 4 ? '#FFD166' : '#344257'}
                  strokeWidth={actId === 4 ? '2.5' : '2'}
                />
                <text
                  x="714"
                  y="300"
                  fill="#F1F5F9"
                  fontSize="11"
                  fontFamily="Space Grotesk, sans-serif"
                  fontWeight="700"
                >
                  5. Isolated Crypto ALU Core
                </text>
                <text
                  x="714"
                  y="315"
                  fill="#FFD166"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Constant-Time Masked Signing Engine
                </text>

                {/* Internal Signing Equation Box */}
                <rect
                  x="714"
                  y="324"
                  width="210"
                  height="52"
                  rx="4"
                  fill="#0B1019"
                  stroke={
                    frame >= 520 && frame <= 700 ? '#FFD166' : '#344257'
                  }
                  strokeWidth="1.4"
                />
                <text
                  x="722"
                  y="342"
                  fill="#00E5FF"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  σ = Sign(K_priv, H(m), k_blind)
                </text>
                <text
                  x="722"
                  y="357"
                  fill="#C084FC"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Masking: Balanced Dummy Gates
                </text>
                <text
                  x="722"
                  y="369"
                  fill={frame >= 665 ? '#FFD166' : '#94A3B8'}
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Ephemeral Nonce k:{' '}
                  {frame >= 665 ? 'ZEROIZED (0x0000)' : 'ACTIVE IN ALU'}
                </text>

                {/* Tamper-Evident Audit Hash Chain */}
                <rect
                  x="714"
                  y="384"
                  width="210"
                  height="34"
                  rx="4"
                  fill="#111927"
                  stroke={actId === 5 ? '#00E5FF' : '#344257'}
                  strokeWidth="1.3"
                />
                <text
                  x="722"
                  y="399"
                  fill="#E2E8F0"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  6. Audit Log Hash Chain:
                </text>
                <text
                  x="722"
                  y="412"
                  fill="#00E5FF"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  L_n = HMAC(L_n-1 || Op_Sign || t)
                </text>
              </g>

              {/* ============================================================
                  CAUSAL SIGNAL, ACTUATION & CONTROL PATHWAYS
                 ============================================================ */}

              {/* PATH 1 (Act II): Entropy Seed (#FFD166/#00E5FF) -> Key Vault */}
              <g opacity={actId >= 2 ? 1 : 0.25}>
                <line
                  x1="667"
                  y1="172"
                  x2="700"
                  y2="172"
                  stroke={actId === 2 ? '#FFD166' : '#00E5FF'}
                  strokeWidth="2.5"
                  markerEnd={actId === 2 ? 'url(#arrowGold)' : 'url(#arrowCyan)'}
                />
                {actId === 2 && (
                  <circle
                    cx={667 + state.keyBirthProgress * 30}
                    cy="172"
                    r="4.5"
                    fill="#FFD166"
                  />
                )}
              </g>

              {/* PATH 2 (Act III): Host Application -> Host Bus I/O -> Policy Gate (#00E5FF Signal) */}
              <g opacity={actId >= 3 ? 1 : 0.3}>
                {/* Host to I/O */}
                <path
                  d="M 178 175 L 285 215"
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="2.2"
                  markerEnd="url(#arrowCyan)"
                />
                {/* I/O to Policy Gate */}
                <path
                  d="M 378 225 L 410 225 L 410 340 L 432 340"
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="2.2"
                  markerEnd="url(#arrowCyan)"
                />
                {/* Animated Cyan Request Packet during Act III */}
                {actId === 3 && (
                  <g
                    transform={`translate(${
                      185 + state.authRequestProgress * 235
                    }, ${178 + state.authRequestProgress * 155})`}
                  >
                    <rect
                      x="-32"
                      y="-10"
                      width="64"
                      height="18"
                      rx="3"
                      fill="#0B1019"
                      stroke="#00E5FF"
                      strokeWidth="1.5"
                    />
                    <text
                      x="-26"
                      y="2"
                      fill="#00E5FF"
                      fontSize="8"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      H(m)+Ref
                    </text>
                  </g>
                )}
              </g>

              {/* PATH 3 (Act III -> IV): Policy Gate Actuation (#FFD166) & Approved Digest (#00E5FF) to ALU */}
              <g opacity={state.policyGateApproved ? 1 : 0.2}>
                <line
                  x1="667"
                  y1="350"
                  x2="700"
                  y2="350"
                  stroke="#00E5FF"
                  strokeWidth="2.5"
                  markerEnd="url(#arrowCyan)"
                />
                <line
                  x1="652"
                  y1="400"
                  x2="710"
                  y2="365"
                  stroke="#FFD166"
                  strokeWidth="2"
                  strokeDasharray="4 2"
                  markerEnd="url(#arrowGold)"
                />
              </g>

              {/* PATH 4 (Act IV): Internal Private Key Fetch from Key Vault -> ALU Core (Strictly Internal!) */}
              <g opacity={actId >= 4 ? 1 : 0.22}>
                <line
                  x1="818"
                  y1="250"
                  x2="818"
                  y2="278"
                  stroke="#9D4EDD"
                  strokeWidth="3"
                  markerEnd="url(#arrowViolet)"
                />
                <rect
                  x="752"
                  y="254"
                  width="132"
                  height="18"
                  rx="3"
                  fill="#19132B"
                  stroke="#9D4EDD"
                  strokeWidth="1"
                />
                <text
                  x="759"
                  y="266"
                  fill="#E9D5FF"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  INTERNAL BUS ONLY (K_priv)
                </text>
              </g>

              {/* PATH 5 (Act IV & V): Signed Output σ & Audit Hash Exit via Host I/O (#00E5FF) */}
              <g opacity={frame >= 630 ? 1 : 0.2}>
                <path
                  d="M 700 402 L 682 402 L 682 444 L 332 444 L 332 408"
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="2.5"
                  markerEnd="url(#arrowCyan)"
                />
                <path
                  d="M 287 375 L 178 375"
                  fill="none"
                  stroke="#00E5FF"
                  strokeWidth="2.5"
                  markerEnd="url(#arrowCyan)"
                />
                {frame >= 640 && (
                  <g
                    transform={`translate(${
                      680 - state.signatureEgressProgress * 490
                    }, 444)`}
                  >
                    <rect
                      x="-38"
                      y="-10"
                      width="76"
                      height="18"
                      rx="3"
                      fill="#0B1019"
                      stroke="#00E5FF"
                      strokeWidth="1.5"
                    />
                    <text
                      x="-31"
                      y="2"
                      fill="#00E5FF"
                      fontSize="8"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="700"
                    >
                      σ + AuditLog
                    </text>
                  </g>
                )}
              </g>

              {/* ============================================================
                  EXPORT ATTEMPT INTERACTIVE PROBE OVERLAY
                 ============================================================ */}
              {exportAttemptState !== 'idle' && (
                <g>
                  <path
                    d="M 714 172 L 378 298"
                    fill="none"
                    stroke={
                      exportAttemptState === 'blocked' ? '#9D4EDD' : '#FFD166'
                    }
                    strokeWidth="3"
                    strokeDasharray="6 4"
                  />
                  <rect
                    x="435"
                    y="218"
                    width="285"
                    height="52"
                    rx="6"
                    fill="#19102C"
                    stroke={
                      exportAttemptState === 'blocked' ? '#9D4EDD' : '#FFD166'
                    }
                    strokeWidth="2"
                  />
                  <text
                    x="448"
                    y="238"
                    fill="#F3E8FF"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                  >
                    {exportAttemptState === 'blocked'
                      ? 'CKR_ATTRIBUTE_SENSITIVE: EXPORT BLOCKED'
                      : 'POLICY WARNING: WRAPPED EXPORT PERMITTED'}
                  </text>
                  <text
                    x="448"
                    y="255"
                    fill="#CBD5E1"
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {exportAttemptState === 'blocked'
                      ? 'CKA_EXTRACTABLE=FALSE enforced by hardware DMA gate.'
                      : 'Selected config allows C_WrapKey under KEK policy.'}
                  </text>
                </g>
              )}

              {/* ============================================================
                  CUTAWAY PROTECTIVE SHROUD LAYER (Peels back in Act I: 0..149)
                 ============================================================ */}
              <g
                style={{
                  opacity: state.cutawayOpacity,
                  pointerEvents: 'none',
                }}
              >
                <rect
                  x="255"
                  y="58"
                  width="700"
                  height="404"
                  rx="10"
                  fill="url(#neutralChassis)"
                />
                <rect
                  x="255"
                  y="58"
                  width="700"
                  height="404"
                  rx="10"
                  fill="url(#tamperMeshPattern)"
                />
                <rect
                  x="390"
                  y="215"
                  width="430"
                  height="84"
                  rx="6"
                  fill="#0B1019"
                  fillOpacity="0.9"
                  stroke="#9D4EDD"
                  strokeWidth="2"
                />
                <text
                  x="415"
                  y="248"
                  fill="#F1F5F9"
                  fontSize="13"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  EPOXY-POTTED TAMPER ENCLOSURE
                </text>
                <text
                  x="415"
                  y="270"
                  fill="#00E5FF"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  Peeling cutaway to reveal active internal boundary...
                </text>
              </g>
            </g>
          </svg>
        </div>

        {/* ==============================================================
            ACT IV QUALITATIVE INSET: SIDE-CHANNEL POWER / TIMING TRACE
            (Visible in Act IV [frames 510..749] or when pinned)
           ============================================================== */}
        {actId === 4 && (
          <div className="
            absolute bottom-3 left-3 z-20 w-80 rounded-lg border border-[#9D4EDD]/70
            bg-[#0B1019]/95 p-3 shadow-xl backdrop-blur-md
          ">
            <div className="flex items-center justify-between border-b border-[#344257] pb-1.5 mb-2">
              <span className="text-[11px] font-mono-tech font-bold text-[#E9D5FF] flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-[#FFD166]" />
                QUALITATIVE INSET · ALU RAIL TRACE
              </span>
              <span className="rounded bg-[#9D4EDD]/20 px-1.5 py-0.5 text-[9px] font-mono-tech text-[#C084FC]">
                MATHEMATICAL DIAGRAM
              </span>
            </div>

            <svg viewBox="0 0 260 82" className="w-full h-20 bg-[#0E1522] rounded border border-[#344257]/60">
              {/* Unmasked reference curve (dashed grey/gold showing key-dependent spikes) */}
              <path
                d="M 10 58 L 35 58 L 42 20 L 50 58 L 85 58 L 92 16 L 100 58 L 135 58 L 142 58 L 175 58 L 182 18 L 190 58 L 250 58"
                fill="none"
                stroke="#64748B"
                strokeWidth="1.2"
                strokeDasharray="3 2"
              />
              {/* Constant-time masked HSM execution rail (flat gold actuation + violet control envelope) */}
              <line
                x1="10"
                y1="38"
                x2="250"
                y2="38"
                stroke="#FFD166"
                strokeWidth="2"
              />
              <line
                x1="10"
                y1="34"
                x2="250"
                y2="34"
                stroke="#9D4EDD"
                strokeWidth="1"
                strokeDasharray="4 2"
              />
              <text x="14" y="13" fill="#94A3B8" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
                Dashed: Unmasked Scalar Mult (Leaks Hamming Weight)
              </text>
              <text x="14" y="50" fill="#FFD166" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
                Solid (#FFD166): Constant-Time Masked Rail (ΔI_dd ≈ 0)
              </text>
              <text x="14" y="74" fill="#00E5FF" fontSize="7.5" fontFamily="JetBrains Mono, monospace">
                Time (Cycles) ──► [Qualitative Illustration Only]
              </text>
            </svg>
            <p className="mt-1.5 text-[10px] leading-snug text-[#94A3B8]">
              Constant-time dummy gates equalize instantaneous current draw across <code className="text-[#00E5FF]">0</code> and <code className="text-[#00E5FF]">1</code> key bits, preventing differential power analysis (DPA) across the boundary.
            </p>
          </div>
        )}

        {/* ==============================================================
            ACT V STABLE SYSTEM OVERVIEW: VISIBLE LOSSES & LIMITS OVERLAY
           ============================================================== */}
        {actId === 5 && (
          <div className="
            absolute bottom-3 right-3 z-20 w-96 rounded-lg border border-[#00E5FF]/60
            bg-[#0B1019]/95 p-3 shadow-xl backdrop-blur-md
          ">
            <div className="flex items-center justify-between border-b border-[#344257] pb-1.5 mb-2">
              <span className="text-[11px] font-mono-tech font-bold text-[#00E5FF] flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-[#FFD166]" />
                RETAINED SYSTEM LOSSES, LIMITS & UNCERTAINTY
              </span>
              <span className="rounded bg-[#344257]/50 px-1.5 py-0.5 text-[9px] font-mono-tech text-[#CBD5E1]">
                OVERVIEW
              </span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-[#CBD5E1]">
              <li className="flex items-start gap-1.5">
                <span className="text-[#FFD166] font-mono-tech font-bold">1.</span>
                <span>
                  <strong className="text-[#FFD166]">Thermal & Throughput Loss:</strong> Constant-time masking and PCIe/network serialization impose a finite operations-per-second ceiling and continuous heat dissipation (<code className="text-[#FFD166]">Q_heat</code>).
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#C084FC] font-mono-tech font-bold">2.</span>
                <span>
                  <strong className="text-[#C084FC]">Configuration Dependency:</strong> Non-exportability holds only when <code className="text-[#C084FC]">CKA_EXTRACTABLE=FALSE</code> is selected at generation or wrap policy is locked.
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-[#00E5FF] font-mono-tech font-bold">3.</span>
                <span>
                  <strong className="text-[#00E5FF]">Upstream Payload Uncertainty:</strong> The HSM proves <em>which key</em> signed <code className="text-[#00E5FF]">H(m)</code>, but cannot verify whether a compromised host substituted a malicious payload prior to hashing.
                </span>
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Bottom Causal Equation & Conservation Accounting Strip */}
      <div className="relative z-20 grid grid-cols-1 lg:grid-cols-12 gap-3 border-t border-[#344257] bg-[#0E1522] px-4 py-3 text-xs">
        <div className="lg:col-span-5 flex flex-col justify-center">
          <div className="text-[10px] font-mono-tech uppercase tracking-wider text-[#94A3B8] mb-0.5 flex items-center gap-1.5">
            <Cpu className="h-3 w-3 text-[#00E5FF]" />
            Active Causal Pathway ({act.shortLabel})
          </div>
          <div className="font-mono-tech text-[11.5px] text-[#00E5FF] bg-[#0B1019] px-2.5 py-1.5 rounded border border-[#344257]">
            {act.causalEquation}
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded bg-[#0B1019] p-2 border border-[#344257]/80">
            <div className="text-[10px] font-mono-tech text-[#94A3B8] uppercase">
              Mass Accounting
            </div>
            <div className="text-[11px] text-[#CBD5E1] mt-0.5 leading-snug">
              {act.accountingNote.mass}
            </div>
          </div>
          <div className="rounded bg-[#0B1019] p-2 border border-[#344257]/80">
            <div className="text-[10px] font-mono-tech text-[#00E5FF] uppercase">
              Charge Accounting
            </div>
            <div className="text-[11px] text-[#CBD5E1] mt-0.5 leading-snug">
              {act.accountingNote.charge}
            </div>
          </div>
          <div className="rounded bg-[#0B1019] p-2 border border-[#344257]/80">
            <div className="text-[10px] font-mono-tech text-[#FFD166] uppercase">
              Energy Accounting
            </div>
            <div className="text-[11px] text-[#CBD5E1] mt-0.5 leading-snug">
              {act.accountingNote.energy}
            </div>
          </div>
        </div>
      </div>

      {/* Hover Sub-Inspector Footer */}
      {hoveredModule && (
        <div className="border-t border-[#344257]/60 bg-[#0B1019] px-4 py-1.5 text-[11px] font-mono-tech text-[#00E5FF] flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5" />
            SUBSYSTEM FOCUS: {hoveredModule}
          </span>
          <span className="text-[#94A3B8]">
            Reference Basis: NIST CSRC Glossary — Hardware Security Module (HSM)
          </span>
        </div>
      )}
    </div>
  );
};
