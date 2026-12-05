
import { createContext, useContext, useState } from "react";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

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

  // Menambahkan menu ke keranjang
  function tambahKeranjang(menu) {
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
