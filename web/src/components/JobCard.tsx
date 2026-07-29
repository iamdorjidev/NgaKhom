import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MapPin, Users } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { categoryIcon } from "../lib/categoryIcons";

export interface JobSummary {
  id: string;
  title: string;
  category: string;
  experienceLevel: "NO_EXPERIENCE_NEEDED" | "SKILLED";
  workersNeeded: number;
  payAmount: string | number;
  payCurrency: string;
  payType: "HOUR" | "DAY" | "TASK" | "EVENT";
  locationName: string;
  startDate: string;
}

const payTypeKey: Record<JobSummary["payType"], string> = {
  HOUR: "per_hour",
  DAY: "per_day",
  TASK: "per_task",
  EVENT: "per_event",
};

export function JobCard({ job }: { job: JobSummary }) {
  const { t } = useTranslation();
  const CategoryIcon = categoryIcon(job.category);

  return (
    <Link
      to={`/jobs/${job.id}`}
      className="flex gap-3 rounded-card border border-sand-200 bg-white p-4 shadow-card transition active:scale-[0.98] active:bg-sand-50"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
        <CategoryIcon size={22} strokeWidth={1.75} aria-hidden="true" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base font-semibold leading-snug text-sand-900">{job.title}</h3>
          <div className="shrink-0">
            <StatusBadge tone={job.experienceLevel === "NO_EXPERIENCE_NEEDED" ? "success" : "warning"}>
              {job.experienceLevel === "NO_EXPERIENCE_NEEDED" ? t("no_experience_needed") : t("requires_skill")}
            </StatusBadge>
          </div>
        </div>
        <p className="flex items-center gap-3 text-sm text-sand-500">
          <span className="flex items-center gap-1">
            <MapPin size={14} strokeWidth={2} /> {job.locationName}
          </span>
          <span className="flex items-center gap-1">
            <Users size={14} strokeWidth={2} /> {job.workersNeeded}
          </span>
        </p>
        <p className="text-lg font-bold text-brand-700">
          {job.payCurrency} {job.payAmount} <span className="text-sm font-normal text-sand-500">{t(payTypeKey[job.payType])}</span>
        </p>
      </div>
    </Link>
  );
}
