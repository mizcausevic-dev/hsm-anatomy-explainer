import { useState, useEffect, useRef, useCallback } from 'react';
import {
  computeFrameState,
  FPS,
  MAX_FRAME_INDEX,
  HSM_ACTS,
} from './data/hsmTimelineData';
import { HsmAnatomyStage } from './components/HsmAnatomyStage';
import { TimelineController } from './components/TimelineController';
import { MediumArticleSection } from './components/MediumArticleSection';
import {
  emitCanonicalEvent,
  subscribeTelemetry,
  type TelemetryEventRecord,
} from './utils/telemetry';
import {
  Shield,
  Terminal,
  ExternalLink,
  BookOpen,
  Layers,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export function App() {
  const [frame, setFrame] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [nonExportableConfig, setNonExportableConfig] = useState<boolean>(true);
  const [exportAttemptState, setExportAttemptState] = useState<
    'idle' | 'blocked' | 'wrapped_warning'
  >('idle');
  const [telemetryEvents, setTelemetryEvents] = useState<
    TelemetryEventRecord[]
  >([]);

  const lastTickRef = useRef<number | null>(null);
  const accumulatorRef = useRef<number>(0);
  const completedLoggedRef = useRef<boolean>(false);

  useEffect(() => {
    return subscribeTelemetry(setTelemetryEvents);
  }, []);

  // Deterministic 30 fps animation loop across 1,020 frames (0..1019)
  useEffect(() => {
    if (!isPlaying) {
      lastTickRef.current = null;
      return;
    }

    let rafId: number;
    const frameIntervalMs = 1000 / (FPS * playbackRate);

    const step = (timestamp: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = timestamp;
      }
      const delta = timestamp - lastTickRef.current;
      lastTickRef.current = timestamp;
      accumulatorRef.current += delta;

      if (accumulatorRef.current >= frameIntervalMs) {
        const framesToAdvance = Math.floor(
          accumulatorRef.current / frameIntervalMs
        );
        accumulatorRef.current %= frameIntervalMs;

        setFrame((prev) => {
          const next = prev + framesToAdvance;
          if (next >= MAX_FRAME_INDEX) {
            if (!completedLoggedRef.current) {
              completedLoggedRef.current = true;
              emitCanonicalEvent('tool_complete', {
                content_type: 'hsm_1020_frame_explainer',
                frame_index: MAX_FRAME_INDEX,
                act_slug: 'verify-and-audit',
              });
            }
            return 0; // Seamless loop after frame 1019
          }
          return next;
        });
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackRate]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      emitCanonicalEvent('content_engagement_click', {
        content_type: 'transport_control',
        cta_target: next ? 'play' : 'pause',
        frame_index: frame,
      });
      return next;
    });
  }, [frame]);

  const handleSeekFrame = useCallback((targetFrame: number) => {
    const clamped = Math.max(
      0,
      Math.min(MAX_FRAME_INDEX, Math.round(targetFrame))
    );
    setFrame(clamped);
  }, []);

  const handleTriggerExportTest = useCallback(() => {
    setExportAttemptState(nonExportableConfig ? 'blocked' : 'wrapped_warning');
    setTimeout(() => {
      setExportAttemptState('idle');
    }, 4200);
  }, [nonExportableConfig]);

  // Keyboard shortcuts for frame-accurate inspection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setFrame((prev) => Math.min(MAX_FRAME_INDEX, prev + 1));
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setFrame((prev) => Math.max(0, prev - 1));
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
        const idx = Number(e.code.replace('Digit', '')) - 1;
        if (HSM_ACTS[idx]) {
          setFrame(HSM_ACTS[idx].startFrame);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay]);

  const computedState = computeFrameState(frame);

  const tickerItems = [
    'DURATION: 34.00s @ 30 FPS (1,020 FRAMES INDEXED 0–1019)',
    'STAGE: #0B1019 DARK TECHNICAL PLANE',
    'NEUTRAL STRUCTURE: #344257',
    'PRIMARY SIGNAL / TRANSPORT: #00E5FF',
    'ENERGY / ACTUATION: #FFD166',
    'CONTROL / STATE OVERLAY: #9D4EDD',
    'TECHNICAL LIMIT: NON-EXPORTABILITY IS AN EXPLICIT SELECTED CONFIGURATION (CKA_EXTRACTABLE=FALSE)',
    'BASIS: NIST CSRC HARDWARE SECURITY MODULE (HSM) DEFINITION',
  ];

  return (
    <div className="min-h-screen bg-[#0B1019] text-[#F1F5F9] flex flex-col">
      {/* Pattern A: Infinite Marquee Telemetry Ticker */}
      <div className="border-b border-[#344257] bg-[#070B12] py-1.5 overflow-hidden">
        <div className="marquee-track flex items-center gap-8 text-[11px] font-mono-tech text-[#94A3B8]">
          {[...tickerItems, ...tickerItems].map((item, i) => (
            <span key={i} className="inline-flex items-center gap-2 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-[#00E5FF]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-[#344257]/80 bg-[#0B1019]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#162235] border border-[#00E5FF]/40 text-[#00E5FF]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-white text-base">
                  HSM Cryptographic Boundary Anatomy
                </span>
                <span className="hidden sm:inline-block rounded bg-[#344257]/60 px-2 py-0.5 text-[10px] font-mono-tech text-[#00E5FF]">
                  1,020 FRAMES · 30 FPS
                </span>
              </div>
              <p className="text-xs text-[#94A3B8]">
                Code-Driven Motion Explainer · Grounded in{' '}
                <a
                  href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#00E5FF] hover:underline"
                >
                  NIST CSRC Definition
                </a>
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tech">
            <a
              href="#explainer-stage"
              className="rounded-lg border border-[#344257] bg-[#111927] hover:border-[#00E5FF] px-3 py-1.5 text-[#E2E8F0] transition-colors"
            >
              Interactive Stage
            </a>
            <a
              href="#medium-article"
              onClick={() =>
                emitCanonicalEvent('content_engagement_click', {
                  content_type: 'nav_jump',
                  cta_target: 'medium_article_section',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#00E5FF]/50 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 px-3 py-1.5 text-[#00E5FF] transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Full Medium Article + Hero
            </a>
            <a
              href="./dashboard-Cursor.html"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                emitCanonicalEvent('self_serve_cta_click', {
                  content_type: 'architecture_dashboard',
                  cta_target: 'open_7_theme_dashboard',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#9D4EDD]/50 bg-[#9D4EDD]/15 hover:bg-[#9D4EDD]/25 px-3 py-1.5 text-[#E9D5FF] transition-colors"
            >
              <Layers className="h-3.5 w-3.5 text-[#C084FC]" />
              7-Theme System Dashboard
              <ExternalLink className="h-3 w-3" />
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6 space-y-6">
        {/* Stage Section */}
        <section id="explainer-stage" className="space-y-4">
          <HsmAnatomyStage
            state={computedState}
            nonExportableConfig={nonExportableConfig}
            onToggleNonExportable={setNonExportableConfig}
            exportAttemptState={exportAttemptState}
            onTriggerExportTest={handleTriggerExportTest}
          />

          <TimelineController
            state={computedState}
            isPlaying={isPlaying}
            playbackRate={playbackRate}
            onTogglePlay={handleTogglePlay}
            onSeekFrame={handleSeekFrame}
            onChangeSpeed={setPlaybackRate}
          />
        </section>

        {/* Five-Act Specification Matrix & Telemetry Inspector */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          {/* 5-Act Camera & Timing Breakdown Table */}
          <div className="lg:col-span-8 rounded-xl border border-[#344257] bg-[#111927] p-5">
            <div className="flex items-center justify-between border-b border-[#344257] pb-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#00E5FF]" />
                  Deterministic Camera &amp; Mechanism Schedule (34s · 30 fps · Frames 0–1019)
                </h2>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Click any row to scrub the camera rig directly to that act’s starting frame.
                </p>
              </div>
              <span className="text-xs font-mono-tech text-[#FFD166]">
                Keys [1–5] / [Space] / [←/→]
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#344257] font-mono-tech text-[#94A3B8]">
                  <tr>
                    <th className="py-2 pr-3">Frames</th>
                    <th className="py-2 px-3">Time</th>
                    <th className="py-2 px-3">Act &amp; Mechanism</th>
                    <th className="py-2 pl-3">Camera &amp; Overlay Focus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#344257]/50">
                  {HSM_ACTS.map((item) => {
                    const active = item.id === computedState.act.id;
                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleSeekFrame(item.startFrame)}
                        className={`cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#162235] text-white'
                            : 'hover:bg-[#0B1019]/60 text-[#CBD5E1]'
                        }`}
                      >
                        <td className="py-2.5 pr-3 font-mono-tech text-[#00E5FF] whitespace-nowrap">
                          {item.startFrame}–{item.endFrame}
                        </td>
                        <td className="py-2.5 px-3 font-mono-tech text-[#FFD166] whitespace-nowrap">
                          {item.startSec}–{item.endSec}s
                        </td>
                        <td className="py-2.5 px-3 font-semibold">
                          {item.title}
                        </td>
                        <td className="py-2.5 pl-3 text-[#94A3B8]">
                          {item.cameraPreset.perspectiveLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live Canonical Governance & Telemetry Inspector */}
          <div className="lg:col-span-4 rounded-xl border border-[#344257] bg-[#111927] p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-[#344257] pb-3 mb-3">
                <h2 className="text-sm font-bold text-white flex items-center gap-2 font-mono-tech">
                  <Terminal className="h-4 w-4 text-[#C084FC]" />
                  CANONICAL TELEMETRY LOG
                </h2>
                <span className="rounded bg-[#9D4EDD]/20 px-2 py-0.5 text-[10px] font-mono-tech text-[#E9D5FF]">
                  GA4 CONTRACT
                </span>
              </div>
              <p className="text-xs text-[#94A3B8] mb-3 leading-relaxed">
                Interactions emit strictly typed events from the standing governance dictionary (<code className="text-[#00E5FF]">content_engagement_click</code>, <code className="text-[#00E5FF]">tool_complete</code>, <code className="text-[#00E5FF]">self_serve_cta_click</code>).
              </p>

              <div className="space-y-1.5 max-h-48 overflow-y-auto rounded-lg border border-[#344257] bg-[#0B1019] p-2.5 font-mono-tech text-[11px]">
                {telemetryEvents.length === 0 ? (
                  <div className="text-[#64748B] py-4 text-center">
                    Scrub frames, toggle policy, or copy Medium markdown to inspect live canonical events...
                  </div>
                ) : (
                  telemetryEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="border-b border-[#344257]/40 pb-1 last:border-none"
                    >
                      <div className="flex items-center justify-between text-[#00E5FF]">
                        <span className="font-bold">{ev.event}</span>
                        <span className="text-[10px] text-[#64748B]">
                          {ev.timestamp}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#CBD5E1] truncate">
                        target: {ev.parameters.cta_target || ev.parameters.content_type}{' '}
                        {ev.parameters.frame_index !== undefined
                          ? `| frame: ${ev.parameters.frame_index}`
                          : ''}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-[#344257] bg-[#0B1019] p-3 text-[11px] text-[#94A3B8] flex items-start gap-2">
              <Lock className="h-4 w-4 text-[#9D4EDD] shrink-0 mt-0.5" />
              <div>
                <strong className="text-[#E2E8F0]">Privacy &amp; Consent Posture:</strong> Zero PII collected. All state transitions and frame evaluations run 100% client-side inside browser memory.
              </div>
            </div>
          </div>
        </section>

        {/* Full SEO-Optimized Medium Article + Hero Image */}
        <MediumArticleSection />
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-[#344257] bg-[#070B12] py-8 px-4 sm:px-6 text-xs text-[#94A3B8]">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="font-semibold text-[#E2E8F0]">
              Hardware Security Module (HSM) Code-Driven Anatomy Explainer
            </div>
            <div>
              34 seconds · 30 fps · 1,020 frames (0–1019) · Conceptual Schematic based on{' '}
              <a
                href="https://csrc.nist.gov/glossary/term/hardware_security_module_hsm"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#00E5FF] underline"
              >
                NIST CSRC HSM Glossary
              </a>
              .
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 font-mono-tech">
            <a
              href="./dashboard-Cursor.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#00E5FF] hover:underline"
            >
              Architecture Dashboard (7 Themes)
            </a>
            <a href="#medium-article" className="text-[#FFD166] hover:underline">
              Medium Article &amp; Hero Image
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
