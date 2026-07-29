import { useMemo, useRef, useState } from "react";
import { chart } from "./palette";

export interface LineSeries {
  name: string;
  color: string;
  data: number[];
}

interface LineChartProps {
  title: string;
  labels: string[];
  series: LineSeries[];
  formatValue?: (value: number) => string;
}

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { top: 16, right: 16, bottom: 24, left: 36 };

function niceMax(value: number): number {
  if (value <= 0) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const normalized = value / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

// Pick a gridline count that divides maxValue evenly, so ticks land on clean
// numbers instead of skipping values like "2" when 5 / 4 steps doesn't divide evenly.
function gridStepsFor(maxValue: number): number {
  for (const candidate of [5, 4, 2, 1]) {
    if (Number.isInteger(maxValue / candidate)) return candidate;
  }
  return 4;
}

// Multi-series line chart: 2px lines, rounded ends, hairline recessive gridlines,
// a legend (always present for 2+ series) instead of colliding direct end-labels,
// and a hover crosshair + tooltip.
export function LineChart({ title, labels, series, formatValue = (v) => String(v) }: LineChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const maxValue = useMemo(() => niceMax(Math.max(1, ...series.flatMap((s) => s.data))), [series]);
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;

  const xAt = (i: number) => PAD.left + (labels.length <= 1 ? 0 : (i / (labels.length - 1)) * plotWidth);
  const yAt = (v: number) => PAD.top + plotHeight - (v / maxValue) * plotHeight;

  function pathFor(data: number[]): string {
    return data.map((v, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(v).toFixed(1)}`).join(" ");
  }

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relativeX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const ratio = Math.min(1, Math.max(0, (relativeX - PAD.left) / plotWidth));
    const index = Math.round(ratio * (labels.length - 1));
    setHoverIndex(index);
  }

  const gridSteps = gridStepsFor(maxValue);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium text-slate-700">{title}</h3>
        {series.length > 1 && (
          <div className="flex gap-3">
            {series.map((s) => (
              <span key={s.name} className="flex items-center gap-1.5 text-xs text-slate-500">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="w-full"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {Array.from({ length: gridSteps + 1 }, (_, i) => {
            const value = (maxValue / gridSteps) * i;
            const y = yAt(value);
            return (
              <g key={i}>
                <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y} y2={y} stroke={chart.gridline} strokeWidth={1} />
                <text x={PAD.left - 8} y={y + 3} textAnchor="end" fontSize={10} fill={chart.muted}>
                  {Math.round(value)}
                </text>
              </g>
            );
          })}

          {series.map((s) => (
            <path key={s.name} d={pathFor(s.data)} fill="none" stroke={s.color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          ))}

          {hoverIndex !== null && (
            <line
              x1={xAt(hoverIndex)}
              x2={xAt(hoverIndex)}
              y1={PAD.top}
              y2={HEIGHT - PAD.bottom}
              stroke={chart.baseline}
              strokeWidth={1}
            />
          )}

          {series.map((s) =>
            hoverIndex !== null ? (
              <circle
                key={s.name}
                cx={xAt(hoverIndex)}
                cy={yAt(s.data[hoverIndex])}
                r={4}
                fill={s.color}
                stroke={chart.surface}
                strokeWidth={2}
              />
            ) : null
          )}
        </svg>

        {hoverIndex !== null && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md"
            style={{ left: `${(xAt(hoverIndex) / WIDTH) * 100}%` }}
          >
            <p className="mb-1 font-medium text-slate-700">{labels[hoverIndex]}</p>
            {series.map((s) => (
              <p key={s.name} className="flex items-center gap-1.5 text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: s.color }} />
                {s.name}: {formatValue(s.data[hoverIndex])}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
