import { chart } from "./palette";

interface BarChartProps {
  title: string;
  data: { label: string; value: number }[];
}

// Horizontal bar chart, ranked by magnitude: single sequential hue, capped bar
// thickness, rounded data-end, value labeled at the tip.
export function BarChart({ title, data }: BarChartProps) {
  const maxValue = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <h3 className="mb-3 text-sm font-medium text-slate-700">{title}</h3>
      <div className="flex flex-col gap-3">
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-3">
            <span className="w-32 shrink-0 truncate text-xs text-slate-500" title={d.label}>
              {d.label}
            </span>
            <div className="flex flex-1 items-center gap-2">
              <div className="h-4 flex-1 rounded-full bg-slate-100">
                <div
                  className="h-4 rounded-full"
                  style={{ width: `${(d.value / maxValue) * 100}%`, backgroundColor: chart.series1, maxWidth: "100%" }}
                />
              </div>
              <span className="w-6 shrink-0 text-right text-xs font-medium text-slate-700">{d.value}</span>
            </div>
          </div>
        ))}
        {data.length === 0 && <p className="text-sm text-slate-400">No data yet.</p>}
      </div>
    </div>
  );
}
