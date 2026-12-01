import { useEffect, useState } from 'react';
import { CATS, MATERIALS, PATHS } from '../data.js';
import { Card } from '../components.jsx';
import { useStore } from '../store.jsx';
import { api } from '../api.js';
import { translate } from '../i18n.js';

export default function Home() {
  const [cat, setCat] = useState('All');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { products, ready, apiErr, toast, lang = 'kk' } = useStore();
  const t = (s, v) => translate(lang, s, v);
  const list = products.filter((p) => cat === 'All' || p.cat === cat);

  useEffect(() => {
    const f = () => document.documentElement.style.setProperty('--y', window.scrollY);
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  return (
    <main>
      <section className="hero" id="top">
        <svg className="sil ha" viewBox="0 0 200 260" aria-hidden="true"><path d={PATHS.coat} /></svg>
        <div className="hi">
          <p>{t('Autumn / Winter ’26. Cashmere, camel hair and merino, cut in Almaty.')}</p>
          <a className="btn" href="#collection">{t('Shop the collection')}</a>
        </div>
        <h1 className="wm" aria-label="Qadar">
          {'QADAR'.split('').map((l, i) => (
            <span key={i} aria-hidden="true" style={{ animationDelay: `${0.15 + i * 0.11}s` }}>{l}</span>
          ))}
        </h1>
      </section>

      <section id="collection" className="sec">
        <div className="sh">
          <h2>{t('Autumn / Winter ’26')}</h2>
          <div className="ft">
            {CATS.map((c) => (
              <button key={c} className={c === cat ? 'on' : ''} onClick={() => setCat(c)}>{t(c)}</button>
            ))}
          </div>
        </div>
        {apiErr ? <p className="mu">{t('Cannot reach the server. Start it with npm run dev and refresh.')}</p> : (
          <div className="grid">
            {!ready ? [0, 1, 2].map((i) => <div key={i} className="im sk" />) : list.map((p) => <Card key={p.id} p={p} />)}
          </div>
        )}
      </section>

      <section id="atelier" className="ed">
        <div className="e1"><span className="dd">Qadar</span><small>{t('from the Kazakh қадір: worth, esteem')}</small></div>
        <div className="e2">
          <h2>{t('To hold a thing in high esteem.')}</h2>
          <p>{t('Qadar makes a small number of coats, knits and trousers each season. No logos and no excess: only fine cloth, calm proportions and the time it takes to finish a garment properly.')}</p>
          <p>{t('Every piece is cut and sewn in our Almaty atelier from fibres of the Eurasian steppe.')}</p>
          <div className="st">
            <div><b>12 µm</b><span>{t('Cashmere fibre')}</span></div>
            <div><b>{t('48 hours')}</b><span>{t('Hand-finishing per coat')}</span></div>
            <div><b>1</b><span>{t('Atelier, in Almaty')}</span></div>
          </div>
        </div>
      </section>

      <section className="mat" style={{ paddingTop: 'clamp(72px,10vw,140px)' }}>
        {MATERIALS.map(([tit, d]) => <div key={tit}><h3>{t(tit)}</h3><p className="mu">{t(d)}</p></div>)}
      </section>

      <section className="nl">
        <h2>{t('Letters from the atelier')}</h2>
        <p className="mu">{t('New pieces, sent rarely.')}</p>
        {sent ? (
          <p className="dd" style={{ fontSize: 22, marginTop: 36 }}>{t('Thank you. We’ll write soon.')}</p>
        ) : (
          <form className="fm" onSubmit={async (e) => { e.preventDefault(); try { await api('/newsletter', { method: 'POST', body: { email } }); setSent(true); } catch (x) { toast(x.message); } }}>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('Email address')} aria-label={t('Email address')} />
            <button type="submit">{t('Subscribe')}</button>
          </form>
        )}
      </section>
    </main>
  );
}