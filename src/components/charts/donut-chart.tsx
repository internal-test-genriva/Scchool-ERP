export type DonutSlice = { label: string; value: number; color: string };

/**
 * Donut chart with center label + legend. Pure SVG.
 */
export function DonutChart({
  data,
  size = 160,
  thickness = 22,
  centerValue,
  centerLabel,
}: {
  data: DonutSlice[];
  size?: number;
  thickness?: number;
  centerValue?: string | number;
  centerLabel?: string;
}) {
  const total = data.reduce((t, d) => t + d.value, 0);
  const r = size / 2 - thickness / 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;
  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background ring */}
        <circle
          cx={cx} cy={cy} r={r}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.08}
          strokeWidth={thickness}
        />
        {total > 0 ? (
          data.map((slice, i) => {
            const portion = slice.value / total;
            const dash = portion * c;
            const gap = c - dash;
            const dashOffset = -offset;
            offset += dash;
            return (
              <circle
                key={i}
                cx={cx} cy={cy} r={r}
                fill="none"
                stroke={slice.color}
                strokeWidth={thickness}
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
                strokeLinecap="butt"
              />
            );
          })
        ) : null}
        {centerValue !== undefined ? (
          <text x={cx} y={cy - 4} fontSize={18} fontWeight={600} textAnchor="middle" dominantBaseline="middle" className="fill-foreground">
            {centerValue}
          </text>
        ) : null}
        {centerLabel ? (
          <text x={cx} y={cy + 14} fontSize={10} textAnchor="middle" dominantBaseline="middle" className="fill-muted-foreground">
            {centerLabel}
          </text>
        ) : null}
      </svg>

      <ul className="flex-1 space-y-1.5 text-xs">
        {data.map((d) => {
          const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
          return (
            <li key={d.label} className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="inline-block size-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                <span className="truncate text-muted-foreground">{d.label}</span>
              </span>
              <span className="shrink-0 tabular-nums">
                <strong className="text-foreground">{d.value}</strong>
                <span className="ml-1 text-muted-foreground">{pct}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
