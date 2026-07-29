import { Card } from "../Card";

interface StatTileProps {
  label: string;
  value: string;
  hint?: string;
}

// Stat tile: label (sentence case, no trailing colon) + a Sans-semibold value.
export function StatTile({ label, value, hint }: StatTileProps) {
  return (
    <Card>
      <p className="text-sm text-sand-500">{label}</p>
      <p className="mt-1 text-3xl font-semibold text-sand-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-sand-400">{hint}</p>}
    </Card>
  );
}
