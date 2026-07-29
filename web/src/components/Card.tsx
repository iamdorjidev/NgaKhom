import type { ReactNode } from "react";

export function Card({
  className = "",
  padding = "p-4",
  children,
}: {
  className?: string;
  padding?: string;
  children: ReactNode;
}) {
  return <div className={`rounded-card border border-sand-200 bg-white shadow-card ${padding} ${className}`}>{children}</div>;
}
