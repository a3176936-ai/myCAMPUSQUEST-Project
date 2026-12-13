import { Link } from "react-router-dom";

export default function Welcome() {
  return (
    <div className="auth-page">
      <section className="auth-card welcome-card">
        <Link to="/" className="brand auth-brand"><span className="brand-mark">C</span><span>Campus<span className="brand-accent">Quest</span><small>YOUR CAMPUS, IN MOTION</small></span></Link>
        <p className="eyebrow">WELCOME TO CAMPUSQUEST</p>
        <h1>Welcome to<br /><span>CampusQuest</span></h1>
        <p className="muted">Your campus, your community, your journey.</p>
        <div className="welcome-role-list">
          <section className="welcome-role">
            <div><p className="eyebrow">STUDENT</p><h2>Explore your campus</h2></div>
            <Link className="button button-primary full-button" to="/login?role=student">Continue as Student <span>→</span></Link>
            <Link className="text-link" to="/login?role=student">Student Login</Link>
            <Link className="text-link" to="/register?role=student">Student Registration</Link>
          </section>
          <section className="welcome-role">
            <div><p className="eyebrow">TEACHER</p><h2>Support your students</h2></div>
            <Link className="button button-secondary full-button" to="/login?role=teacher">Continue as Teacher <span>→</span></Link>
            <Link className="text-link" to="/login?role=teacher">Teacher Login</Link>
            <Link className="text-link" to="/register?role=teacher">Teacher Registration</Link>
          </section>
        </div>
        <p className="auth-switch"><Link to="/teacher-approval">Teacher account approval</Link></p>
      </section>
    </div>
  );
}