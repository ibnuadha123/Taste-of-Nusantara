import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

function ProfilPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [nama, setNama] = useState("");
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setNama(profile?.nama ?? "");
  }, [profile]);

  async function simpan(e) {
    e.preventDefault();
    setPesan("");
    setError("");

    const bersih = nama.trim();
    if (bersih.length < 2 || bersih.length > 50) { setError("Nama harus 2-50 karakter."); return; }

    setLoading(true);
    const { data, error: err } = await supabase
      .from("profiles").update({ nama: bersih }).eq("id", user.id).select();
    setLoading(false);

    if (err) { setError("Gagal menyimpan profil. Coba lagi."); return; }
    if (!data || data.length === 0) { setError("Profil tidak tersimpan. Coba masuk ulang."); return; }
    await refreshProfile();
    setPesan("Profil berhasil diperbarui.");
  }

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2";

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Profil Saya</h1>
      <div className="garis-judul"></div>

      <form onSubmit={simpan} noValidate className="mt-8 space-y-4">
        <div>
          <label htmlFor="profil-email" className="mb-1 block text-sm font-medium">Email</label>
          <input id="profil-email" value={user?.email ?? ""} disabled className={`${input} bg-gray-100`} />
        </div>
        <div>
          <label htmlFor="profil-peran" className="mb-1 block text-sm font-medium">Peran</label>
          <input id="profil-peran" value={profile?.role ?? ""} disabled className={`${input} bg-gray-100`} />
        </div>
        <div>
          <label htmlFor="profil-nama" className="mb-1 block text-sm font-medium">Nama</label>
          <input id="profil-nama" value={nama} onChange={(e) => { setNama(e.target.value); setPesan(""); }} className={input} />
          {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>

        {pesan && <p className="text-sm text-green-700">{pesan}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-nusa-merah py-2 font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Menyimpan..." : "Simpan"}
        </button>
      </form>
    </section>
  );
}

export default ProfilPage;