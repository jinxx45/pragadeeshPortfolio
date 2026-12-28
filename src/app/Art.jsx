import { architecture } from "./architecture";

// The support agent in one picture: an issue comes in, the agent reads the runbook, uses tools and fixes it.
// Flat artwork for phones, in place of the desktop 3D graph. Every point sits on the 20px grid behind it.
const PATHS = [
  "M40 80H120V40H180",
  "M40 80H120V120H180",
  "M180 40H240V80H320",
  "M180 120H240V80H320",
];
const NODES = [["Issue", 40, 80], ["Runbook", 180, 40], ["Tools", 180, 120], ["Fixed", 320, 80]];

export function FlowArt() {
  return (
    <svg viewBox="0 0 360 160" className="h-full w-full" aria-hidden="true">
      {PATHS.map((d) => (
        <path key={d} d={d} fill="none" stroke="#5a574d" strokeWidth="1.2" strokeLinejoin="round" />
      ))}
      {PATHS.map((d, i) => (
        <g key={`dot-${d}`} className="flow-dot" opacity="0">
          <circle r="8" fill="var(--signal)" opacity="0.2" />
          <circle r="3.5" fill="var(--signal)" />
          {/* The first pair of dots leaves together, the second pair carries on from there. */}
          <animateMotion path={d} dur="5s" repeatCount="indefinite" calcMode="linear" keyPoints={i < 2 ? "0;1;1" : "0;0;1;1"} keyTimes={i < 2 ? "0;0.4;1" : "0;0.45;0.85;1"} />
          <animate attributeName="opacity" dur="5s" repeatCount="indefinite" calcMode="discrete" values={i < 2 ? "1;0;0" : "0;1;0"} keyTimes={i < 2 ? "0;0.4;1" : "0;0.45;0.85"} />
        </g>
      ))}
      {NODES.map(([label, x, y]) => (
        <g key={label}>
          <rect x={x - 32} y={y - 15} width="64" height="30" rx="9" fill="var(--ink)" stroke="#5a574d" strokeWidth="1.2" />
          <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fill="var(--bone)">{label}</text>
        </g>
      ))}
    </svg>
  );
}

// A tiny version of each project's real diagram, drawn from the same data.
export function ProjectThumb({ name }) {
  const view = architecture[name]?.[0];
  const box = "shrink-0 h-[52px] w-[76px] rounded-lg border border-[var(--panel-edge)] bg-[var(--panel)]";
  if (!view) {
    return (
      <svg viewBox="0 0 76 52" className={box} aria-hidden="true">
        {[44, 38, 30, 22].map((w, i) => (
          <rect key={w} x="14" y={11 + i * 8.5} width={w} height="4" rx="2" fill={i === 0 ? "var(--signal)" : "#5a574d"} />
        ))}
      </svg>
    );
  }
  const rows = view.nodes.map((n) => n.d[1]);
  const top = Math.min(...rows);
  const span = Math.max(...rows) - top || 1;
  const at = Object.fromEntries(view.nodes.map((n) => [n.id, [13 + (n.d[0] / 3) * 50, 12 + ((n.d[1] - top) / span) * 28]]));
  return (
    <svg viewBox="0 0 76 52" className={box} aria-hidden="true">
      {view.edges.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={at[a][0]} y1={at[a][1]} x2={at[b][0]} y2={at[b][1]} stroke="#5a574d" />
      ))}
      {view.nodes.map((n) => (
        <circle
          key={n.id}
          cx={at[n.id][0]}
          cy={at[n.id][1]}
          r="3"
          fill={n.planned ? "var(--panel)" : /agent/i.test(n.label) ? "var(--signal)" : "var(--bone)"}
          stroke={n.planned ? "var(--ash)" : "none"}
        />
      ))}
    </svg>
  );
}
