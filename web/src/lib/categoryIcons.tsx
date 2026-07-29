import { Wheat, Package, Sparkles, ChefHat, PartyPopper, Car, Zap, HardHat, Briefcase, type LucideIcon } from "lucide-react";

export const CATEGORIES: { key: string; icon: LucideIcon }[] = [
  { key: "Farm Labor", icon: Wheat },
  { key: "Loading/Unloading", icon: Package },
  { key: "Cleaning", icon: Sparkles },
  { key: "Cooking", icon: ChefHat },
  { key: "Event Help", icon: PartyPopper },
  { key: "Driving", icon: Car },
  { key: "Electrician", icon: Zap },
  { key: "Construction", icon: HardHat },
];

export function categoryIcon(category: string): LucideIcon {
  return CATEGORIES.find((c) => c.key === category)?.icon ?? Briefcase;
}
