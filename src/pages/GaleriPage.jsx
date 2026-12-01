import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GaleriGrid from "../components/galeri/GaleriGrid";
import ModalGambar from "../components/galeri/ModalGambar";
import { galeriContoh } from "../data/galeriContoh";

const JUMLAH_AWAL = 4;
const JEDA_GANTI = 5000;
const DURASI_FADE = 500;

// TODO: ganti dengan data Supabase:
//   const { data, error } = await supabase
//     .from("gallery").select("id, caption, urutan, menus(id, nama, gambar)").order("urutan");
//   if (error) throw error;
//   return data;
async function muatGaleri() {
  return galeriContoh;
}

function siapkan(baris) {
  return baris
    .filter((b) => b.menus?.gambar)
    .map((b) => ({
      id: b.id,
      src: b.menus.gambar,
      keterangan: b.caption?.trim() || b.menus.nama,
    }));
}

function ambilAcak(daftar, jumlah) {
  const salinan = [...daftar];
  for (let i = salinan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [salinan[i], salinan[j]] = [salinan[j], salinan[i]];
  }
  return salinan.slice(0, jumlah);
}

const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function GaleriPage() {
  const { isAdmin } = useAuth();
  const [items, setItems] = useState([]);
  const [acak, setAcak] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [gagal, setGagal] = useState(false);
  const [tampilSemua, setTampilSemua] = useState(false);
  const [pudar, setPudar] = useState(false);
  const [jeda, setJeda] = useState(false);
  const [dipilih, setDipilih] = useState(null);

  useEffect(() => {
    let aktif = true;
    muatGaleri()
      .then((baris) => {
        if (!aktif) return;
        const siap = siapkan(baris);
        setItems(siap);
        setAcak(ambilAcak(siap, JUMLAH_AWAL));
      })
      .catch(() => { if (aktif) setGagal(true); })
      .finally(() => { if (aktif) setMemuat(false); });
    return () => { aktif = false; };
  }, []);

  // rotasi otomatis 4 foto acak; berhenti saat semua ditampilkan, modal terbuka, atau kursor/fokus di grid
  useEffect(() => {
    if (tampilSemua || dipilih || jeda || kurangiGerak || items.length <= JUMLAH_AWAL) return;
    let timerFade;
    const timer = setInterval(() => {
      setPudar(true);
      timerFade = setTimeout(() => {
        setAcak(ambilAcak(items, JUMLAH_AWAL));
        setPudar(false);
      }, DURASI_FADE);
    }, JEDA_GANTI);
    return () => {
      clearInterval(timer);
      clearTimeout(timerFade);
      setPudar(false);
    };
  }, [tampilSemua, dipilih, jeda, items]);

  const tutupModal = useCallback(() => setDipilih(null), []);

  function ubahTampilan() {
    if (tampilSemua) setAcak(ambilAcak(items, JUMLAH_AWAL));
    setTampilSemua(!tampilSemua);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-center text-3xl font-bold text-nusa-merah">Galeri</h1>
      <div className="garis-judul"></div>
      {isAdmin && (
        <p className="mt-4 text-center text-sm">
          <Link to="/admin/galeri" className="font-semibold text-nusa-merah">Kelola Galeri</Link>
        </p>
      )}

      {memuat && <p className="mt-8 text-center text-sm">Memuat galeri...</p>}
      {gagal && <p className="mt-8 text-center text-sm text-red-600">Galeri gagal dimuat. Coba muat ulang halaman.</p>}
      {!memuat && !gagal && items.length === 0 && (
        <p className="mt-8 text-center text-sm">Belum ada foto di galeri.</p>
      )}

      {items.length > 0 && (
        <>
          <GaleriGrid
            items={tampilSemua ? items : acak}
            pudar={pudar}
            onPilih={setDipilih}
            onJeda={() => setJeda(true)}
            onLanjut={() => setJeda(false)}
          />
          {items.length > JUMLAH_AWAL && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={ubahTampilan}
                className="cursor-pointer rounded-full border border-nusa-emas px-6 py-2 text-sm font-medium transition duration-300 hover:bg-nusa-emas hover:text-nusa-cokelat"
              >
                {tampilSemua ? "Tampilkan Lebih Sedikit" : "Lihat Selengkapnya"}
              </button>
            </div>
          )}
        </>
      )}

      {dipilih && <ModalGambar item={dipilih} onTutup={tutupModal} />}
    </section>
  );
}

export default GaleriPage;
