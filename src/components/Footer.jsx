function Footer() {
  const tahun = new Date().getFullYear();

  return (
    <footer className="bg-nusa-cokelat text-nusa-krem">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <h3 className="mb-3 text-xl font-bold text-nusa-emas">Taste of Nusantara</h3>
          <p className="text-sm leading-relaxed">
            Menyajikan masakan tradisional Indonesia dengan bumbu rempah asli.
          </p>
          <address className="mt-3 text-sm not-italic leading-relaxed">
            Jl. Rempah Nusantara No.17
            <br />
            Medan, Sumatera Utara 20112
          </address>
        </div>
        <div>
          <h3 className="mb-3 text-xl font-bold text-nusa-emas">Jam Buka</h3>
          <ul className="space-y-1 text-sm">
            <li>Senin - Jumat : 10.00 - 22.00</li>
            <li>Sabtu - Minggu : 09.00 - 23.00</li>
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-xl font-bold text-nusa-emas">Kontak</h3>
          <ul className="space-y-1 text-sm">
            <li>Telepon: 0812-0000-0000</li>
            <li>Email: halo@tasteofnusantara.id</li>
          </ul>
          <ul className="mt-4 flex gap-4 text-sm">
            <li><a href="#" className="hover:text-nusa-emas">Instagram</a></li>
            <li><a href="#" className="hover:text-nusa-emas">TikTok</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-nusa-krem/20 py-4 text-center text-xs">
        &copy; {tahun} Taste of Nusantara.
      </div>
    </footer>
  );
}

export default Footer;