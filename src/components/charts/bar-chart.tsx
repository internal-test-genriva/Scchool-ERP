"use client";

import { useState } from "react";
import type { ChartFormat } from "./line-chart";

export type BarDatum = { label: string; value: number; color?: string };

function fmt(v: number, kind: ChartFormat) {
  switch (kind) {
    case "percent":    return `${v}%`;
    case "currency":   return `₹${v.toLocaleString("en-IN")}`;
    case "currency-k": return `₹${(v / 1000).toFixed(0)}k`;
    default:           return String(v);
  }
}

/**
 * Vertical bars with hover tooltip. Pure SVG.
 *
 * NOTE: this is a client component, so `yFormat` is a serializable string
 * (not a function) so Server Components can pass it directly.
 */
export function BarChart({
  data,
  height = 200,
  yFormat = "number",
  defaultColor = "var(--chart-1, #4f46e5)",
}: {
  data: BarDatum[];
  height?: number;
  yFormat?: ChartFormat;
  defaultColor?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const formatY = (v: number) => fmt(v, yFormat);

  const padLeft = 36;
  const padRight = 8;
  const padTop = 10;
  const padBottom = 32;
  const VW = 600;
  const innerW = VW - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const max = Math.max(...data.map((d) => d.value), 1);
  const barGap = 6;
  const bandW = data.length > 0 ? innerW / data.length : innerW;
  const barW = Math.max(8, bandW - barGap);

  const ticks = Array.from({ length: 5 }, (_, i) => (max * i) / 4);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${VW} ${height}`}
        className="block h-auto w-full"
        preserveAspectRatio="none"
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t, i) => {
          const y = padTop + (1 - t / max) * innerH;
          return (
            <g key={i}>
              <line x1={padLeft} x2={VW - padRight} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.08} />
              <text x={padLeft - 6} y={y} fontSize={10} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground">
                {formatY(Math.round(t))}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const x = padLeft + i * bandW + barGap / 2;
          const h = (d.value / max) * innerH;
          const y = padTop + innerH - h;
          const color = d.color ?? defaultColor;
          const isHover = hover === i;
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={3}
                fill={color}
                opacity={isHover ? 1 : 0.85}
              />
              <text
                x={x + barW / 2}
                y={height - 16}
                fontSize={10}
                textAnchor="middle"
                className="fill-muted-foreground"
              >
                {d.label.length > 8 ? `${d.label.slice(0, 8)}…` : d.label}
              </text>
              {isHover ? (
                <text
                  x={x + barW / 2}
                  y={y - 4}
                  fontSize={11}
                  fontWeight={600}
                  textAnchor="middle"
                  className="fill-foreground"
                >
                  {formatY(d.value)}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
