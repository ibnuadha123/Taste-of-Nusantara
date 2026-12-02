import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

// Sesuaikan dengan CHECK constraint di tabel reservations
const NAMA_MIN = 2;
const NAMA_MAKS = 100;
const TAMU_MAKS = 20;
const JAM_BUKA = "10:00";
const JAM_TUTUP = "21:00";

const STATUS_LABEL = {
  menunggu: { teks: "Menunggu", kelas: "bg-yellow-100 text-yellow-800" },
  dikonfirmasi: { teks: "Dikonfirmasi", kelas: "bg-green-100 text-green-800" },
  dibatalkan: { teks: "Dibatalkan", kelas: "bg-gray-200 text-gray-600" },
};

const formKosong = { nama: "", tanggal: "", jam: "", jumlah_tamu: "2" };

function pad(n) {
  return String(n).padStart(2, "0");
}

function hariIni() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function jamSekarang() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatTanggal(t) {
  return new Date(`${t}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function validasi(form) {
  const err = {};
  const nama = form.nama.trim();
  if (!nama) err.nama = "Nama wajib diisi.";
  else if (nama.length < NAMA_MIN) err.nama = `Nama minimal ${NAMA_MIN} karakter.`;
  else if (nama.length > NAMA_MAKS) err.nama = `Nama maksimal ${NAMA_MAKS} karakter.`;

  if (!form.tanggal) err.tanggal = "Tanggal wajib diisi.";
  else if (form.tanggal < hariIni()) err.tanggal = "Tanggal tidak boleh sudah lewat.";

  if (!form.jam) err.jam = "Jam wajib diisi.";
  else if (form.jam < JAM_BUKA || form.jam > JAM_TUTUP) err.jam = `Jam reservasi ${JAM_BUKA}-${JAM_TUTUP}.`;
  else if (form.tanggal === hariIni() && form.jam <= jamSekarang()) err.jam = "Jam sudah lewat.";

  const tamu = String(form.jumlah_tamu).trim();
  if (!/^\d+$/.test(tamu) || Number(tamu) < 1 || Number(tamu) > TAMU_MAKS) {
    err.jumlah_tamu = `Jumlah tamu harus bilangan bulat 1-${TAMU_MAKS}.`;
  }
  return err;
}

function terjemahkan(error) {
  if (error.code === "23514") return "Data tidak memenuhi aturan reservasi. Periksa kembali isian Anda.";
  if (error.code === "42501") return "Anda tidak punya izin untuk melakukan ini.";
  return "Gagal menyimpan. Coba lagi.";
}

async function ambilData(userId) {
  const { data, error } = await supabase
    .from("reservations")
    .select("id, nama, tanggal, jam, jumlah_tamu, status")
    .eq("user_id", userId)
    .order("tanggal", { ascending: false })
    .order("jam", { ascending: false });
  if (error) throw error;
  return data;
}

function ReservasiPage() {
  const { user, profile } = useAuth();

  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [gagalMuat, setGagalMuat] = useState(false);

  const [form, setForm] = useState({ ...formKosong, nama: profile?.nama ?? "" });
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");
  const [loading, setLoading] = useState(false);

  const [prosesId, setProsesId] = useState(null);
  const [pesanDaftar, setPesanDaftar] = useState("");

  useEffect(() => {
    let aktif = true;
    ambilData(user.id)
      .then((data) => { if (aktif) setDaftar(data); })
      .catch(() => { if (aktif) setGagalMuat(true); })
      .finally(() => { if (aktif) setMemuat(false); });
    return () => { aktif = false; };
  }, [user.id]);

  async function muat() {
    try {
      setDaftar(await ambilData(user.id));
    } catch {
      setPesanDaftar("Daftar gagal dimuat ulang. Muat ulang halaman.");
    }
  }

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function kirim(e) {
    e.preventDefault();
    setPesan("");
    setSukses("");
    setPesanDaftar("");
    const err = validasi(form);
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("reservations")
      .insert({
        user_id: user.id,
        nama: form.nama.trim(),
        tanggal: form.tanggal,
        jam: form.jam,
        jumlah_tamu: Number(String(form.jumlah_tamu).trim()),
        status: "menunggu",
      })
      .select();
    setLoading(false);

    if (error) { setPesan(terjemahkan(error)); return; }
    if (!data || data.length === 0) { setPesan("Reservasi tidak tersimpan. Coba lagi."); return; }
    setForm({ ...formKosong, nama: form.nama });
    setSukses("Reservasi terkirim. Menunggu konfirmasi dari restoran.");
    muat();
  }

  async function batalkan(item) {
    setSukses("");
    setPesanDaftar("");
    if (!window.confirm(`Batalkan reservasi tanggal ${formatTanggal(item.tanggal)}?`)) return;

    setProsesId(item.id);
    const { data, error } = await supabase
      .from("reservations")
      .update({ status: "dibatalkan" })
      .eq("id", item.id)
      .select();
    setProsesId(null);

    if (error) { setPesanDaftar(terjemahkan(error)); return; }
    if (!data || data.length === 0) { setPesanDaftar("Reservasi tidak dapat dibatalkan."); return; }
    setSukses("Reservasi dibatalkan.");
    muat();
  }

  const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2";
  const salah = "mt-1 text-sm text-red-600";

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Reservasi Meja</h1>
      <div className="garis-judul"></div>

      <form onSubmit={kirim} noValidate className="mt-8 space-y-4 rounded-xl bg-nusa-krem p-4 sm:p-6">
        <div>
          <label htmlFor="res-nama" className="mb-1 block text-sm font-medium">Nama pemesan</label>
          <input id="res-nama" name="nama" value={form.nama} onChange={ubah} className={input} />
          {errors.nama && <p className={salah}>{errors.nama}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="res-tanggal" className="mb-1 block text-sm font-medium">Tanggal</label>
            <input id="res-tanggal" name="tanggal" type="date" min={hariIni()} value={form.tanggal} onChange={ubah} className={input} />
            {errors.tanggal && <p className={salah}>{errors.tanggal}</p>}
          </div>
          <div>
            <label htmlFor="res-jam" className="mb-1 block text-sm font-medium">Jam</label>
            <input id="res-jam" name="jam" type="time" min={JAM_BUKA} max={JAM_TUTUP} value={form.jam} onChange={ubah} className={input} />
            {errors.jam && <p className={salah}>{errors.jam}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="res-tamu" className="mb-1 block text-sm font-medium">Jumlah tamu</label>
          <input id="res-tamu" name="jumlah_tamu" type="number" min="1" max={TAMU_MAKS} value={form.jumlah_tamu} onChange={ubah} className={input} />
          {errors.jumlah_tamu && <p className={salah}>{errors.jumlah_tamu}</p>}
        </div>

        {pesan && <p className={salah}>{pesan}</p>}
        {sukses && <p className="text-sm text-green-700">{sukses}</p>}

        <button type="submit" disabled={loading} className="w-full rounded-lg bg-nusa-merah py-2 font-semibold text-white disabled:opacity-60">
          {loading ? "Mengirim..." : "Reservasi"}
        </button>
      </form>

      <h2 className="mt-10 font-judul text-xl font-bold">Reservasi Saya</h2>
      {pesanDaftar && <p className={salah}>{pesanDaftar}</p>}
      {memuat && <p className="mt-4 text-sm">Memuat data...</p>}
      {gagalMuat && <p className="mt-4 text-sm text-red-600">Data reservasi gagal dimuat. Coba muat ulang halaman.</p>}
      {!memuat && !gagalMuat && daftar.length === 0 && <p className="mt-4 text-sm">Belum ada reservasi.</p>}

      <ul className="mt-4 space-y-3">
        {daftar.map((item) => {
          const st = STATUS_LABEL[item.status] ?? { teks: item.status, kelas: "bg-gray-100" };
          // RLS hanya mengizinkan pelanggan membatalkan reservasi berstatus menunggu
          const bisaBatal = item.status === "menunggu";
          return (
            <li key={item.id} className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3 sm:flex-row sm:items-center">
              <div className="flex-1">
                <p className="font-semibold">{formatTanggal(item.tanggal)}, {item.jam.slice(0, 5)}</p>
                <p className="text-sm">{item.nama} · {item.jumlah_tamu} tamu</p>
              </div>
              <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${st.kelas}`}>{st.teks}</span>
              {bisaBatal && (
                <button
                  type="button"
                  onClick={() => batalkan(item)}
                  disabled={prosesId !== null}
                  className="rounded-lg border border-red-600 px-3 py-1 text-sm font-medium text-red-600 disabled:opacity-60"
                >
                  {prosesId === item.id ? "Membatalkan..." : "Batalkan"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default ReservasiPage;
