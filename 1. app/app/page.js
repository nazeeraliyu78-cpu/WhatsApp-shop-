'use client';
import { useEffect, useState } from 'react';

export default function ShopPage() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('phone')) setPhone(params.get('phone'));
    fetch('/api/products')
      .then((res) => res.json())
      .then((data) => {
        setProducts(data.products || []);
        setLoading(false);
      });
  }, []);

  const updateQty = (id, delta, maxStock) => {
    setCart((prev) => {
      const next = Math.max(0, Math.min(maxStock, (prev[id] || 0) + delta));
      const updated = { ...prev, [id]: next };
      if (next === 0) delete updated[id];
      return updated;
    });
  };

  const totalKobo = products.reduce((sum, p) => sum + (cart[p.id] || 0) * p.price_kobo, 0);

  const handleCheckout = async () => {
    if (!phone) return alert('Please enter your WhatsApp phone number (e.g., 2348012345678)');
    setPaying(true);
    const items = products
      .filter((p) => cart[p.id] > 0)
      .map((p) => ({ id: p.id, name: p.name, qty: cart[p.id], price_kobo: p.price_kobo }));

    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, name, items, totalKobo }),
    });
    const data = await res.json();
    if (data.authorization_url) {
      window.location.href = data.authorization_url;
    } else {
      alert(data.error || 'Payment initialization failed');
      setPaying(false);
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: 16, paddingBottom: 100 }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>Live Inventory</h1>
      <p style={{ color: '#71717a', fontSize: 14, marginTop: 0 }}>Select items to order & pay instantly</p>

      {loading ? <p>Loading live stock...</p> : products.map((p) => (
        <div key={p.id} style={{ background: '#fff', padding: 14, borderRadius: 12, marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <div>
            <div style={{ fontWeight: 600 }}>{p.name}</div>
            <div style={{ fontSize: 13, color: '#71717a' }}>{p.description}</div>
            <div style={{ fontWeight: 700, color: '#16a34a', marginTop: 4 }}>₦{(p.price_kobo / 100).toLocaleString()}</div>
            <div style={{ fontSize: 12, color: '#52525b' }}>{p.stock_count} left in stock</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button onClick={() => updateQty(p.id, -1, p.stock_count)} style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #d4d4d8', background: '#fff' }}>-</button>
            <span style={{ fontWeight: 600 }}>{cart[p.id] || 0}</span>
            <button onClick={() => updateQty(p.id, 1, p.stock_count)} style={{ width: 32, height: 32, borderRadius: 8, border: 'none', background: '#18181b', color: '#fff' }}>+</button>
          </div>
        </div>
      ))}

      {totalKobo > 0 && (
        <div style={{ background: '#fff', padding: 16, borderRadius: 12, marginTop: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <input placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} style={{ width: '100%', padding: 10, marginBottom: 10, borderRadius: 8, border: '1px solid #d4d4d8', boxSizing: 'border-box' }} />
          <input placeholder="WhatsApp Number (e.g. 2348012345678)" value={phone} onChange={(e) => setPhone(e.target.value)} style={{ width: '100%', padding: 10, marginBottom: 12, borderRadius: 8, border: '1px solid #d4d4d8', boxSizing: 'border-box' }} />
          <button onClick={handleCheckout} disabled={paying} style={{ width: '100%', padding: 14, borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, fontSize: 16 }}>
            {paying ? 'Opening Paystack...' : `Pay ₦${(totalKobo / 100).toLocaleString()} Now`}
          </button>
        </div>
      )}
    </div>
  );
}
