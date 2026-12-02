import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const daftarLink = [
  { nama: "Beranda", path: "/" },
  { nama: "Menu", path: "/menu" },
  { nama: "Pesanan", path: "/pesanan" },
  { nama: "Reservasi", path: "/reservasi" },
  { nama: "Galeri", path: "/galeri" },
];

function Navbar() {
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const { user, profile, loading, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  async function keluar() {
    await signOut();
    setMenuTerbuka(false);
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
                onClick={() => setMenuTerbuka(false)}
                className={kelasLink}
              >
                {link.nama}
              </NavLink>
            </li>
          ))}

          {isAdmin && (
            <li>
              <NavLink
                to="/admin/reservasi"
                onClick={() => setMenuTerbuka(false)}
                className={kelasLink}
              >
                Kelola Reservasi
              </NavLink>
            </li>
          )}

          {!loading &&
            (user ? (
              <>
                <li>
                  <NavLink
                    to="/profil"
                    onClick={() => setMenuTerbuka(false)}
                    className="text-nusa-emas hover:underline"
                  >
                    Halo, {profile?.nama || user.email}
                  </NavLink>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={keluar}
                    className="rounded border border-nusa-emas px-3 py-1 text-sm hover:bg-nusa-emas hover:text-nusa-cokelat"
                  >
                    Keluar
                  </button>
                </li>
              </>
            ) : (
              <>
                <li>
                  <NavLink
                    to="/login"
                    onClick={() => setMenuTerbuka(false)}
                    className={kelasLink}
                  >
                    Masuk
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    to="/register"
                    onClick={() => setMenuTerbuka(false)}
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
