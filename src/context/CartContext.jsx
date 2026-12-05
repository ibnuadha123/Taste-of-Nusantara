
import { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

// Batas sama dengan CHECK order_items_qty_check (qty between 1 and 50)
const QTY_MAKS = 50;

// Lapis React sebelum create_order(): menu harus sah dan porsinya tidak melebihi batas.
// Mengembalikan pesan error, atau "" bila boleh ditambahkan.
function validasiTambah(menu, cart) {
  if (!menu || !Number.isInteger(menu.id)) return "Menu tidak dikenali.";
  if (!Number.isFinite(menu.harga) || menu.harga <= 0) {
    return `Harga ${menu.nama ?? "menu"} tidak valid, menu tidak bisa dipesan.`;
  }
  const qtySekarang = cart.find((item) => item.id === menu.id)?.qty ?? 0;
  if (qtySekarang >= QTY_MAKS) {
    return `Maksimal ${QTY_MAKS} porsi ${menu.nama} per pesanan.`;
  }
  return "";
}

export function CartProvider({ children }) {
  const [cart, setCart] = useState([]);

  // Kosongkan keranjang saat pengguna keluar atau berganti akun, supaya akun lain
  // di browser yang sama tidak melihat keranjang sebelumnya. Tamu yang baru login
  // (sebelumnya null) tetap memegang keranjangnya.
  const { user } = useAuth();
  const idPengguna = user?.id ?? null;
  const [pemilikKeranjang, setPemilikKeranjang] = useState(idPengguna);
  if (pemilikKeranjang !== idPengguna) {
    if (pemilikKeranjang !== null) setCart([]);
    setPemilikKeranjang(idPengguna);
  }

  // Menambahkan menu ke keranjang. Mengembalikan { ok, pesan } supaya halaman
  // bisa menampilkan alasan bila menu ditolak.
  function tambahKeranjang(menu) {
    const err = validasiTambah(menu, cart);
    if (err) return { ok: false, pesan: err };

    setCart((keranjangSebelumnya) => {
      const menuAda = keranjangSebelumnya.find(
        (item) => item.id === menu.id
      );

      if (menuAda) {
        return keranjangSebelumnya.map((item) =>
          item.id === menu.id
            ? { ...item, qty: item.qty + 1 }
            : item
        );
      }

      return [...keranjangSebelumnya, { ...menu, qty: 1 }];
    });

    const qtyBaru = (cart.find((item) => item.id === menu.id)?.qty ?? 0) + 1;
    return { ok: true, pesan: `${menu.nama} ditambahkan ke keranjang (${qtyBaru} porsi).` };
  }

  // Mengurangi jumlah menu
  function kurangiKeranjang(menuId) {
    setCart((keranjangSebelumnya) =>
      keranjangSebelumnya
        .map((item) =>
          item.id === menuId
            ? { ...item, qty: item.qty - 1 }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  // Menghapus menu dari keranjang
  function hapusKeranjang(menuId) {
    setCart((keranjangSebelumnya) =>
      keranjangSebelumnya.filter((item) => item.id !== menuId)
    );
  }

  // Menghitung total harga
  const totalHarga = cart.reduce(
    (total, item) => total + item.harga * item.qty,
    0
  );

  const value = {
    cart,
    tambahKeranjang,
    kurangiKeranjang,
    hapusKeranjang,
    totalHarga,
    QTY_MAKS,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
