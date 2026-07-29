import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Search, Megaphone, Languages, ArrowLeft } from "lucide-react";
import i18n from "../i18n";
import { useAuth, type Role } from "../lib/auth";
import { IconTile } from "../components/IconTile";
import { ReadAloudButton } from "../components/ReadAloudButton";

type Step = "language" | "role" | "name" | "phone" | "password" | "location" | "login";
const PROGRESS_STEPS: Step[] = ["language", "role", "name", "phone", "password", "location"];

// One question per screen, guided step-by-step — no dense multi-field forms.
export function Onboarding() {
  const { t } = useTranslation();
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("language");
  const [language, setLanguage] = useState<"en" | "dz">("en");
  const [roles, setRoles] = useState<Role[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [locationName, setLocationName] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function finishRegistration() {
    setError(null);
    try {
      await register({ phone, password, name, locationName, language, roles });
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  async function handleLogin() {
    setError(null);
    try {
      await login(phone, password);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  const progressIndex = PROGRESS_STEPS.indexOf(step);

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between p-6">
      <div className="flex flex-col gap-7">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold tracking-tight text-brand-700">{t("app_name")}</h1>
          {progressIndex >= 0 && (
            <div className="flex gap-1.5">
              {PROGRESS_STEPS.map((s, i) => (
                <span
                  key={s}
                  className={`h-1.5 w-5 rounded-full transition ${i <= progressIndex ? "bg-brand-600" : "bg-sand-200"}`}
                />
              ))}
            </div>
          )}
        </div>

        {step === "language" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_language")}</h2>
            <div className="grid grid-cols-2 gap-3">
              <IconTile
                icon={Languages}
                label="English"
                selected={language === "en"}
                onClick={() => {
                  setLanguage("en");
                  i18n.changeLanguage("en");
                  localStorage.setItem("ngakhom_language", "en");
                }}
              />
              <IconTile
                icon={Languages}
                label="རྫོང་ཁ"
                selected={language === "dz"}
                onClick={() => {
                  setLanguage("dz");
                  i18n.changeLanguage("dz");
                  localStorage.setItem("ngakhom_language", "dz");
                }}
              />
            </div>
          </>
        )}

        {step === "role" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_role_question")}</h2>
            <div className="grid grid-cols-1 gap-3">
              <IconTile
                icon={Search}
                label={t("onboarding_role_worker")}
                selected={roles.includes("WORKER")}
                onClick={() => setRoles(["WORKER"])}
              />
              <IconTile
                icon={Megaphone}
                label={t("onboarding_role_employer")}
                selected={roles.includes("EMPLOYER")}
                onClick={() => setRoles(["EMPLOYER"])}
              />
            </div>
          </>
        )}

        {step === "name" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_name")}</h2>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder={t("onboarding_name")}
            />
          </>
        )}

        {step === "phone" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_phone")}</h2>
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
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_password")}</h2>
            <input
              autoFocus
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
            />
          </>
        )}

        {step === "location" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("onboarding_location")}</h2>
            <input
              autoFocus
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="input"
              placeholder="Paro, Thimphu, ..."
            />
          </>
        )}

        {step === "login" && (
          <>
            <h2 className="text-2xl font-bold tracking-tight text-sand-900">{t("login")}</h2>
            <input
              autoFocus
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input"
              placeholder={t("onboarding_phone")}
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder={t("onboarding_password")}
            />
          </>
        )}

        {error && <p className="text-sm text-danger-700">{error}</p>}
      </div>

      <div className="flex flex-col gap-3 pt-6">
        {step === "language" && (
          <button className="btn-primary" onClick={() => setStep("role")}>
            {t("continue")}
          </button>
        )}
        {step === "role" && (
          <button className="btn-primary" disabled={roles.length === 0} onClick={() => setStep("name")}>
            {t("continue")}
          </button>
        )}
        {step === "name" && (
          <button className="btn-primary" disabled={!name} onClick={() => setStep("phone")}>
            {t("continue")}
          </button>
        )}
        {step === "phone" && (
          <button className="btn-primary" disabled={phone.length < 8} onClick={() => setStep("password")}>
            {t("continue")}
          </button>
        )}
        {step === "password" && (
          <button className="btn-primary" disabled={password.length < 4} onClick={() => setStep("location")}>
            {t("continue")}
          </button>
        )}
        {step === "location" && (
          <button className="btn-primary" disabled={!locationName} onClick={finishRegistration}>
            {t("continue")}
          </button>
        )}
        {step === "login" && (
          <button className="btn-primary" disabled={phone.length < 8 || password.length < 4} onClick={handleLogin}>
            {t("login")}
          </button>
        )}

        {step !== "language" && step !== "login" && (
          <button className="btn-ghost flex items-center justify-center gap-1.5" onClick={() => setStep("language")}>
            <ArrowLeft size={16} strokeWidth={2} /> {t("back")}
          </button>
        )}

        {step === "login" ? (
          <button className="min-h-tap rounded-2xl px-4 text-base font-medium text-brand-700 underline transition active:bg-sand-100" onClick={() => setStep("language")}>
            {t("need_account")}
          </button>
        ) : (
          <button className="min-h-tap rounded-2xl px-4 text-base font-medium text-brand-700 underline transition active:bg-sand-100" onClick={() => setStep("login")}>
            {t("already_have_account")}
          </button>
        )}
      </div>

      <ReadAloudButton text={t("onboarding_welcome")} />
    </div>
  );
}
