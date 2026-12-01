import { useState } from 'react';
import { Card } from '../components.jsx';
import { useStore, price } from '../store.jsx';

export default function Profile() {
  const { user, orders, wish, products, login, register, logout } = useStore();
  const [mode, setMode] = useState('in');
  const [tab, setTab] = useState('orders');
  const [f, setF] = useState({ name: '', email: '', pass: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setBusy(true); setErr((mode === 'in' ? await login(f) : await register(f)) || ''); setBusy(false); };

  if (!user) {
    return (
      <main className="pg">
        <form className="au" onSubmit={submit}>
          <h2 style={{ marginBottom: 32 }}>{mode === 'in' ? 'Sign in' : 'Create account'}</h2>
          {mode === 'up' && <label className="fld">Full name<input required value={f.name} onChange={set('name')} autoComplete="name" /></label>}
          <label className="fld">Email<input type="email" required value={f.email} onChange={set('email')} autoComplete="email" /></label>
          <label className="fld">Password<input type="password" required minLength={6} value={f.pass} onChange={set('pass')} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
          {err && <p className="err">{err}</p>}
          <button className="btn fill" type="submit" disabled={busy} style={{ width: '100%', marginTop: 12 }}>{mode === 'in' ? 'Sign in' : 'Create account'}</button>
          <p className="mu" style={{ marginTop: 20 }}>
            {mode === 'in' ? 'New to Qadar? ' : 'Already have an account? '}
            <button type="button" className="lk" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }}>
              {mode === 'in' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </form>
      </main>
    );
  }

  const mine = orders;
  const saved = products.filter((p) => wish.includes(p.id));

  return (
    <main className="pg">
      <h2>Hello, {user.name.split(' ')[0]}</h2>
      <div className="tabs">
        {[['orders', `Orders (${mine.length})`], ['wish', `Wishlist (${saved.length})`], ['me', 'Details']].map(([k, t]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t}</button>
        ))}
      </div>

      {tab === 'orders' && (mine.length === 0 ? <p className="mu">No orders yet.</p> : mine.map((o) => (
        <div className="od" key={o.id}>
          <div className="tt"><b>{o.id}</b><span className="mu">{o.status}, {new Date(o.date).toLocaleDateString('en-GB')}</span></div>
          {o.items.map((i) => <p key={i.id + i.size}>{i.q} × {i.name}, {i.size}</p>)}
          <div className="tt" style={{ marginTop: 14 }}><span className="mu">{o.info.city}, {o.info.address}</span><span>{price(o.total)}</span></div>
        </div>
      )))}

      {tab === 'wish' && (saved.length === 0 ? <p className="mu">Tap the heart on any piece to save it here.</p> : <div className="grid">{saved.map((p) => <Card key={p.id} p={p} />)}</div>)}

      {tab === 'me' && (
        <div className="au" style={{ margin: 0 }}>
          <p><span className="mu">Name</span><br />{user.name}</p>
          <p style={{ margin: '16px 0 32px' }}><span className="mu">Email</span><br />{user.email}</p>
          <button className="btn" onClick={logout}>Sign out</button>
        </div>
      )}
    </main>
  );
}
