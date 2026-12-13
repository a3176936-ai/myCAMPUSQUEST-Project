import { useEffect, useState } from "react";
import { Button, Card, Input, PageHeading } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { addMaterial, deleteAnnouncement as removeAnnouncement, deleteMaterial as removeMaterial, listAnnouncements, listDoubts, listMaterials, replyToDoubt as saveDoubtReply, resolveDoubt as resolveStoredDoubt, saveAnnouncement } from "../services/portalService";

const emptyMaterial = { title: "", description: "", subject: "", semester: "" };
const emptyAnnouncement = { title: "", description: "", importantDate: "" };
const tabs = ["Overview", "Study materials", "Announcements", "Student doubts", "Teacher profile"];

export default function TeacherDashboard() {
  const { user, updateProfile } = useAuth();
  const { notify } = useNotifications();
  const [activeTab, setActiveTab] = useState("Overview");
  const [materials, setMaterials] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [doubts, setDoubts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [materialForm, setMaterialForm] = useState(emptyMaterial);
  const [materialFile, setMaterialFile] = useState(null);
  const [announcementForm, setAnnouncementForm] = useState(emptyAnnouncement);
  const [editingAnnouncement, setEditingAnnouncement] = useState("");
  const [replies, setReplies] = useState({});
  const [profileForm, setProfileForm] = useState({
    name: user.name || "", department: user.department || "", designation: user.designation || "",
    subjectSpecialization: user.subjectSpecialization || "", bio: user.bio || "",
  });

  async function loadData() {
    try {
      const [materialList, announcementList, doubtList] = await Promise.all([
        listMaterials(user._id),
        listAnnouncements(user._id),
        listDoubts(user._id, "teacher"),
      ]);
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

  async function submitMaterial(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!materialFile) return notify("Choose a PDF file to upload.", "error");
    try {
      await addMaterial(materialForm, materialFile, user);
      setMaterialForm(emptyMaterial);
      setMaterialFile(null);
      formElement.reset();
      await loadData();
      notify("Study material uploaded.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function deleteMaterial(id) {
    try {
      await removeMaterial(id, user._id);
      await loadData();
      notify("Study material deleted.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function submitAnnouncement(event) {
    event.preventDefault();
    const wasEditing = Boolean(editingAnnouncement);
    try {
      await saveAnnouncement(announcementForm, user, editingAnnouncement);
      setAnnouncementForm(emptyAnnouncement);
      setEditingAnnouncement("");
      await loadData();
      notify(wasEditing ? "Announcement updated." : "Announcement published.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  function editAnnouncement(announcement) {
    setEditingAnnouncement(announcement._id);
    setAnnouncementForm({
      title: announcement.title, description: announcement.description,
      importantDate: announcement.importantDate ? announcement.importantDate.slice(0, 10) : "",
    });
    setActiveTab("Announcements");
  }

  async function deleteAnnouncement(id) {
    try {
      await removeAnnouncement(id, user._id);
      await loadData();
      notify("Announcement deleted.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function replyToDoubt(id) {
    try {
      await saveDoubtReply(id, replies[id] || "", user._id);
      setReplies((current) => ({ ...current, [id]: "" }));
      await loadData();
      notify("Reply sent to the student.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function resolveDoubt(id) {
    try {
      await resolveStoredDoubt(id, user._id);
      await loadData();
      notify("Question marked as resolved.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    try {
      await updateProfile(profileForm);
      notify("Teacher profile updated.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  }

  const pendingDoubts = doubts.filter((doubt) => doubt.status !== "resolved");

  return (
    <>
      <PageHeading eyebrow="TEACHER SPACE" title={`Welcome, ${user.name.split(" ")[0]}`} description="Manage your academic materials, announcements, and student questions." />
      <div className="portal-tabs" role="tablist" aria-label="Teacher dashboard sections">
        {tabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={activeTab === tab} className={`button ${activeTab === tab ? "button-primary" : "button-secondary"}`} onClick={() => setActiveTab(tab)}>{tab}</button>)}
      </div>
      {activeTab === "Overview" && <>
        <section className="stats-grid">
          <Card className="stat-card"><span className="stat-icon cyan">▤</span><span className="stat-label">UPLOADED MATERIALS</span><strong>{materials.length}</strong><small>PDF study resources</small></Card>
          <Card className="stat-card"><span className="stat-icon purple">◷</span><span className="stat-label">ANNOUNCEMENTS</span><strong>{announcements.length}</strong><small>Academic updates</small></Card>
          <Card className="stat-card"><span className="stat-icon orange">?</span><span className="stat-label">PENDING DOUBTS</span><strong>{pendingDoubts.length}</strong><small>Awaiting resolution</small></Card>
          <Card className="stat-card"><span className="stat-icon green">✓</span><span className="stat-label">RESOLVED DOUBTS</span><strong>{doubts.length - pendingDoubts.length}</strong><small>Questions answered</small></Card>
        </section>
        <Card className="content-card activity-card"><div className="section-heading"><div><p className="eyebrow">STUDENT QUESTIONS</p><h2>Recently submitted doubts</h2></div><button className="text-link" type="button" onClick={() => setActiveTab("Student doubts")}>View all →</button></div>
          {pendingDoubts.slice(0, 5).map((doubt) => <div className="portal-row" key={doubt._id}><div><strong>{doubt.student?.name || "Student"}</strong><p>{doubt.question}</p><small>{new Date(doubt.createdAt).toLocaleString()}</small></div><span className="badge badge-orange">Pending</span></div>)}
          {!pendingDoubts.length && <p className="muted activity-empty">There are no pending student questions.</p>}
        </Card>
      </>}
      {activeTab === "Study materials" && <>
        <Card className="content-card portal-form-card"><div className="section-heading"><div><p className="eyebrow">PDF RESOURCES</p><h2>Upload study material</h2></div></div>
          <form className="form-grid" onSubmit={submitMaterial}>
            <Input label="Material title" name="title" value={materialForm.title} onChange={(event) => setMaterialForm({ ...materialForm, title: event.target.value })} required />
            <Input label="Subject" name="subject" value={materialForm.subject} onChange={(event) => setMaterialForm({ ...materialForm, subject: event.target.value })} required />
            <Input label="Semester" name="semester" value={materialForm.semester} onChange={(event) => setMaterialForm({ ...materialForm, semester: event.target.value })} required />
            <label className="field"><span className="field-label">PDF file</span><input className="input file-input" type="file" accept="application/pdf,.pdf" onChange={(event) => setMaterialFile(event.target.files[0] || null)} required /></label>
            <label className="field field-full"><span className="field-label">Description</span><textarea className="input textarea" value={materialForm.description} onChange={(event) => setMaterialForm({ ...materialForm, description: event.target.value })} rows={3} /></label>
            <div className="field-full"><Button type="submit">Upload PDF</Button></div>
          </form>
        </Card>
        <Card className="content-card activity-card"><div className="section-heading"><div><p className="eyebrow">YOUR LIBRARY</p><h2>Uploaded materials</h2></div></div>
          {materials.map((material) => <div className="portal-row" key={material._id}><div><strong>{material.title}</strong><p>{material.subject} · Semester {material.semester}</p><small>{material.description || material.fileName}</small></div><Button variant="danger" onClick={() => deleteMaterial(material._id)}>Delete</Button></div>)}
          {!materials.length && <p className="muted activity-empty">{loading ? "Loading materials…" : "No materials uploaded yet."}</p>}
        </Card>
      </>}
      {activeTab === "Announcements" && <>
        <Card className="content-card portal-form-card"><div className="section-heading"><div><p className="eyebrow">ACADEMIC UPDATES</p><h2>{editingAnnouncement ? "Edit announcement" : "Create announcement"}</h2></div></div>
          <form className="form-grid" onSubmit={submitAnnouncement}>
            <Input label="Title" name="title" value={announcementForm.title} onChange={(event) => setAnnouncementForm({ ...announcementForm, title: event.target.value })} required />
            <Input label="Important date or deadline" name="importantDate" type="date" value={announcementForm.importantDate} onChange={(event) => setAnnouncementForm({ ...announcementForm, importantDate: event.target.value })} />
            <label className="field field-full"><span className="field-label">Description</span><textarea className="input textarea" value={announcementForm.description} onChange={(event) => setAnnouncementForm({ ...announcementForm, description: event.target.value })} rows={4} required /></label>
            <div className="form-actions field-full"><Button type="submit">{editingAnnouncement ? "Save changes" : "Publish announcement"}</Button>{editingAnnouncement && <Button type="button" variant="secondary" onClick={() => { setEditingAnnouncement(""); setAnnouncementForm(emptyAnnouncement); }}>Cancel</Button>}</div>
          </form>
        </Card>
        <Card className="content-card activity-card"><div className="section-heading"><div><p className="eyebrow">YOUR UPDATES</p><h2>Published announcements</h2></div></div>
          {announcements.filter((item) => item.teacher?._id === user._id || item.teacher === user._id).map((item) => <div className="portal-row" key={item._id}><div><strong>{item.title}</strong><p>{item.description}</p><small>{item.importantDate ? `Due ${new Date(item.importantDate).toLocaleDateString()}` : "No important date"}</small></div><div className="portal-actions"><Button variant="secondary" onClick={() => editAnnouncement(item)}>Edit</Button><Button variant="danger" onClick={() => deleteAnnouncement(item._id)}>Delete</Button></div></div>)}
          {!announcements.length && <p className="muted activity-empty">No announcements have been published yet.</p>}
        </Card>
      </>}
      {activeTab === "Student doubts" && <Card className="content-card"><div className="section-heading"><div><p className="eyebrow">STUDENT SUPPORT</p><h2>Student doubts</h2></div></div>
        {doubts.map((doubt) => <article className="doubt-item" key={doubt._id}><div className="doubt-heading"><div><strong>{doubt.student?.name || "Student"}</strong><small>{doubt.student?.branch || "Campus student"} · {new Date(doubt.createdAt).toLocaleString()}</small></div><span className={`badge ${doubt.status === "resolved" ? "badge-green" : "badge-orange"}`}>{doubt.status}</span></div><p>{doubt.question}</p>
          {doubt.reply && <div className="doubt-reply"><strong>Your reply</strong><p>{doubt.reply}</p></div>}
          {doubt.status !== "resolved" && <><label className="field"><span className="field-label">Reply</span><textarea className="input textarea" value={replies[doubt._id] || ""} onChange={(event) => setReplies({ ...replies, [doubt._id]: event.target.value })} rows={3} /></label><div className="portal-actions"><Button onClick={() => replyToDoubt(doubt._id)}>Send reply</Button><Button variant="secondary" onClick={() => resolveDoubt(doubt._id)}>Mark resolved</Button></div></>}
        </article>)}
        {!doubts.length && <p className="muted activity-empty">{loading ? "Loading questions…" : "No questions have been submitted yet."}</p>}
      </Card>}
      {activeTab === "Teacher profile" && <Card className="content-card profile-form-card"><p className="eyebrow">TEACHER PROFILE</p><h2>Edit profile</h2><form className="form-grid" onSubmit={saveProfile}>
        <Input label="Full name" value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} required />
        <Input label="Institutional email" value={user.email} disabled />
        <Input label="Department" value={profileForm.department} onChange={(event) => setProfileForm({ ...profileForm, department: event.target.value })} required />
        <Input label="Designation" value={profileForm.designation} onChange={(event) => setProfileForm({ ...profileForm, designation: event.target.value })} required />
        <Input label="Subject specialization" value={profileForm.subjectSpecialization} onChange={(event) => setProfileForm({ ...profileForm, subjectSpecialization: event.target.value })} required />
        <label className="field field-full"><span className="field-label">About me</span><textarea className="input textarea" value={profileForm.bio} onChange={(event) => setProfileForm({ ...profileForm, bio: event.target.value })} rows={4} /></label>
        <div className="field-full form-actions"><Button type="submit">Save profile</Button></div>
      </form></Card>}
    </>
  );
}
