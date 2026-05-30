/**
 * Circular progress ring — one number with a percent visualisation.
 */
export function ProgressRing({
  value,
  max = 100,
  size = 80,
  thickness = 8,
  color = "var(--chart-1, #4f46e5)",
  label,
}: {
  value: number;
  max?: number;
  size?: number;
  thickness?: number;
  color?: string;
  label?: string;
}) {
  const r = size / 2 - thickness / 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;
  const pct = Math.max(0, Math.min(1, value / Math.max(1, max)));
  const dash = pct * c;
  return (
    <div className="inline-flex flex-col items-center gap-1">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity={0.08} strokeWidth={thickness} />
        <circle
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeDasharray={`${dash} ${c - dash}`}
          transform={`rotate(-90 ${cx} ${cy})`}
          strokeLinecap="round"
        />
        <text x={cx} y={cy} fontSize={size / 4} fontWeight={600} textAnchor="middle" dominantBaseline="middle" className="fill-foreground">
          {Math.round(pct * 100)}%
        </text>
      </svg>
      {label ? <span className="text-[10px] text-muted-foreground">{label}</span> : null}
    </div>
  );
}
