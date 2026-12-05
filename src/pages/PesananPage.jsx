
import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { supabase } from "../lib/supabaseClient";

// Pesan error Supabase tidak ditampilkan mentah
function terjemahkan(error) {
  // P0001 = RAISE EXCEPTION dari fungsi create_order; pesannya kita tulis sendiri (bahasa Indonesia)
  if (error.code === "P0001") return error.message;
  if (error.code === "23514") return "Data pesanan tidak valid. Periksa nama, nomor telepon, dan jumlah porsi.";
  if (error.code === "42501") return "Sesi Anda berakhir. Silakan masuk ulang.";
  return "Terjadi kesalahan saat membuat pesanan. Coba lagi.";
}

// Batas sama dengan CHECK constraint di tabel orders
const NAMA_MIN = 2;
const NAMA_MAKS = 100;
const METODE = ["Transfer Bank", "E-Wallet", "COD"];
const formKosong = { nama: "", telepon: "", metode: "" };

// Spasi dan tanda hubung dibuang: "0812-3456 7890" -> "081234567890"
function bersihkanTelepon(t) {
  return t.replace(/[\s-]/g, "");
}

function validasi(form) {
  const err = {};
  const nama = form.nama.trim();
  if (!nama) err.nama = "Nama wajib diisi.";
  else if (nama.length < NAMA_MIN || nama.length > NAMA_MAKS) {
    err.nama = `Nama harus ${NAMA_MIN}-${NAMA_MAKS} karakter.`;
  }

  const telepon = bersihkanTelepon(form.telepon);
  if (!telepon) err.telepon = "Nomor telepon wajib diisi.";
  else if (!/^\+?[0-9]{9,15}$/.test(telepon)) {
    err.telepon = "Nomor telepon harus berisi 9-15 angka (boleh diawali +).";
  }

  if (!METODE.includes(form.metode)) err.metode = "Pilih metode pembayaran.";
  return err;
}

export default function PesananPage() {
  const {
    cart,
    tambahKeranjang,
    kurangiKeranjang,
    hapusKeranjang,
    totalHarga,
    QTY_MAKS,
  } = useCart();

  // Pesan bila menu ditolak saat ditambah (mis. sudah mencapai batas porsi)
  const [errorKeranjang, setErrorKeranjang] = useState("");

  function klikTambah(item) {
    const hasil = tambahKeranjang(item);
    setErrorKeranjang(hasil.ok ? "" : hasil.pesan);
  }

  function klikKurang(item) {
    kurangiKeranjang(item.id);
    setErrorKeranjang("");
  }

  // State checkout
  const [form, setForm] = useState(formKosong);
  const [errors, setErrors] = useState({});

  function ubah(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
    setBerhasil("");
  }

  // State pesan dan loading
  const [error, setError] = useState("");
  const [berhasil, setBerhasil] = useState("");
  const [loading, setLoading] = useState(false);

  // State riwayat pesanan
  const [pesanan, setPesanan] = useState([]);
  const [loadingRiwayat, setLoadingRiwayat] = useState(true);
  const [errorRiwayat, setErrorRiwayat] = useState("");

  // Format Rupiah
  function formatRupiah(harga) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }).format(harga || 0);
  }

  // Format tanggal
  function formatTanggal(tanggal) {
    return new Date(tanggal).toLocaleString("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
    });
  }

  // Warna status pesanan
  function warnaStatus(status) {
    const warna = {
      // sama dengan warna status di halaman Reservasi
      menunggu: "bg-yellow-100 text-yellow-800",
      diproses: "bg-blue-100 text-blue-800",
      selesai: "bg-green-100 text-green-800",
      dibatalkan: "bg-gray-200 text-gray-600",
    };

    return warna[status] || "bg-gray-100 text-gray-700";
  }

  // Mengambil riwayat pesanan pelanggan
  async function ambilRiwayat() {
    try {
      setLoadingRiwayat(true);
      setErrorRiwayat("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) throw userError;

      if (!user) {
        throw new Error("Silakan login terlebih dahulu.");
      }

      // Ambil pesanan milik pengguna yang login
      const { data: dataPesanan, error: pesananError } =
        await supabase
          .from("orders")
          .select("id, created_at, status, total")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

      if (pesananError) throw pesananError;

      if (!dataPesanan || dataPesanan.length === 0) {
        setPesanan([]);
        return;
      }

      // Ambil detail pesanan
      const idPesanan = dataPesanan.map((item) => item.id);

      const { data: detailPesanan, error: detailError } =
        await supabase
          .from("order_items")
          .select("id, order_id, menu_id, qty, harga_satuan")
          .in("order_id", idPesanan);

      if (detailError) throw detailError;

      // Ambil nama menu
      const idMenu = [
        ...new Set((detailPesanan || []).map((item) => item.menu_id)),
      ];

      let dataMenu = [];

      if (idMenu.length > 0) {
        const { data, error: menuError } = await supabase
          .from("menus")
          .select("id, nama")
          .in("id", idMenu);

        if (menuError) throw menuError;

        dataMenu = data || [];
      }

      // Gabungkan data pesanan dan detail menu
      const hasil = dataPesanan.map((order) => ({
        ...order,
        items: (detailPesanan || [])
          .filter((item) => item.order_id === order.id)
          .map((item) => {
            const menu = dataMenu.find(
              (m) => m.id === item.menu_id
            );

            return {
              ...item,
              nama_menu: menu?.nama || "Menu tidak ditemukan",
            };
          }),
      }));

      setPesanan(hasil);
    } catch (err) {
      console.error("Gagal mengambil riwayat:", err);
      setErrorRiwayat("Gagal mengambil riwayat pesanan. Coba muat ulang.");
    } finally {
      setLoadingRiwayat(false);
    }
  }

  // Ambil riwayat saat halaman dibuka
  useEffect(() => {
    ambilRiwayat();
  }, []);

  // Proses checkout
  async function handleCheckout(e) {
    e.preventDefault();

    setError("");
    setBerhasil("");

    if (cart.length === 0) {
      setError("Keranjang masih kosong.");
      return;
    }

    // Lapis React untuk CHECK qty 1-50 di order_items
    const melebihi = cart.find(
      (item) => !Number.isInteger(item.qty) || item.qty < 1 || item.qty > QTY_MAKS
    );
    if (melebihi) {
      setError(`Jumlah ${melebihi.nama} harus 1-${QTY_MAKS} porsi.`);
      return;
    }

    const err = validasi(form);
    setErrors(err);
    if (Object.keys(err).length > 0) return;

    try {
      setLoading(true);

      const { data, error } = await supabase.rpc("create_order", {
        p_customer_name: form.nama.trim(),
        p_telepon: bersihkanTelepon(form.telepon),
        p_metode: form.metode,
        p_items: cart.map((item) => ({
          menu_id: item.id,
          qty: item.qty,
        })),
      });

      if (error) throw error;

      // Kosongkan keranjang setelah transaksi berhasil
      cart.forEach((item) => {
        hapusKeranjang(item.id);
      });

      setBerhasil(`Pesanan berhasil dibuat! ID Pesanan: ${data}`);

      // Kosongkan form
      setForm(formKosong);

      // Perbarui riwayat agar pesanan terbaru langsung muncul
      await ambilRiwayat();
    } catch (err) {
      console.error("Checkout error:", err);
      setError(terjemahkan(err));
    } finally {
      setLoading(false);
    }
  }

  // Kelas yang sama dengan halaman Reservasi
  const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2";
  const label = "mb-1 block text-sm font-medium";
  const salah = "mt-1 text-sm text-red-600";
  const tombolKecil = "rounded-lg border px-3 py-1 text-sm font-medium disabled:opacity-60";

  return (
    <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Pesanan Saya</h1>
      <div className="garis-judul"></div>
      <p className="mt-4 text-center text-sm">
        Periksa keranjang, lakukan checkout, dan lihat riwayat pesanan.
      </p>

      {/* KERANJANG */}
      <div className="mt-8 rounded-xl bg-white p-4 shadow-md sm:p-6">
        <h2 className="mb-4 font-judul text-xl font-bold">Keranjang Belanja</h2>

        {cart.length === 0 ? (
          <p className="text-sm">Keranjang kamu masih kosong.</p>
        ) : (
          <ul className="space-y-4">
            {cart.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4"
              >
                <div>
                  <h3 className="font-semibold">{item.nama}</h3>
                  <p className="text-sm text-gray-600">{formatRupiah(item.harga)}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => klikKurang(item)}
                    aria-label={`Kurangi ${item.nama}`}
                    className="h-8 w-8 rounded-full border border-nusa-emas font-bold hover:bg-nusa-emas"
                  >
                    -
                  </button>
                  <span className="w-6 text-center font-semibold">{item.qty}</span>
                  <button
                    type="button"
                    onClick={() => klikTambah(item)}
                    disabled={item.qty >= QTY_MAKS}
                    aria-label={`Tambah ${item.nama}`}
                    title={item.qty >= QTY_MAKS ? `Maksimal ${QTY_MAKS} porsi` : undefined}
                    className="h-8 w-8 rounded-full border border-nusa-emas font-bold hover:bg-nusa-emas disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => hapusKeranjang(item.id)}
                    className={`${tombolKecil} ml-2 border-red-600 text-red-600`}
                  >
                    Hapus
                  </button>
                </div>

                <p className="w-full text-right text-sm font-semibold">
                  Subtotal: {formatRupiah(item.harga * item.qty)}
                </p>
              </li>
            ))}
          </ul>
        )}

        {errorKeranjang && <p className="mt-3 text-sm text-red-600">{errorKeranjang}</p>}

        <div className="mt-4 flex justify-between text-lg font-bold">
          <span>Total Pembayaran</span>
          <span className="text-nusa-merah">{formatRupiah(totalHarga)}</span>
        </div>
      </div>

      {/* FORM CHECKOUT */}
      <form
        onSubmit={handleCheckout}
        noValidate
        className="mt-8 space-y-4 rounded-xl bg-white p-4 shadow-md sm:p-6"
      >
        <h2 className="font-judul text-xl font-bold">Form Checkout</h2>

        <div>
          <label htmlFor="checkout-nama" className={label}>Nama lengkap</label>
          <input
            id="checkout-nama"
            name="nama"
            type="text"
            value={form.nama}
            onChange={ubah}
            maxLength={NAMA_MAKS}
            placeholder="Masukkan nama lengkap"
            className={input}
          />
          {errors.nama && <p className={salah}>{errors.nama}</p>}
        </div>

        <div>
          <label htmlFor="checkout-telepon" className={label}>Nomor telepon</label>
          <input
            id="checkout-telepon"
            name="telepon"
            type="tel"
            value={form.telepon}
            onChange={ubah}
            placeholder="Contoh: 081234567890"
            className={input}
          />
          {errors.telepon && <p className={salah}>{errors.telepon}</p>}
        </div>

        <div>
          <label htmlFor="checkout-metode" className={label}>Metode pembayaran</label>
          <select
            id="checkout-metode"
            name="metode"
            value={form.metode}
            onChange={ubah}
            className={input}
          >
            <option value="">Pilih metode pembayaran</option>
            {METODE.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          {errors.metode && <p className={salah}>{errors.metode}</p>}
        </div>

        {error && <p className={salah}>{error}</p>}
        {berhasil && <p className="text-sm text-green-700">{berhasil}</p>}

        <button
          type="submit"
          disabled={loading || cart.length === 0}
          className="w-full rounded-lg bg-nusa-merah py-2 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Memproses Pesanan..." : "Buat Pesanan"}
        </button>
      </form>

      {/* RIWAYAT PESANAN */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-judul text-xl font-bold">Riwayat Pesanan</h2>
        <button
          type="button"
          onClick={ambilRiwayat}
          disabled={loadingRiwayat}
          className={`${tombolKecil} border-nusa-emas`}
        >
          {loadingRiwayat ? "Memuat..." : "Muat Ulang"}
        </button>
      </div>

      {loadingRiwayat && <p className="mt-4 text-sm">Memuat riwayat pesanan...</p>}
      {errorRiwayat && <p className="mt-4 text-sm text-red-600">{errorRiwayat}</p>}
      {!loadingRiwayat && !errorRiwayat && pesanan.length === 0 && (
        <p className="mt-4 text-sm">Kamu belum memiliki riwayat pesanan.</p>
      )}

      {!loadingRiwayat && pesanan.length > 0 && (
        <ul className="mt-4 space-y-3">
          {pesanan.map((order) => (
            <li key={order.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Pesanan #{order.id}</h3>
                  <p className="text-sm text-gray-600">{formatTanggal(order.created_at)}</p>
                </div>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${warnaStatus(
                    order.status
                  )}`}
                >
                  {order.status}
                </span>
              </div>

              <h4 className="mt-3 text-sm font-semibold">Detail Menu</h4>

              {order.items.length === 0 ? (
                <p className="mt-1 text-sm text-gray-600">Detail menu tidak ditemukan.</p>
              ) : (
                <ul className="mt-1 space-y-1 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-3">
                      <span>
                        {item.nama_menu}{" "}
                        <span className="text-gray-600">
                          ({item.qty} x {formatRupiah(item.harga_satuan)})
                        </span>
                      </span>
                      <span>{formatRupiah(item.qty * item.harga_satuan)}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 flex justify-between border-t border-gray-200 pt-3">
                <span className="font-semibold">Total Pembayaran</span>
                <span className="font-bold text-nusa-merah">{formatRupiah(order.total)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
