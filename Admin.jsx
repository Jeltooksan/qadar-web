import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useStore, price } from '../store.jsx';

function StockRow({ p, onSave }) {
  const [v, setV] = useState(p.stock);
  useEffect(() => setV(p.stock), [p.stock]);
  return (
    <div className="od" style={{ maxWidth: 'none' }}>
      <div className="tt"><b>{p.name}</b><button className="btn" onClick={() => onSave(p, v)}>Save</button></div>
      <div className="sz">
        {p.sizes.map((s) => (
          <label key={s} className="fld" style={{ margin: 0, width: 70 }}>{s}
            <input type="number" min="0" value={v[s]} onChange={(e) => setV({ ...v, [s]: e.target.value })} />
          </label>
        ))}
      </div>
    </div>
  );
}

export default function Admin() {
  const { user, toast } = useStore();
  const [d, setD] = useState(null);
  const [tab, setTab] = useState('orders');
  const [err, setErr] = useState('');
  const load = () => api('/admin/overview').then(setD).catch((e) => setErr(e.message));
  useEffect(() => { if (user?.admin) load(); }, [user]);

  if (!user?.admin) return (
    <main className="pg">
      <h2>Admin</h2>
      <p className="mu" style={{ margin: '20px 0' }}>Sign in with the admin account (set ADMIN_EMAIL on the server; default admin@qadar.kz).</p>
      <Link className="btn" to="/profile">Sign in</Link>
    </main>
  );
  if (!d) return <main className="pg"><p className="mu">{err || 'Loading…'}</p></main>;

  const live = d.orders.filter((o) => o.status !== 'Cancelled');
  const revenue = live.reduce((a, o) => a + o.total, 0);
  const units = live.reduce((a, o) => a + o.items.reduce((s, i) => s + i.q, 0), 0);

  const setStatus = async (id, status) => {
    try {
      const o = await api(`/admin/orders/${id}`, { method: 'PATCH', body: { status } });
      setD((x) => ({ ...x, orders: x.orders.map((y) => (y.id === id ? o : y)) }));
      if (status === 'Cancelled') load(); // stock was returned
      toast('Order updated.');
    } catch (e) { toast(e.message); }
  };
  const saveStock = async (p, stock) => {
    try {
      const r = await api(`/admin/stock/${p.id}`, { method: 'PUT', body: { stock } });
      setD((x) => ({ ...x, products: x.products.map((y) => (y.id === p.id ? r : y)) }));
      toast('Stock saved.');
    } catch (e) { toast(e.message); }
  };

  return (
    <main className="pg">
      <h2>Admin</h2>
      <div className="st" style={{ marginBottom: 8 }}>
        <div><b>{price(revenue)}</b><span>Revenue</span></div>
        <div><b>{live.length}</b><span>Active orders</span></div>
        <div><b>{units}</b><span>Pieces sold</span></div>
        <div><b>{d.subscribers.length}</b><span>Subscribers</span></div>
      </div>
      <div className="tabs">
        {[['orders', 'Orders'], ['stock', 'Stock'], ['subs', 'Subscribers']].map(([k, t]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>

      {tab === 'orders' && (d.orders.length === 0 ? <p className="mu">No orders yet.</p> : (
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
            <tbody>
              {d.orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.id}</td>
                  <td>{new Date(o.date).toLocaleDateString('en-GB')}</td>
                  <td>{o.info.name}<br /><span className="mu">{o.email}, {o.info.phone}<br />{o.info.city}, {o.info.address}</span></td>
                  <td>{o.items.map((i) => <div key={i.id + i.size}>{i.q} × {i.name}, {i.size}</div>)}</td>
                  <td>{price(o.total)}</td>
                  <td>
                    <select value={o.status} disabled={o.status === 'Cancelled'} onChange={(e) => setStatus(o.id, e.target.value)}>
                      {d.statuses.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}

      {tab === 'stock' && d.products.map((p) => <StockRow key={p.id} p={p} onSave={saveStock} />)}

      {tab === 'subs' && (d.subscribers.length === 0 ? <p className="mu">No subscribers yet.</p> : d.subscribers.map((e) => <p key={e}>{e}</p>))}
    </main>
  );
}
