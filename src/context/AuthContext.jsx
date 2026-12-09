import { createContext, useContext, useEffect, useState } from "react";
import supabase from "../../supabase-client";

import {
  loadProgress,
  flushProgress,
  clearRoutineKeys,
} from "../Utils/ProgressSync";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showResetModal, setShowResetModal] = useState(false);

  const [syncing, setSyncing] = useState(true);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);

      if (event === "PASSWORD_RECOVERY") {
        setShowResetModal(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Load today's progress whenever a user logs in
  useEffect(() => {
    if (loading) return; // wait until we know who's logged in

    if (!user?.id) {
      setSyncing(false);
      return;
    }

    let cancelled = false;
    setSyncing(true);

    loadProgress(user.id).then((changed) => {
      if (cancelled) return;

      if (changed && !sessionStorage.getItem("progress_reloaded")) {
        sessionStorage.setItem("progress_reloaded", "1");
        window.location.reload();
        return;
      }

      sessionStorage.removeItem("progress_reloaded");
      setSyncing(false);
    });

    return () => {
      cancelled = true;
    };
  }, [loading, user?.id]);

  const login = async (email, password) => {
    return await supabase.auth.signInWithPassword({ email, password });
  };

  const signUp = async (email, password, options = {}) => {
    return await supabase.auth.signUp({
      email,
      password,
      options: options.options || options,
    });
  };

    const logout = async () => {
    await flushProgress();
    clearRoutineKeys();
    await supabase.auth.signOut();
    window.location.replace("/login-and-sign-up");
  };

  const value = {
    user,
    isLoggedIn: !!user,
    login,
    signUp,
    logout,
    loading,
    showResetModal,
    setShowResetModal,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && !syncing && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
