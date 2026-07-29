import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Home, Search, Plus, CalendarDays, User, type LucideIcon } from "lucide-react";
import { useAuth } from "../lib/auth";

// 3-4 bottom tabs max, consistent across every user type.
export function BottomNav() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isEmployer = user?.roles.includes("EMPLOYER");

  const tabs: { to: string; icon: LucideIcon; label: string }[] = [
    { to: "/", icon: Home, label: t("nav_home") },
    { to: isEmployer ? "/post-job" : "/", icon: isEmployer ? Plus : Search, label: isEmployer ? t("nav_post") : t("nav_find") },
    { to: "/my-jobs", icon: CalendarDays, label: t("nav_my_jobs") },
    { to: "/profile", icon: User, label: t("nav_profile") },
  ];

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-sand-200 bg-white shadow-soft lg:hidden">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to + tab.label}
            to={tab.to}
            end={tab.to === "/"}
            className={({ isActive }) =>
              `flex min-h-tap flex-1 flex-col items-center justify-center gap-0.5 py-2 text-xs font-medium ${
                isActive ? "text-brand-600" : "text-sand-500"
              }`
            }
          >
            <tab.icon size={22} strokeWidth={2} aria-hidden="true" />
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <nav className="fixed left-0 top-0 z-30 hidden h-screen w-64 flex-col gap-1 border-r border-sand-200 bg-white p-4 lg:flex">
        <p className="mb-4 px-2 text-lg font-bold tracking-tight text-brand-700">{t("app_name")}</p>
        {tabs.map((tab) => (
          <NavLink
            key={tab.to + tab.label}
            to={tab.to}
            end={tab.to === "/"}
            className={({ isActive }) =>
              `flex min-h-tap items-center gap-3 rounded-xl px-3 text-base font-medium transition ${
                isActive ? "bg-brand-50 text-brand-700" : "text-sand-600 hover:bg-sand-100"
              }`
            }
          >
            <tab.icon size={20} strokeWidth={2} aria-hidden="true" />
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
