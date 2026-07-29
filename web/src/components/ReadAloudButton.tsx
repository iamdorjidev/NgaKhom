import { Volume2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { speak } from "../lib/speak";

// Persistent "read this to me" icon required on every screen for non-literate users.
export function ReadAloudButton({ text }: { text: string }) {
  const { t, i18n } = useTranslation();
  const language = i18n.language === "dz" ? "dz" : "en";

  return (
    <button
      type="button"
      aria-label={t("read_aloud")}
      onClick={() => speak(text, language)}
      className="fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lifted transition active:scale-95 lg:bottom-6 lg:right-6"
    >
      <Volume2 size={24} strokeWidth={2} aria-hidden="true" />
    </button>
  );
}
