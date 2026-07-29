import type { LucideIcon } from "lucide-react";

interface IconTileProps {
  icon: LucideIcon;
  label: string;
  selected?: boolean;
  onClick: () => void;
}

// Large icon + minimal text tile — the base primitive for icon-first UI, now with a
// real icon set instead of emoji for a more considered, professional feel.
export function IconTile({ icon: Icon, label, selected, onClick }: IconTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-tap flex-col items-center justify-center gap-2.5 rounded-card border-2 p-5 text-center shadow-soft transition active:scale-[0.98] ${
        selected
          ? "border-brand-600 bg-brand-50 text-brand-800"
          : "border-sand-200 bg-white text-sand-700 active:bg-sand-50"
      }`}
    >
      <Icon size={30} strokeWidth={1.75} aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </button>
  );
}
