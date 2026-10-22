import React from 'react';
import { computeFrameState, FrameState, PHASES, TOTAL_FRAMES } from '../model/hsmTimeline';

interface QualitativeTelemetryPanelProps {
  state: FrameState;
}

export const QualitativeTelemetryPanel: React.FC<QualitativeTelemetryPanelProps> = ({ state }) => {
  // Pre-compute deterministic curves across 68 sample points (every 15 frames)
  const samples = React.useMemo(() => {
    const pts: {
      f: number;
      x: number;
      power: number;
      entropy: number;
      signal: number;
      thermal: number;
    }[] = [];
    for (let f = 0; f < TOTAL_FRAMES; f += 15) {
      const s = computeFrameState(f);
      pts.push({
        f,
        x: (f / (TOTAL_FRAMES - 1)) * 560 + 20,
        power: 110 - s.qualitativePowerLoad * 85,
        entropy: 110 - s.qualitativeEntropyRate * 85,
        signal: 110 - s.qualitativeBusSignal * 85,
        thermal: 110 - s.qualitativeThermalLoss * 85,
      });
    }
    return pts;
  }, []);

  const toPath = (key: 'power' | 'entropy' | 'signal' | 'thermal') =>
    samples.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p[key].toFixed(1)}`).join(' ');

  const playheadX = (state.frame / (TOTAL_FRAMES - 1)) * 560 + 20;

  return (
    <div className="rounded-xl border border-[#344257]/80 bg-[#0F1724] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-100">
            Qualitative Mechanism Profiles (Normalized Conceptual Traces)
          </h3>
          <p className="text-xs text-slate-400 font-mono">
            QUALITATIVE ILLUSTRATION ONLY — No vendor clock rates, wattages, or certified benchmarks claimed
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 text-[#FFD166]">
            <span className="h-2 w-2 rounded-full bg-[#FFD166]" />
            Actuation/Power Envelope
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#00E5FF]">
            <span className="h-2 w-2 rounded-full bg-[#00E5FF]" />
            Boundary Signal I/O
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#9D4EDD]">
            <span className="h-2 w-2 rounded-full bg-[#9D4EDD]" />
            Entropy/Control Activity
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 600 135"
        className="w-full h-36 rounded-lg bg-[#0B1019] border border-[#344257]/50"
        role="img"
        aria-label="Qualitative normalized traces across 1,020 frames"
      >
        {/* Phase background bands */}
        {PHASES.map((p, idx) => {
          const x1 = (p.startFrame / (TOTAL_FRAMES - 1)) * 560 + 20;
          const x2 = (p.endFrame / (TOTAL_FRAMES - 1)) * 560 + 20;
          const isCurrent = state.phase.id === p.id;
          return (
            <g key={p.id}>
              <rect
                x={x1}
                y="14"
                width={Math.max(2, x2 - x1)}
                height="98"
                fill={isCurrent ? '#344257' : idx % 2 === 0 ? '#111826' : '#0B1019'}
                fillOpacity={isCurrent ? 0.32 : 0.45}
              />
              <text
                x={x1 + 4}
                y="24"
                fontFamily="JetBrains Mono, monospace"
                fontSize="7.5"
                fill={isCurrent ? '#00E5FF' : '#64748B'}
              >
                P{p.index} ({p.startFrame}–{p.endFrame})
              </text>
            </g>
          );
        })}

        {/* Qualitative Y-axis baseline */}
        <line x1="20" y1="112" x2="580" y2="112" stroke="#344257" strokeWidth="1" />
        <line x1="20" y1="25" x2="580" y2="25" stroke="#344257" strokeWidth="0.5" strokeDasharray="3 3" />
        <text x="22" y="108" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#64748B">
          LOW (STANDBY)
        </text>
        <text x="22" y="34" fontFamily="JetBrains Mono, monospace" fontSize="7" fill="#64748B">
          HIGH (PEAK ACTUATION)
        </text>

        {/* Curves */}
        <path d={toPath('power')} fill="none" stroke="#FFD166" strokeWidth="2" />
        <path d={toPath('signal')} fill="none" stroke="#00E5FF" strokeWidth="1.8" />
        <path d={toPath('entropy')} fill="none" stroke="#9D4EDD" strokeWidth="1.6" strokeDasharray="4 2" />

        {/* Playhead */}
        <line
          x1={playheadX}
          y1="12"
          x2={playheadX}
          y2="116"
          stroke="#E2E8F0"
          strokeWidth="1.5"
        />
        <circle cx={playheadX} cy={110 - state.qualitativePowerLoad * 85} r="3.5" fill="#FFD166" />
        <circle cx={playheadX} cy={110 - state.qualitativeBusSignal * 85} r="3.5" fill="#00E5FF" />
        <circle cx={playheadX} cy={110 - state.qualitativeEntropyRate * 85} r="3.5" fill="#9D4EDD" />

        <text x="20" y="128" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#94A3B8">
          Frame {state.frame} ({state.timeSec.toFixed(1)}s) · Relative Energy/Charge Balance: Standby + Burst Arithmetic = Signal Output + Thermal Dissipation (ΔQ)
        </text>
      </svg>
    </div>
  );
};
