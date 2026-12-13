import { supabase } from "./supabaseClient";

function mapReport(report) {
  return { ...report, id: report.id, createdBy: report.created_by };
}

export async function getReports() {
  const { data, error } = await supabase
    .from("lost_found_reports")
    .select("*")
    .order("date", { ascending: false });
  if (error) throw new Error(`Unable to load Lost & Found reports: ${error.message}`);
  return (data || []).map(mapReport);
}

export async function saveReport(report) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(`Unable to verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in to create or update a Lost & Found report.");
  const payload = {
    title: report.title,
    status: report.status,
    category: report.category,
    description: report.description,
    date: report.date,
    location: report.location,
    contact: report.contact,
    created_by: user.id,
  };
  const query = report.id?.startsWith("r-")
    ? supabase.from("lost_found_reports").insert(payload).select()
    : supabase.from("lost_found_reports").update(payload).eq("id", report.id).eq("created_by", user.id).select("id");
  const { data, error } = await query;
  if (error) throw new Error(`Unable to save the report: ${error.message}`);
  if (!data?.length) throw new Error("Report not found or not created by your account.");
  return getReports();
}

export async function removeReport(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(`Unable to verify your account: ${authError.message}`);
  if (!user) throw new Error("Sign in to delete a Lost & Found report.");
  const { data, error } = await supabase
    .from("lost_found_reports")
    .delete()
    .eq("id", id)
    .eq("created_by", user.id)
    .select("id");
  if (error) throw new Error(`Unable to delete the report: ${error.message}`);
  if (!data?.length) throw new Error("Report not found or not created by your account.");
  return getReports();
}
