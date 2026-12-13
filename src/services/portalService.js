import { supabase } from "./supabaseClient";

const MATERIALS_BUCKET = "study-materials";
const MATERIAL_MAX_SIZE = 15 * 1024 * 1024;

function throwIfError(error, prefix) {
  if (error) throw new Error(`${prefix}: ${error.message}`);
}

function mapProfile(profile) {
  return {
    ...profile,
    _id: profile.id,
    enrollmentId: profile.enrollment_id,
    employeeId: profile.employee_id,
    subjectSpecialization: profile.subject_specialization,
    createdAt: profile.created_at,
  };
}

function mapMaterial(material, teachers) {
  const teacher = teachers.get(material.teacher_id);
  return {
    ...material,
    _id: material.id,
    teacherId: material.teacher_id,
    fileName: material.file_name,
    filePath: material.file_path,
    createdAt: material.created_at,
    teacher: teacher ? {
      _id: teacher._id,
      name: teacher.name,
      department: teacher.department,
      subjectSpecialization: teacher.subjectSpecialization,
    } : null,
  };
}

function mapAnnouncement(announcement, teachers) {
  const teacher = teachers.get(announcement.teacher_id);
  return {
    ...announcement,
    _id: announcement.id,
    teacherId: announcement.teacher_id,
    importantDate: announcement.important_date,
    createdAt: announcement.created_at,
    teacher: teacher ? { _id: teacher._id, name: teacher.name, department: teacher.department } : null,
  };
}

function mapDoubt(doubt, people) {
  return {
    ...doubt,
    _id: doubt.id,
    studentId: doubt.student_id,
    teacherId: doubt.teacher_id,
    resolvedAt: doubt.resolved_at,
    createdAt: doubt.created_at,
    student: people.get(doubt.student_id) || null,
    teacher: people.get(doubt.teacher_id) || null,
  };
}

export async function getCurrentProfile(userId) {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();
  throwIfError(error, "Unable to load your account");
  return mapProfile(data);
}

async function signOutRejectedAccount(context) {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(`${context} Sign-out failed: ${error.message}`);
}

export async function registerAccount(details) {
  if (!details || (details.role !== "student" && details.role !== "teacher")) {
    throw new Error("Choose a valid account role: student or teacher.");
  }

  const { data, error } = await supabase.auth.signUp({
    email: details.email.trim().toLowerCase(),
    password: details.password,
    options: {
      data: {
        name: details.name.trim(),
        role: details.role,
        enrollmentId: details.enrollmentId,
        branch: details.branch,
        semester: details.semester,
        employeeId: details.employeeId,
        department: details.department,
        designation: details.designation,
        subjectSpecialization: details.subjectSpecialization,
      },
    },
  });
  if (error) throw new Error(error.message);
  if (!data.session) {
    const message = details.role === "teacher"
      ? "Registration received. Verify your email, then wait for an administrator to approve your teacher account."
      : "Registration received. Check your email to verify your account before signing in.";
    return { message };
  }
  const user = await getCurrentProfile(data.user.id);
  if (user.role !== details.role) {
    await signOutRejectedAccount("The profile role does not match the requested registration role.");
    throw new Error(`Registration created a ${user.role} profile instead of a ${details.role} profile.`);
  }
  if (user.status !== "active") {
    await signOutRejectedAccount(`Your ${user.role} account is not active.`);
    if (user.role !== "teacher") {
      throw new Error("Your account is not active. Contact an administrator for assistance.");
    }
    return { message: "Registration received. An administrator must approve your teacher account before you can sign in." };
  }
  return { user };
}

export async function loginAccount(email, password, role) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw new Error(error.message);
  try {
    const user = await getCurrentProfile(data.user.id);
    if (user.role !== role) throw new Error(`This account is registered as a ${user.role}.`);
    if (user.role === "teacher" && user.status !== "active") {
      throw new Error("This teacher account is awaiting administrator approval.");
    }
    return user;
  } catch (profileError) {
    await signOutRejectedAccount(profileError.message);
    throw profileError;
  }
}

export async function updateAccount(userId, updates) {
  const editable = [
    "name", "branch", "semester", "department", "designation",
    "subject_specialization", "bio",
  ];
  const payload = Object.fromEntries(
    Object.entries(updates)
      .map(([key, value]) => [key === "subjectSpecialization" ? "subject_specialization" : key, value])
      .filter(([key]) => editable.includes(key)),
  );
  const { data, error } = await supabase
    .from("profiles")
    .update(payload)
    .eq("id", userId)
    .select("*")
    .single();
  throwIfError(error, "Unable to update your profile");
  return mapProfile(data);
}

export async function listPendingTeachers() {
  throw new Error("Pending teacher accounts are available only to authorized administrators in the Supabase SQL Editor.");
}

export async function approveTeacher() {
  throw new Error("Teacher approvals must be completed by an administrator in the Supabase SQL Editor.");
}

export async function listTeachers() {
  const { data, error } = await supabase.rpc("get_active_teachers");
  throwIfError(error, "Unable to load teachers");
  return (data || []).map((teacher) => ({
    ...teacher,
    _id: teacher.id,
    subjectSpecialization: teacher.subject_specialization,
  }));
}

export async function listMaterials(teacherId) {
  let query = supabase.from("study_materials").select("*").order("created_at", { ascending: false });
  if (teacherId) query = query.eq("teacher_id", teacherId);
  const [{ data, error }, teachers] = await Promise.all([query, listTeachers()]);
  throwIfError(error, "Unable to load study materials");
  const teacherMap = new Map(teachers.map((teacher) => [teacher._id, teacher]));
  return (data || []).map((item) => mapMaterial(item, teacherMap));
}

export async function addMaterial(details, file, teacher) {
  if (!file || (!file.type.includes("pdf") && !file.name.toLowerCase().endsWith(".pdf"))) {
    throw new Error("Choose a PDF file to upload.");
  }
  if (file.size > MATERIAL_MAX_SIZE) throw new Error("PDF files must be 15 MB or smaller.");
  const filePath = `${teacher._id}/${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(MATERIALS_BUCKET)
    .upload(filePath, file, { contentType: "application/pdf", upsert: false });
  throwIfError(uploadError, "Unable to upload the PDF");

  const { data, error } = await supabase.from("study_materials").insert({
    teacher_id: teacher._id,
    title: details.title.trim(),
    description: details.description.trim(),
    subject: details.subject.trim(),
    semester: details.semester.trim(),
    file_name: file.name,
    file_path: filePath,
  }).select("*").single();
  if (error) {
    const { error: cleanupError } = await supabase.storage.from(MATERIALS_BUCKET).remove([filePath]);
    if (cleanupError) {
      throw new Error(`Unable to save study material: ${error.message}. Uploaded file cleanup failed: ${cleanupError.message}`);
    }
    throw new Error(`Unable to save study material: ${error.message}`);
  }
  const teachers = new Map([[teacher._id, teacher]]);
  return mapMaterial(data, teachers);
}

export async function deleteMaterial(materialId, teacherId) {
  const { data, error } = await supabase
    .from("study_materials")
    .delete()
    .eq("id", materialId)
    .eq("teacher_id", teacherId)
    .select("file_path")
    .maybeSingle();
  throwIfError(error, "Unable to delete study material");
  if (!data) throw new Error("Material not found or not owned by you.");
  const { error: storageError } = await supabase.storage.from(MATERIALS_BUCKET).remove([data.file_path]);
  throwIfError(storageError, "Material record was deleted, but its stored PDF could not be removed");
}

export async function downloadMaterial(material) {
  const { data, error } = await supabase.storage
    .from(MATERIALS_BUCKET)
    .createSignedUrl(material.filePath, 60);
  throwIfError(error, "Unable to open study material");
  const link = document.createElement("a");
  link.href = data.signedUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.click();
}

export async function listAnnouncements(teacherId) {
  let query = supabase.from("announcements").select("*").order("created_at", { ascending: false });
  if (teacherId) query = query.eq("teacher_id", teacherId);
  const [{ data, error }, teachers] = await Promise.all([query, listTeachers()]);
  throwIfError(error, "Unable to load announcements");
  const teacherMap = new Map(teachers.map((teacher) => [teacher._id, teacher]));
  return (data || []).map((item) => mapAnnouncement(item, teacherMap));
}

export async function saveAnnouncement(details, teacher, announcementId = "") {
  const values = {
    teacher_id: teacher._id,
    title: details.title.trim(),
    description: details.description.trim(),
    important_date: details.importantDate || null,
  };
  const query = announcementId
    ? supabase.from("announcements").update(values).eq("id", announcementId).eq("teacher_id", teacher._id)
    : supabase.from("announcements").insert(values);
  const { data, error } = await query.select("*").maybeSingle();
  throwIfError(error, "Unable to save announcement");
  if (!data) throw new Error("Announcement not found or not owned by you.");
  return mapAnnouncement(data, new Map([[teacher._id, teacher]]));
}

export async function deleteAnnouncement(announcementId, teacherId) {
  const { data, error } = await supabase
    .from("announcements")
    .delete()
    .eq("id", announcementId)
    .eq("teacher_id", teacherId)
    .select("id")
    .maybeSingle();
  throwIfError(error, "Unable to delete announcement");
  if (!data) throw new Error("Announcement not found or not owned by you.");
}

export async function listDoubts(userId, role) {
  const filterColumn = role === "teacher" ? "teacher_id" : "student_id";
  const [{ data, error }, { data: relatedProfiles, error: peopleError }, ownProfile] = await Promise.all([
    supabase.from("doubts").select("*").eq(filterColumn, userId).order("created_at", { ascending: false }),
    supabase.rpc("get_doubt_people"),
    getCurrentProfile(userId),
  ]);
  throwIfError(error, "Unable to load academic doubts");
  throwIfError(peopleError, "Unable to load doubt participants");
  const people = new Map((relatedProfiles || []).map((profile) => [profile.id, mapProfile(profile)]));
  people.set(userId, ownProfile);
  return (data || []).map((item) => mapDoubt(item, people));
}

export async function submitDoubt(teacherId, question, student) {
  const teachers = await listTeachers();
  if (!teachers.some((teacher) => teacher._id === teacherId)) throw new Error("Choose an available teacher.");
  const { data, error } = await supabase.from("doubts").insert({
    teacher_id: teacherId,
    student_id: student._id,
    question: question.trim(),
  }).select("id").single();
  throwIfError(error, "Unable to send your question");
  const doubts = await listDoubts(student._id, "student");
  return doubts.find((doubt) => doubt._id === data.id);
}

export async function replyToDoubt(doubtId, reply, teacherId) {
  const { data, error } = await supabase
    .from("doubts")
    .update({ reply: reply.trim() })
    .eq("id", doubtId)
    .eq("teacher_id", teacherId)
    .select("id")
    .maybeSingle();
  throwIfError(error, "Unable to reply to question");
  if (!data) throw new Error("Question not found or not assigned to you.");
}

export async function resolveDoubt(doubtId, teacherId) {
  const { data, error } = await supabase
    .from("doubts")
    .update({ status: "resolved", resolved_at: new Date().toISOString() })
    .eq("id", doubtId)
    .eq("teacher_id", teacherId)
    .select("id")
    .maybeSingle();
  throwIfError(error, "Unable to resolve question");
  if (!data) throw new Error("Question not found or not assigned to you.");
}
