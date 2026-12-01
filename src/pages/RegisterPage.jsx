import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

function RegisterPage() {
  const { user, loading: memuat } = useAuth();
  const [form, setForm] = useState({
    nama: "",
    email: "",
    password: "",
    konfirmasi: "",
  });
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");
  const [loading, setLoading] = useState(false);

  if (!memuat && user) {
    return <Navigate to="/" replace />;
  }

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validasi() {
    const err = {};
    if (!form.nama.trim()) err.nama = "Nama wajib diisi.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "Format email tidak valid.";
    if (form.password.length < 6) err.password = "Password minimal 6 karakter.";
    if (form.konfirmasi !== form.password) err.konfirmasi = "Konfirmasi password tidak sama.";
    return err;
  }

  function terjemahkan(msg) {
    if (msg.toLowerCase().includes("already registered")) return "Email sudah terdaftar.";
    if (msg.toLowerCase().includes("rate limit")) return "Terlalu banyak percobaan, coba lagi nanti.";
    return "Pendaftaran gagal. Coba lagi.";
  }

  async function kirim(e) {
    e.preventDefault();
    setPesan("");
    setSukses("");
    const err = validasi();
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { nama: form.nama.trim() } },
    });
    setLoading(false);

    if (error) { setPesan(terjemahkan(error.message)); return; }
    if (data.user && data.user.identities?.length === 0) { setPesan("Email sudah terdaftar."); return; }
    if (!data.session) setSukses("Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.");
  }

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2";
  const salah = "mt-1 text-sm text-red-600";

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Daftar</h1>
      <div className="garis-judul"></div>

      <form onSubmit={kirim} noValidate className="mt-8 space-y-4">
        <div>
          <input name="nama" placeholder="Nama lengkap" value={form.nama} onChange={ubah} className={input} />
          {errors.nama && <p className={salah}>{errors.nama}</p>}
        </div>
        <div>
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={ubah} className={input} />
          {errors.email && <p className={salah}>{errors.email}</p>}
        </div>
        <div>
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={ubah} className={input} />
          {errors.password && <p className={salah}>{errors.password}</p>}
        </div>
        <div>
          <input name="konfirmasi" type="password" placeholder="Ulangi password" value={form.konfirmasi} onChange={ubah} className={input} />
          {errors.konfirmasi && <p className={salah}>{errors.konfirmasi}</p>}
        </div>

        {pesan && <p className={salah}>{pesan}</p>}
        {sukses && <p className="mt-1 text-sm text-green-700">{sukses}</p>}

        <button type="submit" disabled={loading} className="w-full rounded-lg bg-nusa-merah py-2 font-semibold text-white disabled:opacity-60">
          {loading ? "Memproses..." : "Daftar"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        Sudah punya akun? <Link to="/login" className="font-semibold text-nusa-merah">Masuk</Link>
      </p>
    </section>
  );
}

export default RegisterPage;