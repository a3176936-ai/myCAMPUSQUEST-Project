import { useCallback, useEffect, useState } from "react";
import { Button, Card, PageHeading } from "../components/UI";
import { supabase } from "../services/supabaseClient";

function classifyError(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  const status = Number(error?.status);
  const message = typeof error?.message === "string" ? error.message.toLowerCase() : "";

  if (code === "42P01" || code === "PGRST205" || /relation .* does not exist|could not find the table/.test(message)) {
    return {
      title: "Profiles table is missing",
      description: "Supabase was reached, but public.profiles was not found. Apply the project migrations.",
    };
  }
  if (status === 401 || code === "PGRST301" || code === "PGRST302") {
    return {
      title: "Supabase rejected the API key or session",
      description: "The Supabase API responded, but did not accept the request credentials or session. Verify the local Supabase configuration and Auth session.",
    };
  }
  if (code === "42501" || status === 403 || /permission denied|not allowed|insufficient privilege/.test(message)) {
    return {
      title: "Database permission denied",
      description: "Supabase was reached, but the current role cannot read profiles. Review the profiles grants and RLS policies.",
    };
  }
  if (
    error?.name === "TypeError"
    || /failed to fetch|networkerror|network error|load failed|connection refused|timed out/.test(message)
  ) {
    return {
      title: "Could not connect to Supabase",
      description: "Check network access, the project URL, and whether the Supabase API is available.",
    };
  }
  return {
    title: "Profiles query failed",
    description: "Supabase responded, but the read-only profiles query failed. Review the database response and configuration.",
  };
}

export default function SupabaseTest() {
  const clientInitialized = Boolean(supabase && typeof supabase.from === "function" && supabase.auth);
  const [result, setResult] = useState({ status: "checking" });

  const runCheck = useCallback(async () => {
    if (!clientInitialized) {
      setResult({
        status: "error",
        title: "Supabase client is not initialized",
        description: "Check the required Vite environment variables in your local environment.",
      });
      return;
    }

    setResult({ status: "checking" });
    try {
      const { data, error } = await supabase.from("profiles").select("id").limit(1);
      if (error) {
        setResult({ status: "error", ...classifyError(error) });
        return;
      }
      setResult({
        status: "success",
        title: "Supabase connection and profiles read succeeded",
        description: `The safe, read-only query completed. Rows returned: ${data.length}.`,
      });
    } catch (error) {
      setResult({ status: "error", ...classifyError(error) });
    }
  }, [clientInitialized]);

  useEffect(() => {
    void runCheck();
  }, [runCheck]);

  return (
    <main className="auth-page">
      <section className="auth-card">
        <p className="eyebrow">DEVELOPMENT DIAGNOSTIC</p>
        <PageHeading title="Supabase connection check" description="Runs a read-only query and never displays profile data or credentials." />
        <Card className="content-card" role={result.status === "error" ? "alert" : "status"} aria-live="polite">
          <p><strong>Client initialization:</strong> {clientInitialized ? "Ready" : "Unavailable"}</p>
          <p><strong>Profiles table:</strong> {result.status === "checking" ? "Checking…" : result.status === "success" ? "Read succeeded" : "Read failed"}</p>
          {result.title && <h2>{result.title}</h2>}
          {result.description && <p>{result.description}</p>}
          <Button type="button" variant="secondary" onClick={runCheck} disabled={result.status === "checking"}>
            Test again
          </Button>
        </Card>
      </section>
    </main>
  );
}
