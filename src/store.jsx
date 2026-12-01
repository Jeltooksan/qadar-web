import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { api, setToken, getToken } from './api.js';
import { translate } from './i18n.js';

export const price = (n) => n.toLocaleString('ru-RU') + ' ₸';
const LS = 'qadar:v2';
const readLocal = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch { return {}; } };
const mergeCart = (a, b) => {
  const m = new Map();
  [...a, ...b].forEach((l) => { const k = l.id + '|' + l.size; m.set(k, { ...l, q: Math.max(m.get(k)?.q || 0, l.q) }); });
  return [...m.values()];
};

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const init = useRef(readLocal()).current;
  const [lang, setLang] = useState(init.lang || 'kk');
  const [products, setProducts] = useState([]);
  const [ready, setReady] = useState(false);
  const [apiErr, setApiErr] = useState(false);
  const [cart, setCart] = useState(init.cart || []);
  const [wish, setWish] = useState(init.wish || []);
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const t = (s, v) => translate(lang, s, v);

  const toast = (msg) => {
    const id = Math.random();
    setToasts((list) => [...list, { id, msg: translate(lang, msg) }]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), 2800);
  };

  const loadProducts = () =>
    api('/products').then((p) => { setProducts(p); setApiErr(false); }).catch(() => setApiErr(true)).finally(() => setReady(true));

  const adopt = async () => {
    const me = await api('/me');
    setUser(me.user);
    setCart((c) => mergeCart(c, me.cart));
    setWish((w) => [...new Set([...w, ...me.wish])]);
  };

  useEffect(() => {
    loadProducts();
    if (getToken()) adopt().catch(() => setToken(null));
  }, []); // eslint-disable-line

  useEffect(() => {
    localStorage.setItem(LS, JSON.stringify({ cart, wish, lang }));
  }, [cart, wish, lang]);

  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(() => {
      api('/me/cart', { method: 'PUT', body: { cart } }).catch(() => {});
      api('/me/wish', { method: 'PUT', body: { wish } }).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [cart, wish, user]);

  useEffect(() => {
    if (user) api('/orders').then(setOrders).catch(() => {});
    else setOrders([]);
  }, [user]);

  const lines = cart.map((l) => ({ ...l, p: products.find((x) => x.id === l.id) })).filter((l) => l.p);
  const count = lines.reduce((a, l) => a + l.q, 0);
  const total = lines.reduce((a, l) => a + l.q * l.p.price, 0);
  const inBag = (id, size) => cart.find((l) => l.id === id && l.size === size)?.q || 0;

  const api2 = {
    lang, setLang, products, ready, apiErr, cart, wish, user, orders, lines, count, total,
    open, setOpen, searchOpen, setSearchOpen, toasts, toast,

    add: (id, size) => {
      const p = products.find((x) => x.id === id);
      const left = (p?.stock[size] ?? 0) - inBag(id, size);
      if (left < 1) return toast(t('{name} ({size}): no more in stock.', { name: p?.name || 'Qadar', size }));
      setCart((c) => (c.some((l) => l.id === id && l.size === size)
        ? c.map((l) => (l.id === id && l.size === size ? { ...l, q: l.q + 1 } : l))
        : [...c, { id, size, q: 1 }]));
      setOpen(true);
    },
    setQty: (id, size, q) => {
      const max = products.find((x) => x.id === id)?.stock[size] ?? 1;
      if (q > max) return toast(t('Only {n} available.', { n: max }));
      setCart((c) => (q < 1 ? c.filter((l) => !(l.id === id && l.size === size)) : c.map((l) => (l.id === id && l.size === size ? { ...l, q } : l))));
    },
    toggleWish: (id) => setWish((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])),

    register: async (f) => {
      try { const r = await api('/auth/register', { method: 'POST', body: f }); setToken(r.token); await adopt(); toast('Welcome to Qadar.'); return null; }
      catch (e) { return t(e.message); }
    },
    login: async (f) => {
      try { const r = await api('/auth/login', { method: 'POST', body: f }); setToken(r.token); await adopt(); return null; }
      catch (e) { return t(e.message); }
    },
    logout: () => { setToken(null); setUser(null); setCart([]); setWish([]); toast('Signed out.'); },

    quote: (promo) => api('/quote', { method: 'POST', body: { items: cart, promo } }),
    placeOrder: async (info, promo) => {
      const o = await api('/orders', { method: 'POST', body: { items: cart, info, promo } });
      setCart([]);
      setOrders((os) => [o, ...os]);
      loadProducts();
      return o;
    },
  };

  return <Ctx.Provider value={api2}>{children}</Ctx.Provider>;
}