
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

const JUMLAH_AWAL = 4;

function ambilAcak(daftar, jumlah) {
  const salinan = [...daftar];

  for (let i = salinan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [salinan[i], salinan[j]] = [salinan[j], salinan[i]];
  }

  return salinan.slice(0, jumlah).sort((a, b) => a.id - b.id);
}

function MenuPage() {
  const [menuData, setMenuData] = useState([]);
  const [kategoriData, setKategoriData] = useState([]);
  const [kategoriAktif, setKategoriAktif] = useState("All");
  const [pilihanAcak, setPilihanAcak] = useState([]);
  const [tampilSemua, setTampilSemua] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function ambilData() {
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
        setError(
          hasilMenu.error?.message || hasilKategori.error?.message
        );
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
      setPilihanAcak(ambilAcak(daftarMenu, JUMLAH_AWAL));
      setLoading(false);
    }

    ambilData();
  }, []);

  const hasilFilter =
    kategoriAktif === "All"
      ? menuData
      : menuData.filter((menu) => menu.kategori === kategoriAktif);

  const daftarTampil = tampilSemua ? hasilFilter : pilihanAcak;

  function pilihKategori(kategori) {
    setKategoriAktif(kategori);
    setTampilSemua(false);

    const hasil =
      kategori === "All"
        ? menuData
        : menuData.filter((menu) => menu.kategori === kategori);

    setPilihanAcak(ambilAcak(hasil, JUMLAH_AWAL));
  }

  function ubahTampilan() {
    setTampilSemua(!tampilSemua);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">
        Menu
      </h1>
      <div className="garis-judul"></div>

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
          Gagal mengambil data menu: {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {daftarTampil.map((menu, index) => (
              <article
                key={menu.id}
                className="animasi-muncul flex flex-col overflow-hidden rounded-xl bg-white shadow-md transition duration-500 ease-out hover:-translate-y-1 hover:shadow-lg"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <img
                  src={menu.gambar}
                  alt={menu.nama}
                  className="h-48 w-full object-cover"
                />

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
                    Rp {menu.harga.toLocaleString("id-ID")}
                  </p>

                  <button
                    type="button"
                    disabled
                    className="mt-4 w-full cursor-not-allowed rounded-full bg-nusa-cokelat px-4 py-2 font-semibold text-nusa-krem opacity-70"
                    aria-label={`Pesan ${menu.nama}`}
                  >
                    Pesan
                  </button>
                </div>
              </article>
            ))}
          </div>

          {hasilFilter.length > JUMLAH_AWAL && (
            <div className="mt-10 text-center">
              <button
                id="tombol-lihat-semua"
                type="button"
                onClick={ubahTampilan}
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
