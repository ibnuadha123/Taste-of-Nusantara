import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function muatProfil(user) {
    if (!user) {
      setProfile(null);
      return;
    }
    const { data } = await supabase
      .from("profiles")
      .select("nama, role")
      .eq("id", user.id)
      .single();
    setProfile(data ?? null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      await muatProfil(data.session?.user);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, sesiBaru) => {
        setSession(sesiBaru);
        setTimeout(() => muatProfil(sesiBaru?.user), 0);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  const value = {
    user: session?.user ?? null,
    profile,
    isAdmin: profile?.role === "admin",
    loading,
    signOut: () => supabase.auth.signOut(),
    refreshProfile: () => muatProfil(session?.user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}