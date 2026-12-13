import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Input, Select } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";

const blankForm = { name: "", email: "", password: "", confirmPassword: "", enrollmentId: "", branch: "", semester: "", employeeId: "", department: "", designation: "", subjectSpecialization: "" };

export default function Register() {
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role") === "teacher" ? "teacher" : "student";
  const { register } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = "Enter a valid college email.";
    if (form.password.length < 8 || !/\d/.test(form.password)) nextErrors.password = "Use at least 8 characters and include a number.";
    if (form.confirmPassword !== form.password) nextErrors.confirmPassword = "Passwords do not match.";
    if (role === "student") {
      if (!form.enrollmentId.trim()) nextErrors.enrollmentId = "Enter your enrollment ID.";
      if (!form.branch) nextErrors.branch = "Choose your department or branch.";
      if (!form.semester) nextErrors.semester = "Choose your semester.";
    } else {
      if (!form.employeeId.trim()) nextErrors.employeeId = "Enter your employee ID.";
      if (!form.department.trim()) nextErrors.department = "Enter your department.";
      if (!form.designation.trim()) nextErrors.designation = "Enter your designation.";
      if (!form.subjectSpecialization.trim()) nextErrors.subjectSpecialization = "Enter your subject specialization.";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    try {
      const details = role === "student"
        ? { name: form.name.trim(), email: form.email, password: form.password, role, enrollmentId: form.enrollmentId.trim(), branch: form.branch, semester: form.semester }
        : { name: form.name.trim(), email: form.email, password: form.password, role, employeeId: form.employeeId.trim(), department: form.department.trim(), designation: form.designation.trim(), subjectSpecialization: form.subjectSpecialization.trim() };
      const result = await register(details);
      if (!result.user) {
        notify(result.message, "success");
        navigate(`/login?role=${role}`);
      } else {
        notify(role === "teacher" ? "Your teacher account is ready." : "Your student account is ready.", "success");
        navigate("/dashboard");
      }
    } catch (error) {
      setErrors({ form: error.message });
    }
  }

  return (
    <div className="auth-page register-page"><section className="auth-card register-card">
      <Link to="/" className="brand auth-brand"><span className="brand-mark">C</span><span>Campus<span className="brand-accent">Quest</span><small>YOUR CAMPUS, IN MOTION</small></span></Link>
      <p className="eyebrow">{role === "teacher" ? "TEACHER REGISTRATION" : "STUDENT REGISTRATION"}</p><h1>Make campus<br /><span>feel a little closer.</span></h1><p className="muted">Create your {role} account to get started.</p>
      <form className="auth-form form-grid" onSubmit={submit} noValidate>
        <Input label="Full name" name="name" placeholder="Your name" autoComplete="name" value={form.name} onChange={change} error={errors.name} required />
        <Input label={role === "teacher" ? "Institutional email" : "College email"} name="email" type="email" placeholder="you@college.edu" autoComplete="email" value={form.email} onChange={change} error={errors.email} required />
        <Input label="Password" name="password" type="password" placeholder="At least 8 characters + a number" autoComplete="new-password" value={form.password} onChange={change} error={errors.password} required minLength={8} />
        <Input label="Confirm password" name="confirmPassword" type="password" placeholder="Enter password again" autoComplete="new-password" value={form.confirmPassword} onChange={change} error={errors.confirmPassword} required />
        {role === "student" ? <>
          <Input label="Enrollment ID" name="enrollmentId" placeholder="Your enrollment ID" value={form.enrollmentId} onChange={change} error={errors.enrollmentId} required />
          <Select label="Department or branch" name="branch" value={form.branch} onChange={change} error={errors.branch} required><option value="">Choose department</option><option>Computer Science</option><option>Information Technology</option><option>Electrical Engineering</option><option>Mechanical Engineering</option><option>Design</option><option>Business</option></Select>
          <Select label="Semester" name="semester" value={form.semester} onChange={change} error={errors.semester} required><option value="">Choose semester</option>{Array.from({ length: 8 }, (_, index) => <option value={String(index + 1)} key={index}>Semester {index + 1}</option>)}</Select>
        </> : <>
          <Input label="Employee ID" name="employeeId" placeholder="Your employee ID" value={form.employeeId} onChange={change} error={errors.employeeId} required />
          <Input label="Department" name="department" placeholder="Your department" value={form.department} onChange={change} error={errors.department} required />
          <Input label="Designation" name="designation" placeholder="Your designation" value={form.designation} onChange={change} error={errors.designation} required />
          <Input label="Subject specialization" name="subjectSpecialization" placeholder="Subject or specialization" value={form.subjectSpecialization} onChange={change} error={errors.subjectSpecialization} required />
        </>}
        {errors.form && <p className="field-error field-full" role="alert">{errors.form}</p>}
        <Button type="submit" className="full-button field-full">Create {role} account →</Button>
      </form>
      <p className="auth-switch">Already have an account? <Link to={`/login?role=${role}`}>Sign in</Link></p><p className="auth-switch"><Link to="/">Back to role selection</Link></p>
    </section></div>
  );
}
