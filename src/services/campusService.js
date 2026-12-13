import { supabase } from "./supabaseClient";

export async function listEvents() {
  const { data, error } = await supabase.from("events").select("*").order("date");
  if (error) throw new Error(`Unable to load campus events: ${error.message}`);
  return data || [];
}

export async function listCompanies() {
  const { data, error } = await supabase.from("companies").select("*").order("visit_date");
  if (error) throw new Error(`Unable to load company visits: ${error.message}`);
  return (data || []).map((company) => ({
    ...company,
    visitDate: company.visit_date,
    package: company.program,
  }));
}

export async function getCompany(companyId) {
  const { data, error } = await supabase.from("companies").select("*").eq("id", companyId).maybeSingle();
  if (error) throw new Error(`Unable to load company visit: ${error.message}`);
  return data ? {
    ...data,
    visitDate: data.visit_date,
    package: data.program,
  } : null;
}

export async function listSubjects() {
  const { data, error } = await supabase.from("subjects").select("*").order("code");
  if (error) throw new Error(`Unable to load academic subjects: ${error.message}`);
  return data || [];
}

export async function getTimetable() {
  const { data, error } = await supabase
    .from("timetable_entries")
    .select("day,position,class_time,title,room")
    .order("day")
    .order("position");
  if (error) throw new Error(`Unable to load your timetable: ${error.message}`);
  return (data || []).reduce((days, entry) => {
    days[entry.day].push([entry.class_time, entry.title, entry.room]);
    return days;
  }, { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] });
}

export async function listDemoLeaderboardStudents() {
  const { data, error } = await supabase
    .from("leaderboard_demo_students")
    .select("id,name,branch,xp,avatar")
    .order("xp", { ascending: false });
  if (error) throw new Error(`Unable to load the leaderboard: ${error.message}`);
  return data || [];
}

export async function listQuests() {
  const { data, error } = await supabase
    .from("quests")
    .select("id,title,description,category,xp")
    .order("id");
  if (error) throw new Error(`Unable to load campus quests: ${error.message}`);
  return data || [];
}

export async function listEventRegistrations(studentId) {
  const { data, error } = await supabase
    .from("event_registrations")
    .select("event_id")
    .eq("student_id", studentId);
  if (error) throw new Error(`Unable to load your event registrations: ${error.message}`);
  return (data || []).map((registration) => registration.event_id);
}

export async function toggleEventRegistration(eventId, studentId) {
  const { data: registration, error: lookupError } = await supabase
    .from("event_registrations")
    .select("id")
    .eq("event_id", eventId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (lookupError) throw new Error(`Unable to check event registration: ${lookupError.message}`);

  if (registration) {
    const { error } = await supabase
      .from("event_registrations")
      .delete()
      .eq("id", registration.id)
      .eq("student_id", studentId);
    if (error) throw new Error(`Unable to cancel event registration: ${error.message}`);
    return false;
  }

  const { error } = await supabase.from("event_registrations").insert({
    event_id: eventId,
    student_id: studentId,
  });
  if (error) throw new Error(`Unable to register for event: ${error.message}`);
  return true;
}
