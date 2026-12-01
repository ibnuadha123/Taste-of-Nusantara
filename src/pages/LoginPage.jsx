import { useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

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
  }

  function validasi() {
    const err = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = "Format email tidak valid.";
    if (!form.password) err.password = "Password wajib diisi.";
    return err;
  }

  async function kirim(e) {
    e.preventDefault();
    setPesan("");
    const err = validasi();
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    });
    setLoading(false);

    if (error) {
      setPesan(
        error.message.toLowerCase().includes("not confirmed")
          ? "Email belum dikonfirmasi. Cek kotak masuk."
          : "Email atau password salah."
      );
    }
  }

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2";
  const salah = "mt-1 text-sm text-red-600";

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Masuk</h1>
      <div className="garis-judul"></div>

      <form onSubmit={kirim} noValidate className="mt-8 space-y-4">
        <div>
          <input name="email" type="email" placeholder="Email" value={form.email} onChange={ubah} className={input} />
          {errors.email && <p className={salah}>{errors.email}</p>}
        </div>
        <div>
          <input name="password" type="password" placeholder="Password" value={form.password} onChange={ubah} className={input} />
          {errors.password && <p className={salah}>{errors.password}</p>}
        </div>

        {pesan && <p className={salah}>{pesan}</p>}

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