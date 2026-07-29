import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "../lib/api";
import { JobCard, type JobSummary } from "../components/JobCard";
import { ReadAloudButton } from "../components/ReadAloudButton";

type ExperienceFilter = "ALL" | "NO_EXPERIENCE_NEEDED" | "SKILLED";

// Feed: skill filter is the first choice, before any other filter.
export function Home() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<ExperienceFilter>("ALL");
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const query = filter === "ALL" ? "" : `?experienceLevel=${filter}`;
    api<JobSummary[]>(`/jobs${query}`)
      .then(setJobs)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load jobs"))
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <div className="mx-auto max-w-md p-4 pb-24 sm:max-w-2xl md:max-w-4xl lg:max-w-6xl lg:pb-10">
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-brand-700">{t("app_name")}</h1>

      <div className="mb-4 flex gap-2 md:justify-start">
        {(["ALL", "NO_EXPERIENCE_NEEDED", "SKILLED"] as const).map((value) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            className={`min-h-tap flex-1 rounded-full px-3 text-sm font-medium transition md:flex-initial md:px-6 ${
              filter === value ? "bg-brand-600 text-white shadow-soft" : "border border-sand-200 bg-white text-sand-600"
            }`}
          >
            {value === "ALL" ? "All" : value === "NO_EXPERIENCE_NEEDED" ? t("no_experience_needed") : t("requires_skill")}
          </button>
        ))}
      </div>

      {loading && <p className="text-sand-500">Loading…</p>}
      {error && <p className="text-danger-700">{error}</p>}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {jobs.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
        {!loading && jobs.length === 0 && <p className="text-sand-500">No jobs posted yet.</p>}
      </div>

      <ReadAloudButton
        text={jobs.length > 0 ? `${jobs.length} jobs available. ${jobs[0].title}, ${jobs[0].locationName}.` : "No jobs available right now."}
      />
    </div>
  );
}
