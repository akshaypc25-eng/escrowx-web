import React, { useEffect, useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || 'https://escrowx-api-etg7.onrender.com').replace(/\/$/, '');

async function apiFetch(path, options = {}) {
  const initData = window.Telegram?.WebApp?.initData || '';
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `tma ${initData}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export default function App() {
  const [tab, setTab] = useState('offers');
  const [me, setMe] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  const [offers, setOffers] = useState([]);
  const [chainFilter, setChainFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [trades, setTrades] = useState([]);
  const [activeTrade, setActiveTrade] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [disputeReason, setDisputeReason] = useState('');

  const [disputes, setDisputes] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    chain: 'evm',
    token: 'USDT',
    amount: '',
    payment_type: 'fiat',
    payment_method: '',
    price: '',
    price_currency: 'INR',
    terms: '',
  });

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
    }
    apiFetch('/api/me')
      .then((d) => {
        setMe(d.user);
        setIsAdmin(Boolean(d.isAdmin));
      })
      .catch((e) => setAuthError(e.message));
  }, []);

  const loadOffers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (chainFilter) params.set('chain', chainFilter);
      if (typeFilter) params.set('payment_type', typeFilter);
      const d = await apiFetch(`/api/offers?${params.toString()}`);
      setOffers(d.offers || []);
    } catch (e) {
      setStatusMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadTrades = async () => {
    setLoading(true);
    try {
      const d = await apiFetch('/api/trades');
      setTrades(d.trades || []);
    } catch (e) {
      setStatusMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadDisputes = async () => {
    setLoading(true);
    try {
      const d = await apiFetch('/api/admin/disputes');
      setDisputes(d.disputes || []);
    } catch (e) {
      setStatusMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setStatusMsg('');
    if (tab === 'offers') loadOffers();
    if (tab === 'trades') loadTrades();
    if (tab === 'admin' && isAdmin) loadDisputes();
  }, [tab, chainFilter, typeFilter, isAdmin]);

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      await apiFetch('/api/offers', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          price: Number(form.price),
          terms: form.terms.trim() || null,
        }),
      });
      setForm({ ...form, amount: '', payment_method: '', price: '', terms: '' });
      setStatusMsg('Offer published!');
      setTab('offers');
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const handleAcceptOffer = async (offerId) => {
    try {
      const d = await apiFetch(`/api/offers/${offerId}/accept`, { method: 'POST' });
      setStatusMsg(`Trade #${d.trade.id} started!`);
      setTab('trades');
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const openTradeRoom = async (trade) => {
    setActiveTrade(trade);
    setDisputeReason('');
    try {
      const d = await apiFetch(`/api/trades/${trade.id}/messages`);
      setMessages(d.messages || []);
    } catch (e) {
      setStatusMsg(e.message);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() || !activeTrade) return;
    try {
      const d = await apiFetch(`/api/trades/${activeTrade.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: msgText }),
      });
      setMessages([...messages, d.message]);
      setMsgText('');
    } catch (e) {
      setStatusMsg(e.message);
    }
  };

  const openDispute = async () => {
    if (!disputeReason.trim() || !activeTrade) return;
    try {
      await apiFetch(`/api/trades/${activeTrade.id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason }),
      });
      setStatusMsg('Dispute submitted to arbiter.');
      setDisputeReason('');
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const banUser = async (disputeId, userId) => {
    try {
      await apiFetch(`/api/admin/disputes/${disputeId}/ban/${userId}`, { method: 'POST' });
      setStatusMsg(`User #${userId} banned.`);
      loadDisputes();
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const card = { background: '#1e293b', borderRadius: 12, padding: 14, marginBottom: 12, border: '1px solid #334155' };
  const input = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 8, border: '1px solid #475569', background: '#0f172a', color: '#f8fafc', marginBottom: 10, fontSize: 14 };
  const btn = (bg = '#2563eb') => ({ background: bg, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 14px', fontWeight: 600, cursor: 'pointer', fontSize: 14 });

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', padding: 14, paddingBottom: 40 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20 }}>EscrowX P2P</h2>
          <div style={{ fontSize: 12, color: '#94a3b8' }}>
            {me ? `@${me.username || me.first_name} (ID: ${me.id})` : 'Open inside Telegram to authenticate'}
          </div>
        </div>
        {isAdmin && <span style={{ background: '#7c3aed', fontSize: 11, padding: '4px 8px', borderRadius: 999 }}>ADMIN</span>}
      </div>

      {authError && (
        <div style={{ ...card, borderColor: '#ef4444', color: '#fca5a5', fontSize: 13 }}>
          Auth notice: {authError} — Make sure you launch this Mini App from @EscrowXBot in Telegram.
        </div>
      )}

      {statusMsg && (
        <div style={{ ...card, borderColor: '#38bdf8', color: '#bae6fd', fontSize: 13 }}>{statusMsg}</div>
      )}

      <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
        <button style={{ ...btn(tab === 'offers' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('offers'); }}>Offers</button>
        <button style={{ ...btn(tab === 'create' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('create'); }}>+ Post</button>
        <button style={{ ...btn(tab === 'trades' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('trades'); }}>Trades</button>
        {isAdmin && (
          <button style={{ ...btn(tab === 'admin' ? '#7c3aed' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('admin'); }}>Admin</button>
        )}
      </div>

      {tab === 'offers' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <select style={input} value={chainFilter} onChange={(e) => setChainFilter(e.target.value)}>
              <option value="">All Chains</option>
              <option value="evm">EVM (Polygon/BSC/Base)</option>
              <option value="tron">TRON (TRC20)</option>
            </select>
            <select style={input} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="">All Types</option>
              <option value="fiat">Fiat</option>
              <option value="giftcard">Gift Card</option>
              <option value="crypto">Crypto</option>
            </select>
          </div>

          {loading && <p style={{ color: '#94a3b8' }}>Loading offers...</p>}
          {!loading && offers.length === 0 && <div style={card}>No open offers yet. Tap <b>+ Post</b> to create one.</div>}

          {offers.map((o) => (
            <div key={o.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>{o.amount} {o.token}</strong>
                <span style={{ fontSize: 12, color: '#38bdf8', textTransform: 'uppercase' }}>{o.chain} · {o.payment_type}</span>
              </div>
              <div style={{ fontSize: 14, marginBottom: 4 }}>
                Price: <b>{o.price} {o.price_currency}</b> via {o.payment_method}
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
                Seller: @{o.seller_username || 'trader'} {o.terms ? `• ${o.terms}` : ''}
              </div>
              <button style={{ ...btn('#16a34a'), width: '100%' }} onClick={() => handleAcceptOffer(o.id)}>
                Buy / Accept Offer
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'create' && (
        <form style={card} onSubmit={handleCreateOffer}>
          <h3 style={{ marginTop: 0 }}>Create P2P Offer</h3>
          <select style={input} value={form.chain} onChange={(e) => setForm({ ...form, chain: e.target.value })}>
            <option value="evm">EVM</option>
            <option value="tron">TRON</option>
          </select>
          <input style={input} placeholder="Token (e.g. USDT)" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} required />
          <input style={input} type="number" step="any" placeholder="Token Amount (e.g. 50)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <select style={input} value={form.payment_type} onChange={(e) => setForm({ ...form, payment_type: e.target.value })}>
            <option value="fiat">Fiat (Bank / UPI)</option>
            <option value="giftcard">Gift Card</option>
            <option value="crypto">Crypto</option>
          </select>
          <input style={input} placeholder="Payment Method (e.g. UPI, Amazon GC)" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} required />
          <div style={{ display: 'flex', gap: 8 }}>
            <input style={input} type="number" step="any" placeholder="Total Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <input style={{ ...input, width: 100 }} placeholder="INR/USD" value={form.price_currency} onChange={(e) => setForm({ ...form, price_currency: e.target.value })} required />
          </div>
          <input style={input} placeholder="Terms (optional)" value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} />
          <button style={{ ...btn('#2563eb'), width: '100%' }} type="submit">Publish Offer</button>
        </form>
      )}

      {tab === 'trades' && !activeTrade && (
        <div>
          {loading && <p style={{ color: '#94a3b8' }}>Loading trades...</p>}
          {!loading && trades.length === 0 && <div style={card}>You have no active trades yet.</div>}
          {trades.map((t) => (
            <div key={t.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>Trade #{t.id} · {t.amount} {t.token}</strong>
                <span style={{ fontSize: 12, color: '#fbbf24' }}>{t.status}</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
                Chain: {t.chain.toUpperCase()} • Role: {me?.id === t.seller_id ? 'Seller' : 'Buyer'}
              </div>
              <button style={{ ...btn('#2563eb'), width: '100%' }} onClick={() => openTradeRoom(t)}>
                Open Trade Room & Chat
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'trades' && activeTrade && (
        <div>
          <button style={{ ...btn('#334155'), marginBottom: 10 }} onClick={() => setActiveTrade(null)}>← Back to Trades</button>
          <div style={card}>
            <h3 style={{ marginTop: 0 }}>Trade #{activeTrade.id} ({activeTrade.status})</h3>
            <p style={{ fontSize: 13, color: '#cbd5e1' }}>
              Amount: <b>{activeTrade.amount} {activeTrade.token}</b> on <b>{activeTrade.chain.toUpperCase()}</b>
            </p>
            <div style={{ maxHeight: 220, overflowY: 'auto', background: '#0f172a', padding: 10, borderRadius: 8, marginBottom: 10 }}>
              {messages.length === 0 && <div style={{ color: '#64748b', fontSize: 13 }}>No messages yet.</div>}
              {messages.map((m) => (
                <div key={m.id} style={{ marginBottom: 8, fontSize: 13 }}>
                  <span style={{ color: m.sender_id === me?.id ? '#38bdf8' : '#a7f3d0', fontWeight: 600 }}>
                    {m.sender_id === me?.id ? 'You' : `User #${m.sender_id}`}:
                  </span>{' '}
                  {m.body}
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} style={{ display: 'flex', gap: 6 }}>
              <input style={{ ...input, marginBottom: 0 }} placeholder="Message counterparty..." value={msgText} onChange={(e) => setMsgText(e.target.value)} />
              <button style={btn('#2563eb')} type="submit">Send</button>
            </form>
          </div>

          {['funded', 'paid'].includes(activeTrade.status) && (
            <div style={card}>
              <h4 style={{ marginTop: 0, color: '#f87171' }}>Open Dispute</h4>
              <input style={input} placeholder="Describe the issue..." value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
              <button style={{ ...btn('#dc2626'), width: '100%' }} onClick={openDispute}>Submit Dispute</button>
            </div>
          )}
        </div>
      )}

      {tab === 'admin' && isAdmin && (
        <div>
          <h3 style={{ marginTop: 0 }}>Open Disputes (Arbiter)</h3>
          {disputes.length === 0 && <div style={card}>No open disputes.</div>}
          {disputes.map((d) => (
            <div key={d.id} style={card}>
              <div><strong>Dispute #{d.id}</strong> (Trade #{d.trade_id} · {d.amount} {d.token})</div>
              <p style={{ fontSize: 13, color: '#fca5a5' }}>Reason: {d.reason}</p>
              <button style={btn('#dc2626')} onClick={() => banUser(d.id, d.opened_by)}>
                Ban Opener (User #{d.opened_by})
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
