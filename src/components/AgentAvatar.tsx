import { useEffect, useRef } from "react";

import { useAgentAnimation, type AgentId } from "@/hooks/useAgentAnimation";

type AgentAvatarProps = {
  agentId: AgentId;
  size?: number;
  isHovered?: boolean;
};

const PIP_COLOR: Record<AgentId, string> = {
  0: "#F87171",
  1: "#FBBF24",
  2: "#2DD4BF",
  3: "#2DD4BF",
  4: "#2DD4BF",
  5: "#A78BFA",
};

const MOUTH_PATHS: Record<AgentId, { rest: string; hover: string }> = {
  0: { rest: "M25 49 Q32 48.5 39 49", hover: "M25 49 Q32 51.5 39 49" },
  1: { rest: "M26.5 49 Q32 51.5 37.5 49", hover: "M26.5 49 Q32 53.5 37.5 49" },
  2: { rest: "M23 50.5 Q32 54.5 41 50.5", hover: "M23 50.5 Q32 57 41 50.5" },
  3: { rest: "M24.5 47.5 Q32 52 39.5 47.5", hover: "M24.5 47.5 Q32 55.5 39.5 47.5" },
  4: { rest: "M25 51 Q32 53.5 39 51", hover: "M25 51 Q32 55 39 51" },
  5: { rest: "M25 51 Q32 53.5 39 51", hover: "M25 51 Q32 55 39 51" },
};

function Face0({
  size,
  eyeRef,
  mouthRef,
}: {
  size: number;
  eyeRef: React.RefObject<SVGGElement | null>;
  mouthRef: React.RefObject<SVGPathElement | null>;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="32" cy="72" rx="30" ry="12" fill="#2d3748" />
      <rect x="26" y="56" width="12" height="18" fill="#c4986a" />
      <path d="M24 57 L32 54 L40 57" stroke="rgba(220,230,245,0.4)" strokeWidth="1.2" fill="none" />
      <path d="M16 26 Q15 14 32 13 Q49 14 48 26 L47 40 Q45 53 32 55 Q19 53 17 40 Z" fill="#d4a870" />
      <path d="M16 26 L17 40 Q18 48 22 52" fill="rgba(0,0,0,0.08)" />
      <path d="M48 26 L47 40 Q46 48 42 52" fill="rgba(0,0,0,0.06)" />
      <path d="M16 26 Q14 12 32 10 Q50 12 48 26 Q46 16 32 15 Q18 16 16 26Z" fill="#aaa5b5" />
      <ellipse cx="17" cy="25" rx="5" ry="4" fill="#d4a870" transform="rotate(20,17,25)" />
      <ellipse cx="47" cy="25" rx="5" ry="4" fill="#d4a870" transform="rotate(-20,47,25)" />
      <path d="M22 13 Q32 11 42 13" stroke="#9490a0" strokeWidth="0.8" fill="none" opacity="0.6" />
      <path d="M19 29 L27 27.5" stroke="#3a2a1a" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M37 27.5 L45 29" stroke="#3a2a1a" strokeWidth="2.8" strokeLinecap="round" />
      <g ref={eyeRef} style={{ transformOrigin: "32px 34px" }}>
        <ellipse cx="23" cy="34" rx="4.5" ry="3" fill="rgba(250,248,246,0.96)" />
        <circle cx="23" cy="34" r="2" fill="#3a2510" />
        <circle cx="21.8" cy="32.9" r="0.7" fill="white" opacity="0.85" />
        <ellipse cx="41" cy="34" rx="4.5" ry="3" fill="rgba(250,248,246,0.96)" />
        <circle cx="41" cy="34" r="2" fill="#3a2510" />
        <circle cx="39.8" cy="32.9" r="0.7" fill="white" opacity="0.85" />
        <path d="M18.5 32 Q23 30 27.5 32" stroke="#1a1008" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <path d="M36.5 32 Q41 30 45.5 32" stroke="#1a1008" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
      <rect x="17.5" y="30.5" width="11" height="7" rx="1.2" fill="none" stroke="#706880" strokeWidth="1.1" />
      <rect x="35.5" y="30.5" width="11" height="7" rx="1.2" fill="none" stroke="#706880" strokeWidth="1.1" />
      <line x1="28.5" y1="34" x2="35.5" y2="34" stroke="#706880" strokeWidth="1.1" />
      <line x1="17.5" y1="34" x2="14" y2="33" stroke="#706880" strokeWidth="1" />
      <line x1="46.5" y1="34" x2="50" y2="33" stroke="#706880" strokeWidth="1" />
      <path d="M31 35 Q30 41 28.5 43 Q32 44.5 35.5 43 Q34 41 33 35" fill="rgba(180,110,60,0.2)" />
      <path d="M28 43 Q32 45 36 43" stroke="rgba(150,90,45,0.5)" strokeWidth="1" fill="none" />
      <path
        ref={mouthRef}
        id="m0"
        d="M25 49 Q32 48.5 39 49"
        stroke="rgba(140,88,65,0.8)"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Face1({
  size,
  eyeRef,
  mouthRef,
}: {
  size: number;
  eyeRef: React.RefObject<SVGGElement | null>;
  mouthRef: React.RefObject<SVGPathElement | null>;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="32" cy="72" rx="30" ry="12" fill="#edf2f7" />
      <rect x="27" y="56" width="10" height="18" fill="#e8b878" />
      <path d="M26 57 L32 54 L38 57" stroke="rgba(180,200,225,0.5)" strokeWidth="1.2" fill="none" />
      <ellipse cx="32" cy="34" rx="15" ry="19" fill="#f0c07a" />
      <path d="M17 34 L17 40 Q18 50 23 54" fill="rgba(0,0,0,0.06)" />
      <path d="M47 34 L47 40 Q46 50 41 54" fill="rgba(0,0,0,0.05)" />
      <ellipse cx="20" cy="38" rx="5" ry="3.5" fill="rgba(210,140,90,0.18)" />
      <ellipse cx="44" cy="38" rx="5" ry="3.5" fill="rgba(210,140,90,0.18)" />
      <path d="M17 28 Q15 12 32 10 Q49 12 47 28 Q45 17 32 16 Q19 17 17 28Z" fill="#100c06" />
      <rect x="15" y="26" width="5" height="24" rx="2" fill="#100c06" />
      <rect x="44" y="26" width="5" height="24" rx="2" fill="#100c06" />
      <path d="M24 12 Q32 10 40 12" stroke="rgba(180,140,70,0.25)" strokeWidth="1.8" fill="none" />
      <path d="M19 28 Q24 25.5 28 27" stroke="#0e0a06" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M36 27 Q40 25.5 45 28" stroke="#0e0a06" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <g ref={eyeRef} style={{ transformOrigin: "32px 33px" }}>
        <path d="M18.5 33 Q23 29.5 27.5 33 Q23 36 18.5 33Z" fill="rgba(250,247,244,0.96)" />
        <circle cx="23" cy="33" r="2.1" fill="#100806" />
        <circle cx="22" cy="32" r="0.7" fill="white" opacity="0.85" />
        <path d="M36.5 33 Q41 29.5 45.5 33 Q41 36 36.5 33Z" fill="rgba(250,247,244,0.96)" />
        <circle cx="41" cy="33" r="2.1" fill="#100806" />
        <circle cx="40" cy="32" r="0.7" fill="white" opacity="0.85" />
        <path d="M18.5 33 Q23 29.5 27.5 33" stroke="#080604" strokeWidth="1.2" fill="none" />
        <path d="M36.5 33 Q41 29.5 45.5 33" stroke="#080604" strokeWidth="1.2" fill="none" />
      </g>
      <path d="M32 36 L32 43" stroke="rgba(180,105,45,0.3)" strokeWidth="1" strokeLinecap="round" />
      <path d="M29 43.5 Q30.5 44.5 32 44 Q33.5 44.5 35 43.5" stroke="rgba(165,95,40,0.4)" strokeWidth="0.9" fill="none" />
      <path d="M26.5 49 Q29 47.8 32 48.4 Q35 47.8 37.5 49" stroke="rgba(170,95,68,0.55)" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      <path
        ref={mouthRef}
        d="M26.5 49 Q32 51.5 37.5 49"
        stroke="rgba(160,90,65,0.72)"
        strokeWidth="1.3"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Face2({
  size,
  eyeRef,
  mouthRef,
}: {
  size: number;
  eyeRef: React.RefObject<SVGGElement | null>;
  mouthRef: React.RefObject<SVGPathElement | null>;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="32" cy="72" rx="30" ry="12" fill="#5a96b8" />
      <rect x="26" y="56" width="12" height="18" fill="#7a4520" />
      <path d="M14 28 Q14 14 32 13 Q50 14 50 28 L49 42 Q47 56 32 57 Q17 56 15 42 Z" fill="#8B5020" />
      <path d="M14 28 L15 44 Q17 53 23 56" fill="rgba(0,0,0,0.10)" />
      <path d="M50 28 L49 44 Q47 53 41 56" fill="rgba(0,0,0,0.08)" />
      <ellipse cx="19" cy="40" rx="5.5" ry="3.5" fill="rgba(160,80,30,0.15)" />
      <ellipse cx="45" cy="40" rx="5.5" ry="3.5" fill="rgba(160,80,30,0.15)" />
      <path d="M14 28 Q13 12 32 10 Q51 12 50 28 Q48 16 32 15 Q16 16 14 28Z" fill="#0d0907" />
      <path d="M20 15 Q32 13 44 15" stroke="#060402" strokeWidth="2.5" fill="none" opacity="0.6" />
      <path d="M18 18 Q32 16 46 18" stroke="#060402" strokeWidth="1.5" fill="none" opacity="0.4" />
      <path d="M17 30 Q23 27 28 28.5" stroke="#0a0805" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      <path d="M36 28.5 Q41 27 47 30" stroke="#0a0805" strokeWidth="2.3" fill="none" strokeLinecap="round" />
      <g ref={eyeRef} style={{ transformOrigin: "32px 35px" }}>
        <ellipse cx="22.5" cy="35.5" rx="5" ry="4.2" fill="rgba(250,247,244,0.93)" />
        <circle cx="22.5" cy="35.5" r="2.4" fill="#3a1e08" />
        <circle cx="21.2" cy="34.2" r="0.8" fill="white" opacity="0.85" />
        <ellipse cx="41.5" cy="35.5" rx="5" ry="4.2" fill="rgba(250,247,244,0.93)" />
        <circle cx="41.5" cy="35.5" r="2.4" fill="#3a1e08" />
        <circle cx="40.2" cy="34.2" r="0.8" fill="white" opacity="0.85" />
        <path d="M17.5 33 Q22.5 30 27.5 33" stroke="#080504" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M36.5 33 Q41.5 30 46.5 33" stroke="#080504" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      </g>
      <path d="M30 37 L29 43 Q29 45 32 46 Q35 45 35 43 L34 37" fill="rgba(100,50,15,0.22)" />
      <path d="M27 45.5 Q32 47.5 37 45.5" stroke="rgba(100,50,15,0.55)" strokeWidth="1.2" fill="none" />
      <path d="M23 50.5 Q27.5 49 32 49.5 Q36.5 49 41 50.5" stroke="rgba(110,55,20,0.45)" strokeWidth="0.9" fill="none" />
      <path
        ref={mouthRef}
        d="M23 50.5 Q32 54.5 41 50.5"
        stroke="rgba(100,50,18,0.70)"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Face3({
  size,
  eyeRef,
  mouthRef,
}: {
  size: number;
  eyeRef: React.RefObject<SVGGElement | null>;
  mouthRef: React.RefObject<SVGPathElement | null>;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="32" cy="72" rx="30" ry="12" fill="#edf2f7" />
      <rect x="27" y="56" width="10" height="18" fill="#dba878" />
      <path d="M28 57 L32 55 L36 57" stroke="rgba(180,200,225,0.5)" strokeWidth="1.2" fill="none" />
      <path d="M16 25 Q17 13 32 12 Q47 13 48 25 Q50 35 46 46 Q40 57 32 58 Q24 57 18 46 Q14 35 16 25Z" fill="#f0b080" />
      <path d="M16 25 L17 38 Q18 48 22 54" fill="rgba(0,0,0,0.07)" />
      <path d="M48 25 L47 38 Q46 48 42 54" fill="rgba(0,0,0,0.055)" />
      <ellipse cx="19" cy="37" rx="5.5" ry="3.5" fill="rgba(220,120,90,0.22)" />
      <ellipse cx="45" cy="37" rx="5.5" ry="3.5" fill="rgba(220,120,90,0.22)" />
      <circle cx="22" cy="36" r="0.9" fill="rgba(155,85,40,0.32)" />
      <circle cx="25" cy="34.5" r="0.65" fill="rgba(155,85,40,0.28)" />
      <circle cx="39" cy="34.5" r="0.65" fill="rgba(155,85,40,0.28)" />
      <circle cx="42" cy="36" r="0.9" fill="rgba(155,85,40,0.32)" />
      <circle cx="32" cy="35" r="0.6" fill="rgba(155,85,40,0.22)" />
      <path d="M16 25 Q14 11 32 9 Q50 11 48 25 Q46 14 32 14 Q18 14 16 25Z" fill="#882a12" />
      <path d="M14 26 Q10 33 11 43 Q12 50 15 54" stroke="#7a2510" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M50 26 Q54 33 53 43 Q52 50 49 54" stroke="#7a2510" strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M22 11 Q32 9 42 11" stroke="rgba(210,140,80,0.3)" strokeWidth="1.8" fill="none" />
      <path d="M19 26 Q24 23.5 28 25" stroke="#5a2a10" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M36 25 Q40 23.5 45 26" stroke="#5a2a10" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <g ref={eyeRef} style={{ transformOrigin: "32px 31px" }}>
        <ellipse cx="23.5" cy="31.5" rx="5" ry="5" fill="rgba(250,248,246,0.96)" />
        <circle cx="23.5" cy="31.5" r="2.8" fill="#4a82b8" />
        <circle cx="23.5" cy="31.5" r="1.4" fill="#1a2a3a" />
        <circle cx="22.2" cy="30.2" r="0.9" fill="white" opacity="0.9" />
        <ellipse cx="40.5" cy="31.5" rx="5" ry="5" fill="rgba(250,248,246,0.96)" />
        <circle cx="40.5" cy="31.5" r="2.8" fill="#4a82b8" />
        <circle cx="40.5" cy="31.5" r="1.4" fill="#1a2a3a" />
        <circle cx="39.2" cy="30.2" r="0.9" fill="white" opacity="0.9" />
        <path d="M18.5 29 Q23.5 26.5 28.5 29" stroke="#3a1a08" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path d="M35.5 29 Q40.5 26.5 45.5 29" stroke="#3a1a08" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </g>
      <path d="M31.5 34 Q30.5 38 30 40 Q32 41 34 40 Q33.5 38 32.5 34" fill="rgba(180,100,55,0.15)" />
      <path d="M29.5 40 Q32 41.5 34.5 40" stroke="rgba(165,90,48,0.38)" strokeWidth="0.9" fill="none" />
      <path d="M24.5 47.5 Q28 46.5 32 47 Q36 46.5 39.5 47.5" stroke="rgba(165,82,52,0.5)" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      <path
        ref={mouthRef}
        d="M24.5 47.5 Q32 52 39.5 47.5"
        stroke="rgba(160,78,50,0.72)"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Face4({
  size,
  eyeRef,
  mouthRef,
}: {
  size: number;
  eyeRef: React.RefObject<SVGGElement | null>;
  mouthRef: React.RefObject<SVGPathElement | null>;
}) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
      <ellipse cx="32" cy="72" rx="30" ry="12" fill="#1a2744" />
      <rect x="26" y="56" width="12" height="18" fill="#b07840" />
      <path d="M24 57 L32 54 L40 57" stroke="rgba(200,215,235,0.5)" strokeWidth="1.2" fill="none" />
      <path d="M16 27 Q16 13 32 12 Q48 13 48 27 L48 41 Q46 55 32 57 Q18 55 16 41 Z" fill="#c07838" />
      <path d="M16 27 L16 42 Q17 51 22 55" fill="rgba(0,0,0,0.09)" />
      <path d="M48 27 L48 42 Q47 51 42 55" fill="rgba(0,0,0,0.07)" />
      <ellipse cx="20" cy="39" rx="5" ry="3.5" fill="rgba(185,105,50,0.18)" />
      <ellipse cx="44" cy="39" rx="5" ry="3.5" fill="rgba(185,105,50,0.18)" />
      <ellipse cx="32" cy="49" rx="12" ry="7" fill="rgba(25,12,4,0.12)" />
      <path d="M16 27 Q14 11 32 10 Q50 11 48 27 Q46 15 32 14 Q18 15 16 27Z" fill="#180e06" />
      <path d="M16 26 Q15 20 17 16" stroke="rgba(185,175,195,0.6)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M48 26 Q49 20 47 16" stroke="rgba(185,175,195,0.6)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <path d="M23 13 Q27 12 31 13" stroke="rgba(50,28,8,0.4)" strokeWidth="1" fill="none" />
      <path d="M18 30 Q24 27.5 28 28.5" stroke="#120c04" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M36 28.5 Q40 27.5 46 30" stroke="#120c04" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g ref={eyeRef} style={{ transformOrigin: "32px 35px" }}>
        <ellipse cx="23" cy="35" rx="5" ry="3.8" fill="rgba(250,247,244,0.90)" />
        <circle cx="23" cy="35" r="2.2" fill="#1e0e06" />
        <circle cx="21.8" cy="33.8" r="0.75" fill="white" opacity="0.82" />
        <ellipse cx="41" cy="35" rx="5" ry="3.8" fill="rgba(250,247,244,0.90)" />
        <circle cx="41" cy="35" r="2.2" fill="#1e0e06" />
        <circle cx="39.8" cy="33.8" r="0.75" fill="white" opacity="0.82" />
        <ellipse cx="23" cy="33.5" rx="5" ry="2" fill="rgba(90,45,12,0.14)" />
        <ellipse cx="41" cy="33.5" rx="5" ry="2" fill="rgba(90,45,12,0.14)" />
        <path d="M18 33 Q23 30.5 28 33" stroke="#0e0804" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <path d="M36 33 Q41 30.5 46 33" stroke="#0e0804" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </g>
      <path d="M31 37 L30 42 Q29.5 45 29 46 Q32 47.5 35 46 Q34.5 45 34 42 L33 37" fill="rgba(140,75,22,0.2)" />
      <path d="M28 46 Q32 48 36 46" stroke="rgba(130,68,20,0.52)" strokeWidth="1.1" fill="none" />
      <path d="M25 51 Q28.5 50 32 50.5 Q35.5 50 39 51" stroke="rgba(148,78,38,0.52)" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      <path
        ref={mouthRef}
        d="M25 51 Q32 53.5 39 51"
        stroke="rgba(142,72,35,0.70)"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function AgentAvatar({ agentId, size = 48, isHovered = false }: AgentAvatarProps) {
  const { applyRef, blinkScale } = useAgentAnimation(agentId, isHovered);

  const eyeRef0 = useRef<SVGGElement>(null);
  const eyeRef1 = useRef<SVGGElement>(null);
  const eyeRef2 = useRef<SVGGElement>(null);
  const eyeRef3 = useRef<SVGGElement>(null);
  const eyeRef4 = useRef<SVGGElement>(null);
  const eyeRef5 = useRef<SVGGElement>(null);
  const eyeRefs = [eyeRef0, eyeRef1, eyeRef2, eyeRef3, eyeRef4, eyeRef5] as const;

  const mouthRef0 = useRef<SVGPathElement>(null);
  const mouthRef1 = useRef<SVGPathElement>(null);
  const mouthRef2 = useRef<SVGPathElement>(null);
  const mouthRef3 = useRef<SVGPathElement>(null);
  const mouthRef4 = useRef<SVGPathElement>(null);
  const mouthRef5 = useRef<SVGPathElement>(null);
  const mouthRefs = [mouthRef0, mouthRef1, mouthRef2, mouthRef3, mouthRef4, mouthRef5] as const;

  useEffect(() => {
    const mouth = mouthRefs[agentId].current;
    if (!mouth) return;
    mouth.setAttribute("d", isHovered ? MOUTH_PATHS[agentId].hover : MOUTH_PATHS[agentId].rest);
  }, [agentId, isHovered]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const eyeGroupElement = eyeRefs[agentId].current;
      if (eyeGroupElement) {
        eyeGroupElement.style.transform = `scaleY(${blinkScale.toFixed(3)})`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [agentId, blinkScale]);

  return (
    <div
      id={`fw${agentId}`}
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        position: "relative",
        perspective: "320px",
        perspectiveOrigin: "center center",
      }}
    >
      <div
        ref={applyRef}
        style={{
          width: "100%",
          height: "100%",
          transformStyle: "preserve-3d",
          willChange: "transform",
        }}
      >
        {agentId === 0 ? <Face0 size={size} eyeRef={eyeRefs[0]} mouthRef={mouthRefs[0]} /> : null}
        {agentId === 1 ? <Face1 size={size} eyeRef={eyeRefs[1]} mouthRef={mouthRefs[1]} /> : null}
        {agentId === 2 ? <Face2 size={size} eyeRef={eyeRefs[2]} mouthRef={mouthRefs[2]} /> : null}
        {agentId === 3 ? <Face3 size={size} eyeRef={eyeRefs[3]} mouthRef={mouthRefs[3]} /> : null}
        {agentId === 4 ? <Face4 size={size} eyeRef={eyeRefs[4]} mouthRef={mouthRefs[4]} /> : null}
        {agentId === 5 ? <Face4 size={size} eyeRef={eyeRefs[5]} mouthRef={mouthRefs[5]} /> : null}
      </div>

      <span
        aria-hidden
        style={{
          position: "absolute",
          bottom: 1,
          right: 1,
          width: 8,
          height: 8,
          borderRadius: "50%",
          border: "2px solid var(--bg-page)",
          zIndex: 3,
          background: PIP_COLOR[agentId],
        }}
      />
    </div>
  );
}

