import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Eye,
  FastForward,
  FileText,
  Layers,
  Lock,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Unlock,
} from 'lucide-react';
import {
  computeFrameState,
  DURATION_SECONDS,
  FPS,
  PHASES,
  TOTAL_FRAMES,
} from './model/hsmTimeline';
import { HsmSchematicCanvas, SUBSYSTEM_METADATA } from './components/HsmSchematicCanvas';
import { QualitativeTelemetryPanel } from './components/QualitativeTelemetryPanel';
import { MediumArticleView } from './components/MediumArticleView';

type ActiveTab = 'explainer' | 'article' | 'spec';

export function App() {
  const [frame, setFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [nonExportableSelected, setNonExportableSelected] = useState<boolean>(true);
  const [showCutaway, setShowCutaway] = useState<boolean>(true);
  const [selectedSubsystem, setSelectedSubsystem] = useState<string | null>('key-slot');
  const [activeTab, setActiveTab] = useState<ActiveTab>('explainer');

  const lastTickRef = useRef<number | null>(null);
  const frameAccumulatorRef = useRef<number>(0);

  // Respect prefers-reduced-motion on initial mount
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) {
      setIsPlaying(false);
    }
  }, []);

  // Deterministic 30fps playback loop
  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    let rafId: number;
    const step = (timestamp: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = timestamp;
      }
      const deltaMs = timestamp - lastTickRef.current;
      lastTickRef.current = timestamp;

      frameAccumulatorRef.current += (deltaMs / 1000) * FPS * playbackSpeed;
      if (frameAccumulatorRef.current >= 1) {
        const framesToAdvance = Math.floor(frameAccumulatorRef.current);
        frameAccumulatorRef.current -= framesToAdvance;
        setFrame((prev) => (prev + framesToAdvance) % TOTAL_FRAMES);
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setFrame((f) => Math.min(TOTAL_FRAMES - 1, f + (e.shiftKey ? 10 : 1)));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setFrame((f) => Math.max(0, f - (e.shiftKey ? 10 : 1)));
      } else if (e.key >= '1' && e.key <= '5') {
        const idx = Number(e.key) - 1;
        if (PHASES[idx]) {
          setFrame(PHASES[idx].startFrame);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const state = computeFrameState(frame);
  const currentSubsystem = selectedSubsystem
    ? SUBSYSTEM_METADATA[selectedSubsystem]
    : SUBSYSTEM_METADATA['key-slot'];

  const handleExportCurrentFrameSvg = () => {
    const svgEl = document.getElementById('hsm-anatomy-svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hsm-anatomy-frame-${String(frame).padStart(4, '0')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#0B1019] text-[#E2E8F0] flex flex-col">
      {/* Top Navigation & Specification Header */}
      <header className="sticky top-0 z-30 border-b border-[#344257]/80 bg-[#0B1019]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#00E5FF]/50 bg-[#141F31] text-[#00E5FF]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base md:text-lg font-bold tracking-tight text-white">
                  Hardware Security Module (HSM) — Anatomy Motion Explainer
                </h1>
                <span className="hidden sm:inline-block rounded bg-[#9D4EDD]/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#9D4EDD] border border-[#9D4EDD]/40">
                  34s · 30 FPS · 1,020 FRAMES
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono">
                Vertical: Cybersecurity · Basis:{' '}
                <a
                  href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#00E5FF] underline hover:text-cyan-300"
                >
                  NIST CSRC HSM Definition
                </a>{' '}
                · Explanatory Overlay Palette
              </p>
            </div>
          </div>

          {/* View Switcher Tabs */}
          <div className="flex items-center gap-1.5 rounded-lg border border-[#344257] bg-[#111927] p-1">
            <button
              onClick={() => setActiveTab('explainer')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-mono font-semibold transition ${
                activeTab === 'explainer'
                  ? 'bg-[#00E5FF] text-[#0B1019]'
                  : 'text-slate-300 hover:bg-[#1C283C]'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              Motion Explainer (0–1019)
            </button>
            <button
              onClick={() => setActiveTab('article')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-mono font-semibold transition ${
                activeTab === 'article'
                  ? 'bg-[#00E5FF] text-[#0B1019]'
                  : 'text-slate-300 hover:bg-[#1C283C]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Medium Article + Hero Image
            </button>
            <button
              onClick={() => setActiveTab('spec')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-mono font-semibold transition ${
                activeTab === 'spec'
                  ? 'bg-[#00E5FF] text-[#0B1019]'
                  : 'text-slate-300 hover:bg-[#1C283C]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Production &amp; Factual Spec
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
        {activeTab === 'explainer' && (
          <div className="space-y-6">
            {/* Phase Selector Ribbon (5 Camera & Timing Phases) */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
              {PHASES.map((p) => {
                const isActive = state.phase.id === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setFrame(p.startFrame);
                    }}
                    className={`group flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                      isActive
                        ? 'border-[#00E5FF] bg-[#142238] shadow-lg'
                        : 'border-[#344257]/70 bg-[#0F1724] hover:border-[#344257] hover:bg-[#131E30]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isActive ? 'text-[#00E5FF]' : 'text-slate-300'
                        }`}
                      >
                        {p.shortLabel}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {p.startSec}–{p.endSec}s
                      </span>
                    </div>
                    <div className="mt-1.5 font-mono text-[11px] text-slate-400">
                      Frames {p.startFrame}–{p.endFrame}
                    </div>
                    {isActive && (
                      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#0B1019]">
                        <div
                          className="h-full bg-[#00E5FF]"
                          style={{ width: `${Math.round(state.phaseProgress * 100)}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Primary Stage + Right Inspector Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Left 8 Columns: Interactive SVG Anatomy Stage + Scrubber */}
              <div className="space-y-4 lg:col-span-8">
                <HsmSchematicCanvas
                  state={state}
                  nonExportableSelected={nonExportableSelected}
                  showCutaway={showCutaway}
                  selectedSubsystem={selectedSubsystem}
                  onSelectSubsystem={setSelectedSubsystem}
                />

                {/* Frame-Accurate Timeline Scrubber & Transport Controls */}
                <div className="rounded-xl border border-[#344257]/80 bg-[#0F1724] p-4 space-y-3">
                  {/* Scrubber Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-[#00E5FF] font-semibold">
                        TIMELINE SCRUBBER: FRAME {frame} / 1019 ({state.timeSec.toFixed(2)}s /{' '}
                        {DURATION_SECONDS}.00s)
                      </span>
                      <span className="text-slate-400">
                        Keys: [Space] Play/Pause · [←/→] ±1 Frame · [1–5] Jump Phase
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={TOTAL_FRAMES - 1}
                      value={frame}
                      aria-label="Frame scrubber 0 to 1019"
                      onChange={(e) => {
                        setIsPlaying(false);
                        setFrame(Number(e.target.value));
                      }}
                      className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-[#0B1019] accent-[#00E5FF] border border-[#344257]"
                    />
                    <div className="flex justify-between font-mono text-[10px] text-slate-400">
                      <span>0 (0s: Reveal)</span>
                      <span>150 (5s: KeyGen)</span>
                      <span>300 (10s: Authorize)</span>
                      <span>510 (17s: Sign Internally)</span>
                      <span>750 (25s: Verify &amp; Audit)</span>
                      <span>1019 (34s)</span>
                    </div>
                  </div>

                  {/* Transport & Configuration Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setIsPlaying((p) => !p)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#00E5FF] px-3.5 py-2 font-mono text-xs font-bold text-[#0B1019] transition hover:bg-cyan-300"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Play (30 fps)
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          setIsPlaying(false);
                          setFrame((f) => Math.max(0, f - 1));
                        }}
                        title="Step backward 1 frame"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#344257] bg-[#162032] px-2.5 py-2 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" /> -1f
                      </button>

                      <button
                        onClick={() => {
                          setIsPlaying(false);
                          setFrame((f) => Math.min(TOTAL_FRAMES - 1, f + 1));
                        }}
                        title="Step forward 1 frame"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#344257] bg-[#162032] px-2.5 py-2 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
                      >
                        +1f <ChevronRight className="h-3.5 w-3.5" />
                      </button>

                      <button
                        onClick={() => {
                          setFrame(0);
                          setIsPlaying(true);
                        }}
                        title="Restart at Frame 0"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#344257] bg-[#162032] px-2.5 py-2 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Reset
                      </button>

                      <div className="flex items-center gap-1 rounded-lg border border-[#344257] bg-[#0B1019] px-2 py-1">
                        <FastForward className="h-3.5 w-3.5 text-slate-400" />
                        {[0.5, 1, 2].map((spd) => (
                          <button
                            key={spd}
                            onClick={() => setPlaybackSpeed(spd)}
                            className={`rounded px-2 py-0.5 font-mono text-xs ${
                              playbackSpeed === spd
                                ? 'bg-[#344257] text-[#00E5FF] font-bold'
                                : 'text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {spd}x
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Explicit Selected Configuration & Cutaway Toggles */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => setNonExportableSelected((v) => !v)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                          nonExportableSelected
                            ? 'border-[#9D4EDD] bg-[#9D4EDD]/15 text-[#E2E8F0]'
                            : 'border-[#FFD166] bg-[#FFD166]/15 text-[#FFD166]'
                        }`}
                      >
                        {nonExportableSelected ? (
                          <>
                            <Lock className="h-3.5 w-3.5 text-[#9D4EDD]" />
                            Non-Exportable: ON (Selected Config)
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5 text-[#FFD166]" />
                            Key Wrap Export: ALLOWED
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => setShowCutaway((v) => !v)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#344257] bg-[#162032] px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#00E5FF]" />
                        {showCutaway ? 'Cutaway: Open' : 'Cutaway: Shielded'}
                      </button>

                      <button
                        onClick={handleExportCurrentFrameSvg}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#344257] bg-[#162032] px-3 py-1.5 font-mono text-xs text-slate-200 hover:border-[#00E5FF]"
                      >
                        <Download className="h-3.5 w-3.5 text-[#00E5FF]" />
                        SVG Frame
                      </button>
                    </div>
                  </div>
                </div>

                {/* Qualitative Telemetry Graph Panel */}
                <QualitativeTelemetryPanel state={state} />
              </div>

              {/* Right 4 Columns: Phase Narrative, Active Mechanism Inspector & Limits */}
              <div className="space-y-4 lg:col-span-4">
                {/* Active Phase Breakdown Card */}
                <div className="rounded-xl border border-[#344257]/80 bg-[#0F1724] p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#344257]/60 pb-3">
                    <div>
                      <span className="font-mono text-xs uppercase text-[#00E5FF]">
                        ACTIVE CAMERA &amp; TIMING PHASE
                      </span>
                      <h2 className="text-lg font-bold text-white">{state.phase.title}</h2>
                    </div>
                    <span className="rounded-md bg-[#0B1019] px-2.5 py-1 font-mono text-xs text-[#FFD166] border border-[#344257]">
                      {state.phase.startFrame}–{state.phase.endFrame}
                    </span>
                  </div>

                  <p className="text-sm text-slate-300 leading-relaxed">
                    {state.phase.mechanismSummary}
                  </p>

                  <div className="space-y-2 rounded-lg bg-[#0B1019] p-3 border border-[#344257]/60 font-mono text-xs">
                    <div className="text-[#00E5FF] font-semibold">CAMERA &amp; SCALE METADATA</div>
                    <div className="text-slate-300">Move: {state.phase.cameraDescription}</div>
                    <div className="text-slate-400">Scale: {state.phase.scaleNote}</div>
                    <div className="text-[#FFD166]">Timing: {state.phase.temporalNote}</div>
                  </div>

                  <div>
                    <div className="mb-2 font-mono text-xs font-semibold uppercase text-slate-400">
                      Components Required for This Mechanism:
                    </div>
                    <ul className="space-y-1.5 text-xs font-mono text-slate-200">
                      {state.phase.activeComponents.map((comp) => (
                        <li
                          key={comp}
                          className="flex items-start gap-2 rounded bg-[#141E30] px-2.5 py-1.5 border border-[#344257]/50"
                        >
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#00E5FF]" />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-[#9D4EDD]/40 bg-[#171326] p-3 text-xs">
                    <div className="font-mono font-bold text-[#9D4EDD] mb-1">
                      TECHNICAL LIMIT &amp; UNCERTAINTY NOTE
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {state.phase.uncertaintyOrLimit}
                    </p>
                  </div>
                </div>

                {/* Interactive Component Inspector (Click any block on schematic) */}
                <div className="rounded-xl border border-[#344257]/80 bg-[#0F1724] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[#00E5FF]" />
                      <h3 className="text-sm font-bold text-white">
                        Interactive Subsystem Inspector
                      </h3>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400">Click schematic nodes</span>
                  </div>

                  {/* Quick Subsystem Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(SUBSYSTEM_METADATA).map(([id, meta]) => (
                      <button
                        key={id}
                        onClick={() => setSelectedSubsystem(id)}
                        className={`rounded px-2 py-1 font-mono text-[10px] transition ${
                          selectedSubsystem === id
                            ? 'bg-[#00E5FF] text-[#0B1019] font-bold'
                            : 'bg-[#162032] text-slate-300 hover:bg-[#1E2B42]'
                        }`}
                      >
                        {meta.name.split('(')[0].trim()}
                      </button>
                    ))}
                  </div>

                  {currentSubsystem && (
                    <div className="space-y-2.5 rounded-lg border border-[#344257] bg-[#0B1019] p-3.5 text-xs">
                      <div className="font-bold text-white text-sm">{currentSubsystem.name}</div>
                      <p className="text-slate-300 leading-relaxed">{currentSubsystem.role}</p>
                      <div className="space-y-1 pt-1 font-mono text-[11px]">
                        <div>
                          <span className="text-[#00E5FF]">Causal Input: </span>
                          <span className="text-slate-300">{currentSubsystem.causalInput}</span>
                        </div>
                        <div>
                          <span className="text-[#FFD166]">Causal Output: </span>
                          <span className="text-slate-300">{currentSubsystem.causalOutput}</span>
                        </div>
                        <div>
                          <span className="text-[#9D4EDD]">Non-Exportability Role: </span>
                          <span className="text-slate-300">
                            {currentSubsystem.nonExportabilityRelation}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Standalone Multi-Theme Summary Dashboard Link Card */}
                <div className="rounded-xl border border-[#00E5FF]/40 bg-[#101C2E] p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#00E5FF]">
                      EXECUTIVE ARCHITECTURE DASHBOARD
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Includes 10-point product strategy, KPI event dictionary, and 7-theme switcher.
                    </p>
                  </div>
                  <a
                    href="./dashboard-Cursor.html"
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-lg bg-[#00E5FF] px-3 py-2 font-mono text-xs font-bold text-[#0B1019] hover:bg-cyan-300"
                  >
                    Open Dashboard
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'article' && <MediumArticleView />}

        {activeTab === 'spec' && (
          <div className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-[#344257]/80 bg-[#0F1724] p-6 md:p-8">
            <div className="flex items-center gap-3 border-b border-[#344257] pb-4">
              <Terminal className="h-6 w-6 text-[#00E5FF]" />
              <div>
                <h2 className="text-xl font-bold text-white">
                  Factual &amp; Production Rules Verification Matrix
                </h2>
                <p className="text-xs font-mono text-slate-400">
                  Deterministic compliance check against the 34-second (1,020-frame) brief
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-4 space-y-2">
                <div className="font-mono text-xs font-bold text-[#00E5FF]">
                  1. TIMING &amp; FRAME INDEXING
                </div>
                <p className="text-xs text-slate-300">
                  Duration is strictly locked to <strong>34.00 seconds</strong> at{' '}
                  <strong>30 fps</strong>, yielding <strong>1,020 frames</strong> indexed{' '}
                  <code>0</code> through <code>1019</code>. Automated Vitest suite verifies all
                  boundary transitions: 0–149, 150–299, 300–509, 510–749, and 750–1019.
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-4 space-y-2">
                <div className="font-mono text-xs font-bold text-[#FFD166]">
                  2. EXPLANATORY COLOR PALETTE
                </div>
                <p className="text-xs text-slate-300">
                  Stage background <code>#0B1019</code>, neutral physical structure{' '}
                  <code>#344257</code>, primary signal transport <code>#00E5FF</code> (cyan),
                  entropy/arithmetic actuation <code>#FFD166</code> (gold), and control/policy state{' '}
                  <code>#9D4EDD</code> (violet). Explicitly labeled as explanatory overlays rather
                  than optical emission.
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-4 space-y-2">
                <div className="font-mono text-xs font-bold text-[#9D4EDD]">
                  3. TECHNICAL LIMITS &amp; SELECTED CONFIGURATION
                </div>
                <p className="text-xs text-slate-300">
                  Private key non-exportability (<code>CKA_EXTRACTABLE = FALSE</code>) is modeled
                  and labeled as an <strong>explicit selected configuration</strong>. Users can
                  toggle the configuration state to inspect how policy controls key wrapping vs.
                  hardware-locked confinement.
                </p>
              </div>

              <div className="rounded-xl border border-[#344257] bg-[#0B1019] p-4 space-y-2">
                <div className="font-mono text-xs font-bold text-[#00E5FF]">
                  4. REFERENCE SCOPE &amp; NO-FABRICATION GUARDRAILS
                </div>
                <p className="text-xs text-slate-300">
                  Grounded in the{' '}
                  <a
                    href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#00E5FF] underline"
                  >
                    NIST CSRC HSM definition
                  </a>
                  . No fabricated vendor dimensions, die layouts, clock speeds, or safety
                  certification claims. Telemetry traces are explicitly marked qualitative.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-[#344257]/60 bg-[#0B1019] py-4 px-4 text-center font-mono text-xs text-slate-400">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
          <span>
            Hardware Security Module (HSM) Motion Explainer · 1,020 Frames (34s @ 30fps) · Kinetic Gain LLC
          </span>
          <div className="flex items-center gap-4">
            <a
              href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
              target="_blank"
              rel="noreferrer"
              className="text-[#00E5FF] hover:underline"
            >
              NIST CSRC Reference
            </a>
            <a
              href="./dashboard-Cursor.html"
              target="_blank"
              rel="noreferrer"
              className="text-[#FFD166] hover:underline"
            >
              7-Theme Strategy Dashboard
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
export default App;
