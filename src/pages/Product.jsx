import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Card, Sil } from '../components.jsx';
import { useStore, price } from '../store.jsx';
import { translate, translateProduct } from '../i18n.js';

export default function Product() {
  const { id } = useParams();
  const { products, ready, add, wish, toggleWish, lang = 'kk' } = useStore();
  const t = (s, v) => translate(lang, s, v);
  const tp = (prod, k) => translateProduct(lang, prod, k);
  const [size, setSize] = useState(null);
  const [warn, setWarn] = useState(false);
  const p = products.find((x) => x.id === id);

  if (!ready) return <main className="pg"><div className="pd"><div className="im sk" /></div></main>;
  if (!p) return <main className="pg"><h2>{t('Product not found')}</h2><p style={{ marginTop: 20 }}><Link className="btn" to="/#collection">{t('Back to collection')}</Link></p></main>;

  const only = p.sizes.length === 1 ? p.sizes[0] : null;
  const chosen = size || (only && p.stock[only] > 0 ? only : null);
  const liked = wish.includes(p.id);
  const soldOut = p.sizes.every((s) => p.stock[s] < 1);
  const onAdd = () => { if (!chosen) return setWarn(true); setWarn(false); add(p.id, chosen); };

  return (
    <main className="pg">
      <div className="pd">
        <div className="im" style={{ '--c': p.color, color: p.dark ? 'rgba(255,255,255,.6)' : 'rgba(30,24,18,.5)' }}>
          {p.image ? (
            <img
              src={p.image}
              alt={p.name}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <Sil type={p.type} />
          )}
        </div>
        <div className="pi">
          <p className="mu">{t(p.cat)}</p>
          <h1 style={{ fontSize: 'clamp(34px,4vw,56px)', lineHeight: 1.05 }}>{p.name}</h1>
          <p style={{ fontSize: 18 }}>{price(p.price)}</p>
          <p>{tp(p, 'desc')}</p>
          <p className="mu">{tp(p, 'material')}</p>
          <div className="sz" role="group" aria-label="Size">
            {p.sizes.map((s) => (
              <button key={s} disabled={p.stock[s] < 1} className={s === chosen ? 'on' : ''} onClick={() => { setSize(s); setWarn(false); }}>{s}</button>
            ))}
          </div>
          {chosen && p.stock[chosen] <= 2 && <p className="mu">{t('Only {n} left in {s}.', { n: p.stock[chosen], s: chosen })}</p>}
          {warn && <p className="err">{t('Please choose a size.')}</p>}
          <button className="btn fill" disabled={soldOut} onClick={onAdd}>{soldOut ? t('Sold out') : t('Add to bag')}</button>
          <button className="btn" onClick={() => toggleWish(p.id)}>{liked ? t('Remove from wishlist') : t('Save to wishlist')}</button>
        </div>
      </div>
      <h2 style={{ margin: '96px 0 40px' }}>{t('You may also like')}</h2>
      <div className="grid">{products.filter((x) => x.id !== p.id).slice(0, 3).map((x) => <Card key={x.id} p={x} />)}</div>
    </main>
  );
}