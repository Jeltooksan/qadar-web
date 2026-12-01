import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore, price } from '../store.jsx';

export default function Checkout() {
  const { lines, user, placeOrder, quote, toast } = useStore();
  const [f, setF] = useState({ name: user?.name || '', email: user?.email || '', phone: '', city: 'Almaty', address: '' });
  const [promo, setPromo] = useState('');
  const [applied, setApplied] = useState('');
  const [q, setQ] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const key = JSON.stringify(lines.map((l) => [l.id, l.size, l.q]));

  useEffect(() => {
    if (!lines.length) return;
    let on = true;
    quote(applied).then((r) => on && (setQ(r), setErr(''))).catch((e) => on && setErr(e.message));
    return () => { on = false; };
  }, [key, applied]); // eslint-disable-line

  const apply = async () => {
    try { const r = await quote(promo.trim()); setQ(r); setApplied(promo.trim()); setErr(''); toast('Promo code applied.'); }
    catch (e) { setErr(e.message); }
  };
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { setDone(await placeOrder(f, applied)); } catch (x) { setErr(x.message); }
    setBusy(false);
  };

  if (done) return (
    <main className="pg"><div className="au" style={{ margin: '0 auto', textAlign: 'center' }}>
      <h2>Thank you</h2>
      <p style={{ margin: '20px 0 32px' }}>Order {done.id} is confirmed for {price(done.total)}. We will contact you on {done.info.phone} to arrange delivery.</p>
      <Link className="btn fill" to={user ? '/profile' : '/'}>{user ? 'View my orders' : 'Back to home'}</Link>
    </div></main>
  );
  if (!lines.length) return <main className="pg"><h2>Your bag is empty</h2><p style={{ marginTop: 20 }}><Link className="btn" to="/#collection">Shop the collection</Link></p></main>;

  return (
    <main className="pg">
      <h2 style={{ marginBottom: 40 }}>Checkout</h2>
      <div className="co">
        <form id="co-form" onSubmit={submit}>
          <label className="fld">Full name<input required value={f.name} onChange={set('name')} autoComplete="name" /></label>
          {!user && <label className="fld">Email<input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>}
          <label className="fld">Phone<input type="tel" required value={f.phone} onChange={set('phone')} autoComplete="tel" /></label>
          <label className="fld">City<input required value={f.city} onChange={set('city')} autoComplete="address-level2" /></label>
          <label className="fld">Address<input required value={f.address} onChange={set('address')} autoComplete="street-address" /></label>
          <p className="mu">Payment is arranged on delivery. No card details are collected.</p>
        </form>
        <div>
          {lines.map((l) => (
            <div className="it" key={l.id + l.size}>
              <div className="sw" style={{ background: l.p.color }} />
              <div><h3>{l.p.name}</h3><p className="mu">{l.size}, quantity {l.q}</p></div>
              <span>{price(l.p.price * l.q)}</span>
            </div>
          ))}
          <div className="fm" style={{ margin: '24px 0' }}>
            <input value={promo} onChange={(e) => setPromo(e.target.value)} placeholder="Promo code (try QADAR10)" aria-label="Promo code" />
            <button type="button" onClick={apply}>Apply</button>
          </div>
          {q && <div className="sm">
            <div className="tt"><span className="mu">Subtotal</span><span>{price(q.subtotal)}</span></div>
            {q.discount > 0 && <div className="tt"><span className="mu">Discount</span><span>−{price(q.discount)}</span></div>}
            <div className="tt"><span className="mu">Delivery</span><span>{q.shipping ? price(q.shipping) : 'Complimentary'}</span></div>
            <div className="tt" style={{ fontSize: 18 }}><span>Total</span><span>{price(q.total)}</span></div>
          </div>}
          {err && <p className="err" style={{ margin: '12px 0' }}>{err}</p>}
          <button className="btn fill" type="submit" form="co-form" disabled={busy || !q || !!err} style={{ width: '100%', marginTop: 16 }}>{busy ? 'Placing order…' : 'Place order'}</button>
        </div>
      </div>
    </main>
  );
}
