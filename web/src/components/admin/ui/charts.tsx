"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

function buildPath(values: number[], width: number, height: number, padding: number) {
  if (values.length === 0) {
    return "";
  }
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const stepX = values.length > 1 ? (width - padding * 2) / (values.length - 1) : 0;
  return values
    .map((value, index) => {
      const x = padding + index * stepX;
      const y = height - padding - ((value - min) / range) * (height - padding * 2);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function Sparkline({
  data,
  className,
}: {
  data: number[];
  className?: string;
}) {
  const width = 120;
  const height = 40;
  const path = buildPath(data, width, height, 3);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className={cn("overflow-visible", className)}
    >
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

type AreaChartProps = {
  labels: string[];
  series: Array<{
    name: string;
    values: number[];
    color?: "primary" | "emerald" | "sky" | "violet" | "amber";
  }>;
  height?: number;
  className?: string;
  ariaLabel: string;
};

const SERIES_STROKES = {
  primary: "stroke-primary",
  emerald: "stroke-emerald-500",
  sky: "stroke-sky-500",
  violet: "stroke-violet-500",
  amber: "stroke-amber-500",
} as const;

const SERIES_FILLS = {
  primary: "var(--color-primary)",
  emerald: "var(--color-emerald-500)",
  sky: "var(--color-sky-500)",
  violet: "var(--color-violet-500)",
  amber: "var(--color-amber-500)",
} as const;

export function AreaChart({
  labels,
  series,
  height = 220,
  className,
  ariaLabel,
}: AreaChartProps) {
  const gradientId = useId().replaceAll(":", "");
  const width = 680;
  const padding = 26;
  const allValues = series.flatMap((item) => item.values);
  const max = Math.max(...allValues, 1);
  const min = Math.min(...allValues, 0);
  const range = max - min || 1;

  const getPoints = (values: number[]) =>
    values.map((value, index) => {
      const stepX = values.length > 1 ? (width - padding * 2) / (values.length - 1) : 0;
      return {
        x: padding + index * stepX,
        y: height - padding - ((value - min) / range) * (height - padding * 2),
      };
    });

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        {series.map((item) => (
          <span key={item.name} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={cn(
                "size-2 rounded-full",
                item.color === "emerald"
                  ? "bg-emerald-500"
                  : item.color === "sky"
                    ? "bg-sky-500"
                    : item.color === "violet"
                      ? "bg-violet-500"
                      : item.color === "amber"
                        ? "bg-amber-500"
                        : "bg-primary",
              )}
            />
            {item.name}
          </span>
        ))}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        className="h-52 w-full sm:h-60"
      >
        <defs>
          {series.map((item, index) => (
            <linearGradient
              key={item.name}
              id={`${gradientId}-${index}`}
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={SERIES_FILLS[item.color ?? "primary"]}
                stopOpacity="0.24"
              />
              <stop
                offset="100%"
                stopColor={SERIES_FILLS[item.color ?? "primary"]}
                stopOpacity="0.01"
              />
            </linearGradient>
          ))}
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
          const y = padding + fraction * (height - padding * 2);
          return (
            <line
              key={fraction}
              x1={padding}
              x2={width - padding}
              y1={y}
              y2={y}
              className="stroke-border/60"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
          );
        })}
        {series.map((item, index) => {
          const points = getPoints(item.values);
          const linePath = points
            .map((point, pointIndex) => `${pointIndex === 0 ? "M" : "L"}${point.x},${point.y}`)
            .join(" ");
          const areaPath = `${linePath} L${points.at(-1)?.x ?? padding},${height - padding} L${padding},${height - padding} Z`;
          return (
            <g key={item.name}>
              <path d={areaPath} fill={`url(#${gradientId}-${index})`} />
              <path
                d={linePath}
                fill="none"
                strokeWidth="2.25"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={SERIES_STROKES[item.color ?? "primary"]}
                vectorEffect="non-scaling-stroke"
              />
              {points.map((point, pointIndex) => (
                <circle
                  key={`${item.name}-${pointIndex}`}
                  cx={point.x}
                  cy={point.y}
                  r="2.75"
                  className={cn(
                    "fill-background",
                    SERIES_STROKES[item.color ?? "primary"],
                  )}
                  strokeWidth="2"
                  vectorEffect="non-scaling-stroke"
                >
                  <title>{`${labels[pointIndex] ?? ""}: ${item.values[pointIndex] ?? 0}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
        {labels.map((label, index) => {
          const stepX = labels.length > 1 ? (width - padding * 2) / (labels.length - 1) : 0;
          const show = labels.length <= 8 || index % 2 === 0 || index === labels.length - 1;
          if (!show) {
            return null;
          }
          return (
            <text
              key={label}
              x={padding + index * stepX}
              y={height - 6}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

type BarChartProps = {
  labels: string[];
  values: number[];
  height?: number;
  ariaLabel: string;
  valueSuffix?: string;
  className?: string;
};

export function BarChart({
  labels,
  values,
  height = 220,
  ariaLabel,
  valueSuffix = "",
  className,
}: BarChartProps) {
  const width = 680;
  const padding = 26;
  const max = Math.max(...values, 1);
  const barWidth = Math.min(42, (width - padding * 2) / Math.max(values.length, 1) - 12);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel}
      className={cn("h-52 w-full sm:h-60", className)}
    >
      {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
        const y = padding + fraction * (height - padding * 2);
        return (
          <line
            key={fraction}
            x1={padding}
            x2={width - padding}
            y1={y}
            y2={y}
            className="stroke-border/60"
            strokeWidth="1"
            strokeDasharray="3 5"
          />
        );
      })}
      {values.map((value, index) => {
        const step = (width - padding * 2) / Math.max(values.length, 1);
        const x = padding + index * step + step / 2 - barWidth / 2;
        const barHeight = (value / max) * (height - padding * 2);
        const y = height - padding - barHeight;
        return (
          <g key={`${labels[index]}-${index}`}>
            <rect
              x={x}
              y={y}
              width={barWidth}
              height={Math.max(barHeight, 2)}
              rx="5"
              className={index % 2 === 0 ? "fill-primary/85" : "fill-primary/45"}
            >
              <title>{`${labels[index] ?? ""}: ${value}${valueSuffix}`}</title>
            </rect>
            <text
              x={x + barWidth / 2}
              y={height - 6}
              textAnchor="middle"
              className="fill-muted-foreground text-[10px]"
            >
              {labels[index]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

type DonutChartProps = {
  segments: Array<{ label: string; value: number; color: string }>;
  centerLabel: string;
  centerValue: string;
  className?: string;
  ariaLabel: string;
};

export function DonutChart({
  segments,
  centerLabel,
  centerValue,
  className,
  ariaLabel,
}: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0) || 1;
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offsets = segments.map(
    (_, index) =>
      segments
        .slice(0, index)
        .reduce(
          (sum, item) => sum + (item.value / total) * circumference,
          0,
        ),
  );

  return (
    <div className={cn("flex flex-col items-center gap-5 sm:flex-row", className)}>
      <svg
        viewBox="0 0 160 160"
        role="img"
        aria-label={ariaLabel}
        className="size-40 shrink-0 -rotate-90"
      >
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          strokeWidth="16"
          className="stroke-muted"
        />
        {segments.map((segment, index) => {
          const length = (segment.value / total) * circumference;
          const dash = `${Math.max(length - 3, 0)} ${circumference - Math.max(length - 3, 0)}`;
          const element = (
            <circle
              key={segment.label}
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              strokeWidth="16"
              strokeLinecap="round"
              stroke={segment.color}
              strokeDasharray={dash}
              strokeDashoffset={-offsets[index]}
            >
              <title>{`${segment.label}: ${segment.value}`}</title>
            </circle>
          );
          return element;
        })}
        <g className="rotate-90" style={{ transformOrigin: "80px 80px" }}>
          <text
            x="80"
            y="74"
            textAnchor="middle"
            className="fill-foreground text-[17px] font-semibold"
          >
            {centerValue}
          </text>
          <text
            x="80"
            y="90"
            textAnchor="middle"
            className="fill-muted-foreground text-[9px]"
          >
            {centerLabel}
          </text>
        </g>
      </svg>
      <ul className="w-full space-y-2.5">
        {segments.map((segment) => (
          <li key={segment.label} className="flex items-center gap-2 text-xs">
            <span
              aria-hidden="true"
              className="size-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: segment.color }}
            />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {segment.label}
            </span>
            <span className="font-medium tabular-nums">{segment.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

type HorizontalBarsProps = {
  items: Array<{ id: string; label: string; value: number; secondary?: number }>;
  className?: string;
  valueFormatter?: (value: number) => string;
  secondaryLabel?: string;
  primaryLabel?: string;
};

export function HorizontalBars({
  items,
  className,
  valueFormatter,
  secondaryLabel,
  primaryLabel,
}: HorizontalBarsProps) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <div className={cn("space-y-4", className)}>
      {secondaryLabel || primaryLabel ? (
        <div className="flex items-center justify-end gap-4 text-[10px] text-muted-foreground">
          {primaryLabel ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" />
              {primaryLabel}
            </span>
          ) : null}
          {secondaryLabel ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-sky-500" />
              {secondaryLabel}
            </span>
          ) : null}
        </div>
      ) : null}
      {items.map((item) => (
        <div key={item.id} className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="truncate font-medium">{item.label}</span>
            <span className="shrink-0 text-muted-foreground tabular-nums">
              {valueFormatter ? valueFormatter(item.value) : item.value}
            </span>
          </div>
          <div className="bg-muted h-2 overflow-hidden rounded-full">
            <div className="flex h-full overflow-hidden rounded-full">
              <div
                className="bg-primary h-full rounded-full transition-[width] duration-500"
                style={{ width: `${(item.value / max) * 100}%` }}
              />
              {item.secondary !== undefined ? (
                <div
                  className="h-full rounded-full bg-sky-500/70"
                  style={{ width: `${(item.secondary / max) * 100}%` }}
                />
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
