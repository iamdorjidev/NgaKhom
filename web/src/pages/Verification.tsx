import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, UploadCloud } from "lucide-react";
import { api, uploadFile } from "../lib/api";
import { Card } from "../components/Card";
import { StatusBadge } from "../components/StatusBadge";
import { ReadAloudButton } from "../components/ReadAloudButton";

interface VerificationRecord {
  id: string;
  documentType: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewNote: string | null;
}

// Stronger ID verification — opt-in, only needed for higher-value or safety-sensitive
// jobs, so this lives on its own page rather than blocking registration.
export function Verification() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [record, setRecord] = useState<VerificationRecord | null>(null);
  const [documentType, setDocumentType] = useState("National ID");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<VerificationRecord>("/me/identity-verification")
      .then(setRecord)
      .catch(() => setRecord(null));
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("documentType", documentType);
      const updated = await uploadFile<VerificationRecord>("/me/identity-verification", formData);
      setRecord(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="mx-auto max-w-md p-4 pb-24">
      <button className="mb-2 flex items-center gap-1 text-sm text-sand-500" onClick={() => navigate(-1)}>
        <ArrowLeft size={15} strokeWidth={2} /> {t("back")}
      </button>
      <h1 className="mb-1 text-2xl font-bold tracking-tight text-sand-900">{t("verification_title")}</h1>
      <p className="mb-4 text-sm text-sand-500">{t("verification_intro")}</p>

      {record && (
        <Card className="mb-4">
          <div className="flex items-center justify-between">
            <p className="font-medium text-sand-900">{record.documentType}</p>
            <StatusBadge
              tone={record.status === "APPROVED" ? "success" : record.status === "REJECTED" ? "danger" : "warning"}
            >
              {record.status === "PENDING" && t("verification_pending")}
              {record.status === "APPROVED" && t("verification_approved")}
              {record.status === "REJECTED" && t("verification_rejected")}
            </StatusBadge>
          </div>
          {record.reviewNote && <p className="mt-2 text-sm text-sand-600">"{record.reviewNote}"</p>}
        </Card>
      )}

      <Card>
        <label className="mb-1 block text-sm text-sand-500">Document type</label>
        <select
          value={documentType}
          onChange={(e) => setDocumentType(e.target.value)}
          className="input mb-3"
        >
          <option>National ID</option>
          <option>Driving License</option>
          <option>Passport</option>
        </select>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,application/pdf"
          onChange={handleFileChange}
          className="hidden"
          id="document-upload"
        />
        <label htmlFor="document-upload" className="btn-primary flex w-full cursor-pointer items-center justify-center gap-2">
          <UploadCloud size={18} strokeWidth={2} />
          {uploading ? "…" : record ? "Upload New Document" : t("upload_document")}
        </label>
        {error && <p className="mt-2 text-sm text-danger-700">{error}</p>}
      </Card>

      <ReadAloudButton text={t("verification_intro")} />
    </div>
  );
}
