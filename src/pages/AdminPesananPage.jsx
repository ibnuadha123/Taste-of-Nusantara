
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

// Warna status sama dengan halaman Pesanan dan Reservasi
const STATUS_KELAS = {
  menunggu: "bg-yellow-100 text-yellow-800",
  diproses: "bg-blue-100 text-blue-800",
  selesai: "bg-green-100 text-green-800",
  dibatalkan: "bg-gray-200 text-gray-600",
};

export default function AdminPesananPage() {
  const [pesanan, setPesanan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [filterStatus, setFilterStatus] = useState("semua");

  // Format harga menjadi Rupiah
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

  // Mengambil seluruh pesanan
  async function ambilPesanan() {
    try {
      setLoading(true);
      setError("");

      const { data: dataPesanan, error: pesananError } =
        await supabase
          .from("orders")
          .select("*")
          .order("created_at", { ascending: false });

      if (pesananError) throw pesananError;

      if (!dataPesanan || dataPesanan.length === 0) {
        setPesanan([]);
        return;
      }

      // Mengambil detail pesanan
      const idPesanan = dataPesanan.map((item) => item.id);

      const { data: detail, error: detailError } =
        await supabase
          .from("order_items")
          .select("*")
          .in("order_id", idPesanan);

      if (detailError) throw detailError;

      // Mengambil nama menu
      const idMenu = [
        ...new Set((detail || []).map((item) => item.menu_id)),
      ];

      let daftarMenu = [];

      if (idMenu.length > 0) {
        const { data, error: menuError } = await supabase
          .from("menus")
          .select("id, nama")
          .in("id", idMenu);

        if (menuError) throw menuError;

        daftarMenu = data || [];
      }

      // Menggabungkan pesanan dengan detail menu
      const hasil = dataPesanan.map((order) => ({
        ...order,
        items: (detail || [])
          .filter((item) => item.order_id === order.id)
          .map((item) => {
            const menu = daftarMenu.find(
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
      console.error("Gagal mengambil pesanan:", err);
      setError("Gagal mengambil data pesanan. Coba muat ulang.");
    } finally {
      setLoading(false);
    }
  }

  // Mengubah status pesanan
  async function ubahStatus(id, statusBaru) {
    try {
      setError("");
      setPesan("");

      const { data, error: updateError } = await supabase
        .from("orders")
        .update({ status: statusBaru })
        .eq("id", id)
        .select();

      if (updateError) throw updateError;

      // RLS yang menolak tidak memberi error, hanya 0 baris
      if (!data || data.length === 0) {
        setError("Status tidak tersimpan. Pastikan akun Anda admin.");
        return;
      }

      setPesan(`Status pesanan #${id} berhasil diubah.`);
      await ambilPesanan();
    } catch (err) {
      console.error("Gagal mengubah status:", err);
      setError("Gagal mengubah status pesanan. Coba lagi.");
    }
  }

  // Menghapus pesanan
  async function hapusPesanan(id) {
    const yakin = window.confirm(
      `Apakah kamu yakin ingin menghapus pesanan #${id}?`
    );

    if (!yakin) return;

    try {
      setError("");
      setPesan("");

      const { data, error: deleteError } = await supabase
        .from("orders")
        .delete()
        .eq("id", id)
        .select();

      if (deleteError) throw deleteError;

      if (!data || data.length === 0) {
        setError("Pesanan tidak terhapus. Pastikan akun Anda admin.");
        return;
      }

      setPesan(`Pesanan #${id} berhasil dihapus.`);
      await ambilPesanan();
    } catch (err) {
      console.error("Gagal menghapus pesanan:", err);
      setError("Gagal menghapus pesanan. Coba lagi.");
    }
  }

  // Ambil data saat halaman dibuka
  useEffect(() => {
    ambilPesanan();
  }, []);

  // Filter pesanan berdasarkan status
  const pesananTampil =
    filterStatus === "semua"
      ? pesanan
      : pesanan.filter((item) => item.status === filterStatus);

  // Menghitung jumlah pesanan berdasarkan status
  const jumlahStatus = (status) =>
    pesanan.filter((item) => item.status === status).length;

  // Kelas yang sama dengan halaman Kelola Reservasi
  const input = "w-full rounded-lg border border-gray-300 bg-white px-3 py-2";
  const tombolKecil = "rounded-lg border px-3 py-1 text-sm font-medium disabled:opacity-60";

  const ringkasan = [
    { judul: "Total Pesanan", jumlah: pesanan.length },
    { judul: "Menunggu", jumlah: jumlahStatus("menunggu") },
    { judul: "Diproses", jumlah: jumlahStatus("diproses") },
    { judul: "Selesai", jumlah: jumlahStatus("selesai") },
  ];

  return (
    <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Kelola Pesanan</h1>
      <div className="garis-judul"></div>
      <p className="mt-4 text-center text-sm">Lihat dan kelola seluruh pesanan pelanggan.</p>

      {/* Ringkasan */}
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {ringkasan.map((r) => (
          <div key={r.judul} className="rounded-xl bg-white p-4 text-center shadow-md">
            <p className="text-sm">{r.judul}</p>
            <p className="mt-1 font-judul text-2xl font-bold text-nusa-merah">{r.jumlah}</p>
          </div>
        ))}
      </div>

      {/* Judul daftar, filter, dan muat ulang */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-judul text-xl font-bold">Daftar Pesanan ({pesananTampil.length})</h2>
        <div className="flex gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            aria-label="Filter status"
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="semua">Semua status</option>
            <option value="menunggu">Menunggu</option>
            <option value="diproses">Diproses</option>
            <option value="selesai">Selesai</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
          <button
            type="button"
            onClick={ambilPesanan}
            disabled={loading}
            className={`${tombolKecil} border-nusa-emas`}
          >
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </div>
      </div>

      {pesan && <p className="mt-2 text-sm text-green-700">{pesan}</p>}
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      {/* Daftar Pesanan */}
      {loading ? (
        <p className="mt-4 text-sm">Memuat data pesanan...</p>
      ) : pesananTampil.length === 0 ? (
        <p className="mt-4 text-sm">Tidak ada pesanan ditemukan.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {pesananTampil.map((order) => (
            <li key={order.id} className="rounded-xl border border-gray-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold">Pesanan #{order.id}</h3>
                  <p className="text-sm text-gray-600">{formatTanggal(order.created_at)}</p>
                </div>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    STATUS_KELAS[order.status] ?? "bg-gray-100"
                  }`}
                >
                  {order.status}
                </span>
              </div>

              <div className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                <p><span className="font-semibold">Nama:</span> {order.customer_name}</p>
                <p><span className="font-semibold">Telepon:</span> {order.telepon || "-"}</p>
                <p><span className="font-semibold">Pembayaran:</span> {order.metode_pembayaran || "-"}</p>
                <p>
                  <span className="font-semibold">Total:</span>{" "}
                  <span className="font-bold text-nusa-merah">{formatRupiah(order.total)}</span>
                </p>
              </div>

              <h4 className="mt-3 text-sm font-semibold">Detail Menu</h4>
              {order.items.length === 0 ? (
                <p className="mt-1 text-sm text-gray-600">Tidak ada detail menu.</p>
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

              {/* Ubah status dan hapus */}
              <div className="mt-3 flex flex-wrap items-end gap-2 border-t border-gray-200 pt-3">
                <div className="w-full sm:w-56">
                  <label htmlFor={`status-${order.id}`} className="mb-1 block text-sm font-medium">
                    Ubah status
                  </label>
                  <select
                    id={`status-${order.id}`}
                    value={order.status}
                    onChange={(e) => ubahStatus(order.id, e.target.value)}
                    className={input}
                  >
                    <option value="menunggu">Menunggu</option>
                    <option value="diproses">Diproses</option>
                    <option value="selesai">Selesai</option>
                    <option value="dibatalkan">Dibatalkan</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => hapusPesanan(order.id)}
                  className={`${tombolKecil} border-red-600 py-2 text-red-600`}
                >
                  Hapus Pesanan
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
