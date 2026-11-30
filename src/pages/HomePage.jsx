import { NavLink } from "react-router-dom";

function HomePage() {
  return (
    <section className="relative flex min-h-[85vh] items-center overflow-hidden bg-nusa-cokelat">
      <img
        src="/images/hero.jpg"
        alt="Hidangan khas Nusantara di atas meja"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-nusa-cokelat/70"></div>
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-20 text-center text-white sm:px-6">
        <p className="animasi-muncul mb-3 text-sm font-medium uppercase tracking-widest text-nusa-emas">
          Restoran Masakan Tradisional Indonesia
        </p>
        <h1 className="animasi-muncul text-4xl font-bold sm:text-5xl md:text-6xl">
          Taste of Nusantara
        </h1>
        <p className="animasi-muncul-2 mx-auto mt-4 max-w-2xl text-base text-nusa-krem sm:text-lg">
          Cita rasa tradisional dari Sabang sampai Merauke, disajikan hangat untuk Anda dan keluarga.
        </p>
        <div className="animasi-muncul-3 mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <NavLink
            to="/menu"
            className="rounded-full bg-nusa-emas px-8 py-3 font-semibold text-nusa-cokelat transition hover:bg-nusa-merah hover:text-white"
          >
            Lihat Menu
          </NavLink>
          <NavLink
            to="/reservasi"
            className="rounded-full border-2 border-white px-8 py-3 font-semibold text-white transition hover:bg-white hover:text-nusa-cokelat"
          >
            Reservasi Meja
          </NavLink>
        </div>
      </div>
    </section>
  );
}

export default HomePage;