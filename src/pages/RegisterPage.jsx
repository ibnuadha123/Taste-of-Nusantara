import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

// Nama 2-50 karakter: sama dengan ProfilPage dan constraint profiles_nama_maks
const NAMA_MIN = 2;
const NAMA_MAKS = 50;
const EMAIL_MAKS = 254;
const PASSWORD_MIN = 8;
const PASSWORD_MAKS = 72; // batas panjang password Supabase Auth (bcrypt)
const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Huruf (termasuk beraksen), spasi, titik, tanda hubung, dan apostrof (mis. Ad'ha)
const POLA_NAMA = /^[\p{L}][\p{L}\s.'-]*$/u;

const formKosong = { nama: "", email: "", password: "", konfirmasi: "" };

function validasi(form) {
  const err = {};
  const nama = form.nama.trim().replace(/\s+/g, " ");
  if (!nama) err.nama = "Nama wajib diisi.";
  else if (nama.length < NAMA_MIN || nama.length > NAMA_MAKS) {
    err.nama = `Nama harus ${NAMA_MIN}-${NAMA_MAKS} karakter.`;
  } else if (!POLA_NAMA.test(nama)) {
    err.nama = "Nama hanya boleh berisi huruf, spasi, titik, tanda hubung, dan apostrof.";
  }

  const email = form.email.trim();
  if (!email) err.email = "Email wajib diisi.";
  else if (email.length > EMAIL_MAKS || !POLA_EMAIL.test(email)) {
    err.email = "Format email tidak valid (contoh: nama@email.com).";
  }

  const pw = form.password;
  if (!pw) err.password = "Password wajib diisi.";
  else if (pw.length < PASSWORD_MIN || pw.length > PASSWORD_MAKS) {
    err.password = `Password harus ${PASSWORD_MIN}-${PASSWORD_MAKS} karakter.`;
  } else if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) {
    err.password = "Password harus mengandung huruf dan angka.";
  } else if (/\s/.test(pw)) {
    err.password = "Password tidak boleh mengandung spasi.";
  } else if (pw.toLowerCase() === email.toLowerCase()) {
    err.password = "Password tidak boleh sama dengan email.";
  }

  if (!form.konfirmasi) err.konfirmasi = "Ulangi password wajib diisi.";
  else if (form.konfirmasi !== pw) err.konfirmasi = "Konfirmasi password tidak sama.";
  return err;
}

// Pesan error Supabase Auth tidak ditampilkan mentah
function terjemahkan(error) {
  const kode = error.code ?? "";
  const pesan = (error.message ?? "").toLowerCase();
  if (kode === "user_already_exists" || pesan.includes("already registered")) {
    return "Email sudah terdaftar.";
  }
  if (kode === "weak_password") return "Password terlalu lemah. Gunakan kombinasi huruf dan angka.";
  if (kode === "email_address_invalid") return "Alamat email tidak dapat digunakan.";
  if (error.status === 429 || kode.includes("rate_limit") || pesan.includes("rate limit")) {
    return "Terlalu banyak percobaan, coba lagi nanti.";
  }
  if (pesan.includes("failed to fetch") || pesan.includes("network")) {
    return "Tidak dapat terhubung ke server. Periksa koneksi internet.";
  }
  return "Pendaftaran gagal. Coba lagi.";
}

function RegisterPage() {
  const { user, loading: memuat } = useAuth();
  const [form, setForm] = useState(formKosong);
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");
  const [loading, setLoading] = useState(false);

  if (!memuat && user) {
    return <Navigate to="/" replace />;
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
    setSukses("");
    const err = validasi(form);
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim().toLowerCase(),
      password: form.password,
      options: { data: { nama: form.nama.trim().replace(/\s+/g, " ") } },
    });
    setLoading(false);

    if (error) { setPesan(terjemahkan(error)); return; }
    if (data.user && data.user.identities?.length === 0) { setPesan("Email sudah terdaftar."); return; }
    if (!data.session) {
      setForm(formKosong);
      setSukses("Pendaftaran berhasil. Cek email untuk konfirmasi, lalu masuk.");
    }
  }

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2";
  const label = "mb-1 block text-sm font-medium";
  const salah = "mt-1 text-sm text-red-600";

  return (
    <section className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Daftar</h1>
      <div className="garis-judul"></div>

      <form onSubmit={kirim} noValidate className="mt-8 space-y-4">
        <div>
          <label htmlFor="daftar-nama" className={label}>Nama lengkap</label>
          <input
            id="daftar-nama"
            name="nama"
            autoComplete="name"
            placeholder="Nama lengkap"
            value={form.nama}
            onChange={ubah}
            maxLength={NAMA_MAKS}
            className={input}
          />
          {errors.nama && <p className={salah}>{errors.nama}</p>}
        </div>
        <div>
          <label htmlFor="daftar-email" className={label}>Email</label>
          <input
            id="daftar-email"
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
          <label htmlFor="daftar-password" className={label}>Password</label>
          <input
            id="daftar-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder={`Minimal ${PASSWORD_MIN} karakter, huruf dan angka`}
            value={form.password}
            onChange={ubah}
            maxLength={PASSWORD_MAKS}
            className={input}
          />
          {errors.password && <p className={salah}>{errors.password}</p>}
        </div>
        <div>
          <label htmlFor="daftar-konfirmasi" className={label}>Ulangi password</label>
          <input
            id="daftar-konfirmasi"
            name="konfirmasi"
            type="password"
            autoComplete="new-password"
            placeholder="Ulangi password"
            value={form.konfirmasi}
            onChange={ubah}
            maxLength={PASSWORD_MAKS}
            className={input}
          />
          {errors.konfirmasi && <p className={salah}>{errors.konfirmasi}</p>}
        </div>

        {pesan && <p role="alert" className={salah}>{pesan}</p>}
        {sukses && <p role="status" className="mt-1 text-sm text-green-700">{sukses}</p>}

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
