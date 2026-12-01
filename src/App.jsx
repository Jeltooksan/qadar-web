import { Routes, Route, Link } from 'react-router-dom';
import { Header, Footer, CartDrawer, ScrollManager } from './components.jsx';
import { Search, Toasts } from './extras.jsx';
import Home from './pages/Home.jsx';
import Product from './pages/Product.jsx';
import Profile from './pages/Profile.jsx';
import Checkout from './pages/Checkout.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  return (
    <>
      <ScrollManager />
      <Header />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/product/:id" element={<Product />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<main className="pg"><h2>Page not found</h2><p style={{ marginTop: 20 }}><Link className="btn" to="/">Back to home</Link></p></main>} />
      </Routes>
      <Footer />
      <CartDrawer />
      <Search />
      <Toasts />
    </>
  );
}