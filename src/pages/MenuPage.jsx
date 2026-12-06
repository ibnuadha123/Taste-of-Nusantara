
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

const JUMLAH_AWAL = 4;
const HARGA_MAKS = 1000000; // kolom harga bertipe integer; batas wajar harga satu menu
const DESKRIPSI_MAKS = 300;

const FORM_KOSONG = {
  nama: "",
  harga: "",
  category_id: "",
  gambar: "",
  deskripsi: "",
};

// Pesan error Supabase tidak ditampilkan mentah; kode Postgres diterjemahkan
function terjemahkan(error) {
  if (error.code === "23514") return "Data menu tidak memenuhi aturan (nama 2-100 karakter, harga lebih dari 0).";
  if (error.code === "23503") return "Kategori tidak ditemukan. Muat ulang halaman.";
  if (error.code === "42501") return "Anda tidak punya izin untuk mengubah menu.";
  return "Gagal menyimpan menu. Coba lagi.";
}

function ambilAcak(daftar, jumlah) {
  const salinan = [...daftar];

  for (let i = salinan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [salinan[i], salinan[j]] = [salinan[j], salinan[i]];
  }

  return salinan.slice(0, jumlah).sort((a, b) => a.id - b.id);
}

function MenuPage() {
  const { tambahKeranjang } = useCart();
  const { isAdmin } = useAuth();

  const [menuData, setMenuData] = useState([]);
  const [kategoriData, setKategoriData] = useState([]);
  const [kategoriAktif, setKategoriAktif] = useState("All");
  const [pilihanAcak, setPilihanAcak] = useState([]);
  const [tampilSemua, setTampilSemua] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState(FORM_KOSONG);
  const [errors, setErrors] = useState({});
  const [sedangEdit, setSedangEdit] = useState(null);
  const [formTerbuka, setFormTerbuka] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [pesan, setPesan] = useState("");
  // Pesan hasil "Tambah ke Keranjang", ditampilkan di kartu menu yang diklik
  const [infoKeranjang, setInfoKeranjang] = useState(null);

  function klikTambahKeranjang(menu) {
    const hasil = tambahKeranjang(menu);
    setInfoKeranjang({ id: menu.id, ...hasil });
  }

  async function muatData() {
    setLoading(true);
    setError("");

    const [hasilMenu, hasilKategori] = await Promise.all([
      supabase
        .from("menus")
        .select("id, nama, harga, gambar, deskripsi, category_id")
        .order("id"),

      supabase
        .from("categories")
        .select("id, nama")
        .order("id"),
    ]);

    if (hasilMenu.error || hasilKategori.error) {
      setError("Gagal mengambil data menu. Coba muat ulang halaman.");
      setLoading(false);
      return;
    }

    const kategoriMap = Object.fromEntries(
      hasilKategori.data.map((kategori) => [
        kategori.id,
        kategori.nama,
      ])
    );

    const daftarMenu = hasilMenu.data.map((menu) => ({
      ...menu,
      kategori: kategoriMap[menu.category_id] || "Tanpa Kategori",
    }));

    setMenuData(daftarMenu);
    setKategoriData(hasilKategori.data);

    const hasil =
      kategoriAktif === "All"
        ? daftarMenu
        : daftarMenu.filter(
            (menu) => menu.kategori === kategoriAktif
          );

    setPilihanAcak(ambilAcak(hasil, JUMLAH_AWAL));
    setLoading(false);
  }

  useEffect(() => {
    muatData();
  }, []);

  const hasilFilter =
    kategoriAktif === "All"
      ? menuData
      : menuData.filter(
          (menu) => menu.kategori === kategoriAktif
        );

  const daftarTampil = tampilSemua
    ? hasilFilter
    : pilihanAcak;

  function pilihKategori(kategori) {
    setKategoriAktif(kategori);
    setTampilSemua(false);

    const hasil =
      kategori === "All"
        ? menuData
        : menuData.filter(
            (menu) => menu.kategori === kategori
          );

    setPilihanAcak(ambilAcak(hasil, JUMLAH_AWAL));
  }

  function ubahForm(e) {
    const { name, value } = e.target;

    setForm((sebelumnya) => ({
      ...sebelumnya,
      [name]: value,
    }));

    setErrors((sebelumnya) => ({
      ...sebelumnya,
      [name]: "",
    }));
  }

  function validasiForm() {
    const kesalahan = {};
    const nama = form.nama.trim();
    const harga = Number(form.harga);

    if (nama.length < 2 || nama.length > 100) {
      kesalahan.nama = "Nama harus terdiri dari 2–100 karakter.";
    }

    if (
      form.harga.trim() === "" ||
      !Number.isInteger(harga) ||
      harga <= 0
    ) {
      kesalahan.harga = "Harga harus berupa angka positif.";
    } else if (harga > HARGA_MAKS) {
      kesalahan.harga = "Harga maksimal Rp1.000.000.";
    }

    if (
      !form.category_id ||
      !kategoriData.some(
        (kategori) => String(kategori.id) === form.category_id
      )
    ) {
      kesalahan.category_id = "Kategori wajib dipilih.";
    }

    try {
      const url = new URL(form.gambar);

      if (
        !["http:", "https:"].includes(url.protocol) ||
        !form.gambar.trim()
      ) {
        kesalahan.gambar = "Masukkan URL gambar yang valid.";
      }
    } catch {
      kesalahan.gambar = "Masukkan URL gambar yang valid.";
    }

    if (form.deskripsi.trim().length > DESKRIPSI_MAKS) {
      kesalahan.deskripsi = `Deskripsi maksimal ${DESKRIPSI_MAKS} karakter.`;
    }

    setErrors(kesalahan);

    return Object.keys(kesalahan).length === 0;
  }

  function bukaFormTambah() {
    setForm(FORM_KOSONG);
    setErrors({});
    setSedangEdit(null);
    setPesan("");
    setFormTerbuka(true);
  }

  function bukaFormEdit(menu) {
    setForm({
      nama: menu.nama,
      harga: String(menu.harga),
      category_id: String(menu.category_id),
      gambar: menu.gambar || "",
      deskripsi: menu.deskripsi || "",
    });

    setErrors({});
    setSedangEdit(menu.id);
    setPesan("");
    setFormTerbuka(true);
  }

  function tutupForm() {
    setFormTerbuka(false);
    setForm(FORM_KOSONG);
    setErrors({});
    setSedangEdit(null);
  }

  async function simpanMenu(e) {
    e.preventDefault();
    setPesan("");

    if (!validasiForm()) return;

    setMenyimpan(true);

    const dataMenu = {
      nama: form.nama.trim(),
      harga: Number(form.harga),
      category_id: Number(form.category_id),
      gambar: form.gambar.trim(),
      deskripsi: form.deskripsi.trim(),
    };

    let hasil;

    if (sedangEdit !== null) {
      hasil = await supabase
        .from("menus")
        .update(dataMenu)
        .eq("id", sedangEdit)
        .select();
    } else {
      hasil = await supabase
        .from("menus")
        .insert([dataMenu])
        .select();
    }

    setMenyimpan(false);

    if (hasil.error) {
      setPesan(terjemahkan(hasil.error));
      return;
    }

    // RLS yang menolak tidak memberi error, hanya 0 baris
    if (!hasil.data || hasil.data.length === 0) {
      setPesan("Menu tidak tersimpan. Pastikan akun Anda admin.");
      return;
    }

    setPesan(
      sedangEdit !== null
        ? "Menu berhasil diperbarui."
        : "Menu berhasil ditambahkan."
    );

    tutupForm();
    await muatData();
  }

  async function hapusMenu(menu) {
    const yakin = window.confirm(
      `Yakin ingin menghapus menu "${menu.nama}"?`
    );

    if (!yakin) return;

    setPesan("");

    const { data: dataHapus, error: errorHapus } = await supabase
      .from("menus")
      .delete()
      .eq("id", menu.id)
      .select();

    if (errorHapus) {
      // 23503 = foreign key: menu sudah dipakai di order_items (ON DELETE RESTRICT)
      setPesan(
        errorHapus.code === "23503"
          ? `Menu "${menu.nama}" tidak bisa dihapus karena sudah tercatat di riwayat pesanan.`
          : "Gagal menghapus menu. Coba lagi."
      );
      return;
    }

    if (!dataHapus || dataHapus.length === 0) {
      setPesan("Menu tidak terhapus. Pastikan akun Anda admin.");
      return;
    }

    setPesan("Menu berhasil dihapus.");
    await muatData();
  }

  function formatRupiah(harga) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(harga);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">
        Menu
      </h1>

      <div className="garis-judul"></div>

      {isAdmin && (
        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={bukaFormTambah}
            className="rounded-full bg-nusa-emas px-6 py-3 font-semibold text-nusa-cokelat transition hover:bg-nusa-merah hover:text-nusa-krem"
          >
            + Tambah Menu
          </button>
        </div>
      )}

      {pesan && (
        <p className="mt-5 text-center font-medium text-nusa-merah">
          {pesan}
        </p>
      )}

      {formTerbuka && isAdmin && (
        <form
          onSubmit={simpanMenu}
          noValidate
          className="mx-auto mt-8 max-w-2xl rounded-xl bg-white p-6 shadow-md"
        >
          <h2 className="mb-5 text-xl font-bold text-nusa-cokelat">
            {sedangEdit !== null ? "Edit Menu" : "Tambah Menu"}
          </h2>

          <div className="space-y-4">
            <div>
              <label htmlFor="menu-nama" className="mb-1 block font-semibold">
                Nama Menu
              </label>
              <input
                id="menu-nama"
                type="text"
                name="nama"
                value={form.nama}
                onChange={ubahForm}
                maxLength={100}
                className="w-full rounded-lg border p-3 isian"
                placeholder="Masukkan nama menu"
              />
              {errors.nama && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.nama}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="menu-harga" className="mb-1 block font-semibold">
                Harga
              </label>
              <input
                id="menu-harga"
                type="number"
                name="harga"
                value={form.harga}
                onChange={ubahForm}
                min="1"
                max={HARGA_MAKS}
                step="1"
                className="w-full rounded-lg border p-3 isian"
                placeholder="Masukkan harga"
              />
              {errors.harga && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.harga}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="menu-kategori" className="mb-1 block font-semibold">
                Kategori
              </label>
              <select
                id="menu-kategori"
                name="category_id"
                value={form.category_id}
                onChange={ubahForm}
                className="w-full rounded-lg border p-3 isian"
              >
                <option value="">Pilih kategori</option>
                {kategoriData.map((kategori) => (
                  <option key={kategori.id} value={kategori.id}>
                    {kategori.nama}
                  </option>
                ))}
              </select>
              {errors.category_id && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.category_id}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="menu-gambar" className="mb-1 block font-semibold">
                URL Gambar
              </label>
              <input
                id="menu-gambar"
                type="url"
                name="gambar"
                value={form.gambar}
                onChange={ubahForm}
                className="w-full rounded-lg border p-3 isian"
                placeholder="https://contoh.com/gambar.jpg"
              />
              {errors.gambar && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.gambar}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="menu-deskripsi" className="mb-1 block font-semibold">
                Deskripsi (opsional, {form.deskripsi.trim().length}/{DESKRIPSI_MAKS})
              </label>
              <textarea
                id="menu-deskripsi"
                name="deskripsi"
                value={form.deskripsi}
                onChange={ubahForm}
                rows={3}
                className="w-full rounded-lg border p-3 isian"
                placeholder="Masukkan deskripsi"
              />
              {errors.deskripsi && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.deskripsi}
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={menyimpan}
              className="rounded-full bg-nusa-emas px-6 py-2 font-semibold text-nusa-cokelat disabled:opacity-50"
            >
              {menyimpan ? "Menyimpan..." : "Simpan"}
            </button>

            <button
              type="button"
              onClick={tutupForm}
              disabled={menyimpan}
              className="rounded-full bg-gray-200 px-6 py-2 font-semibold text-gray-700"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => pilihKategori("All")}
          className={`tombol-filter rounded-full px-5 py-2 font-semibold transition ${
            kategoriAktif === "All"
              ? "bg-nusa-emas text-nusa-cokelat"
              : "bg-nusa-cokelat text-nusa-krem hover:bg-nusa-merah"
          }`}
        >
          All
        </button>

        {kategoriData.map((kategori) => (
          <button
            key={kategori.id}
            type="button"
            onClick={() => pilihKategori(kategori.nama)}
            className={`tombol-filter rounded-full px-5 py-2 font-semibold transition ${
              kategoriAktif === kategori.nama
                ? "bg-nusa-emas text-nusa-cokelat"
                : "bg-nusa-cokelat text-nusa-krem hover:bg-nusa-merah"
            }`}
          >
            {kategori.nama}
          </button>
        ))}
      </div>

      {loading && (
        <p className="mt-10 text-center">Memuat menu...</p>
      )}

      {error && (
        <p className="mt-10 text-center text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          {daftarTampil.length === 0 ? (
            <p className="mt-10 text-center">
              Belum ada menu tersedia.
            </p>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {daftarTampil.map((menu, index) => (
                <article
                  key={menu.id}
                  className="animasi-muncul flex flex-col overflow-hidden rounded-xl bg-white shadow-md transition duration-500 ease-out hover:-translate-y-1 hover:shadow-lg"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  {menu.gambar && (
                    <img
                      src={menu.gambar}
                      alt={menu.nama}
                      className="h-48 w-full object-cover"
                    />
                  )}

                  <div className="flex flex-1 flex-col p-4">
                    <span className="text-xs font-semibold uppercase text-nusa-merah">
                      {menu.kategori}
                    </span>

                    <h3 className="mt-1 text-lg font-bold text-nusa-cokelat">
                      {menu.nama}
                    </h3>

                    <p className="mt-1 flex-1 text-sm text-gray-600">
                      {menu.deskripsi}
                    </p>

                    <p className="mt-3 font-semibold text-nusa-cokelat">
                      {formatRupiah(menu.harga)}
                    </p>

                    <button
                      type="button"
                      onClick={() => klikTambahKeranjang(menu)}
                      className="mt-4 w-full rounded-full bg-nusa-cokelat px-4 py-2 font-semibold text-nusa-krem transition hover:bg-nusa-merah"
                    >
                      Tambah ke Keranjang
                    </button>

                    {infoKeranjang?.id === menu.id && (
                      <p
                        role="status"
                        className={`mt-2 text-center text-sm ${
                          infoKeranjang.ok ? "text-green-700" : "text-red-600"
                        }`}
                      >
                        {infoKeranjang.pesan}
                      </p>
                    )}

                    {isAdmin && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => bukaFormEdit(menu)}
                          className="flex-1 rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white hover:bg-blue-700"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => hapusMenu(menu)}
                          className="flex-1 rounded-lg bg-red-600 px-3 py-2 font-semibold text-white hover:bg-red-700"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {hasilFilter.length > JUMLAH_AWAL && (
            <div className="mt-10 text-center">
              <button
                id="tombol-lihat-semua"
                type="button"
                onClick={() => setTampilSemua(!tampilSemua)}
                className="rounded-full bg-nusa-emas px-6 py-3 font-semibold text-nusa-cokelat transition hover:bg-nusa-merah hover:text-nusa-krem"
              >
                {tampilSemua
                  ? "Tampilkan Lebih Sedikit"
                  : "Lihat Semua Menu"}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default MenuPage;
