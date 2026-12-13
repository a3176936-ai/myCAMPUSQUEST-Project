import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loginAccount, registerAccount, updateAccount, getCurrentProfile } from "../services/portalService";
import { supabase } from "../services/supabaseClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    let authEventSeen = false;
    let profileRequest = 0;
    const syncSession = async (session, requestId) => {
      if (!session?.user) {
        if (active && requestId === profileRequest) {
          setUser(null);
          setAuthError("");
          setLoading(false);
        }
        return;
      }
      try {
        const profile = await getCurrentProfile(session.user.id);
        if (!active || requestId !== profileRequest) return;
        if (profile.status !== "active") {
          if (active && requestId === profileRequest) {
            setUser(null);
            setAuthError("");
          }
          const { error } = await supabase.auth.signOut();
          if (error) throw new Error(`This account is not active and could not be signed out: ${error.message}`);
          return;
        }
        if (active && requestId === profileRequest) {
          setUser(profile);
          setAuthError("");
        }
      } catch (error) {
        if (active && requestId === profileRequest) {
          setUser(null);
          setAuthError(`Unable to load your Supabase profile: ${error.message}`);
        }
      } finally {
        if (active && requestId === profileRequest) setLoading(false);
      }
    };

    const handleSessionError = (error) => {
      const requestId = ++profileRequest;
      console.error("Could not restore the Supabase session.", error);
      if (active && requestId === profileRequest) {
        setAuthError(`Could not restore your Supabase session: ${error.message}`);
        setLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || authEventSeen) return;
      if (error) {
        handleSessionError(error);
        return;
      }
      const requestId = ++profileRequest;
      void syncSession(data.session, requestId);
    }).catch((error) => {
      if (active && !authEventSeen) handleSessionError(error);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      authEventSeen = true;
      const requestId = ++profileRequest;
      window.setTimeout(() => {
        if (active && requestId === profileRequest) void syncSession(session, requestId);
      }, 0);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(() => ({
    user,
    student: user?.role === "student" ? user : null,
    isAuthenticated: Boolean(user),
    loading,
    authError,
    async login(email, password, role = "student") {
      const signedInUser = await loginAccount(email, password, role);
      setUser(signedInUser);
      setAuthError("");
      return signedInUser;
    },
    async register(details) {
      const result = await registerAccount(details);
      if (result.user) setUser(result.user);
      return result;
    },
    async updateProfile(updates) {
      if (!user) throw new Error("Sign in again to edit your profile.");
      const updatedUser = await updateAccount(user._id, updates);
      setUser(updatedUser);
      return updatedUser;
    },
    async logout() {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(`Unable to sign out: ${error.message}`);
      setUser(null);
    },
  }), [user, loading, authError]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
