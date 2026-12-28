import { architecture } from "./architecture";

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
