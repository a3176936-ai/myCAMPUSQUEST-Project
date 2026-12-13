import { Link, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./layouts/Layout";
import { useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Academics from "./pages/Academics";
import Timetable from "./pages/Timetable";
import Quests from "./features/quests/Quests";
import Leaderboard from "./pages/Leaderboard";
import Events from "./pages/Events";
import Companies from "./pages/Companies";
import CompanyDetails from "./pages/CompanyDetails";
import LostFound from "./pages/LostFound";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import Welcome from "./pages/Welcome";
import TeacherDashboard from "./pages/TeacherDashboard";
import TeachersCorner from "./pages/TeachersCorner";
import TeacherApproval from "./pages/TeacherApproval";
import SupabaseTest from "./pages/SupabaseTest";
import { PageHeading, Spinner } from "./components/UI";

function ProtectedRoutes({ roles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to={`/login?role=${roles[0]}`} replace />;
  if (user.role === "teacher" && user.status !== "active") {
    return <Navigate to="/teacher-approval" replace />;
  }
  if (!roles.includes(user.role)) return <Navigate to={user.role === "teacher" ? "/teacher-dashboard" : "/dashboard"} replace />;
  return <Outlet />;
}

function NotFound() {
  return <div className="auth-page"><section className="auth-card"><span className="brand-mark">?</span><PageHeading title="Page not found" description="That page is not part of this campus map." /><Link className="button button-primary" to="/dashboard">Back to overview</Link></section></div>;
}

export default function App() {
  const { isAuthenticated, user, loading, authError } = useAuth();
  const location = useLocation();
  const isSupabaseTest = location.pathname === "/supabase-test";

  const home = user?.role === "teacher"
    ? user.status === "active" ? "/teacher-dashboard" : "/teacher-approval"
    : "/dashboard";
  if (!isSupabaseTest && loading) return <Spinner label="Checking your Supabase session" />;
  if (!isSupabaseTest && authError) return <div className="auth-page"><section className="auth-card" role="alert"><PageHeading title="Could not connect your account" description={authError} /><button className="button button-primary" type="button" onClick={() => window.location.reload()}>Retry</button></section></div>;
  return (
    <Routes>
      <Route path="/" element={isAuthenticated ? <Navigate to={home} replace /> : <Welcome />} />
      <Route path="/login" element={isAuthenticated ? <Navigate to={home} replace /> : <Login />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to={home} replace /> : <Register />} />
      <Route path="/teacher-approval" element={<TeacherApproval />} />
      <Route path="/supabase-test" element={<SupabaseTest />} />
      <Route element={<ProtectedRoutes roles={["student"]} />}>
        <Route element={<Layout />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="academics" element={<Academics />} />
          <Route path="timetable" element={<Timetable />} />
          <Route path="quests" element={<Quests />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="events" element={<Events />} />
          <Route path="companies" element={<Companies />} />
          <Route path="companies/:companyId" element={<CompanyDetails />} />
          <Route path="lost-found" element={<LostFound />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          <Route path="teachers-corner" element={<TeachersCorner />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoutes roles={["teacher"]} />}>
        <Route element={<Layout />}>
          <Route path="teacher-dashboard" element={<TeacherDashboard />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
