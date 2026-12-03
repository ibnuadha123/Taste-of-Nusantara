
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { useCart } from "../context/CartContext";

function MenuPage() {
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [kategoriAktif, setKategoriAktif] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { tambahKeranjang } = useCart();

  useEffect(() => {
    async function muatData() {
      setLoading(true);
      setError("");

      const [hasilMenu, hasilKategori] = await Promise.all([
        supabase
          .from("menus")
          .select("id, nama, harga, category_id, gambar, deskripsi")
          .order("id"),

        supabase
          .from("categories")
          .select("id, nama")
          .order("id"),
      ]);

      if (hasilMenu.error || hasilKategori.error) {
        setError(
          hasilMenu.error?.message ||
          hasilKategori.error?.message
        );
      } else {
        setMenus(hasilMenu.data || []);
        setCategories(hasilKategori.data || []);
      }

      setLoading(false);
    }

    muatData();
  }, []);

  const menusDitampilkan =
    kategoriAktif === "semua"
      ? menus
      : menus.filter(
          (menu) => menu.category_id === Number(kategoriAktif)
        );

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

      <div className="mb-8 flex flex-wrap justify-center gap-3">
        <button
          onClick={() => setKategoriAktif("semua")}
          className={`rounded-full px-5 py-2 ${
            kategoriAktif === "semua"
              ? "bg-nusa-cokelat text-white"
              : "border border-nusa-cokelat"
          }`}
        >
          Semua
        </button>

        {categories.map((kategori) => (
          <button
            key={kategori.id}
            onClick={() => setKategoriAktif(String(kategori.id))}
            className={`rounded-full px-5 py-2 ${
              kategoriAktif === String(kategori.id)
                ? "bg-nusa-cokelat text-white"
                : "border border-nusa-cokelat"
            }`}
          >
            {kategori.nama}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-center">Memuat menu...</p>
      ) : error ? (
        <p className="text-center text-red-600">{error}</p>
      ) : menusDitampilkan.length === 0 ? (
        <p className="text-center">Belum ada menu tersedia.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {menusDitampilkan.map((menu) => (
            <div
              key={menu.id}
              className="overflow-hidden rounded-xl border bg-white shadow-sm"
            >
              {menu.gambar && (
                <img
                  src={menu.gambar}
                  alt={menu.nama}
                  className="h-48 w-full object-cover"
                />
              )}

              <div className="p-5">
                <h2 className="text-xl font-bold">{menu.nama}</h2>

                <p className="mt-2 text-sm text-gray-600">
                  {menu.deskripsi}
                </p>

                <p className="mt-3 font-bold text-nusa-merah">
                  {formatRupiah(menu.harga)}
                </p>

                <button
                  onClick={() => tambahKeranjang(menu)}
                  className="mt-4 w-full rounded-lg bg-nusa-cokelat px-4 py-2 text-white hover:opacity-90"
                >
                  Tambah ke Keranjang
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default MenuPage;
