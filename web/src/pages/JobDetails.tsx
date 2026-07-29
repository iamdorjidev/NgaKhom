import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { MapPin, Users, Handshake, Send, AlertTriangle } from "lucide-react";
import { api, wsUrl } from "../lib/api";
import { useAuth } from "../lib/auth";
import { ReadAloudButton } from "../components/ReadAloudButton";
import { StatusBadge } from "../components/StatusBadge";
import { Avatar } from "../components/Avatar";
import { categoryIcon } from "../lib/categoryIcons";

interface JobDetail {
  id: string;
  title: string;
  category: string;
  experienceLevel: "NO_EXPERIENCE_NEEDED" | "SKILLED";
  workersNeeded: number;
  payAmount: string | number;
  payCurrency: string;
  payType: string;
  locationName: string;
  description?: string | null;
  status: string;
  employer: { id: string; name: string; locationName: string };
  applications: { id: string; workerId: string; status: string }[];
}

interface Application {
  id: string;
  status: string;
  worker: {
    id: string;
    name: string;
    vouchCount: number;
    vouchedByMe: boolean;
    workerProfile?: { reliabilityStars: number } | null;
  };
}

interface Message {
  id: string;
  content: string;
  sender: { id: string; name: string };
}

interface Payment {
  id: string;
  workerId: string;
  amount: string | number;
  currency: string;
  method: "CASH" | "DIGITAL";
  status: "PENDING" | "MARKED_PAID" | "CONFIRMED" | "DISPUTED";
  disputeReason?: string | null;
}

export function JobDetails() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { user } = useAuth();
  const [job, setJob] = useState<JobDetail | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [vouchedIds, setVouchedIds] = useState<Set<string>>(new Set());
  const [applied, setApplied] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);

  const isEmployer = job?.employer.id === user?.id;
  const hasAcceptedApplication = job?.applications.some((a) => a.workerId === user?.id && a.status === "ACCEPTED");

  useEffect(() => {
    if (!id) return;
    api<JobDetail>(`/jobs/${id}`).then(setJob).catch((err) => setError(err.message));
    api<Message[]>(`/jobs/${id}/messages`).then(setMessages).catch(() => {});
  }, [id]);

  useEffect(() => {
    if (!id || (!isEmployer && !hasAcceptedApplication)) return;
    const socket = new WebSocket(wsUrl(id));
    socket.onmessage = (event) => setMessages((prev) => [...prev, JSON.parse(event.data)]);
    socketRef.current = socket;
    return () => socket.close();
  }, [id, isEmployer, hasAcceptedApplication]);

  useEffect(() => {
    if (!id || !isEmployer) return;
    api<Application[]>(`/jobs/${id}/applications`).then((apps) => {
      setApplications(apps);
      setVouchedIds(new Set(apps.filter((a) => a.worker.vouchedByMe).map((a) => a.worker.id)));
    }).catch(() => {});
    api<Payment[]>(`/jobs/${id}/payments`).then(setPayments).catch(() => {});
  }, [id, isEmployer]);

  async function recordPayment(workerId: string) {
    if (!id || !job) return;
    const payment = await api<Payment>(`/jobs/${id}/payments`, {
      method: "POST",
      body: JSON.stringify({ workerId, amount: Number(job.payAmount), currency: job.payCurrency, method: "CASH" }),
    });
    setPayments((prev) => [...prev, payment]);
  }

  async function markPaid(paymentId: string) {
    const updated = await api<Payment>(`/payments/${paymentId}/mark-paid`, { method: "PATCH" });
    setPayments((prev) => prev.map((p) => (p.id === paymentId ? updated : p)));
  }

  async function vouch(workerId: string) {
    try {
      await api(`/users/${workerId}/vouch`, { method: "POST" });
      setApplications((prev) =>
        prev.map((a) => (a.worker.id === workerId ? { ...a, worker: { ...a.worker, vouchCount: a.worker.vouchCount + 1 } } : a))
      );
    } catch {
      // Already vouched (or otherwise rejected) — either way, stop offering the button again.
    }
    setVouchedIds((prev) => new Set(prev).add(workerId));
  }

  async function apply() {
    if (!id) return;
    try {
      await api(`/jobs/${id}/apply`, { method: "POST" });
      setApplied(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply");
    }
  }

  async function decide(applicationId: string, status: "ACCEPTED" | "REJECTED") {
    const updated = await api<Application>(`/applications/${applicationId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setApplications((prev) => prev.map((a) => (a.id === applicationId ? { ...a, status: updated.status } : a)));
  }

  async function sendMessage() {
    if (!id || !draft.trim()) return;
    await api(`/jobs/${id}/messages`, { method: "POST", body: JSON.stringify({ content: draft }) });
    setDraft("");
  }

  if (!job) return <div className="p-6 text-sand-500">{error ?? "Loading…"}</div>;

  const canChat = isEmployer || hasAcceptedApplication;
  const CategoryIcon = categoryIcon(job.category);

  return (
    <div className="mx-auto max-w-md p-4 pb-24 sm:max-w-2xl md:max-w-3xl lg:pb-10">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
          <CategoryIcon size={24} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-sand-900">{job.title}</h1>
          <p className="mt-1 flex items-center gap-3 text-sm text-sand-500">
            <span className="flex items-center gap-1">
              <MapPin size={15} strokeWidth={2} /> {job.locationName}
            </span>
            <span className="flex items-center gap-1">
              <Users size={15} strokeWidth={2} /> {job.workersNeeded}
            </span>
          </p>
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold text-brand-700">
        {job.payCurrency} {job.payAmount}
      </p>
      {job.description && <p className="mt-3 text-sand-700">{job.description}</p>}

      {!isEmployer && (
        <button className="btn-primary mt-4 w-full" disabled={applied || job.status !== "OPEN"} onClick={apply}>
          {applied ? t("applied") : t("apply")}
        </button>
      )}

      {isEmployer && (
        <div className="mt-6">
          <h2 className="mb-2 text-lg font-semibold tracking-tight text-sand-900">Applicants ({applications.length})</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {applications.map((a) => {
              const payment = payments.find((p) => p.workerId === a.worker.id);
              return (
                <div key={a.id} className="rounded-card border border-sand-200 bg-white p-3 shadow-card">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={a.worker.name} size="sm" />
                      <div>
                        <p className="font-medium text-sand-900">{a.worker.name}</p>
                        <p className="text-xs text-sand-500">{a.status}</p>
                      </div>
                    </div>
                    {a.status === "PENDING" && (
                      <div className="flex gap-2">
                        <button className="min-h-tap rounded-xl bg-success-600 px-3 text-sm text-white" onClick={() => decide(a.id, "ACCEPTED")}>
                          Accept
                        </button>
                        <button className="min-h-tap rounded-xl bg-danger-100 px-3 text-sm text-danger-700" onClick={() => decide(a.id, "REJECTED")}>
                          Reject
                        </button>
                      </div>
                    )}
                  </div>

                  {a.status === "ACCEPTED" && (
                    <div className="mt-2 border-t border-sand-100 pt-2">
                      <div className="mb-2 flex items-center justify-between text-xs text-sand-500">
                        <span>{t("vouched_for", { count: a.worker.vouchCount })}</span>
                        {!vouchedIds.has(a.worker.id) && (
                          <button className="flex items-center gap-1 text-brand-700 underline" onClick={() => vouch(a.worker.id)}>
                            <Handshake size={13} strokeWidth={2} /> {t("vouch")}
                          </button>
                        )}
                      </div>
                      {!payment && (
                        <button className="btn-secondary w-full" onClick={() => recordPayment(a.worker.id)}>
                          {t("record_payment")} ({job.payCurrency} {job.payAmount})
                        </button>
                      )}
                      {payment?.status === "PENDING" && (
                        <button className="btn-primary w-full" onClick={() => markPaid(payment.id)}>
                          {t("mark_as_paid")}
                        </button>
                      )}
                      {payment?.status === "MARKED_PAID" && (
                        <StatusBadge tone="warning">{t("payment_marked_paid")}</StatusBadge>
                      )}
                      {payment?.status === "CONFIRMED" && (
                        <StatusBadge tone="success">{t("payment_confirmed")}</StatusBadge>
                      )}
                      {payment?.status === "DISPUTED" && (
                        <p className="flex items-start gap-1.5 text-sm text-danger-700">
                          <AlertTriangle size={15} strokeWidth={2} className="mt-0.5 shrink-0" />
                          <span>
                            {t("payment_disputed")}
                            {payment.disputeReason && <span className="block text-xs text-sand-500">"{payment.disputeReason}"</span>}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {applications.length === 0 && <p className="text-sand-500">No applicants yet.</p>}
          </div>
        </div>
      )}

      {canChat && (
        <div className="mt-6">
          <h2 className="mb-2 text-lg font-semibold tracking-tight text-sand-900">{t("chat")}</h2>
          <div className="flex max-h-64 flex-col gap-2 overflow-y-auto rounded-card border border-sand-200 bg-white p-3 shadow-card">
            {messages.map((m) => (
              <p key={m.id} className="text-sm text-sand-800">
                <span className="font-semibold text-sand-900">{m.sender.name}: </span>
                {m.content}
              </p>
            ))}
            {messages.length === 0 && <p className="text-sm text-sand-400">No messages yet.</p>}
          </div>
          <div className="mt-2 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              className="input flex-1"
            />
            <button className="btn-primary flex items-center justify-center px-4" onClick={sendMessage} aria-label="Send">
              <Send size={18} strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      <ReadAloudButton
        text={`${job.title}. ${job.payCurrency} ${job.payAmount}. Location: ${job.locationName}. ${job.description ?? ""}`}
      />
    </div>
  );
}
