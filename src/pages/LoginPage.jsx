import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

const EMAIL_MAKS = 254;
const PASSWORD_MAKS = 72; // batas panjang password Supabase Auth (bcrypt)
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Pesan error Supabase Auth tidak ditampilkan mentah
function terjemahkan(error) {
  const kode = error.code ?? "";
  const pesan = (error.message ?? "").toLowerCase();
  if (kode === "email_not_confirmed" || pesan.includes("not confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masuk.";
  }
  if (kode === "invalid_credentials" || pesan.includes("invalid login")) {
    return "Email atau password salah.";
  }
  if (error.status === 429 || kode.includes("rate_limit")) {
    return "Terlalu banyak percobaan masuk. Tunggu beberapa menit lalu coba lagi.";
  }
  if (pesan.includes("failed to fetch") || pesan.includes("network")) {
    return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
  }
  return "Gagal masuk. Coba lagi.";
}

function validasi(form) {
  const err = {};
  const email = form.email.trim();
  if (!email) err.email = "Email wajib diisi.";
  else if (email.length > EMAIL_MAKS || !POLA_EMAIL.test(email)) {
    err.email = "Format email tidak valid (contoh: nama@email.com).";
  }

  if (!form.password) err.password = "Password wajib diisi.";
  else if (form.password.length > PASSWORD_MAKS) {
    err.password = `Password maksimal ${PASSWORD_MAKS} karakter.`;
  }
  return err;
}

function LoginPage() {
  const { user, loading: memuat } = useAuth();
  const location = useLocation();
  const dari = location.state?.dari || "/";

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");
  const [loading, setLoading] = useState(false);

  if (!memuat && user) {
    return <Navigate to={dari} replace />;
  }

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
    setPesan("");
  }

  async function kirim(e) {
    e.preventDefault();
    if (loading) return;
    setPesan("");
    const err = validasi(form);
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email.trim().toLowerCase(),
      password: form.password,
    });
    setLoading(false);

    if (error) {
      setPesan(terjemahkan(error));
      // Password dikosongkan supaya tidak tertinggal di form setelah gagal
      setForm((f) => ({ ...f, password: "" }));
    }
  }

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2";
  const label = "mb-1 block text-sm font-medium";
  const salah = "mt-1 text-sm text-red-600";

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Masuk</h1>
      <div className="garis-judul"></div>

      <form onSubmit={kirim} noValidate className="mt-8 space-y-4">
        <div>
          <label htmlFor="login-email" className={label}>Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={form.email}
            onChange={ubah}
            maxLength={EMAIL_MAKS}
            className={input}
          />
          {errors.email && <p className={salah}>{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="login-password" className={label}>Password</label>
          <input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            value={form.password}
            onChange={ubah}
            maxLength={PASSWORD_MAKS}
            className={input}
          />
          {errors.password && <p className={salah}>{errors.password}</p>}
        </div>

        {pesan && <p role="alert" className={salah}>{pesan}</p>}

        <button type="submit" disabled={loading} className="w-full rounded-lg bg-nusa-merah py-2 font-semibold text-white disabled:opacity-60">
          {loading ? "Memproses..." : "Masuk"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm">
        Belum punya akun? <Link to="/register" className="font-semibold text-nusa-merah">Daftar</Link>
      </p>
    </section>
  );
}

export default LoginPage;
