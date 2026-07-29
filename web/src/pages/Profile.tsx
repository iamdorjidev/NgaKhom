import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { IdCard, Handshake, LogOut, Video, UploadCloud } from "lucide-react";
import { api, assetUrl, uploadFile } from "../lib/api";
import { useAuth } from "../lib/auth";
import { ReadAloudButton } from "../components/ReadAloudButton";
import { Avatar } from "../components/Avatar";
import { Card } from "../components/Card";
import i18n from "../i18n";

interface WorkerProfile {
  introVideoUrl: string | null;
}

export function Profile() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const isAgent = user?.roles.includes("AGENT");
  const isWorker = user?.roles.includes("WORKER");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [workerProfile, setWorkerProfile] = useState<WorkerProfile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    if (!isWorker) return;
    api<{ workerProfile: WorkerProfile | null }>("/users/me")
      .then((me) => setWorkerProfile(me.workerProfile))
      .catch(() => {});
  }, [isWorker]);

  async function handleVideoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setVideoError(null);
    try {
      const formData = new FormData();
      formData.append("video", file);
      const updated = await uploadFile<WorkerProfile>("/users/me/worker-profile/intro-video", formData);
      setWorkerProfile(updated);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="mx-auto max-w-md p-4 pb-24 sm:max-w-lg md:max-w-xl lg:pb-10">
      <div className="flex flex-col items-center gap-2 py-6">
        <Avatar name={user?.name ?? "?"} size="lg" />
        <h1 className="text-xl font-bold tracking-tight text-sand-900">{user?.name}</h1>
        <p className="text-sm text-sand-500">{user?.roles.join(", ")}</p>
      </div>

      <div className="flex flex-col gap-3">
        <div>
          <p className="mb-1 text-sm text-sand-500">{t("onboarding_language")}</p>
          <div className="flex gap-2">
            <button
              className={`min-h-tap flex-1 rounded-2xl border-2 transition ${i18n.language === "en" ? "border-brand-600 bg-brand-50 text-brand-800" : "border-sand-200 bg-white text-sand-700"}`}
              onClick={() => {
                i18n.changeLanguage("en");
                localStorage.setItem("ngakhom_language", "en");
              }}
            >
              English
            </button>
            <button
              className={`min-h-tap flex-1 rounded-2xl border-2 transition ${i18n.language === "dz" ? "border-brand-600 bg-brand-50 text-brand-800" : "border-sand-200 bg-white text-sand-700"}`}
              onClick={() => {
                i18n.changeLanguage("dz");
                localStorage.setItem("ngakhom_language", "dz");
              }}
            >
              རྫོང་ཁ
            </button>
          </div>
        </div>

        {isWorker && (
          <Card className="mt-2">
            <p className="mb-1 flex items-center gap-1.5 text-sm font-medium text-sand-900">
              <Video size={16} strokeWidth={2} /> {t("intro_video_title")}
            </p>
            <p className="mb-3 text-xs text-sand-500">{t("intro_video_intro")}</p>

            {workerProfile?.introVideoUrl && (
              // eslint-disable-next-line jsx-a11y/media-has-caption -- user-generated intro clip, no captions to source
              <video
                key={workerProfile.introVideoUrl}
                src={assetUrl(workerProfile.introVideoUrl)}
                controls
                playsInline
                className="mb-3 w-full rounded-xl border border-sand-200"
              />
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,video/3gpp"
              capture="user"
              onChange={handleVideoChange}
              className="hidden"
              id="intro-video-upload"
            />
            <label htmlFor="intro-video-upload" className="btn-secondary flex w-full cursor-pointer items-center justify-center gap-2">
              <UploadCloud size={16} strokeWidth={2} />
              {uploading ? "…" : workerProfile?.introVideoUrl ? t("intro_video_replace") : t("intro_video_record")}
            </label>
            {videoError && <p className="mt-2 text-sm text-danger-700">{videoError}</p>}
          </Card>
        )}

        <Link to="/verification" className="btn-secondary mt-2 flex items-center justify-center gap-2">
          <IdCard size={18} strokeWidth={2} /> {t("verification_title")}
        </Link>

        {isAgent && (
          <Link to="/onboard-worker" className="btn-primary mt-2 flex items-center justify-center gap-2">
            <Handshake size={18} strokeWidth={2} /> {t("onboard_worker_title")}
          </Link>
        )}

        <button className="btn-secondary mt-6 flex items-center justify-center gap-2" onClick={logout}>
          <LogOut size={18} strokeWidth={2} /> {t("log_out")}
        </button>
      </div>

      <ReadAloudButton text={`${t("profile")}: ${user?.name}`} />
    </div>
  );
}
