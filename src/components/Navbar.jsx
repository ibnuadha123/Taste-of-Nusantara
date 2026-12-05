import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const daftarLink = [
  { nama: "Beranda", path: "/" },
  { nama: "Menu", path: "/menu" },
  { nama: "Pesanan", path: "/pesanan" },
  { nama: "Reservasi", path: "/reservasi" },
  { nama: "Galeri", path: "/galeri" },
];

// Halaman khusus admin (route <ProtectedRoute adminOnly /> di App.jsx)
const linkAdmin = [
  { nama: "Pesanan", path: "/admin/pesanan" },
  { nama: "Reservasi", path: "/admin/reservasi" },
  { nama: "Galeri", path: "/admin/galeri" },
];

function Navbar() {
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [adminTerbuka, setAdminTerbuka] = useState(false);
  const { user, profile, loading, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  function tutupMenu() {
    setMenuTerbuka(false);
    setAdminTerbuka(false);
  }

  const [sedangKeluar, setSedangKeluar] = useState(false);

  // Minta konfirmasi, cegah klik ganda, dan tangani kegagalan signOut
  async function keluar() {
    if (sedangKeluar) return;
    if (!window.confirm("Yakin ingin keluar dari akun?")) return;

    setSedangKeluar(true);
    const { error } = await signOut();
    setSedangKeluar(false);

    if (error) {
      window.alert("Gagal keluar. Periksa koneksi internet lalu coba lagi.");
      return;
    }
    tutupMenu();
    navigate("/");
  }

  const kelasLink = ({ isActive }) =>
    `font-medium hover:text-nusa-emas ${isActive ? "text-nusa-emas" : ""}`;

  return (
    <header className="sticky top-0 z-50 bg-nusa-cokelat text-nusa-krem shadow-md">
      <nav className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <NavLink to="/" className="flex items-center gap-3">
          <img
            src="/images/logo.png"
            alt=""
            className="h-12 w-12 rounded-full bg-nusa-emas object-cover md:h-16 md:w-16"
          />
          <span className="font-judul text-xl font-bold md:text-2xl">
            Taste of Nusantara
          </span>
        </NavLink>

        <button
          type="button"
          onClick={() => setMenuTerbuka(!menuTerbuka)}
          className="rounded border border-nusa-emas px-3 py-1 text-sm md:hidden"
          aria-label="Buka menu"
          aria-expanded={menuTerbuka}
        >
          Menu
        </button>

        <ul
          className={`absolute left-0 top-full w-full flex-col gap-4 bg-nusa-cokelat px-4 py-4 md:static md:flex md:w-auto md:flex-row md:items-center md:gap-8 md:p-0 ${
            menuTerbuka ? "flex" : "hidden"
          }`}
        >
          {daftarLink.map((link) => (
            <li key={link.path}>
              <NavLink
                to={link.path}
                onClick={tutupMenu}
                className={kelasLink}
              >
                {link.nama}
              </NavLink>
            </li>
          ))}

          {isAdmin && (
            <li className="relative">
              <button
                type="button"
                onClick={() => setAdminTerbuka(!adminTerbuka)}
                aria-expanded={adminTerbuka}
                className={`font-medium hover:text-nusa-emas ${
                  pathname.startsWith("/admin") ? "text-nusa-emas" : ""
                }`}
              >
                Kelola ▾
              </button>
              {adminTerbuka && (
                <ul className="mt-2 flex flex-col gap-2 pl-4 md:absolute md:right-0 md:top-full md:mt-3 md:w-40 md:rounded-lg md:bg-nusa-cokelat md:p-3 md:shadow-md">
                  {linkAdmin.map((link) => (
                    <li key={link.path}>
                      <NavLink to={link.path} onClick={tutupMenu} className={kelasLink}>
                        {link.nama}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )}

          {!loading &&
            (user ? (
              <>
                <li>
                  <NavLink
                    to="/profil"
                    onClick={tutupMenu}
                    className="text-nusa-emas hover:underline"
                  >
                    Halo, {profile?.nama || user.email}
                  </NavLink>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={keluar}
                    disabled={sedangKeluar}
                    className="rounded border border-nusa-emas px-3 py-1 text-sm hover:bg-nusa-emas hover:text-nusa-cokelat disabled:opacity-60"
                  >
                    {sedangKeluar ? "Keluar..." : "Keluar"}
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/login"
                    onClick={tutupMenu}
                    className={kelasLink}
                  >
                    Masuk
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    onClick={tutupMenu}
                    className="rounded bg-nusa-emas px-3 py-1 text-sm font-semibold text-nusa-cokelat"
                  >
                    Daftar
                  </NavLink>
                </li>
              </>
            ))}
        </ul>
      </nav>
    </header>
  );
}

export default Navbar;
