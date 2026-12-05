
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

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

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">

        {/* Judul */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Kelola Pesanan
          </h1>

          <p className="mt-2 text-gray-500">
            Lihat dan kelola seluruh pesanan pelanggan.
          </p>
        </div>

        {/* Ringkasan */}
        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Total Pesanan</p>
            <p className="mt-2 text-2xl font-bold">
              {pesanan.length}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Menunggu</p>
            <p className="mt-2 text-2xl font-bold text-yellow-600">
              {jumlahStatus("menunggu")}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Diproses</p>
            <p className="mt-2 text-2xl font-bold text-blue-600">
              {jumlahStatus("diproses")}
            </p>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-sm text-gray-500">Selesai</p>
            <p className="mt-2 text-2xl font-bold text-green-600">
              {jumlahStatus("selesai")}
            </p>
          </div>
        </div>

        {/* Pesan */}
        {error && (
          <div className="mb-5 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        {pesan && (
          <div className="mb-5 rounded-lg bg-green-100 p-4 text-green-700">
            {pesan}
          </div>
        )}

        {/* Filter dan tombol muat ulang */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <label className="mb-2 block font-medium text-gray-700">
              Filter Status
            </label>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-lg border bg-white px-4 py-2"
            >
              <option value="semua">Semua Pesanan</option>
              <option value="menunggu">Menunggu</option>
              <option value="diproses">Diproses</option>
              <option value="selesai">Selesai</option>
              <option value="dibatalkan">Dibatalkan</option>
            </select>
          </div>

          <button
            type="button"
            onClick={ambilPesanan}
            disabled={loading}
            className="rounded-lg bg-orange-600 px-5 py-2 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </div>

        {/* Daftar Pesanan */}
        <div className="space-y-5">
          {loading ? (
            <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow">
              Memuat data pesanan...
            </div>
          ) : pesananTampil.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center text-gray-500 shadow">
              Tidak ada pesanan ditemukan.
            </div>
          ) : (
            pesananTampil.map((order) => (
              <div
                key={order.id}
                className="rounded-xl bg-white p-6 shadow"
              >
                {/* Informasi pelanggan */}
                <div className="flex flex-wrap justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-gray-800">
                      Pesanan #{order.id}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {formatTanggal(order.created_at)}
                    </p>
                  </div>

                  <span className="h-fit rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold">
                    {order.status}
                  </span>
                </div>

                <div className="my-5 border-t" />

                <div className="grid gap-3 text-sm md:grid-cols-2">
                  <p>
                    <strong>Nama:</strong> {order.customer_name}
                  </p>

                  <p>
                    <strong>Telepon:</strong> {order.telepon || "-"}
                  </p>

                  <p>
                    <strong>Pembayaran:</strong>{" "}
                    {order.metode_pembayaran || "-"}
                  </p>

                  <p>
                    <strong>Total:</strong>{" "}
                    {formatRupiah(order.total)}
                  </p>
                </div>

                {/* Detail menu */}
                <div className="my-5 border-t" />

                <h3 className="mb-3 font-bold text-gray-800">
                  Detail Menu
                </h3>

                {order.items.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Tidak ada detail menu.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between gap-3 text-sm"
                      >
                        <div>
                          <p className="font-medium">
                            {item.nama_menu}
                          </p>

                          <p className="text-gray-500">
                            {item.qty} x{" "}
                            {formatRupiah(item.harga_satuan)}
                          </p>
                        </div>

                        <p className="font-semibold">
                          {formatRupiah(
                            item.qty * item.harga_satuan
                          )}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Ubah status */}
                <div className="mt-6 border-t pt-5">
                  <label className="mb-2 block font-semibold text-gray-700">
                    Ubah Status Pesanan
                  </label>

                  <select
                    value={order.status}
                    onChange={(e) =>
                      ubahStatus(order.id, e.target.value)
                    }
                    className="w-full rounded-lg border p-3 md:w-64"
                  >
                    <option value="menunggu">Menunggu</option>
                    <option value="diproses">Diproses</option>
                    <option value="selesai">Selesai</option>
                    <option value="dibatalkan">Dibatalkan</option>
                  </select>

                  {/* Hapus pesanan */}
                  <button
                    type="button"
                    onClick={() => hapusPesanan(order.id)}
                    className="mt-4 block rounded-lg bg-red-600 px-5 py-2 font-semibold text-white hover:bg-red-700"
                  >
                    Hapus Pesanan
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </div>
  );
}
