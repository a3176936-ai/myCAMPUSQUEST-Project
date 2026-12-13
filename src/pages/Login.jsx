import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Input } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") === "teacher" ? "teacher" : "student";
  const { login } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = "Enter a valid email address.";
    if (!password) nextErrors.password = "Enter your password.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try {
      await login(email, password, role);
      notify("Welcome back to CampusQuest.", "success");
      navigate(role === "teacher" ? "/teacher-dashboard" : "/dashboard");
    } catch (error) {
      setErrors({ form: error.message });
    }
  }

  return (
    <div className="auth-page"><div className="auth-decoration" aria-hidden="true"><span>✦</span><i>◌</i></div><section className="auth-card">
      <Link to="/login" className="brand auth-brand"><span className="brand-mark">C</span><span>Campus<span className="brand-accent">Quest</span><small>YOUR CAMPUS, IN MOTION</small></span></Link>
      <p className="eyebrow">{role === "teacher" ? "TEACHER PORTAL" : "STUDENT PORTAL"}</p><h1>Find your next<br /><span>campus moment.</span></h1><p className="muted">Sign in to pick up where your campus story left off.</p>
      <form className="auth-form" onSubmit={submit} noValidate><Input label={role === "teacher" ? "Institutional email" : "College email"} name="email" type="email" placeholder="you@college.edu" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} error={errors.email} required /><Input label="Password" name="password" type="password" placeholder="Enter your password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errors.password} required />{errors.form && <div className="field-error" role="alert"><p>{errors.form}</p>{role === "teacher" && errors.form.toLowerCase().includes("approval") && <Link to="/teacher-approval">Open Teacher account approval</Link>}</div>}<Button type="submit" className="full-button">Sign in <span>→</span></Button></form>
      <p className="auth-switch">New to CampusQuest? <Link to={`/register?role=${role}`}>Create a {role} account</Link></p><p className="auth-switch">Switch portal: <Link to={`/login?role=${role === "teacher" ? "student" : "teacher"}`}>{role === "teacher" ? "Student" : "Teacher"} sign in</Link></p>
    </section><div className="auth-side-copy"><span className="eyebrow">A LITTLE MORE CAMPUS, EVERY DAY</span><h2>Find your people.<br />Build your path.<br /><span>Make it count.</span></h2><p>One space for learning, campus life, and the things you’re working toward.</p></div></div>
  );
}
