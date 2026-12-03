import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import HomePage from "./pages/HomePage.jsx";
import MenuPage from "./pages/MenuPage.jsx";
import PesananPage from "./pages/PesananPage.jsx";
import ReservasiPage from "./pages/ReservasiPage.jsx";
import GaleriPage from "./pages/GaleriPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import ProfilPage from "./pages/ProfilPage.jsx";
import AdminGaleriPage from "./pages/AdminGaleriPage.jsx";
import AdminReservasiPage from "./pages/AdminReservasiPage.jsx";
import AdminPesananPage from "./pages/AdminPesananPage.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />}></Route>
          <Route path="/menu" element={<MenuPage />}></Route>
          <Route path="/galeri" element={<GaleriPage />}></Route>
          <Route path="/register" element={<RegisterPage />}></Route>
          <Route path="/login" element={<LoginPage />}></Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/pesanan" element={<PesananPage />}></Route>
            <Route path="/reservasi" element={<ReservasiPage />}></Route>
            <Route path="/profil" element={<ProfilPage />}></Route>
          </Route>

<Route element={<ProtectedRoute adminOnly />}>
  <Route path="/admin/galeri" element={<AdminGaleriPage />}></Route>
  <Route path="/admin/reservasi" element={<AdminReservasiPage />}></Route>
  <Route path="/admin/pesanan" element={<AdminPesananPage />}></Route>
</Route>

          <Route path="*" element={<NotFoundPage />}></Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
