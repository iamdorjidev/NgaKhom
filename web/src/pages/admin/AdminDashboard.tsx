import { useEffect, useState } from "react";
import { api, assetUrl } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { StatTile } from "../../components/charts/StatTile";
import { LineChart } from "../../components/charts/LineChart";
import { BarChart } from "../../components/charts/BarChart";
import { chart } from "../../components/charts/palette";

interface Overview {
  activeJobs: number;
  totalJobs: number;
  fillRate: number;
  totalWorkers: number;
  totalEmployers: number;
  paymentVolumeByCurrency: { currency: string; total: number }[];
  signupSeries: { date: string; workers: number; employers: number }[];
  paymentSeries: { date: string; amount: number }[];
}

interface Dispute {
  id: string;
  amount: string | number;
  currency: string;
  disputeReason: string | null;
  job: { id: string; title: string; employer: { id: string; name: string } };
}

interface Agent {
  id: string;
  name: string;
  phone: string;
  locationName: string;
  agentVerified: boolean;
}

interface CategoryCount {
  category: string;
  count: number;
}

interface AdminJob {
  id: string;
  title: string;
  category: string;
  status: string;
  workersNeeded: number;
  startDate: string;
  employer: { name: string; locationName: string };
}

interface IdentityVerificationRow {
  id: string;
  documentUrl: string;
  documentType: string;
  createdAt: string;
  user: { id: string; name: string; phone: string; locationName: string };
}

type Tab = "overview" | "disputes" | "agents" | "jobs" | "verifications";

const TABS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "disputes", label: "Disputes" },
  { key: "agents", label: "Agents" },
  { key: "jobs", label: "Jobs" },
  { key: "verifications", label: "Verifications" },
];

export function AdminDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");

  return (
    <div className="min-h-screen bg-sand-50">
      <header className="flex items-center justify-between border-b border-sand-200 bg-white px-6 py-4 shadow-soft">
        <div>
          <h1 className="text-lg font-bold text-sand-900">NgaKhom Admin</h1>
          <p className="text-xs text-sand-500">{user?.name}</p>
        </div>
        <button className="min-h-tap rounded-xl px-3 text-sm text-sand-500 underline transition active:bg-sand-100" onClick={logout}>
          Log out
        </button>
      </header>

      <nav className="flex gap-1 border-b border-sand-200 bg-white px-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`min-h-tap rounded-t-xl border-b-2 px-4 text-sm font-medium transition ${
              tab === t.key ? "border-brand-600 bg-brand-50 text-brand-700" : "border-transparent text-sand-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="mx-auto max-w-5xl p-6">
        {tab === "overview" && <OverviewTab />}
        {tab === "disputes" && <DisputesTab />}
        {tab === "agents" && <AgentsTab />}
        {tab === "jobs" && <JobsTab />}
        {tab === "verifications" && <VerificationsTab />}
      </main>
    </div>
  );
}

function OverviewTab() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Overview>("/admin/analytics/overview").then(setData).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="text-danger-700">{error}</p>;
  if (!data) return <p className="text-sand-500">Loading…</p>;

  const totalPaymentVolume = data.paymentVolumeByCurrency.map((p) => `${p.currency} ${p.total.toLocaleString()}`).join(", ") || "—";

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatTile label="Active jobs" value={String(data.activeJobs)} hint={`${data.totalJobs} total`} />
        <StatTile label="Fill rate" value={`${Math.round(data.fillRate * 100)}%`} hint="filled or completed" />
        <StatTile label="Workers" value={data.totalWorkers.toLocaleString()} />
        <StatTile label="Employers" value={data.totalEmployers.toLocaleString()} />
      </div>

      <StatTile label="Confirmed payment volume (all time)" value={totalPaymentVolume} />

      <LineChart
        title="Signups — last 30 days"
        labels={data.signupSeries.map((s) => s.date.slice(5))}
        series={[
          { name: "Workers", color: chart.series1, data: data.signupSeries.map((s) => s.workers) },
          { name: "Employers", color: chart.series2, data: data.signupSeries.map((s) => s.employers) },
        ]}
      />

      <LineChart
        title="Confirmed payment volume — last 30 days (BTN)"
        labels={data.paymentSeries.map((s) => s.date.slice(5))}
        series={[{ name: "Payment volume", color: chart.series1, data: data.paymentSeries.map((s) => s.amount) }]}
        formatValue={(v) => v.toLocaleString()}
      />
    </div>
  );
}

function DisputesTab() {
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [note, setNote] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  function load() {
    api<Dispute[]>("/admin/disputes").then(setDisputes).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function resolve(id: string, status: "CONFIRMED" | "PENDING") {
    const resolutionNote = note[id]?.trim();
    if (!resolutionNote) {
      setError("Add a resolution note before resolving a dispute.");
      return;
    }
    setError(null);
    await api(`/admin/disputes/${id}/resolve`, { method: "PATCH", body: JSON.stringify({ status, resolutionNote }) });
    load();
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-sand-900">Disputed payments ({disputes.length})</h2>
      {error && <p className="text-sm text-danger-700">{error}</p>}
      {disputes.map((d) => (
        <div key={d.id} className="rounded-card border border-sand-200 bg-white p-4 shadow-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-medium text-sand-900">{d.job.title}</p>
              <p className="text-sm text-sand-500">Employer: {d.job.employer.name}</p>
              <p className="mt-1 text-lg font-semibold" style={{ color: chart.statusCritical }}>
                {d.currency} {d.amount}
              </p>
              {d.disputeReason && <p className="mt-1 text-sm text-sand-600">"{d.disputeReason}"</p>}
            </div>
          </div>
          <textarea
            placeholder="Resolution note (required)"
            value={note[d.id] ?? ""}
            onChange={(e) => setNote((prev) => ({ ...prev, [d.id]: e.target.value }))}
            className="input mt-3 min-h-tap py-2 text-sm"
          />
          <div className="mt-2 flex gap-2">
            <button className="min-h-tap rounded-xl bg-success-600 px-3 text-sm text-white transition" onClick={() => resolve(d.id, "CONFIRMED")}>
              Confirm payment was made
            </button>
            <button className="min-h-tap rounded-xl bg-sand-200 px-3 text-sm text-sand-700 transition" onClick={() => resolve(d.id, "PENDING")}>
              Reset to pending
            </button>
          </div>
        </div>
      ))}
      {disputes.length === 0 && <p className="text-sand-500">No open disputes.</p>}
    </div>
  );
}

function AgentsTab() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [error, setError] = useState<string | null>(null);

  function load() {
    api<Agent[]>("/admin/agents").then(setAgents).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function verify(id: string) {
    await api(`/admin/users/${id}/verify-agent`, { method: "PATCH" });
    load();
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-sand-900">Local agents ({agents.length})</h2>
      {error && <p className="text-sm text-danger-700">{error}</p>}
      <div className="overflow-hidden rounded-card border border-sand-200 bg-white shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-sand-50 text-left text-sand-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Phone</th>
              <th className="px-4 py-2">Location</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.id} className="border-t border-sand-100">
                <td className="px-4 py-2 font-medium text-sand-900">{a.name}</td>
                <td className="px-4 py-2 text-sand-500">{a.phone}</td>
                <td className="px-4 py-2 text-sand-500">{a.locationName}</td>
                <td className="px-4 py-2">
                  {a.agentVerified ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-xs font-medium"
                      style={{ color: chart.statusGood }}
                    >
                      ● Verified
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-warning-50 px-2.5 py-1 text-xs font-medium"
                      style={{ color: chart.statusWarning }}
                    >
                      ● Pending
                    </span>
                  )}
                </td>
                <td className="px-4 py-2 text-right">
                  {!a.agentVerified && (
                    <button className="min-h-tap rounded-xl bg-brand-600 px-3 text-xs font-medium text-white transition" onClick={() => verify(a.id)}>
                      Verify
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {agents.length === 0 && <p className="p-4 text-sand-500">No agents registered yet.</p>}
      </div>
    </div>
  );
}

function JobsTab() {
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<CategoryCount[]>("/admin/jobs/categories").then(setCategories).catch((err) => setError(err.message));
    api<AdminJob[]>("/admin/jobs").then(setJobs).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="text-danger-700">{error}</p>;

  return (
    <div className="flex flex-col gap-6">
      <BarChart title="Jobs by category" data={categories.map((c) => ({ label: c.category, value: c.count }))} />

      <div className="overflow-hidden rounded-card border border-sand-200 bg-white shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-sand-50 text-left text-sand-500">
            <tr>
              <th className="px-4 py-2">Title</th>
              <th className="px-4 py-2">Employer</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Workers</th>
              <th className="px-4 py-2">Start</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id} className="border-t border-sand-100">
                <td className="px-4 py-2 font-medium text-sand-900">{j.title}</td>
                <td className="px-4 py-2 text-sand-500">
                  {j.employer.name} · {j.employer.locationName}
                </td>
                <td className="px-4 py-2 text-sand-500">{j.status}</td>
                <td className="px-4 py-2 text-sand-500">{j.workersNeeded}</td>
                <td className="px-4 py-2 text-sand-500">{new Date(j.startDate).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {jobs.length === 0 && <p className="p-4 text-sand-500">No jobs posted yet.</p>}
      </div>
    </div>
  );
}

function VerificationsTab() {
  const [records, setRecords] = useState<IdentityVerificationRow[]>([]);
  const [note, setNote] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  function load() {
    api<IdentityVerificationRow[]>("/admin/identity-verifications").then(setRecords).catch((err) => setError(err.message));
  }

  useEffect(load, []);

  async function review(id: string, status: "APPROVED" | "REJECTED") {
    const reviewNote = note[id]?.trim();
    if (!reviewNote) {
      setError("Add a review note before approving or rejecting.");
      return;
    }
    setError(null);
    await api(`/admin/identity-verifications/${id}/review`, { method: "PATCH", body: JSON.stringify({ status, reviewNote }) });
    load();
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-sand-900">ID verifications pending review ({records.length})</h2>
      {error && <p className="text-sm text-danger-700">{error}</p>}
      {records.map((r) => (
        <div key={r.id} className="flex gap-4 rounded-card border border-sand-200 bg-white p-4 shadow-card">
          <a href={assetUrl(r.documentUrl)} target="_blank" rel="noreferrer" className="shrink-0">
            <img src={assetUrl(r.documentUrl)} alt={r.documentType} className="h-24 w-24 rounded-xl border border-sand-200 object-cover" />
          </a>
          <div className="flex-1">
            <p className="font-medium text-sand-900">{r.user.name}</p>
            <p className="text-sm text-sand-500">
              {r.user.phone} · {r.user.locationName} · {r.documentType}
            </p>
            <textarea
              placeholder="Review note (required)"
              value={note[r.id] ?? ""}
              onChange={(e) => setNote((prev) => ({ ...prev, [r.id]: e.target.value }))}
              className="input mt-2 min-h-tap py-2 text-sm"
            />
            <div className="mt-2 flex gap-2">
              <button className="min-h-tap rounded-xl bg-success-600 px-3 text-sm text-white transition" onClick={() => review(r.id, "APPROVED")}>
                Approve
              </button>
              <button className="min-h-tap rounded-xl bg-danger-600 px-3 text-sm text-white transition" onClick={() => review(r.id, "REJECTED")}>
                Reject
              </button>
            </div>
          </div>
        </div>
      ))}
      {records.length === 0 && <p className="text-sand-500">No verifications pending review.</p>}
    </div>
  );
}
