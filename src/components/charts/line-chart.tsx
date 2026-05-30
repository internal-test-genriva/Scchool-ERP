"use client";

import { useState } from "react";

export type LineSeries = {
  label: string;
  color: string;
  values: number[];
};

export type ChartFormat = "number" | "percent" | "currency" | "currency-k";

function fmt(v: number, kind: ChartFormat) {
  switch (kind) {
    case "percent":    return `${v}%`;
    case "currency":   return `₹${v.toLocaleString("en-IN")}`;
    case "currency-k": return `₹${(v / 1000).toFixed(0)}k`;
    default:           return String(v);
  }
}

/**
 * Multi-series line chart. Pure SVG, hover tooltip.
 *
 * NOTE: this is a client component, so all props must be serializable.
 * We accept a `yFormat` string enum instead of a function so a Server
 * Component (the admin dashboard) can pass it directly.
 */
export function LineChart({
  labels,
  series,
  height = 220,
  yFormat = "number",
}: {
  labels: string[];
  series: LineSeries[];
  height?: number;
  yFormat?: ChartFormat;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const formatY = (v: number) => fmt(v, yFormat);

  const padLeft = 36;
  const padRight = 12;
  const padTop = 10;
  const padBottom = 28;

  const allVals = series.flatMap((s) => s.values);
  const max = Math.max(...allVals, 1);
  const min = Math.min(...allVals, 0);
  const range = max - min || 1;

  const VW = 600;
  const innerW = VW - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const xFor = (i: number) => padLeft + (labels.length > 1 ? (i * innerW) / (labels.length - 1) : innerW / 2);
  const yFor = (v: number) => padTop + (1 - (v - min) / range) * innerH;

  const ticks = Array.from({ length: 5 }, (_, i) => min + (range * i) / 4);
  const labelStride = Math.max(1, Math.ceil(labels.length / 8));

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${VW} ${height}`}
        className="block h-auto w-full"
        preserveAspectRatio="none"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {ticks.map((t, i) => {
          const y = yFor(t);
          return (
            <g key={i}>
              <line x1={padLeft} x2={VW - padRight} y1={y} y2={y} stroke="currentColor" strokeOpacity={0.08} />
              <text x={padLeft - 6} y={y} fontSize={10} textAnchor="end" dominantBaseline="middle" className="fill-muted-foreground">
                {formatY(Math.round(t))}
              </text>
            </g>
          );
        })}

        {hoverIdx !== null ? (
          <line
            x1={xFor(hoverIdx)} x2={xFor(hoverIdx)}
            y1={padTop} y2={padTop + innerH}
            stroke="currentColor" strokeOpacity={0.2} strokeDasharray="2 2"
          />
        ) : null}

        {series.map((s) => {
          const d = s.values.map((v, i) => {
            const x = xFor(i);
            const y = yFor(v);
            return `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`;
          }).join(" ");
          return (
            <g key={s.label}>
              <path d={d} fill="none" stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              {hoverIdx !== null ? (
                <circle cx={xFor(hoverIdx)} cy={yFor(s.values[hoverIdx])} r={3.5} fill={s.color} />
              ) : null}
            </g>
          );
        })}

        {labels.map((_, i) => {
          const x = xFor(i);
          const w = labels.length > 1 ? innerW / (labels.length - 1) : innerW;
          return (
            <rect
              key={i}
              x={x - w / 2}
              y={padTop}
              width={w}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}

        {labels.map((lbl, i) =>
          i % labelStride === 0 ? (
            <text
              key={i}
              x={xFor(i)}
              y={height - 8}
              fontSize={10}
              textAnchor="middle"
              className="fill-muted-foreground"
            >
              {lbl}
            </text>
          ) : null,
        )}
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {series.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-full" style={{ background: s.color }} />
              <span className="text-muted-foreground">{s.label}</span>
              {hoverIdx !== null ? (
                <strong className="tabular-nums">{formatY(s.values[hoverIdx])}</strong>
              ) : null}
            </span>
          ))}
        </div>
        {hoverIdx !== null ? (
          <span className="text-muted-foreground">{labels[hoverIdx]}</span>
        ) : null}
      </div>
    </div>
  );
}
