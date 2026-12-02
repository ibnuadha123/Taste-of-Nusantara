import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

// Batas sama dengan constraint di supabase/04_ibnu_galeri.sql
const CAPTION_MAKS = 100;
const URUTAN_MAKS = 9999;
const formKosong = { menu_id: "", caption: "", urutan: "0" };

function validasi(form, cekMenu) {
  const err = {};
  if (cekMenu && !form.menu_id) err.menu_id = "Menu wajib dipilih.";
  if (form.caption.trim().length > CAPTION_MAKS) err.caption = `Caption maksimal ${CAPTION_MAKS} karakter.`;
  const urutan = String(form.urutan).trim();
  if (!/^\d+$/.test(urutan) || Number(urutan) > URUTAN_MAKS) {
    err.urutan = `Urutan harus bilangan bulat 0-${URUTAN_MAKS}.`;
  }
  return err;
}

function terjemahkan(error) {
  if (error.code === "23505") return "Menu ini sudah ada di galeri.";
  if (error.code === "23514") return `Caption maksimal ${CAPTION_MAKS} karakter.`;
  if (error.code === "42501") return "Anda tidak punya izin untuk mengubah galeri.";
  return "Gagal menyimpan. Coba lagi.";
}

function keData(form) {
  return { caption: form.caption.trim() || null, urutan: Number(String(form.urutan).trim()) };
}

async function ambilData() {
  const [g, m] = await Promise.all([
    supabase
      .from("gallery")
      .select("id, menu_id, caption, urutan, menus(nama, gambar)")
      .order("urutan")
      .order("id"),
    supabase.from("menus").select("id, nama").order("nama"),
  ]);
  if (g.error || m.error) throw g.error || m.error;
  return { galeri: g.data, menus: m.data };
}

function AdminGaleriPage() {
  const [galeri, setGaleri] = useState([]);
  const [menus, setMenus] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [gagalMuat, setGagalMuat] = useState(false);

  // form tambah
  const [form, setForm] = useState(formKosong);
  const [errors, setErrors] = useState({});
  const [pesan, setPesan] = useState("");
  const [loading, setLoading] = useState(false);

  // ubah / hapus di daftar
  const [editId, setEditId] = useState(null);
  const [formEdit, setFormEdit] = useState(formKosong);
  const [errorsEdit, setErrorsEdit] = useState({});
  const [prosesId, setProsesId] = useState(null);
  const [pesanDaftar, setPesanDaftar] = useState("");
  const [sukses, setSukses] = useState("");

  function terapkan(hasil) {
    setGaleri(hasil.galeri);
    setMenus(hasil.menus);
  }

  useEffect(() => {
    let aktif = true;
    ambilData()
      .then((hasil) => { if (aktif) terapkan(hasil); })
      .catch(() => { if (aktif) setGagalMuat(true); })
      .finally(() => { if (aktif) setMemuat(false); });
    return () => { aktif = false; };
  }, []);

  // dipanggil ulang setelah tambah/ubah/hapus
  async function muat() {
    try {
      terapkan(await ambilData());
    } catch {
      setPesanDaftar("Daftar gagal dimuat ulang. Muat ulang halaman.");
    }
  }

  function bersihkanPesan() {
    setPesan("");
    setPesanDaftar("");
    setSukses("");
  }

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function ubahEdit(e) {
    setFormEdit({ ...formEdit, [e.target.name]: e.target.value });
  }

  async function tambah(e) {
    e.preventDefault();
    bersihkanPesan();
    const err = validasi(form, true);
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("gallery")
      .insert({ menu_id: Number(form.menu_id), ...keData(form) })
      .select();
    setLoading(false);

    if (error) { setPesan(terjemahkan(error)); return; }
    if (!data || data.length === 0) { setPesan("Item tidak tersimpan. Pastikan akun Anda admin."); return; }
    setForm(formKosong);
    setSukses("Item galeri ditambahkan.");
    muat();
  }

  function mulaiEdit(item) {
    bersihkanPesan();
    setEditId(item.id);
    setFormEdit({ menu_id: String(item.menu_id), caption: item.caption ?? "", urutan: String(item.urutan) });
    setErrorsEdit({});
  }

  function batalEdit() {
    setEditId(null);
    setErrorsEdit({});
  }

  async function simpanEdit(e) {
    e.preventDefault();
    bersihkanPesan();
    const err = validasi(formEdit, false);
    setErrorsEdit(err);
    if (Object.keys(err).length > 0) return;

    setProsesId(editId);
    const { data, error } = await supabase.from("gallery").update(keData(formEdit)).eq("id", editId).select();
    setProsesId(null);

    if (error) { setPesanDaftar(terjemahkan(error)); return; }
    if (!data || data.length === 0) { setPesanDaftar("Perubahan tidak tersimpan. Pastikan akun Anda admin."); return; }
    setEditId(null);
    setSukses("Item galeri diperbarui.");
    muat();
  }

  async function hapus(item) {
    bersihkanPesan();
    if (!window.confirm(`Hapus "${item.menus?.nama ?? "item ini"}" dari galeri?`)) return;

    setProsesId(item.id);
    const { data, error } = await supabase.from("gallery").delete().eq("id", item.id).select();
    setProsesId(null);

    if (error) { setPesanDaftar("Gagal menghapus. Coba lagi."); return; }
    if (!data || data.length === 0) { setPesanDaftar("Item tidak terhapus. Pastikan akun Anda admin."); return; }
    if (editId === item.id) setEditId(null);
    setSukses("Item galeri dihapus.");
    muat();
  }

  // menu_id unik di tabel gallery, jadi hanya tawarkan menu yang belum ada di galeri
  const menuTersedia = menus.filter((m) => !galeri.some((g) => g.menu_id === m.id));

  const input = "w-full rounded-lg border border-gray-300 px-3 py-2";
  const salah = "mt-1 text-sm text-red-600";
  const tombolKecil = "rounded-lg border px-3 py-1 text-sm font-medium disabled:opacity-60";

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Kelola Galeri</h1>
      <div className="garis-judul"></div>
      <p className="mt-4 text-center text-sm">
        <Link to="/galeri" className="font-semibold text-nusa-merah">Lihat halaman galeri</Link>
      </p>

      {memuat && <p className="mt-8 text-center text-sm">Memuat data...</p>}
      {gagalMuat && (
        <p className="mt-8 text-center text-sm text-red-600">Data galeri gagal dimuat. Coba muat ulang halaman.</p>
      )}

      {!memuat && !gagalMuat && (
        <>
          <form onSubmit={tambah} noValidate className="mt-8 space-y-4 rounded-xl bg-nusa-krem p-4 sm:p-6">
            <h2 className="font-judul text-xl font-bold">Tambah Item</h2>
            <div>
              <label htmlFor="galeri-menu" className="mb-1 block text-sm font-medium">Menu</label>
              <select id="galeri-menu" name="menu_id" value={form.menu_id} onChange={ubah} className={`${input} bg-white`}>
                <option value="">-- Pilih menu --</option>
                {menuTersedia.map((m) => (
                  <option key={m.id} value={m.id}>{m.nama}</option>
                ))}
              </select>
              {errors.menu_id && <p className={salah}>{errors.menu_id}</p>}
              {menus.length > 0 && menuTersedia.length === 0 && (
                <p className="mt-1 text-sm">Semua menu sudah ada di galeri.</p>
              )}
            </div>
            <div>
              <label htmlFor="galeri-caption" className="mb-1 block text-sm font-medium">
                Caption (opsional, {form.caption.trim().length}/{CAPTION_MAKS})
              </label>
              <input id="galeri-caption" name="caption" value={form.caption} onChange={ubah} placeholder="Kosongkan untuk memakai nama menu" className={`${input} bg-white`} />
              {errors.caption && <p className={salah}>{errors.caption}</p>}
            </div>
            <div>
              <label htmlFor="galeri-urutan" className="mb-1 block text-sm font-medium">Urutan</label>
              <input id="galeri-urutan" name="urutan" type="number" min="0" max={URUTAN_MAKS} value={form.urutan} onChange={ubah} className={`${input} bg-white`} />
              {errors.urutan && <p className={salah}>{errors.urutan}</p>}
            </div>

            {pesan && <p className={salah}>{pesan}</p>}

            <button type="submit" disabled={loading} className="w-full rounded-lg bg-nusa-merah py-2 font-semibold text-white disabled:opacity-60">
              {loading ? "Menyimpan..." : "Tambah"}
            </button>
          </form>

          <h2 className="mt-10 font-judul text-xl font-bold">Daftar Item ({galeri.length})</h2>
          {sukses && <p className="mt-2 text-sm text-green-700">{sukses}</p>}
          {pesanDaftar && <p className={salah}>{pesanDaftar}</p>}
          {galeri.length === 0 && <p className="mt-4 text-sm">Belum ada item di galeri.</p>}

          <ul className="mt-4 space-y-3">
            {galeri.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 rounded-xl border border-gray-200 p-3 sm:flex-row sm:items-start">
                <img
                  src={item.menus?.gambar ?? ""}
                  alt={item.menus?.nama ?? ""}
                  className="h-20 w-20 shrink-0 rounded-lg bg-nusa-krem object-cover"
                  onError={(e) => { e.currentTarget.style.visibility = "hidden"; }}
                />

                {editId === item.id ? (
                  <form onSubmit={simpanEdit} noValidate className="flex-1 space-y-2">
                    <p className="font-semibold">{item.menus?.nama}</p>
                    <div>
                      <label htmlFor={`edit-caption-${item.id}`} className="mb-1 block text-sm font-medium">
                        Caption ({formEdit.caption.trim().length}/{CAPTION_MAKS})
                      </label>
                      <input id={`edit-caption-${item.id}`} name="caption" value={formEdit.caption} onChange={ubahEdit} className={input} />
                      {errorsEdit.caption && <p className={salah}>{errorsEdit.caption}</p>}
                    </div>
                    <div>
                      <label htmlFor={`edit-urutan-${item.id}`} className="mb-1 block text-sm font-medium">Urutan</label>
                      <input id={`edit-urutan-${item.id}`} name="urutan" type="number" min="0" max={URUTAN_MAKS} value={formEdit.urutan} onChange={ubahEdit} className={input} />
                      {errorsEdit.urutan && <p className={salah}>{errorsEdit.urutan}</p>}
                    </div>
                    <div className="flex gap-2">
                      <button type="submit" disabled={prosesId === item.id} className={`${tombolKecil} border-nusa-merah bg-nusa-merah text-white`}>
                        {prosesId === item.id ? "Menyimpan..." : "Simpan"}
                      </button>
                      <button type="button" onClick={batalEdit} className={`${tombolKecil} border-gray-300`}>Batal</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex-1">
                      <p className="font-semibold">{item.menus?.nama}</p>
                      <p className="text-sm">{item.caption || <span className="text-gray-500">(tanpa caption)</span>}</p>
                      <p className="text-sm text-gray-500">Urutan: {item.urutan}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => mulaiEdit(item)} disabled={prosesId !== null} className={`${tombolKecil} border-nusa-emas`}>
                        Ubah
                      </button>
                      <button type="button" onClick={() => hapus(item)} disabled={prosesId !== null} className={`${tombolKecil} border-red-600 text-red-600`}>
                        {prosesId === item.id ? "Menghapus..." : "Hapus"}
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default AdminGaleriPage;
