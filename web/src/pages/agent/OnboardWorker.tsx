import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Languages } from "lucide-react";
import { api } from "../../lib/api";
import { IconTile } from "../../components/IconTile";
import { ReadAloudButton } from "../../components/ReadAloudButton";

type Step = "name" | "phone" | "password" | "location" | "language";
const ORDER: Step[] = ["name", "phone", "password", "location", "language"];

// Agent-assisted registration: a verified local agent fills this out on behalf of a
// worker who has no phone/app literacy, using the agent's own device.
export function OnboardWorker() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("name");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [locationName, setLocationName] = useState("");
  const [language, setLanguage] = useState<"en" | "dz">("en");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      await api("/agents/onboard-worker", {
        method: "POST",
        body: JSON.stringify({ phone, password, name, locationName, language }),
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  function resetForm() {
    setStep("name");
    setName("");
    setPhone("");
    setPassword("");
    setLocationName("");
    setLanguage("en");
    setSuccess(false);
  }

  if (success) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-success-50 text-success-600">
          <CheckCircle2 size={36} strokeWidth={1.75} />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-sand-900">{name} {t("onboard_worker_success")}</h1>
        <p className="text-sm text-sand-500">
          {t("onboard_worker_success_detail", { phone })}
        </p>
        <button className="btn-primary w-full" onClick={resetForm}>
          {t("onboard_another")}
        </button>
        <button className="btn-ghost" onClick={() => navigate("/profile")}>
          {t("back")}
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between p-6">
      <div className="flex flex-col gap-6">
        <h1 className="text-xl font-bold text-brand-700">{t("onboard_worker_title")}</h1>

        {step === "name" && (
          <>
            <h2 className="text-xl font-semibold">{t("onboarding_name")}</h2>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </>
        )}

        {step === "phone" && (
          <>
            <h2 className="text-xl font-semibold">{t("onboarding_phone")}</h2>
            <input
              autoFocus
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input"
              placeholder="17123456"
            />
          </>
        )}

        {step === "password" && (
          <>
            <h2 className="text-xl font-semibold">{t("onboarding_password")}</h2>
            <input
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </>
        )}

        {step === "location" && (
          <>
            <h2 className="text-xl font-semibold">{t("onboarding_location")}</h2>
            <input
              autoFocus
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="input"
              placeholder="Paro, Thimphu, ..."
            />
          </>
        )}

        {step === "language" && (
          <>
            <h2 className="text-xl font-semibold">{t("onboarding_language")}</h2>
            <div className="grid grid-cols-2 gap-3">
              <IconTile icon={Languages} label="English" selected={language === "en"} onClick={() => setLanguage("en")} />
              <IconTile icon={Languages} label="རྫོང་ཁ" selected={language === "dz"} onClick={() => setLanguage("dz")} />
            </div>
          </>
        )}

        {error && <p className="text-sm text-danger-700">{error}</p>}
      </div>

      <div className="flex flex-col gap-3 pt-6">
        {step !== "language" ? (
          <button
            className="btn-primary"
            disabled={
              (step === "name" && !name) ||
              (step === "phone" && phone.length < 8) ||
              (step === "password" && password.length < 4) ||
              (step === "location" && !locationName)
            }
            onClick={() => setStep(ORDER[ORDER.indexOf(step) + 1])}
          >
            {t("continue")}
          </button>
        ) : (
          <button className="btn-primary" disabled={submitting} onClick={submit}>
            {submitting ? "…" : t("onboard_worker_title")}
          </button>
        )}
        {step !== "name" && (
          <button className="btn-ghost" onClick={() => setStep(ORDER[ORDER.indexOf(step) - 1])}>
            {t("back")}
          </button>
        )}
      </div>

      <ReadAloudButton text={t("onboard_worker_title")} />
    </div>
  );
}
