
import { createContext, useContext, useEffect, useRef, useState } from "react";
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
      .maybeSingle();

    setProfile(data ?? null);
  }

  const idTerakhir = useRef(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      idTerakhir.current = user?.id ?? null;
      setSession(data.session);
      await muatProfil(user);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, sesiBaru) => {
        setSession(sesiBaru);
        const id = sesiBaru?.user?.id ?? null;

        if (id === idTerakhir.current) return;

        idTerakhir.current = id;
        setLoading(true);

        setTimeout(async () => {
          await muatProfil(sesiBaru?.user);
          setLoading(false);
        }, 0);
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

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
