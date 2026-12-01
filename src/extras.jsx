import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore, price } from './store.jsx';

export function Search() {
  const { searchOpen, setSearchOpen, products } = useStore();
  const [q, setQ] = useState('');
  const ref = useRef(null);
  useEffect(() => {
    if (searchOpen) setTimeout(() => ref.current?.focus(), 80); else setQ('');
    const k = (e) => e.key === 'Escape' && setSearchOpen(false);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [searchOpen, setSearchOpen]);
  const term = q.trim().toLowerCase();
  const found = term ? products.filter((p) => `${p.name} ${p.material} ${p.cat}`.toLowerCase().includes(term)) : [];
  return (
    <div className={'sr' + (searchOpen ? ' on' : '')} aria-hidden={!searchOpen}>
      <button className="x" onClick={() => setSearchOpen(false)} aria-label="Close search">✕</button>
      <input ref={ref} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Qadar" aria-label="Search" />
      <div className="sl">
        {term && !found.length && <p className="mu">Nothing found for “{q}”.</p>}
        {found.map((p) => (
          <Link key={p.id} to={`/product/${p.id}`} onClick={() => setSearchOpen(false)} className="it" style={{ gridTemplateColumns: '64px 1fr auto' }}>
            <div className="sw" style={{ background: p.color }} />
            <div><h3>{p.name}</h3><p className="mu">{p.material}</p></div>
            <span>{price(p.price)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return <div className="tw" aria-live="polite">{toasts.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}</div>;
}
