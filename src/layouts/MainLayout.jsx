import { Outlet } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import CartDrawer from "../components/CartDrawer";
import ConfirmModal from "../components/ConfirmModal";
import ToastContainer from "../components/ToastContainer";

export default function MainLayout() {
  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <ConfirmModal />
      <ToastContainer />
    </>
  );
}
