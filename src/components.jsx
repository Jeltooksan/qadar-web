import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PATHS } from './data.js';
import { useStore, price } from './store.jsx';
import { translate, translateProduct } from './i18n.js';

export const Sil = ({ type }) => (
  <svg className="sil" viewBox="0 0 200 260" aria-hidden="true"><path d={PATHS[type]} /></svg>
);

export function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 60);
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function Header() {
  const { count, setOpen, setSearchOpen, user, lang = 'kk', setLang } = useStore();
  const t = (s, v) => translate(lang, s, v);
  const { pathname } = useLocation();
  const [sc, setSc] = useState(false);
  useEffect(() => {
    const f = () => setSc(window.scrollY > 40);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  return (
    <header className={'hd' + (sc || pathname !== '/' ? ' sc' : '')}>
      <nav>
        <Link to="/#collection">{t('Collection')}</Link>
        <Link to="/#atelier">{t('Atelier')}</Link>
      </nav>
      <Link className="logo" to="/">Qadar</Link>
      <div className="hr">
        {setLang && (
          <button
            className="bg"
            onClick={() => setLang(lang === 'kk' ? 'ru' : lang === 'ru' ? 'en' : 'kk')}
            aria-label="Language"
          >
            {lang === 'kk' ? 'KZ' : lang === 'ru' ? 'RU' : 'EN'}
          </button>
        )}
        <button className="bg" onClick={() => setSearchOpen(true)}>{t('Search')}</button>
        <Link className="bg" to="/profile">{user ? user.name.split(' ')[0] : t('Account')}</Link>
        <button className="bg" onClick={() => setOpen(true)}>{t('Bag')} ({count})</button>
      </div>
    </header>
  );
}

export function Card({ p }) {
  const { add, wish, toggleWish, lang = 'kk' } = useStore();
  const t = (s, v) => translate(lang, s, v);
  const tp = (prod, k) => translateProduct(lang, prod, k);
  const liked = wish.includes(p.id);
  const first = p.sizes.find((s) => p.stock[s] > 0);
  const mid = p.sizes[2] && p.stock[p.sizes[2]] > 0 ? p.sizes[2] : first;
  return (
    <article className="card">
      <div className="im" style={{ '--c': p.color, color: p.dark ? 'rgba(255,255,255,.6)' : 'rgba(30,24,18,.5)' }}>
        <Link className="ln" to={`/product/${p.id}`} aria-label={p.name} />
        {p.image ? (
          <img
            src={p.image}
            alt={p.name}
            loading="lazy"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
          />
        ) : (
          <Sil type={p.type} />
        )}
        <button className="hv" onClick={() => toggleWish(p.id)} aria-pressed={liked} aria-label={t('Save to wishlist')}>{liked ? '♥' : '♡'}</button>
        {first ? <button className="add" onClick={() => add(p.id, mid)}>{t('Add to bag')}</button> : <span className="add so">{t('Sold out')}</span>}
      </div>
      <div className="mt">
        <div><h3>{p.name}</h3><p className="mu">{tp(p, 'material')}</p></div>
        <span>{price(p.price)}</span>
      </div>
    </article>
  );
}

export function CartDrawer() {
  const { open, setOpen, lines, count, total, setQty, lang = 'kk' } = useStore();
  const t = (s, v) => translate(lang, s, v);
  useEffect(() => {
    const k = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [setOpen]);
  return (
    <>
      <div className={'ov' + (open ? ' on' : '')} onClick={() => setOpen(false)} />
      <aside className={'dr' + (open ? ' on' : '')} aria-hidden={!open}>
        <div className="dh"><span>{t('Bag')} ({count})</span><button onClick={() => setOpen(false)} aria-label="Close bag">✕</button></div>
        <div className="di">
          {lines.length === 0 && <p className="mu" style={{ padding: '28px 0' }}>{t('Your bag is empty. Add a piece from the collection.')}</p>}
          {lines.map((l) => (
            <div className="it" key={l.id + l.size}>
              <div className="sw" style={{ background: l.p.color, overflow: 'hidden' }}>
                {l.p.image && <img src={l.p.image} alt={l.p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
              </div>
              <div>
                <h3>{l.p.name}</h3>
                <p className="mu">{l.size}</p>
                <div className="qt">
                  <button onClick={() => setQty(l.id, l.size, l.q - 1)} aria-label="Decrease">−</button>
                  <span>{l.q}</span>
                  <button onClick={() => setQty(l.id, l.size, l.q + 1)} aria-label="Increase">+</button>
                </div>
              </div>
              <span>{price(l.p.price * l.q)}</span>
            </div>
          ))}
        </div>
        <div className="df">
          <div className="tt"><span>{t('Total')}</span><span>{price(total)}</span></div>
          {lines.length > 0
            ? <Link className="btn fill" to="/checkout" onClick={() => setOpen(false)}>{t('Checkout')}</Link>
            : <button className="btn" onClick={() => setOpen(false)}>{t('Continue shopping')}</button>}
        </div>
      </aside>
    </>
  );
}

export function Footer() {
  const { lang = 'kk' } = useStore();
  const t = (s, v) => translate(lang, s, v);
  return (
    <footer>
      <div className="fc">
        <div><h4>{t('Client care')}</h4><Link to="/profile">{t('Orders')}</Link><Link to="/profile">{t('Wishlist')}</Link><Link to="/checkout">{t('Checkout')}</Link></div>
        <div><h4>{t('Atelier')}</h4><Link to="/#atelier">{t('Our story')}</Link><Link to="/#collection">{t('Collection')}</Link></div>
        <div><h4>{t('Follow')}</h4><a href="https://instagram.com">Instagram</a><a href="https://t.me">Telegram</a></div>
        <div><h4>{t('Almaty')}</h4><p className="mu">{t('Kazakhstan')}</p></div>
      </div>
      <p className="cp mu">{t('© 2026 Qadar. All rights reserved.')}</p>
    </footer>
  );
}