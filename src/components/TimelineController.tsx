import React from 'react';
import {
  HSM_ACTS,
  MAX_FRAME_INDEX,
  FPS,
  type FrameComputedState,
} from '../data/hsmTimelineData';
import { emitCanonicalEvent } from '../utils/telemetry';
import {
  Play,
  Pause,
  RotateCcw,
  StepBack,
  StepForward,
  FastForward,
  Rewind,
  Compass,
  Info,
} from 'lucide-react';

interface TimelineControllerProps {
  state: FrameComputedState;
  isPlaying: boolean;
  playbackRate: number;
  onTogglePlay: () => void;
  onSeekFrame: (frame: number) => void;
  onChangeSpeed: (rate: number) => void;
}

export const TimelineController: React.FC<TimelineControllerProps> = ({
  state,
  isPlaying,
  playbackRate,
  onTogglePlay,
  onSeekFrame,
  onChangeSpeed,
}) => {
  const { frame, act } = state;

  return (
    <div className="rounded-xl border border-[#344257] bg-[#111927] p-4 shadow-xl">
      {/* 5 Act Segmented Timeline Bar */}
      <div className="mb-3 grid grid-cols-1 sm:grid-cols-5 gap-2">
        {HSM_ACTS.map((item) => {
          const isActive = item.id === act.id;
          const isCompleted = frame > item.endFrame;
          const fillPercent = isActive
            ? Math.round(
                ((frame - item.startFrame) /
                  (item.endFrame - item.startFrame)) *
                  100
              )
            : isCompleted
              ? 100
              : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSeekFrame(item.startFrame);
                emitCanonicalEvent('content_engagement_click', {
                  content_type: 'act_jump',
                  cta_target: item.slug,
                  frame_index: item.startFrame,
                  act_slug: item.slug,
                });
              }}
              className={`group relative overflow-hidden rounded-lg border p-2.5 text-left transition-all cursor-pointer ${
                isActive
                  ? 'border-[#00E5FF] bg-[#162235] shadow-[0_0_16px_rgba(0,229,255,0.14)]'
                  : 'border-[#344257] bg-[#0B1019]/80 hover:border-[#4A5D7A]'
              }`}
            >
              {/* Bottom progress bar inside button */}
              <div
                className="
                  absolute bottom-0 left-0 h-1 bg-[#00E5FF] transition-all duration-75
                "
                style={{ width: `${fillPercent}%` }}
              />
              <div className="flex items-center justify-between text-[10px] font-mono-tech text-[#94A3B8]">
                <span className={isActive ? 'text-[#00E5FF] font-bold' : ''}>
                  FRAMES {item.startFrame}–{item.endFrame}
                </span>
                <span>
                  {item.startSec}s–{item.endSec}s
                </span>
              </div>
              <div className="mt-1 text-xs font-semibold text-[#F1F5F9] group-hover:text-[#00E5FF] transition-colors truncate">
                {item.shortLabel}
              </div>
            </button>
          );
        })}
      </div>

      {/* Precision Frame Scrubber (0 to 1,019) */}
      <div className="my-3 flex items-center gap-3">
        <span className="text-xs font-mono-tech text-[#00E5FF] w-16 text-right">
          F:{String(frame).padStart(4, '0')}
        </span>
        <input
          type="range"
          min={0}
          max={MAX_FRAME_INDEX}
          step={1}
          value={frame}
          aria-label="Frame Scrubber (0 to 1019)"
          onChange={(e) => onSeekFrame(Number(e.target.value))}
          className="frame-scrubber w-full"
        />
        <span className="text-xs font-mono-tech text-[#94A3B8] w-20">
          {(frame / FPS).toFixed(2)}s / 34.00s
        </span>
      </div>

      {/* Transport Deck & Camera Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#344257]/70">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 rounded-lg bg-[#00E5FF] hover:bg-[#33ECFF] text-[#0B1019] font-semibold px-4 py-2 text-xs font-mono-tech transition-all cursor-pointer shadow-md"
          >
            {isPlaying ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                PAUSE [SPACE]
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                PLAY 30 FPS
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSeekFrame(0)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#344257] bg-[#0B1019] hover:border-[#00E5FF] px-2.5 py-2 text-xs font-mono-tech text-[#CBD5E1] transition-colors cursor-pointer"
            title="Reset to Frame 0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            F:0000
          </button>

          <div className="flex items-center rounded-lg border border-[#344257] bg-[#0B1019] p-0.5">
            <button
              type="button"
              onClick={() => onSeekFrame(Math.max(0, frame - 30))}
              className="px-2 py-1.5 text-xs font-mono-tech text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
              title="Back 1 second (-30 frames)"
            >
              <Rewind className="h-3.5 w-3.5 inline" /> -30f
            </button>
            <button
              type="button"
              onClick={() => onSeekFrame(Math.max(0, frame - 1))}
              className="px-2 py-1.5 text-xs font-mono-tech text-[#CBD5E1] hover:text-[#00E5FF] border-x border-[#344257]/60 cursor-pointer"
              title="Step Back 1 Frame"
            >
              <StepBack className="h-3.5 w-3.5 inline" /> -1f
            </button>
            <button
              type="button"
              onClick={() => onSeekFrame(Math.min(MAX_FRAME_INDEX, frame + 1))}
              className="px-2 py-1.5 text-xs font-mono-tech text-[#CBD5E1] hover:text-[#00E5FF] border-r border-[#344257]/60 cursor-pointer"
              title="Step Forward 1 Frame"
            >
              +1f <StepForward className="h-3.5 w-3.5 inline" />
            </button>
            <button
              type="button"
              onClick={() => onSeekFrame(Math.min(MAX_FRAME_INDEX, frame + 30))}
              className="px-2 py-1.5 text-xs font-mono-tech text-[#94A3B8] hover:text-[#00E5FF] cursor-pointer"
              title="Forward 1 second (+30 frames)"
            >
              +30f <FastForward className="h-3.5 w-3.5 inline" />
            </button>
          </div>

          {/* Speed Selector */}
          <div className="flex items-center rounded-lg border border-[#344257] bg-[#0B1019] p-0.5 text-xs font-mono-tech">
            {[0.5, 1, 2].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onChangeSpeed(rate)}
                className={`rounded px-2 py-1 transition-colors cursor-pointer ${
                  playbackRate === rate
                    ? 'bg-[#344257] text-[#00E5FF] font-bold'
                    : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>

        {/* Camera & Active Act Summary Readout */}
        <div className="flex items-center gap-2 text-xs font-mono-tech text-[#94A3B8]">
          <Compass className="h-4 w-4 text-[#FFD166]" />
          <span>CAMERA:</span>
          <span className="text-[#E2E8F0]">
            {act.cameraPreset.perspectiveLabel}
          </span>
        </div>
      </div>

      {/* Current Act Narrative & Limit Disclosure Box */}
      <div className="mt-3 grid grid-cols-1 lg:grid-cols-12 gap-3 rounded-lg border border-[#344257]/80 bg-[#0B1019] p-3.5">
        <div className="lg:col-span-8">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#00E5FF]/15 px-2 py-0.5 text-[11px] font-mono-tech font-bold text-[#00E5FF] border border-[#00E5FF]/30">
              {act.title}
            </span>
            <span className="text-xs font-mono-tech text-[#94A3B8]">
              Frames {act.startFrame}–{act.endFrame} ({act.startSec}–{act.endSec}s)
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[#E2E8F0] leading-relaxed">
            {act.mechanismSummary}
          </p>
        </div>

        <div className="lg:col-span-4 rounded border border-[#9D4EDD]/40 bg-[#151125] p-2.5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-[11px] font-mono-tech font-bold text-[#C084FC]">
            <Info className="h-3.5 w-3.5" />
            TECHNICAL LIMIT & SCOPE NOTE
          </div>
          <p className="mt-1 text-xs text-[#CBD5E1] leading-snug">
            {act.limitDisclosure}
          </p>
        </div>
      </div>
    </div>
  );
};
