import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import { api } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useOnline, useOfflineQueue } from "../lib/useOnline";
import { enqueue } from "../lib/offlineQueue";
import { ReadAloudButton } from "../components/ReadAloudButton";
import { StatusBadge } from "../components/StatusBadge";

interface Shift {
  id: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  attendanceStatus: "SCHEDULED" | "PRESENT" | "ABSENT";
  job: { id: string; title: string; locationName: string };
}

interface EmployerJob {
  id: string;
  title: string;
  status: string;
  workersNeeded: number;
  startDate: string;
}

interface WorkerPayment {
  id: string;
  amount: string | number;
  currency: string;
  status: "PENDING" | "MARKED_PAID" | "CONFIRMED" | "DISPUTED";
  disputeReason?: string | null;
  job: { id: string; title: string };
}

// My Shifts: large date tiles, simple clock-in/clock-out.
export function MyJobs() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isEmployer = user?.roles.includes("EMPLOYER");
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employerJobs, setEmployerJobs] = useState<EmployerJob[]>([]);
  const [payments, setPayments] = useState<WorkerPayment[]>([]);
  const [disputingId, setDisputingId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState("");
  const online = useOnline();
  const queue = useOfflineQueue();

  function isPendingSync(shiftId: string, action: "clock-in" | "clock-out"): boolean {
    return queue.some((q) => q.path === `/shifts/${shiftId}/${action}`);
  }

  useEffect(() => {
    if (isEmployer) {
      api<EmployerJob[]>("/jobs/mine").then(setEmployerJobs).catch(() => {});
    } else {
      api<Shift[]>("/me/shifts").then(setShifts).catch(() => {});
      api<WorkerPayment[]>("/me/payments").then(setPayments).catch(() => {});
    }
  }, [isEmployer]);

  async function confirmPayment(paymentId: string) {
    const updated = await api<WorkerPayment>(`/payments/${paymentId}/confirm`, { method: "PATCH" });
    setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, ...updated } : p)));
  }

  async function submitDispute(paymentId: string) {
    if (!disputeReason.trim()) return;
    const updated = await api<WorkerPayment>(`/payments/${paymentId}/dispute`, {
      method: "PATCH",
      body: JSON.stringify({ reason: disputeReason }),
    });
    setPayments((prev) => prev.map((p) => (p.id === paymentId ? { ...p, ...updated } : p)));
    setDisputingId(null);
    setDisputeReason("");
  }

  // Clock-in/out must keep working with no signal — the whole point of caching this
  // screen offline. Queue the action and update the UI optimistically; the queue
  // flushes automatically once the browser fires its "online" event.
  async function clockIn(shiftId: string) {
    if (!online) {
      enqueue({ method: "PATCH", path: `/shifts/${shiftId}/clock-in`, description: "Clock in" });
      setShifts((prev) =>
        prev.map((s) => (s.id === shiftId ? { ...s, clockIn: new Date().toISOString(), attendanceStatus: "PRESENT" } : s))
      );
      return;
    }
    const updated = await api<Shift>(`/shifts/${shiftId}/clock-in`, { method: "PATCH" });
    setShifts((prev) => prev.map((s) => (s.id === shiftId ? updated : s)));
  }

  async function clockOut(shiftId: string) {
    if (!online) {
      enqueue({ method: "PATCH", path: `/shifts/${shiftId}/clock-out`, description: "Clock out" });
      setShifts((prev) => prev.map((s) => (s.id === shiftId ? { ...s, clockOut: new Date().toISOString() } : s)));
      return;
    }
    const updated = await api<Shift>(`/shifts/${shiftId}/clock-out`, { method: "PATCH" });
    setShifts((prev) => prev.map((s) => (s.id === shiftId ? updated : s)));
  }

  return (
    <div className="mx-auto max-w-md p-4 pb-24 sm:max-w-2xl md:max-w-4xl lg:max-w-6xl lg:pb-10">
      <h1 className="mb-4 text-2xl font-bold tracking-tight text-sand-900">{t("my_shifts")}</h1>

      {isEmployer ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {employerJobs.map((job) => (
            <div key={job.id} className="rounded-card border border-sand-200 bg-white p-4 shadow-card">
              <p className="font-semibold text-sand-900">{job.title}</p>
              <p className="text-sm text-sand-500">
                {new Date(job.startDate).toLocaleDateString()} · {job.workersNeeded} workers · {job.status}
              </p>
            </div>
          ))}
          {employerJobs.length === 0 && <p className="text-sand-500">You haven't posted any jobs yet.</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shifts.map((shift) => (
              <div key={shift.id} className="rounded-card border border-sand-200 bg-white p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-sand-900">
                      {new Date(shift.date).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}
                    </p>
                    <p className="text-sm text-sand-500">{shift.job.title}</p>
                  </div>
                  <StatusBadge
                    tone={shift.attendanceStatus === "PRESENT" ? "success" : shift.attendanceStatus === "ABSENT" ? "danger" : "neutral"}
                  >
                    {shift.attendanceStatus}
                  </StatusBadge>
                </div>
                <div className="mt-3 flex gap-2">
                  <button className="btn-secondary flex-1" disabled={!!shift.clockIn} onClick={() => clockIn(shift.id)}>
                    {t("clock_in")}
                  </button>
                  <button className="btn-primary flex-1" disabled={!shift.clockIn || !!shift.clockOut} onClick={() => clockOut(shift.id)}>
                    {t("clock_out")}
                  </button>
                </div>
                {(isPendingSync(shift.id, "clock-in") || isPendingSync(shift.id, "clock-out")) && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-warning-700">
                    <Clock size={13} strokeWidth={2} /> Saved offline — will sync automatically
                  </p>
                )}
              </div>
            ))}
            {shifts.length === 0 && <p className="text-sand-500">No shifts scheduled yet.</p>}
          </div>

          <h2 className="mt-4 text-xl font-bold tracking-tight text-sand-900">{t("payments")}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {payments.map((p) => (
              <div key={p.id} className="rounded-card border border-sand-200 bg-white p-4 shadow-card">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-sand-900">{p.job.title}</p>
                  <p className="text-lg font-bold text-brand-700">
                    {p.currency} {p.amount}
                  </p>
                </div>

                {p.status === "PENDING" && <p className="mt-1 text-sm text-sand-500">{t("payment_pending")}</p>}
                {p.status === "CONFIRMED" && (
                  <p className="mt-1 flex items-center gap-1 text-sm text-success-700">
                    <CheckCircle2 size={15} strokeWidth={2} /> {t("payment_confirmed")}
                  </p>
                )}
                {p.status === "DISPUTED" && (
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-danger-700">
                    <AlertTriangle size={15} strokeWidth={2} className="mt-0.5 shrink-0" />
                    <span>
                      {t("payment_disputed")}
                      {p.disputeReason && <span className="block text-xs text-sand-500">"{p.disputeReason}"</span>}
                    </span>
                  </p>
                )}

                {p.status === "MARKED_PAID" && (
                  <div className="mt-2 flex flex-col gap-2">
                    <button className="btn-primary w-full" onClick={() => confirmPayment(p.id)}>
                      {t("confirm_payment")}
                    </button>
                    {disputingId === p.id ? (
                      <div className="flex flex-col gap-2">
                        <textarea
                          autoFocus
                          value={disputeReason}
                          onChange={(e) => setDisputeReason(e.target.value)}
                          placeholder={t("dispute_reason_placeholder")}
                          className="input min-h-tap py-2 text-sm"
                        />
                        <div className="flex gap-2">
                          <button className="btn-secondary flex-1" onClick={() => submitDispute(p.id)}>
                            {t("submit_dispute")}
                          </button>
                          <button
                            className="btn-ghost flex-1"
                            onClick={() => {
                              setDisputingId(null);
                              setDisputeReason("");
                            }}
                          >
                            {t("cancel")}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button className="btn-ghost text-danger-700 underline" onClick={() => setDisputingId(p.id)}>
                        {t("not_received")}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {payments.length === 0 && <p className="text-sand-500">No payments recorded yet.</p>}
          </div>
        </div>
      )}

      <ReadAloudButton text={t("my_shifts")} />
    </div>
  );
}
