const PALETTE = ["#ea580c", "#c2410c", "#5f7a3d", "#9c6209", "#73624a", "#a13f22"];

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return hash;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}

const sizeClasses = {
  sm: "h-8 w-8 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-24 w-24 text-2xl",
};

// Initials on a deterministic brand-adjacent color, in place of a generic person
// icon/emoji — reads as a real product rather than a placeholder.
export function Avatar({ name, size = "md" }: { name: string; size?: keyof typeof sizeClasses }) {
  const color = PALETTE[hashName(name) % PALETTE.length];
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${sizeClasses[size]}`}
      style={{ backgroundColor: color }}
    >
      {initials(name) || "?"}
    </div>
  );
}
