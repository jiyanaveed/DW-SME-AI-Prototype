import { useCallback, useEffect, useMemo, useRef } from "react";

export type AgentId = 0 | 1 | 2 | 3 | 4 | 5;

type MotionParams = {
  scanAmp: number;
  scanSpd: number;
  bobAmp: number;
  bobSpd: number;
  tiltAmp: number;
};

const PARAMS: Record<AgentId, MotionParams> = {
  0: { scanAmp: 1.2, scanSpd: 0.2, bobAmp: 0.6, bobSpd: 0.13, tiltAmp: 0.7 },
  1: { scanAmp: 0.7, scanSpd: 0.12, bobAmp: 0.35, bobSpd: 0.09, tiltAmp: 0.4 },
  2: { scanAmp: 2.5, scanSpd: 0.38, bobAmp: 1.4, bobSpd: 0.28, tiltAmp: 1.5 },
  3: { scanAmp: 2.8, scanSpd: 0.42, bobAmp: 1.6, bobSpd: 0.32, tiltAmp: 1.8 },
  4: { scanAmp: 1.4, scanSpd: 0.22, bobAmp: 0.8, bobSpd: 0.17, tiltAmp: 0.9 },
  5: { scanAmp: 1.6, scanSpd: 0.24, bobAmp: 0.85, bobSpd: 0.16, tiltAmp: 1.0 },
};

const BLINK_INTERVALS: Record<AgentId, number> = {
  0: 5.5,
  1: 4.2,
  2: 3.6,
  3: 3.1,
  4: 4.7,
  5: 4.4,
};

const BLINK_CYCLE_SECONDS = 2 / 12;

function clamp(min: number, value: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function useAgentAnimation(agentId: AgentId, isHovered = false) {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);
  const lastTsRef = useRef<number>(0);

  const stateRef = useRef({
    rx: 0,
    ry: 0,
    rz: 0,
    blinkScale: 1,
  });

  const nextBlinkAtRef = useRef(0);
  const blinkStartRef = useRef(-1);

  const applyRef = useCallback((node: HTMLDivElement | null) => {
    nodeRef.current = node;
  }, []);

  useEffect(() => {
    const p = PARAMS[agentId];
    const blinkInterval = BLINK_INTERVALS[agentId];
    let mounted = true;

    const loop = (ts: number) => {
      if (!mounted) return;

      if (lastTsRef.current === 0) {
        lastTsRef.current = ts;
        nextBlinkAtRef.current = ts / 1000 + blinkInterval;
      }

      const dt = (ts - lastTsRef.current) / 1000;
      lastTsRef.current = ts;
      const t = clamp(0, dt * 3.2, 1);
      const time = ts / 1000;

      let targetRx = Math.sin(time * p.bobSpd + agentId * 0.9) * p.bobAmp * 0.7;
      let targetRy = Math.sin(time * p.scanSpd + agentId * 1.4) * p.scanAmp;
      let targetRz = Math.sin(time * p.tiltAmp * 0.11 + agentId * 1.1) * p.tiltAmp * 0.28;

      if (isHovered) {
        targetRx = -3.5 + Math.sin(time * 0.55) * 1.2;
        targetRy = Math.sin(time * 0.42) * 2.5;
        targetRz = Math.sin(time * 0.38) * 1.2;
      }

      stateRef.current.rx = lerp(stateRef.current.rx, targetRx, t);
      stateRef.current.ry = lerp(stateRef.current.ry, targetRy, t);
      stateRef.current.rz = lerp(stateRef.current.rz, targetRz, t);

      const nowSec = time;
      if (blinkStartRef.current < 0 && nowSec >= nextBlinkAtRef.current) {
        blinkStartRef.current = nowSec;
        nextBlinkAtRef.current = nowSec + blinkInterval;
      }

      if (blinkStartRef.current >= 0) {
        const elapsed = nowSec - blinkStartRef.current;
        const cycleProgress = clamp(0, elapsed / BLINK_CYCLE_SECONDS, 1);
        const progress = cycleProgress <= 0.5 ? cycleProgress * 2 : (1 - cycleProgress) * 2;
        stateRef.current.blinkScale = clamp(0.05, 1 - progress * 0.93, 1);
        if (cycleProgress >= 1) {
          stateRef.current.blinkScale = 1;
          blinkStartRef.current = -1;
        }
      } else {
        stateRef.current.blinkScale = 1;
      }

      const node = nodeRef.current;
      if (node) {
        node.style.transform = `rotateX(${stateRef.current.rx.toFixed(3)}deg) rotateY(${stateRef.current.ry.toFixed(3)}deg) rotateZ(${stateRef.current.rz.toFixed(3)}deg)`;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      mounted = false;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      lastTsRef.current = 0;
      blinkStartRef.current = -1;
      nextBlinkAtRef.current = 0;
    };
  }, [agentId, isHovered]);

  return useMemo(
    () => ({
      get rx() {
        return stateRef.current.rx;
      },
      get ry() {
        return stateRef.current.ry;
      },
      get rz() {
        return stateRef.current.rz;
      },
      get blinkScale() {
        return stateRef.current.blinkScale;
      },
      applyRef,
    }),
    [applyRef]
  );
}

