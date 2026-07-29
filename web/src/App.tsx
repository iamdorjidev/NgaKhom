import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./lib/auth";
import { BottomNav } from "./components/BottomNav";
import { Onboarding } from "./pages/Onboarding";
import { Home } from "./pages/Home";
import { PostJob } from "./pages/PostJob";
import { JobDetails } from "./pages/JobDetails";
import { MyJobs } from "./pages/MyJobs";
import { Profile } from "./pages/Profile";
import { Verification } from "./pages/Verification";
import { AdminDashboard } from "./pages/admin/AdminDashboard";
import { OnboardWorker } from "./pages/agent/OnboardWorker";
import { OfflineBanner } from "./components/OfflineBanner";

export function App() {
  const { user } = useAuth();

  if (!user) return <Onboarding />;

  // Admin is a separate, desktop-oriented staff persona — no icon-first bottom nav.
  if (user.roles.includes("ADMIN")) return <AdminDashboard />;

  return (
    <div className="pb-16 lg:pb-0 lg:pl-64">
      <OfflineBanner />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/post-job" element={<PostJob />} />
        <Route path="/jobs/:id" element={<JobDetails />} />
        <Route path="/my-jobs" element={<MyJobs />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/verification" element={<Verification />} />
        {user.roles.includes("AGENT") && <Route path="/onboard-worker" element={<OnboardWorker />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <BottomNav />
    </div>
  );
}
