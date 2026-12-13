import { useEffect, useMemo, useState } from "react";
import { Button, Card, Input, PageHeading } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { downloadMaterial, listAnnouncements, listDoubts, listMaterials, listTeachers, submitDoubt } from "../services/portalService";

export default function TeachersCorner() {
  const { student } = useAuth();
  const { notify } = useNotifications();
  const [teachers, setTeachers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [teacherSearch, setTeacherSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [question, setQuestion] = useState("");

  async function loadData() {
    try {
      const [teacherList, materialList, announcementList, doubtList] = await Promise.all([
        listTeachers(),
        listMaterials(),
        listAnnouncements(),
        listDoubts(student._id, "student"),
      ]);
      setTeachers(teacherList);
      setMaterials(materialList);
      setAnnouncements(announcementList);
      setDoubts(doubtList);
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadData(); }, []);

  const filteredTeachers = useMemo(() => {
    const search = teacherSearch.trim().toLowerCase();
    return teachers.filter((teacher) => `${teacher.name} ${teacher.department}`.toLowerCase().includes(search));
  }, [teachers, teacherSearch]);
  const subjects = [...new Set(materials.map((material) => material.subject))].sort();
  const semesters = [...new Set(materials.map((material) => material.semester))].sort((a, b) => Number(a) - Number(b));
  const filteredMaterials = materials.filter((material) =>
    (!subjectFilter || material.subject === subjectFilter) && (!semesterFilter || material.semester === semesterFilter),
  );

  async function submitQuestion(event) {
    event.preventDefault();
    try {
      await submitDoubt(teacherId, question, student);
      setQuestion("");
      await loadData();
      notify("Your question was sent to the teacher.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function openMaterial(material) {
    try {
      await downloadMaterial(material);
    } catch (error) {
      notify(error.message, "error");
    }
  }

  return (
    <>
      <PageHeading eyebrow="STUDENT SPACE" title="Teacher’s Corner" description="Meet your teachers, find course resources, and get help with academic questions." />
      <Card className="content-card"><div className="section-heading"><div><p className="eyebrow">FACULTY DIRECTORY</p><h2>Available teachers</h2></div></div>
        <div className="teacher-search"><Input label="Search by teacher or department" name="teacherSearch" placeholder="Name or department" value={teacherSearch} onChange={(event) => setTeacherSearch(event.target.value)} /></div>
        <div className="teacher-grid">{filteredTeachers.map((teacher) => <article className="teacher-card" key={teacher._id}><span className="profile-avatar">{teacher.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><div><h3>{teacher.name}</h3><p className="muted">{teacher.designation} · {teacher.department}</p><small>{teacher.subjectSpecialization}</small></div><Button variant="secondary" onClick={() => { setTeacherId(teacher._id); document.getElementById("doubt-form")?.scrollIntoView({ behavior: "smooth" }); }}>Ask a doubt</Button></article>)}</div>
        {!filteredTeachers.length && <p className="muted activity-empty">{loading ? "Loading teachers…" : "No teachers match this search."}</p>}
      </Card>

      <Card className="content-card activity-card"><div className="section-heading"><div><p className="eyebrow">COURSE RESOURCES</p><h2>Study materials</h2></div></div>
        <div className="toolbar"><label className="field"><span className="field-label">Subject</span><select className="input" value={subjectFilter} onChange={(event) => setSubjectFilter(event.target.value)}><option value="">All subjects</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></label><label className="field"><span className="field-label">Semester</span><select className="input" value={semesterFilter} onChange={(event) => setSemesterFilter(event.target.value)}><option value="">All semesters</option>{semesters.map((semester) => <option key={semester}>{semester}</option>)}</select></label></div>
        <div className="teacher-material-list">{filteredMaterials.map((material) => <article className="portal-row" key={material._id}><div><strong>{material.title}</strong><p>{material.subject} · Semester {material.semester} · {material.teacher?.name}</p><small>{material.description || material.fileName}</small></div><Button variant="secondary" onClick={() => openMaterial(material)}>Open PDF ↗</Button></article>)}</div>
        {!filteredMaterials.length && <p className="muted activity-empty">{loading ? "Loading materials…" : "No study materials match these filters."}</p>}
      </Card>

      <Card className="content-card activity-card"><div className="section-heading"><div><p className="eyebrow">ACADEMIC UPDATES</p><h2>Announcements</h2></div></div>
        {announcements.map((announcement) => <article className="announcement-row" key={announcement._id}><div className="announcement-date">{announcement.importantDate ? new Date(announcement.importantDate).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "UPDATE"}</div><div><h3>{announcement.title}</h3><p>{announcement.description}</p><small>{announcement.teacher?.name}{announcement.importantDate ? ` · Deadline ${new Date(announcement.importantDate).toLocaleDateString()}` : ""}</small></div></article>)}
        {!announcements.length && <p className="muted activity-empty">{loading ? "Loading announcements…" : "There are no announcements yet."}</p>}
      </Card>

      <div className="teacher-corner-columns">
        <Card className="content-card" id="doubt-form"><div className="section-heading"><div><p className="eyebrow">ASK FOR HELP</p><h2>Submit an academic doubt</h2></div></div>
          <form className="auth-form" onSubmit={submitQuestion}><label className="field"><span className="field-label">Teacher</span><select className="input" value={teacherId} onChange={(event) => setTeacherId(event.target.value)} required><option value="">Choose a teacher</option>{teachers.map((teacher) => <option value={teacher._id} key={teacher._id}>{teacher.name} · {teacher.department}</option>)}</select></label><label className="field"><span className="field-label">Your question</span><textarea className="input textarea" value={question} onChange={(event) => setQuestion(event.target.value)} rows={4} required /></label><Button type="submit">Send question</Button></form>
        </Card>
        <Card className="content-card"><div className="section-heading"><div><p className="eyebrow">YOUR QUESTIONS</p><h2>Doubt replies</h2></div></div>
          {doubts.map((doubt) => <article className="student-doubt" key={doubt._id}><div className="doubt-heading"><strong>{doubt.teacher?.name || "Teacher"}</strong><span className={`badge ${doubt.status === "resolved" ? "badge-green" : "badge-orange"}`}>{doubt.status}</span></div><p>{doubt.question}</p>{doubt.reply ? <div className="doubt-reply"><strong>Teacher’s reply</strong><p>{doubt.reply}</p></div> : <small className="muted">Waiting for a reply</small>}</article>)}
          {!doubts.length && <p className="muted activity-empty">Questions you send and teacher replies will appear here.</p>}
        </Card>
      </div>
    </>
  );
}
