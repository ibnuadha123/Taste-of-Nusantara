
import { useEffect, useState } from "react";
import { useCart } from "../context/CartContext";
import { supabase } from "../lib/supabaseClient";

// Pesan error Supabase tidak ditampilkan mentah
function terjemahkan(error) {
  // P0001 = RAISE EXCEPTION dari fungsi create_order; pesannya kita tulis sendiri (bahasa Indonesia)
  if (error.code === "P0001") return error.message;
  if (error.code === "23514") return "Data pesanan tidak valid. Periksa nama dan nomor telepon.";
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
  } = useCart();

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
      menunggu: "bg-yellow-100 text-yellow-700",
      diproses: "bg-blue-100 text-blue-700",
      selesai: "bg-green-100 text-green-700",
      dibatalkan: "bg-red-100 text-red-700",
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

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">

        <h1 className="mb-2 text-3xl font-bold text-gray-800">
          Pesanan Saya
        </h1>

        <p className="mb-8 text-gray-500">
          Periksa keranjang, lakukan checkout, dan lihat riwayat pesanan.
        </p>

        {/* KERANJANG */}
        <div className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-gray-800">
            Keranjang Belanja
          </h2>

          {cart.length === 0 ? (
            <p className="text-gray-500">
              Keranjang kamu masih kosong.
            </p>
          ) : (
            <div className="space-y-5">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b pb-5"
                >
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      {item.nama}
                    </h3>

                    <p className="text-sm text-gray-500">
                      {formatRupiah(item.harga)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => kurangiKeranjang(item.id)}
                      className="rounded bg-gray-200 px-3 py-1 font-bold"
                    >
                      -
                    </button>

                    <span className="font-semibold">
                      {item.qty}
                    </span>

                    <button
                      type="button"
                      onClick={() => tambahKeranjang(item)}
                      className="rounded bg-gray-200 px-3 py-1 font-bold"
                    >
                      +
                    </button>

                    <button
                      type="button"
                      onClick={() => hapusKeranjang(item.id)}
                      className="rounded bg-red-100 px-3 py-1 text-red-600"
                    >
                      Hapus
                    </button>
                  </div>

                  <p className="w-full text-right font-semibold text-gray-700">
                    Subtotal: {formatRupiah(item.harga * item.qty)}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="mt-6 flex justify-between text-lg font-bold">
            <span>Total Pembayaran</span>
            <span>{formatRupiah(totalHarga)}</span>
          </div>
        </div>

        {/* FORM CHECKOUT */}
        <div className="mb-10 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-gray-800">
            Form Checkout
          </h2>

          <form onSubmit={handleCheckout} noValidate className="space-y-5">
            <div>
              <label htmlFor="checkout-nama" className="mb-2 block font-medium">
                Nama Lengkap
              </label>

              <input
                id="checkout-nama"
                name="nama"
                type="text"
                value={form.nama}
                onChange={ubah}
                maxLength={NAMA_MAKS}
                placeholder="Masukkan nama lengkap"
                className="w-full rounded-lg border p-3"
              />
              {errors.nama && <p className="mt-1 text-sm text-red-600">{errors.nama}</p>}
            </div>

            <div>
              <label htmlFor="checkout-telepon" className="mb-2 block font-medium">
                Nomor Telepon
              </label>

              <input
                id="checkout-telepon"
                name="telepon"
                type="tel"
                value={form.telepon}
                onChange={ubah}
                placeholder="Contoh: 081234567890"
                className="w-full rounded-lg border p-3"
              />
              {errors.telepon && <p className="mt-1 text-sm text-red-600">{errors.telepon}</p>}
            </div>

            <div>
              <label htmlFor="checkout-metode" className="mb-2 block font-medium">
                Metode Pembayaran
              </label>

              <select
                id="checkout-metode"
                name="metode"
                value={form.metode}
                onChange={ubah}
                className="w-full rounded-lg border p-3"
              >
                <option value="">Pilih metode pembayaran</option>
                {METODE.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              {errors.metode && <p className="mt-1 text-sm text-red-600">{errors.metode}</p>}
            </div>

            {error && (
              <div className="rounded-lg bg-red-100 p-3 text-red-700">
                {error}
              </div>
            )}

            {berhasil && (
              <div className="rounded-lg bg-green-100 p-3 text-green-700">
                {berhasil}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || cart.length === 0}
              className="w-full rounded-lg bg-orange-600 py-3 font-bold text-white hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Memproses Pesanan..." : "Buat Pesanan"}
            </button>
          </form>
        </div>

        {/* RIWAYAT PESANAN */}
        <div className="rounded-xl bg-white p-6 shadow">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Riwayat Pesanan
              </h2>

              <p className="mt-1 text-gray-500">
                Daftar pesanan yang pernah kamu buat.
              </p>
            </div>

            <button
              type="button"
              onClick={ambilRiwayat}
              disabled={loadingRiwayat}
              className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-300"
            >
              {loadingRiwayat ? "Memuat..." : "Muat Ulang"}
            </button>
          </div>

          {loadingRiwayat && (
            <p className="text-gray-500">
              Memuat riwayat pesanan...
            </p>
          )}

          {errorRiwayat && (
            <div className="rounded-lg bg-red-100 p-3 text-red-700">
              {errorRiwayat}
            </div>
          )}

          {!loadingRiwayat &&
            !errorRiwayat &&
            pesanan.length === 0 && (
              <p className="text-gray-500">
                Kamu belum memiliki riwayat pesanan.
              </p>
            )}

          {!loadingRiwayat && pesanan.length > 0 && (
            <div className="space-y-5">
              {pesanan.map((order) => (
                <div
                  key={order.id}
                  className="rounded-lg border border-gray-200 p-5"
                >
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-gray-800">
                        Pesanan #{order.id}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {formatTanggal(order.created_at)}
                      </p>
                    </div>

                    <span
                      className={`h-fit rounded-full px-3 py-1 text-sm font-semibold ${warnaStatus(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="my-4 border-t border-gray-200" />

                  <h4 className="mb-3 font-semibold text-gray-700">
                    Detail Menu
                  </h4>

                  {order.items.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      Detail menu tidak ditemukan.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between gap-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-gray-800">
                              {item.nama_menu}
                            </p>

                            <p className="text-gray-500">
                              {item.qty} x{" "}
                              {formatRupiah(item.harga_satuan)}
                            </p>
                          </div>

                          <p className="font-medium text-gray-700">
                            {formatRupiah(
                              item.qty * item.harga_satuan
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex justify-between border-t pt-4">
                    <span className="font-semibold text-gray-700">
                      Total Pembayaran
                    </span>

                    <span className="font-bold text-orange-600">
                      {formatRupiah(order.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
