// Validated default palette from the dataviz skill (light mode only — the admin
// dashboard matches the rest of the app, which is light-only for now).
export const chart = {
  surface: "#fcfcfb",
  textPrimary: "#0b0b0b",
  textSecondary: "#52514e",
  muted: "#898781",
  gridline: "#e1e0d9",
  baseline: "#c3c2b7",
  series1: "#2a78d6", // blue — categorical slot 1
  series2: "#eb6834", // orange — categorical slot 2
  statusGood: "#0ca30c",
  statusWarning: "#fab219",
  statusSerious: "#ec835a",
  statusCritical: "#d03b3b",
} as const;
