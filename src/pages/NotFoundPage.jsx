import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-24 text-center sm:px-6">
      <p className="font-judul text-6xl font-bold text-nusa-emas">404</p>
      <h1 className="mt-4 text-3xl font-bold text-nusa-merah">Halaman tidak ditemukan</h1>
      <div className="garis-judul"></div>
      <p className="mt-6 text-gray-600">
        Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.
      </p>
      <Link
        to="/"
        className="mt-8 inline-block rounded-full bg-nusa-emas px-8 py-3 font-semibold text-nusa-cokelat transition hover:bg-nusa-merah hover:text-white"
      >
        Kembali ke Beranda
      </Link>
    </section>
  );
}

export default NotFoundPage;
