import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

// Sesuaikan dengan CHECK constraint di tabel reservations
const NAMA_MIN = 2;
const NAMA_MAKS = 100;
const TAMU_MAKS = 20;
const JAM_BUKA = "10:00";
const JAM_TUTUP = "21:00";
const STATUS = ["menunggu", "dikonfirmasi", "dibatalkan"];

const STATUS_LABEL = {
  menunggu: { teks: "Menunggu", kelas: "bg-yellow-100 text-yellow-800" },
  dikonfirmasi: { teks: "Dikonfirmasi", kelas: "bg-green-100 text-green-800" },
  dibatalkan: { teks: "Dibatalkan", kelas: "bg-gray-200 text-gray-600" },
};

function formatTanggal(t) {
  return new Date(`${t}T00:00:00`).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Admin boleh mengubah reservasi lama, jadi tanggal lampau tidak dicek di sini
function validasi(f) {
  const err = {};
  const nama = f.nama.trim();
  if (!nama) err.nama = "Nama wajib diisi.";
  else if (nama.length < NAMA_MIN) err.nama = `Nama minimal ${NAMA_MIN} karakter.`;
  else if (nama.length > NAMA_MAKS) err.nama = `Nama maksimal ${NAMA_MAKS} karakter.`;
  if (!f.tanggal) err.tanggal = "Tanggal wajib diisi.";
  if (!f.jam) err.jam = "Jam wajib diisi.";
  else if (f.jam < JAM_BUKA || f.jam > JAM_TUTUP) err.jam = `Jam reservasi ${JAM_BUKA}-${JAM_TUTUP}.`;
  const tamu = String(f.jumlah_tamu).trim();
  if (!/^\d+$/.test(tamu) || Number(tamu) < 1 || Number(tamu) > TAMU_MAKS) {
    err.jumlah_tamu = `Jumlah tamu harus bilangan bulat 1-${TAMU_MAKS}.`;
  }
  if (!STATUS.includes(f.status)) err.status = "Status tidak valid.";
  return err;
}

function terjemahkan(error) {
  if (error.code === "23514") return "Data tidak memenuhi aturan reservasi (cek tanggal, jam, jumlah tamu).";
  if (error.code === "42501") return "Anda tidak punya izin untuk mengubah reservasi.";
  return "Gagal menyimpan. Coba lagi.";
}

async function ambilData() {
  const { data, error } = await supabase
    .from("reservations")
    .select("id, user_id, nama, tanggal, jam, jumlah_tamu, status")
    .order("tanggal", { ascending: false })
    .order("jam", { ascending: false });
  if (error) throw error;
  return data;
}

function AdminReservasiPage() {
  const [daftar, setDaftar] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [gagalMuat, setGagalMuat] = useState(false);
  const [filter, setFilter] = useState("semua");

  const [editId, setEditId] = useState(null);
  const [formEdit, setFormEdit] = useState({});
  const [errorsEdit, setErrorsEdit] = useState({});
  const [prosesId, setProsesId] = useState(null);
  const [pesan, setPesan] = useState("");
  const [sukses, setSukses] = useState("");

  useEffect(() => {
    let aktif = true;
    ambilData()
      .then((data) => { if (aktif) setDaftar(data); })
      .catch(() => { if (aktif) setGagalMuat(true); })
      .finally(() => { if (aktif) setMemuat(false); });
    return () => { aktif = false; };
  }, []);

  async function muat() {
    try {
      setDaftar(await ambilData());
    } catch {
      setPesan("Daftar gagal dimuat ulang. Muat ulang halaman.");
    }
  }

  function bersihkanPesan() {
    setPesan("");
    setSukses("");
  }

  function ubahEdit(e) {
    setFormEdit({ ...formEdit, [e.target.name]: e.target.value });
  }

  async function konfirmasi(item) {
    bersihkanPesan();
    setProsesId(item.id);
    const { data, error } = await supabase
      .from("reservations")
      .update({ status: "dikonfirmasi" })
      .eq("id", item.id)
      .select();
    setProsesId(null);

    if (error) { setPesan(terjemahkan(error)); return; }
    if (!data || data.length === 0) { setPesan("Perubahan tidak tersimpan. Pastikan akun Anda admin."); return; }
    setSukses("Reservasi dikonfirmasi.");
    muat();
  }

  function mulaiEdit(item) {
    bersihkanPesan();
    setEditId(item.id);
    setFormEdit({
      nama: item.nama,
      tanggal: item.tanggal,
      jam: item.jam.slice(0, 5),
      jumlah_tamu: String(item.jumlah_tamu),
      status: item.status,
    });
    setErrorsEdit({});
  }

  function batalEdit() {
    setEditId(null);
    setErrorsEdit({});
  }

  async function simpanEdit(e) {
    e.preventDefault();
    bersihkanPesan();
    const err = validasi(formEdit);
    setErrorsEdit(err);
    if (Object.keys(err).length > 0) return;

    setProsesId(editId);
    const { data, error } = await supabase
      .from("reservations")
      .update({
        nama: formEdit.nama.trim(),
        tanggal: formEdit.tanggal,
        jam: formEdit.jam,
        jumlah_tamu: Number(String(formEdit.jumlah_tamu).trim()),
        status: formEdit.status,
      })
      .eq("id", editId)
      .select();
    setProsesId(null);

    if (error) { setPesan(terjemahkan(error)); return; }
    if (!data || data.length === 0) { setPesan("Perubahan tidak tersimpan. Pastikan akun Anda admin."); return; }
    setEditId(null);
    setSukses("Reservasi diperbarui.");
    muat();
  }

  async function hapus(item) {
    bersihkanPesan();
    if (!window.confirm(`Hapus reservasi atas nama "${item.nama}"?`)) return;

    setProsesId(item.id);
    const { data, error } = await supabase.from("reservations").delete().eq("id", item.id).select();
    setProsesId(null);

    if (error) { setPesan("Gagal menghapus. Coba lagi."); return; }
    if (!data || data.length === 0) { setPesan("Reservasi tidak terhapus. Pastikan akun Anda admin."); return; }
    if (editId === item.id) setEditId(null);
    setSukses("Reservasi dihapus.");
    muat();
  }

  const tampil = filter === "semua" ? daftar : daftar.filter((r) => r.status === filter);

  const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2";
  const salah = "mt-1 text-sm text-red-600";
  const tombolKecil = "rounded-lg border px-3 py-1 text-sm font-medium disabled:opacity-60";

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Kelola Reservasi</h1>
      <div className="garis-judul"></div>
      <p className="mt-4 text-center text-sm">
        <Link to="/reservasi" className="font-semibold text-nusa-merah">Lihat halaman reservasi</Link>
      </p>

      {memuat && <p className="mt-8 text-center text-sm">Memuat data...</p>}
      {gagalMuat && (
        <p className="mt-8 text-center text-sm text-red-600">Data reservasi gagal dimuat. Coba muat ulang halaman.</p>
      )}

      {!memuat && !gagalMuat && (
        <>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-judul text-xl font-bold">Daftar Reservasi ({tampil.length})</h2>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter status" className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm">
              <option value="semua">Semua status</option>
              {STATUS.map((s) => (
                <option key={s} value={s}>{STATUS_LABEL[s].teks}</option>
              ))}
            </select>
          </div>

          {sukses && <p className="mt-2 text-sm text-green-700">{sukses}</p>}
          {pesan && <p className={salah}>{pesan}</p>}
          {tampil.length === 0 && <p className="mt-4 text-sm">Tidak ada reservasi.</p>}

          <ul className="mt-4 space-y-3">
            {tampil.map((item) => {
              const st = STATUS_LABEL[item.status] ?? { teks: item.status, kelas: "bg-gray-100" };
              return (
                <li key={item.id} className="rounded-xl border border-gray-200 p-3">
                  {editId === item.id ? (
                    <form onSubmit={simpanEdit} noValidate className="space-y-2">
                      <div>
                        <label htmlFor={`e-nama-${item.id}`} className="mb-1 block text-sm font-medium">Nama</label>
                        <input id={`e-nama-${item.id}`} name="nama" value={formEdit.nama} onChange={ubahEdit} className={input} />
                        {errorsEdit.nama && <p className={salah}>{errorsEdit.nama}</p>}
                      </div>
                      <div className="grid gap-2 sm:grid-cols-3">
                        <div>
                          <label htmlFor={`e-tgl-${item.id}`} className="mb-1 block text-sm font-medium">Tanggal</label>
                          <input id={`e-tgl-${item.id}`} name="tanggal" type="date" value={formEdit.tanggal} onChange={ubahEdit} className={input} />
                          {errorsEdit.tanggal && <p className={salah}>{errorsEdit.tanggal}</p>}
                        </div>
                        <div>
                          <label htmlFor={`e-jam-${item.id}`} className="mb-1 block text-sm font-medium">Jam</label>
                          <input id={`e-jam-${item.id}`} name="jam" type="time" value={formEdit.jam} onChange={ubahEdit} className={input} />
                          {errorsEdit.jam && <p className={salah}>{errorsEdit.jam}</p>}
                        </div>
                        <div>
                          <label htmlFor={`e-tamu-${item.id}`} className="mb-1 block text-sm font-medium">Jumlah tamu</label>
                          <input id={`e-tamu-${item.id}`} name="jumlah_tamu" type="number" min="1" max={TAMU_MAKS} value={formEdit.jumlah_tamu} onChange={ubahEdit} className={input} />
                          {errorsEdit.jumlah_tamu && <p className={salah}>{errorsEdit.jumlah_tamu}</p>}
                        </div>
                      </div>
                      <div>
                        <label htmlFor={`e-status-${item.id}`} className="mb-1 block text-sm font-medium">Status</label>
                        <select id={`e-status-${item.id}`} name="status" value={formEdit.status} onChange={ubahEdit} className={input}>
                          {STATUS.map((s) => (
                            <option key={s} value={s}>{STATUS_LABEL[s].teks}</option>
                          ))}
                        </select>
                        {errorsEdit.status && <p className={salah}>{errorsEdit.status}</p>}
                      </div>
                      <div className="flex gap-2">
                        <button type="submit" disabled={prosesId === item.id} className={`${tombolKecil} border-nusa-merah bg-nusa-merah text-white`}>
                          {prosesId === item.id ? "Menyimpan..." : "Simpan"}
                        </button>
                        <button type="button" onClick={batalEdit} className={`${tombolKecil} border-gray-300`}>Batal</button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="flex-1">
                        <p className="font-semibold">{formatTanggal(item.tanggal)}, {item.jam.slice(0, 5)}</p>
                        <p className="text-sm">{item.nama} · {item.jumlah_tamu} tamu</p>
                      </div>
                      <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${st.kelas}`}>{st.teks}</span>
                      <div className="flex gap-2">
                        {item.status === "menunggu" && (
                          <button type="button" onClick={() => konfirmasi(item)} disabled={prosesId !== null} className={`${tombolKecil} border-green-700 text-green-700`}>
                            {prosesId === item.id ? "Memproses..." : "Konfirmasi"}
                          </button>
                        )}
                        <button type="button" onClick={() => mulaiEdit(item)} disabled={prosesId !== null} className={`${tombolKecil} border-nusa-emas`}>
                          Ubah
                        </button>
                        <button type="button" onClick={() => hapus(item)} disabled={prosesId !== null} className={`${tombolKecil} border-red-600 text-red-600`}>
                          Hapus
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export default AdminReservasiPage;
