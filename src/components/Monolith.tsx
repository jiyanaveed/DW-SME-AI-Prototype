import { useEffect, useRef } from "react";

type MonolithProps = {
  agentColors: string[];
  agentRowRefs: React.RefObject<HTMLElement | null>[];
  /** Label above the monolith (role hub name). */
  hubLabel?: string;
  /** Orbit nodes / beams (matches visible hub stations, max 6). */
  orbitCount?: number;
};

let colorParserCtx: CanvasRenderingContext2D | null = null;
const colorCache = new Map<string, [number, number, number]>();

function parseHexRgb(value: string): [number, number, number] | null {
  const s = value.replace("#", "").trim();
  if (!(s.length === 3 || s.length === 6)) return null;
  const normalized = s.length === 3 ? s.split("").map((c) => `${c}${c}`).join("") : s;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return [r, g, b];
}

function parseCssRgb(value: string): [number, number, number] | null {
  const match = value.match(/rgba?\(([^)]+)\)/i);
  if (!match) return null;
  const parts = match[1].split(",").map((p) => Number.parseFloat(p.trim()));
  if (parts.length < 3 || parts.slice(0, 3).some(Number.isNaN)) return null;
  return [Math.round(parts[0]), Math.round(parts[1]), Math.round(parts[2])];
}

function getParserCtx(): CanvasRenderingContext2D | null {
  if (colorParserCtx) return colorParserCtx;
  const canvas = document.createElement("canvas");
  colorParserCtx = canvas.getContext("2d");
  return colorParserCtx;
}

function cssColorToRgb(color: string, fallback = "#D4AA5A"): [number, number, number] {
  const key = `${color}|${fallback}`;
  const cached = colorCache.get(key);
  if (cached) return cached;

  const directHex = parseHexRgb(color);
  if (directHex) {
    colorCache.set(key, directHex);
    return directHex;
  }

  const directRgb = parseCssRgb(color);
  if (directRgb) {
    colorCache.set(key, directRgb);
    return directRgb;
  }

  const ctx = getParserCtx();
  if (ctx) {
    const sentinel = "rgb(1, 2, 3)";
    ctx.fillStyle = sentinel;
    ctx.fillStyle = color;
    const normalized = ctx.fillStyle;
    if (normalized !== sentinel) {
      const normalizedHex = parseHexRgb(normalized);
      if (normalizedHex) {
        colorCache.set(key, normalizedHex);
        return normalizedHex;
      }
      const normalizedRgb = parseCssRgb(normalized);
      if (normalizedRgb) {
        colorCache.set(key, normalizedRgb);
        return normalizedRgb;
      }
    }
  }

  const fallbackRgb = parseHexRgb(fallback) ?? [212, 170, 90];
  colorCache.set(key, fallbackRgb);
  return fallbackRgb;
}

function withAlpha(color: string, alpha: number, fallback?: string): string {
  const [r, g, b] = cssColorToRgb(color, fallback);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function Monolith({
  agentColors,
  agentRowRefs,
  hubLabel = "HUB",
  orbitCount: orbitCountProp,
}: MonolithProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const angleRef = useRef<number>(0);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });

  const currentAccent = () =>
    getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#D4AA5A";

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const setup = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctxRef.current = ctx;
      sizeRef.current = { w, h, dpr };
    };

    setup();
    const ro = new ResizeObserver(setup);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const draw = () => {
      const ctx = ctxRef.current;
      const container = containerRef.current;
      if (!ctx || !container) {
        rafRef.current = requestAnimationFrame(draw);
        return;
      }

      angleRef.current += 0.0065;
      const angle = angleRef.current;

      const { w: W, h: H } = sizeRef.current;
      const stripWidth = 180;
      const cx = stripWidth + (W - stripWidth) * 0.58;
      const cy = H * 0.46;
      const mw = 44;
      const mh = 260;
      const mx = cx - mw / 2;
      const my = cy - mh / 2;

      ctx.clearRect(0, 0, W, H);

      const accent = currentAccent();
      const orbitCx = cx;
      const orbitCy = cy + mh * 0.08;
      ctx.save();
      ctx.setLineDash([3, 8]);
      ctx.strokeStyle = withAlpha(accent, 0.07);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(orbitCx, orbitCy, 95, 26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      const crect = container.getBoundingClientRect();
      const orbitN = Math.min(
        Math.max(1, orbitCountProp ?? agentRowRefs.length),
        6
      );
      for (let i = 0; i < orbitN; i += 1) {
        const color = agentColors[i] || "#2DD4BF";
        const nodeAngle = angle + (i / orbitN) * Math.PI * 2;
        const nx = orbitCx + 95 * Math.cos(nodeAngle);
        const ny = orbitCy + 26 * Math.sin(nodeAngle);

        const row = agentRowRefs[i]?.current;
        if (row) {
          const rr = row.getBoundingClientRect();
          const sx = rr.right - crect.left;
          const sy = rr.top + rr.height * 0.5 - crect.top;
          const cpx = (sx + nx) * 0.5 + 18;
          const cpy = (sy + ny) * 0.5;
          const grad = ctx.createLinearGradient(sx, sy, nx, ny);
          grad.addColorStop(0, withAlpha(color, 0.55));
          grad.addColorStop(1, withAlpha(color, 0.15));

          ctx.save();
          ctx.setLineDash([3, 6]);
          ctx.lineWidth = 1;
          ctx.strokeStyle = grad;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(cpx, cpy, nx, ny);
          ctx.stroke();
          ctx.restore();
        }

        const inFront = Math.sin(nodeAngle) >= 0;
        const dotR = inFront ? 4 : 2.5;
        ctx.beginPath();
        ctx.arc(nx, ny, dotR, 0, Math.PI * 2);
        ctx.fillStyle = withAlpha(color, inFront ? 0.88 : 0.25);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, my + mh + 12);
      ctx.scale(1.45, 0.42);
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 42);
      glow.addColorStop(0, withAlpha(accent, 0.2));
      glow.addColorStop(1, withAlpha(accent, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bodyGrad = ctx.createLinearGradient(mx, my, mx, my + mh);
      bodyGrad.addColorStop(0, "rgba(255,255,255,0.05)");
      bodyGrad.addColorStop(0.35, "rgba(255,255,255,0.12)");
      bodyGrad.addColorStop(1, withAlpha(accent, 0.3));
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(mx, my, mw, mh);

      const sheen = (Math.cos(angle * 0.65) + 1) * 0.5;
      ctx.fillStyle = `rgba(255,255,255,${0.08 + sheen * 0.09})`;
      ctx.fillRect(mx + 4, my + 6, 2, mh - 12);

      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx + 1.5, my + 2);
      ctx.lineTo(mx + 1.5, my + mh - 2);
      ctx.stroke();

      ctx.strokeStyle = withAlpha(accent, 0.32);
      ctx.beginPath();
      ctx.moveTo(mx + mw - 1.5, my + 2);
      ctx.lineTo(mx + mw - 1.5, my + mh - 2);
      ctx.stroke();

      const scanProgress = (angle * 0.35) % 1;
      const scanY = my + 8 + scanProgress * (mh - 16);
      ctx.strokeStyle = withAlpha(accent, 0.32);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(mx + 2, scanY);
      ctx.lineTo(mx + mw - 2, scanY);
      ctx.stroke();

      ctx.fillStyle = withAlpha(accent, 0.7);
      ctx.fillRect(mx, my + mh - 5, mw, 5);

      ctx.fillStyle = "rgba(255,255,255,0.25)";
      ctx.fillRect(mx, my, mw, 5);

      ctx.font = "500 9px JetBrains Mono, monospace";
      ctx.fillStyle = withAlpha(accent, 0.4);
      ctx.textAlign = "center";
      ctx.fillText(hubLabel, cx, my - 10);

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [agentColors, agentRowRefs, hubLabel, orbitCountProp]);

  return (
    <div ref={containerRef} style={{ position: "relative", width: "100%", height: "100%" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
    </div>
  );
}

