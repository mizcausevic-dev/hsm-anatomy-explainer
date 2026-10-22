import { describe, expect, it } from 'vitest';
import {
  computeFrameState,
  DURATION_SECONDS,
  FPS,
  PHASES,
  TOTAL_FRAMES,
} from './hsmTimeline';

describe('HSM 34-Second (1,020-Frame) Deterministic Timeline', () => {
  it('enforces exact 34s, 30fps, 1,020-frame specification (indexed 0 to 1019)', () => {
    expect(DURATION_SECONDS).toBe(34);
    expect(FPS).toBe(30);
    expect(TOTAL_FRAMES).toBe(1020);
    expect(PHASES).toHaveLength(5);
    expect(PHASES[0].startFrame).toBe(0);
    expect(PHASES[0].endFrame).toBe(149);
    expect(PHASES[1].startFrame).toBe(150);
    expect(PHASES[1].endFrame).toBe(299);
    expect(PHASES[2].startFrame).toBe(300);
    expect(PHASES[2].endFrame).toBe(509);
    expect(PHASES[3].startFrame).toBe(510);
    expect(PHASES[3].endFrame).toBe(749);
    expect(PHASES[4].startFrame).toBe(750);
    expect(PHASES[4].endFrame).toBe(1019);
  });

  it('maps boundary frames accurately to their corresponding phases', () => {
    expect(computeFrameState(0).phase.id).toBe('reveal-boundary');
    expect(computeFrameState(149).phase.id).toBe('reveal-boundary');
    expect(computeFrameState(150).phase.id).toBe('generate-key');
    expect(computeFrameState(299).phase.id).toBe('generate-key');
    expect(computeFrameState(300).phase.id).toBe('authorize-request');
    expect(computeFrameState(509).phase.id).toBe('authorize-request');
    expect(computeFrameState(510).phase.id).toBe('sign-internally');
    expect(computeFrameState(749).phase.id).toBe('sign-internally');
    expect(computeFrameState(750).phase.id).toBe('verify-audit');
    expect(computeFrameState(1019).phase.id).toBe('verify-audit');
  });

  it('produces finite, bounded values across all 1,020 frames and ends in a stable overview', () => {
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const s = computeFrameState(f);
      expect(s.frame).toBe(f);
      expect(s.phaseProgress).toBeGreaterThanOrEqual(0);
      expect(s.phaseProgress).toBeLessThanOrEqual(1);
      expect(s.camera.viewBoxW).toBeGreaterThan(200);
      expect(s.camera.viewBoxW).toBeLessThanOrEqual(1200);
    }

    const finalState = computeFrameState(1019);
    expect(finalState.camera.viewBoxX).toBe(0);
    expect(finalState.camera.viewBoxY).toBe(0);
    expect(finalState.camera.viewBoxW).toBe(1200);
    expect(finalState.camera.viewBoxH).toBe(680);
    expect(finalState.keyLockedState).toBe(1);
    expect(finalState.publicVerifyProgress).toBe(1);
    expect(finalState.auditLogCommitProgress).toBe(1);
  });
});
