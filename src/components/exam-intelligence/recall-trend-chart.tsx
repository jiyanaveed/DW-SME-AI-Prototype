import { mockRecallTrendSeries } from "@/data/mocks/exam-intelligence";

export function RecallTrendChart() {
  const data = mockRecallTrendSeries;
  const w = 640;
  const h = 220;
  const pad = { top: 16, right: 16, bottom: 28, left: 36 };
  const innerW = w - pad.left - pad.right;
  const innerH = h - pad.top - pad.bottom;
  const maxV = 100;
  const minV = 40;

  const points = data.map((d, i) => {
    const x = pad.left + (i / (data.length - 1)) * innerW;
    const y = pad.top + innerH - ((d.value - minV) / (maxV - minV)) * innerH;
    return { x, y, ...d };
  });

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaD = `${pathD} L ${points[points.length - 1].x} ${pad.top + innerH} L ${points[0].x} ${pad.top + innerH} Z`;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-auto w-full max-h-[240px] text-primary"
        role="img"
        aria-label="Recall trend line chart (mock data)"
      >
        <defs>
          <linearGradient id="recallFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.12" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = pad.top + innerH * (1 - t);
          return (
            <line
              key={t}
              x1={pad.left}
              x2={w - pad.right}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity={0.08}
              strokeWidth={1}
            />
          );
        })}
        <path d={areaD} fill="url(#recallFill)" className="text-primary" />
        <path
          d={pathD}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-primary"
        />
        {points.map((p) => (
          <circle key={p.label} cx={p.x} cy={p.y} r={4} className="fill-background stroke-primary" strokeWidth={2} />
        ))}
        {points.map((p) => (
          <text
            key={`t-${p.label}`}
            x={p.x}
            y={h - 6}
            textAnchor="middle"
            className="fill-muted-foreground text-[10px]"
          >
            {p.label}
          </text>
        ))}
        <text x={pad.left - 6} y={pad.top + 4} className="fill-muted-foreground text-[9px]" textAnchor="end">
          Index
        </text>
      </svg>
    </div>
  );
}
