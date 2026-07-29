import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { HandHeart, Wrench, Minus, Plus } from "lucide-react";
import { api } from "../lib/api";
import { IconTile } from "../components/IconTile";
import { ReadAloudButton } from "../components/ReadAloudButton";
import { CATEGORIES } from "../lib/categoryIcons";

type Step = "experience" | "category" | "workers" | "dates" | "pay" | "location" | "details";

// Post a job in under 60 seconds: one question per screen, icon-first.
export function PostJob() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("experience");

  const [experienceLevel, setExperienceLevel] = useState<"NO_EXPERIENCE_NEEDED" | "SKILLED">("NO_EXPERIENCE_NEEDED");
  const [category, setCategory] = useState("");
  const [workersNeeded, setWorkersNeeded] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payType, setPayType] = useState<"HOUR" | "DAY" | "TASK" | "EVENT">("DAY");
  const [locationName, setLocationName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const job = await api<{ id: string }>("/jobs", {
        method: "POST",
        body: JSON.stringify({
          title: category,
          category,
          experienceLevel,
          workersNeeded,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate || startDate).toISOString(),
          payAmount: Number(payAmount),
          payType,
          locationName,
          description: description || undefined,
        }),
      });
      navigate(`/jobs/${job.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between p-6 pb-24">
      <div className="flex flex-col gap-6">
        {step === "experience" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_role_question")}</h2>
            <div className="grid grid-cols-1 gap-3">
              <IconTile
                icon={HandHeart}
                label={t("no_experience_needed")}
                selected={experienceLevel === "NO_EXPERIENCE_NEEDED"}
                onClick={() => setExperienceLevel("NO_EXPERIENCE_NEEDED")}
              />
              <IconTile
                icon={Wrench}
                label={t("requires_skill")}
                selected={experienceLevel === "SKILLED"}
                onClick={() => setExperienceLevel("SKILLED")}
              />
            </div>
          </>
        )}

        {step === "category" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("job_category")}</h2>
            <div className="grid grid-cols-2 gap-3">
              {CATEGORIES.map((c) => (
                <IconTile key={c.key} icon={c.icon} label={c.key} selected={category === c.key} onClick={() => setCategory(c.key)} />
              ))}
            </div>
          </>
        )}

        {step === "workers" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("workers_needed")}</h2>
            <div className="flex items-center justify-center gap-6">
              <button
                className="flex h-16 w-16 items-center justify-center rounded-full bg-sand-200 text-sand-700 shadow-soft transition active:scale-95"
                onClick={() => setWorkersNeeded((n) => Math.max(1, n - 1))}
              >
                <Minus size={26} strokeWidth={2} />
              </button>
              <span className="text-4xl font-bold tabular-nums text-sand-900">{workersNeeded}</span>
              <button
                className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-600 text-white shadow-soft transition active:scale-95"
                onClick={() => setWorkersNeeded((n) => n + 1)}
              >
                <Plus size={26} strokeWidth={2} />
              </button>
            </div>
          </>
        )}

        {step === "dates" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("job_dates")}</h2>
            <label className="flex flex-col gap-1 text-sm text-sand-500">
              Start date
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm text-sand-500">
              End date
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="input"
              />
            </label>
          </>
        )}

        {step === "pay" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("job_pay")}</h2>
            <input
              type="number"
              inputMode="numeric"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              className="input"
              placeholder="BTN"
            />
            <div className="grid grid-cols-4 gap-2">
              {(["HOUR", "DAY", "TASK", "EVENT"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setPayType(type)}
                  className={`min-h-tap rounded-xl text-sm font-medium transition ${
                    payType === type ? "bg-brand-600 text-white shadow-soft" : "border border-sand-200 bg-white text-sand-600"
                  }`}
                >
                  {t(`per_${type.toLowerCase()}`)}
                </button>
              ))}
            </div>
          </>
        )}

        {step === "location" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("job_location")}</h2>
            <input
              autoFocus
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="input"
              placeholder="Paro, Thimphu, ..."
            />
          </>
        )}

        {step === "details" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("job_description_optional")}</h2>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input min-h-24 py-3"
            />
          </>
        )}

        {error && <p className="text-sm text-danger-700">{error}</p>}
      </div>

      <div className="flex flex-col gap-3 pt-6">
        {step !== "details" ? (
          <button
            className="btn-primary"
            disabled={
              (step === "category" && !category) ||
              (step === "dates" && !startDate) ||
              (step === "pay" && !payAmount) ||
              (step === "location" && !locationName)
            }
            onClick={() => {
              const order: Step[] = ["experience", "category", "workers", "dates", "pay", "location", "details"];
              setStep(order[order.indexOf(step) + 1]);
            }}
          >
            {t("continue")}
          </button>
        ) : (
          <button className="btn-primary" disabled={submitting} onClick={submit}>
            {submitting ? "…" : t("post_job")}
          </button>
        )}
        {step !== "experience" && (
          <button
            className="btn-ghost"
            onClick={() => {
              const order: Step[] = ["experience", "category", "workers", "dates", "pay", "location", "details"];
              setStep(order[order.indexOf(step) - 1]);
            }}
          >
            {t("back")}
          </button>
        )}
      </div>

      <ReadAloudButton text={t("job_category")} />
    </div>
  );
}
