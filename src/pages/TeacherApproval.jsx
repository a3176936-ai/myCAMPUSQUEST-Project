import { Link } from "react-router-dom";
import { Card, PageHeading } from "../components/UI";

export default function TeacherApproval() {
  return (
    <div className="auth-page register-page">
      <section className="auth-card register-card">
        <PageHeading eyebrow="ADMINISTRATOR ACTION REQUIRED" title="Teacher approvals" description="Teacher registrations are stored as pending until an administrator approves them." />
        <Card className="content-card">
          <p>For security, teacher accounts cannot approve themselves from this public app. An administrator must open the Supabase SQL Editor and run this query for the teacher’s institutional email:</p>
          <pre><code>{"update public.profiles\nset status = 'active'\nwhere email = 'teacher@college.edu'\n  and role = 'teacher'\n  and status = 'pending'\nreturning id, email, role, status;"}</code></pre>
          <p className="muted">Replace the example email with the exact registered email and confirm the returned status is active. No returned row means the email does not match a pending teacher. Do not expose a database service-role key in the frontend.</p>
          <Link className="button button-secondary" to="/login?role=teacher">Return to teacher sign in</Link>
        </Card>
      </section>
    </div>
  );
}
