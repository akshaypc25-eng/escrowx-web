import React, { useEffect, useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || 'https://escrowx-api-etg7.onrender.com').replace(/\/$/, '');

const SUPPORTED_COINS = [
  {
    id: 'USDT_TRC20',
    coin: 'USDT',
    network: 'TRON (TRC20)',
    chain: 'tron',
    address: 'TJAQXhpn9Cnoan7oFQk616vB5hJYzAMBWr',
  },
  {
    id: 'USDT_ERC20',
    coin: 'USDT',
    network: 'Ethereum (ERC20)',
    chain: 'evm',
    address: '0x4cc351ff40c6490431d975c0b572b163bfb54817',
  },
  {
    id: 'SOL',
    coin: 'SOL',
    network: 'Solana',
    chain: 'solana',
    address: 'e3QFBZ83aETTmU2eFxvCYybyjW8dFMFzqGFSBsjsaMr',
  },
  {
    id: 'BTC',
    coin: 'BTC',
    network: 'Bitcoin',
    chain: 'bitcoin',
    address: '1K7jJNvEB2tGfg1nKE8BM1NRezFzs2RGea',
  },
];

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

function compressImageToDataUrl(file, maxDim = 650) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export default function App() {
  const [tab, setTab] = useState('offers');
  const [me, setMe] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  const [offers, setOffers] = useState([]);
  const [chainFilter, setChainFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const [wallet, setWallet] = useState(null);
  const [deposits, setDeposits] = useState([]);
  const [selectedDepositAsset, setSelectedDepositAsset] = useState('USDT_TRC20');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositTxHash, setDepositTxHash] = useState('');
  const [copiedAddr, setCopiedAddr] = useState(false);

  const [trades, setTrades] = useState([]);
  const [activeTrade, setActiveTrade] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgText, setMsgText] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);
  const [tradeUpiInput, setTradeUpiInput] = useState('');
  const [upiSaving, setUpiSaving] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [disputes, setDisputes] = useState([]);
  const [pendingDeposits, setPendingDeposits] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    asset_choice: 'USDT_TRC20',
    amount: '',
    payment_type: 'fiat',
    payment_method: '',
    price: '',
    price_currency: 'INR',
    terms: '',
    upi_id: '',
    payment_qr: null,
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

  const loadWallet = async () => {
    setLoading(true);
    try {
      const d = await apiFetch('/api/wallet');
      setWallet(d.wallet);
      setDeposits(d.deposits || []);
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

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const d = await apiFetch('/api/admin/disputes');
      setDisputes(d.disputes || []);
      setPendingDeposits(d.pending_deposits || []);
    } catch (e) {
      setStatusMsg(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setStatusMsg('');
    if (tab === 'offers') loadOffers();
    if (tab === 'wallet') loadWallet();
    if (tab === 'trades') loadTrades();
    if (tab === 'admin' && isAdmin) loadAdminData();
  }, [tab, chainFilter, typeFilter, isAdmin]);

  const handleCopyAddress = (addr) => {
    navigator.clipboard?.writeText(addr);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2000);
  };

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    try {
      await apiFetch('/api/wallet/deposit', {
        method: 'POST',
        body: JSON.stringify({
          asset_key: selectedDepositAsset,
          amount: Number(depositAmount),
          tx_hash: depositTxHash.trim(),
        }),
      });
      setDepositAmount('');
      setDepositTxHash('');
      setStatusMsg('Deposit submitted! Your balance will credit once verified.');
      loadWallet();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleApproveDeposit = async (depId) => {
    try {
      await apiFetch(`/api/admin/deposits/${depId}/approve`, { method: 'POST' });
      setStatusMsg(`Deposit #${depId} approved & credited!`);
      loadAdminData();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleFormQrSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setForm((prev) => ({ ...prev, payment_qr: compressed }));
      setStatusMsg('QR code attached to offer!');
    } catch (err) {
      setStatusMsg(`QR error: ${err.message}`);
    }
  };

  const handleCopyUpi = (upi) => {
    if (!upi) return;
    navigator.clipboard?.writeText(upi);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSaveTradeUpi = async (e) => {
    e.preventDefault();
    if (!activeTrade || !tradeUpiInput.trim() || upiSaving) return;
    setUpiSaving(true);
    setStatusMsg('');
    try {
      const d = await apiFetch(`/api/trades/${activeTrade.id}/upi`, {
        method: 'POST',
        body: JSON.stringify({ upi_id: tradeUpiInput.trim() }),
      });
      setActiveTrade(d.trade);
      setTradeUpiInput('');
      await refreshMessages(activeTrade.id);
      setStatusMsg('UPI ID saved!');
    } catch (err) {
      setStatusMsg(`UPI save failed: ${err.message}`);
    } finally {
      setUpiSaving(false);
    }
  };

  const handleTradeQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeTrade) return;
    setQrUploading(true);
    setStatusMsg('');
    try {
      const compressed = await compressImageToDataUrl(file);
      const d = await apiFetch(`/api/trades/${activeTrade.id}/qr`, {
        method: 'POST',
        body: JSON.stringify({ payment_qr: compressed }),
      });
      setActiveTrade(d.trade);
      await refreshMessages(activeTrade.id);
      setStatusMsg('INR receiving QR uploaded!');
    } catch (err) {
      setStatusMsg(`QR upload failed: ${err.message}`);
    } finally {
      setQrUploading(false);
      e.target.value = '';
    }
  };

  const handleDownloadQr = async (trade) => {
    if (!trade?.payment_qr) return;
    const fileUrl = `${API_URL}/api/trades/${trade.id}/qr.jpg`;
    const fileName = `escrowx-trade-${trade.id}-qr.jpg`;
    const tg = window.Telegram?.WebApp;

    // 1. Native Telegram Mini App downloadFile (Bot API 8.0+)
    if (tg && typeof tg.downloadFile === 'function') {
      try {
        tg.downloadFile({ url: fileUrl, file_name: fileName });
        return;
      } catch (_e) {}
    }

    // 2. Android Web Share API fallback (lets user save directly to Gallery / Photos / Files)
    try {
      const res = await fetch(trade.payment_qr);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'EscrowX Payment QR' });
        return;
      }
    } catch (_e) {}

    // 3. External browser fallback
    if (tg && typeof tg.openLink === 'function') {
      tg.openLink(fileUrl);
    } else {
      window.open(fileUrl, '_blank');
    }
  };

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    setStatusMsg('');
    const chosen = SUPPORTED_COINS.find((c) => c.id === form.asset_choice) || SUPPORTED_COINS[0];
    try {
      await apiFetch('/api/offers', {
        method: 'POST',
        body: JSON.stringify({
          chain: chosen.chain,
          token: chosen.coin,
          amount: Number(form.amount),
          payment_type: form.payment_type,
          payment_method: form.payment_method,
          price: Number(form.price),
          price_currency: form.price_currency,
          terms: form.terms.trim() || null,
          upi_id: form.upi_id.trim() || null,
          payment_qr: form.payment_qr || null,
        }),
      });
      setForm({ ...form, amount: '', payment_method: '', price: '', terms: '', upi_id: '', payment_qr: null });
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
      openTradeRoom(d.trade);
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const refreshMessages = async (tradeId) => {
    const d = await apiFetch(`/api/trades/${tradeId}/messages`);
    setMessages(d.messages || []);
  };

  const openTradeRoom = async (trade) => {
    setActiveTrade(trade);
    setDisputeReason('');
    try {
      const [tRes, mRes] = await Promise.all([
        apiFetch(`/api/trades/${trade.id}`),
        apiFetch(`/api/trades/${trade.id}/messages`),
      ]);
      setActiveTrade(tRes.trade);
      setMessages(mRes.messages || []);
    } catch (e) {
      setStatusMsg(e.message);
    }
  };

  const runTradeAction = async (action, body = null) => {
    if (!activeTrade || actionLoading) return;
    setActionLoading(true);
    setStatusMsg('');
    try {
      const d = await apiFetch(`/api/trades/${activeTrade.id}/${action}`, {
        method: 'POST',
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      setActiveTrade(d.trade);
      await refreshMessages(activeTrade.id);
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    } finally {
      setActionLoading(false);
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
      openTradeRoom(activeTrade);
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const banUser = async (disputeId, userId) => {
    try {
      await apiFetch(`/api/admin/disputes/${disputeId}/ban/${userId}`, { method: 'POST' });
      setStatusMsg(`User #${userId} banned.`);
      loadAdminData();
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const card = { background: '#1e293b', borderRadius: 12, padding: 14, marginBottom: 12, border: '1px solid #334155' };
  const input = { width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: 8, border: '1px solid #475569', background: '#0f172a', color: '#f8fafc', marginBottom: 10, fontSize: 14 };
  const btn = (bg = '#2563eb') => ({ background: bg, color: '#fff', border: 'none', borderRadius: 8, padding: '10px 12px', fontWeight: 600, cursor: 'pointer', fontSize: 13 });

  const isSeller = me && activeTrade && String(me.id) === String(activeTrade.seller_id);
  const isBuyer = me && activeTrade && String(me.id) === String(activeTrade.buyer_id);
  const myPaymentDone = activeTrade ? (isSeller ? Boolean(activeTrade.seller_payment_done) : Boolean(activeTrade.buyer_payment_done)) : false;
  const counterpartyPaymentDone = activeTrade ? (isSeller ? Boolean(activeTrade.buyer_payment_done) : Boolean(activeTrade.seller_payment_done)) : false;
  const isTradeClosed = activeTrade && ['released', 'cancelled', 'refunded'].includes(activeTrade.status);
  const currentAsset = SUPPORTED_COINS.find((c) => c.id === selectedDepositAsset) || SUPPORTED_COINS[0];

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
          Auth notice: {authError} — Make sure you launch this Mini App from @EscrowX247_bot in Telegram.
        </div>
      )}

      {statusMsg && (
        <div style={{ ...card, borderColor: '#38bdf8', color: '#bae6fd', fontSize: 13 }}>{statusMsg}</div>
      )}

      <div style={{ display: 'flex', gap: 5, marginBottom: 14 }}>
        <button style={{ ...btn(tab === 'offers' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('offers'); }}>Offers</button>
        <button style={{ ...btn(tab === 'create' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('create'); }}>+ Post</button>
        <button style={{ ...btn(tab === 'trades' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('trades'); }}>Trades</button>
        <button style={{ ...btn(tab === 'wallet' ? '#2563eb' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('wallet'); }}>Wallet</button>
        {isAdmin && (
          <button style={{ ...btn(tab === 'admin' ? '#7c3aed' : '#1e293b'), flex: 1 }} onClick={() => { setActiveTrade(null); setTab('admin'); }}>Admin</button>
        )}
      </div>

      {/* WALLET TAB */}
      {tab === 'wallet' && (
        <div>
          <div style={card}>
            <h3 style={{ marginTop: 0, marginBottom: 10 }}>My Account Wallet</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
              <div style={{ background: '#0f172a', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>USDT</div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#4ade80' }}>{Number(wallet?.usdt_balance || 0)}</div>
              </div>
              <div style={{ background: '#0f172a', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>SOL</div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#38bdf8' }}>{Number(wallet?.sol_balance || 0)}</div>
              </div>
              <div style={{ background: '#0f172a', padding: 10, borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>BTC</div>
                <div style={{ fontWeight: 700, fontSize: 15, color: '#fbbf24' }}>{Number(wallet?.btc_balance || 0)}</div>
              </div>
            </div>
          </div>

          <div style={card}>
            <h3 style={{ marginTop: 0, marginBottom: 6 }}>Deposit Crypto</h3>
            <div style={{ fontSize: 12, color: '#fca5a5', background: '#450a0a', border: '1px solid #991b1b', padding: 8, borderRadius: 8, marginBottom: 12 }}>
              ⚠️ Only <b>USDT (TRC20)</b>, <b>USDT (ERC20)</b>, <b>SOL</b>, and <b>BTC</b> are supported. Any other coins or networks transferred will be permanently lost.
            </div>

            <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Select Supported Coin & Network</label>
            <select style={input} value={selectedDepositAsset} onChange={(e) => { setSelectedDepositAsset(e.target.value); setCopiedAddr(false); }}>
              <option value="USDT_TRC20">USDT — TRON (TRC20)</option>
              <option value="USDT_ERC20">USDT — Ethereum (ERC20)</option>
              <option value="SOL">SOL — Solana</option>
              <option value="BTC">BTC — Bitcoin</option>
            </select>

            <div style={{ background: '#0f172a', padding: 12, borderRadius: 10, border: '1px solid #334155', marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#38bdf8', fontWeight: 600, marginBottom: 6 }}>
                {currentAsset.coin} ({currentAsset.network}) Deposit Address:
              </div>
              <div style={{ wordBreak: 'break-all', fontFamily: 'monospace', fontSize: 13, background: '#1e293b', padding: 10, borderRadius: 8, marginBottom: 8, userSelect: 'all' }}>
                {currentAsset.address}
              </div>
              <button type="button" style={{ ...btn('#2563eb'), width: '100%' }} onClick={() => handleCopyAddress(currentAsset.address)}>
                {copiedAddr ? '✅ Address Copied!' : `📋 Copy ${currentAsset.coin} Address`}
              </button>
            </div>

            <form onSubmit={handleDepositSubmit}>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>Already sent crypto? Submit transaction hash to credit wallet:</div>
              <input style={input} type="number" step="any" placeholder={`Amount (${currentAsset.coin})`} value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} required />
              <input style={input} placeholder="Transaction Hash / TXID" value={depositTxHash} onChange={(e) => setDepositTxHash(e.target.value)} required />
              <button style={{ ...btn('#16a34a'), width: '100%' }} type="submit">Submit Deposit Proof</button>
            </form>
          </div>

          {deposits.length > 0 && (
            <div style={card}>
              <h4 style={{ marginTop: 0 }}>Recent Deposits</h4>
              {deposits.map((dp) => (
                <div key={dp.id} style={{ borderBottom: '1px solid #334155', paddingBottom: 8, marginBottom: 8, fontSize: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong>{Number(dp.amount)} {dp.coin} ({dp.network})</strong>
                    <span style={{ color: dp.status === 'credited' ? '#4ade80' : '#fbbf24', textTransform: 'uppercase' }}>{dp.status}</span>
                  </div>
                  <div style={{ color: '#94a3b8', wordBreak: 'break-all' }}>TX: {dp.tx_hash}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* OFFERS TAB */}
      {tab === 'offers' && (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <select style={input} value={chainFilter} onChange={(e) => setChainFilter(e.target.value)}>
              <option value="">All Networks</option>
              <option value="tron">TRON (USDT TRC20)</option>
              <option value="evm">Ethereum (USDT ERC20)</option>
              <option value="solana">Solana (SOL)</option>
              <option value="bitcoin">Bitcoin (BTC)</option>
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

          {offers.map((o) => {
            const ownOffer = me && String(o.seller_id) === String(me.id);
            return (
              <div key={o.id} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong>{Number(o.amount)} {o.token}</strong>
                  <span style={{ fontSize: 12, color: '#38bdf8', textTransform: 'uppercase' }}>{o.chain} · {o.payment_type}</span>
                </div>
                <div style={{ fontSize: 14, marginBottom: 4 }}>
                  Price: <b>{Number(o.price)} {o.price_currency}</b> via {o.payment_method} {o.has_qr ? '• QR Attached' : ''}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
                  Seller: @{o.seller_username || 'trader'} {o.terms ? `• ${o.terms}` : ''}
                </div>
                {ownOffer ? (
                  <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: 6, background: '#0f172a', borderRadius: 8 }}>
                    Your Offer (Waiting for buyer)
                  </div>
                ) : (
                  <button style={{ ...btn('#16a34a'), width: '100%' }} onClick={() => handleAcceptOffer(o.id)}>
                    Buy / Accept Offer
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE OFFER TAB */}
      {tab === 'create' && (
        <form style={card} onSubmit={handleCreateOffer}>
          <h3 style={{ marginTop: 0 }}>Create P2P Offer</h3>
          <label style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 4 }}>Supported Coin (Only USDT, SOL, BTC allowed)</label>
          <select style={input} value={form.asset_choice} onChange={(e) => setForm({ ...form, asset_choice: e.target.value })}>
            <option value="USDT_TRC20">USDT (TRON / TRC20)</option>
            <option value="USDT_ERC20">USDT (Ethereum / ERC20)</option>
            <option value="SOL">SOL (Solana)</option>
            <option value="BTC">BTC (Bitcoin)</option>
          </select>

          <input style={input} type="number" step="any" placeholder="Amount (e.g. 50)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <select style={input} value={form.payment_type} onChange={(e) => setForm({ ...form, payment_type: e.target.value })}>
            <option value="fiat">Fiat (Bank / UPI / PhonePe)</option>
            <option value="giftcard">Gift Card</option>
            <option value="crypto">Crypto</option>
          </select>
          <input style={input} placeholder="Payment Method (e.g. UPI, PhonePe)" value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} required />
          <div style={{ display: 'flex', gap: 8 }}>
            <input style={input} type="number" step="any" placeholder="Total Price" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            <input style={{ ...input, width: 100 }} placeholder="INR/USD" value={form.price_currency} onChange={(e) => setForm({ ...form, price_currency: e.target.value })} required />
          </div>

          <input style={input} placeholder="UPI ID for Receiving INR (e.g. name@okaxis)" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} />

          <label style={{ display: 'block', background: '#0f172a', border: '1px dashed #38bdf8', borderRadius: 8, padding: 10, textAlign: 'center', marginBottom: 10, cursor: 'pointer', fontSize: 13, color: '#38bdf8' }}>
            {form.payment_qr ? '✅ INR Receiving QR Attached (Tap to change)' : '📷 Upload QR for Receiving INR (Optional)'}
            <input type="file" accept="image/*" onChange={handleFormQrSelect} style={{ display: 'none' }} />
          </label>
          {form.payment_qr && (
            <div style={{ textAlign: 'center', marginBottom: 10 }}>
              <img src={form.payment_qr} alt="Payment QR Preview" style={{ maxWidth: 160, borderRadius: 8, border: '1px solid #475569' }} />
            </div>
          )}

          <input style={input} placeholder="Terms (optional)" value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} />
          <button style={{ ...btn('#2563eb'), width: '100%' }} type="submit">Publish Offer</button>
        </form>
      )}

      {/* TRADES LIST TAB */}
      {tab === 'trades' && !activeTrade && (
        <div>
          {loading && <p style={{ color: '#94a3b8' }}>Loading trades...</p>}
          {!loading && trades.length === 0 && <div style={card}>You have no active trades yet.</div>}
          {trades.map((t) => (
            <div key={t.id} style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>Trade #{t.id} · {Number(t.amount)} {t.token}</strong>
                <span style={{ fontSize: 12, color: t.status === 'released' ? '#4ade80' : t.status === 'disputed' ? '#f87171' : '#fbbf24', textTransform: 'uppercase' }}>{t.status}</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
                Network: {t.chain.toUpperCase()} • Your Role: {String(me?.id) === String(t.seller_id) ? 'Seller' : 'Buyer'} {t.has_qr ? '• QR Ready' : ''}
              </div>
              <button style={{ ...btn('#2563eb'), width: '100%' }} onClick={() => openTradeRoom(t)}>
                Open Trade Room & Chat
              </button>
            </div>
          ))}
        </div>
      )}

      {/* ACTIVE TRADE ROOM */}
      {tab === 'trades' && activeTrade && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            <button style={btn('#334155')} onClick={() => { setActiveTrade(null); loadTrades(); }}>← Back</button>
            <button style={btn('#334155')} onClick={() => openTradeRoom(activeTrade)}>↻ Refresh</button>
          </div>

          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Trade #{activeTrade.id}</h3>
              <span style={{ background: '#0f172a', padding: '4px 10px', borderRadius: 999, fontSize: 12, color: activeTrade.status === 'released' ? '#4ade80' : activeTrade.status === 'disputed' ? '#f87171' : '#fbbf24' }}>
                {activeTrade.status.toUpperCase()}
              </span>
            </div>
            <p style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 10 }}>
              Amount: <b>{Number(activeTrade.amount)} {activeTrade.token}</b> on <b>{activeTrade.chain.toUpperCase()}</b> • Role: <b>{isSeller ? 'Seller' : 'Buyer'}</b>
            </p>

            {/* Dual-party confirmation status pills */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              <div style={{ background: '#0f172a', padding: 8, borderRadius: 8, fontSize: 12, textAlign: 'center', border: `1px solid ${activeTrade.buyer_payment_done ? '#16a34a' : '#334155'}` }}>
                <div style={{ color: '#94a3b8' }}>Buyer Status</div>
                <div style={{ fontWeight: 600, color: activeTrade.buyer_payment_done ? '#4ade80' : '#fbbf24' }}>
                  {activeTrade.buyer_payment_done ? '✅ Payment Done' : '⏳ Pending'}
                </div>
              </div>
              <div style={{ background: '#0f172a', padding: 8, borderRadius: 8, fontSize: 12, textAlign: 'center', border: `1px solid ${activeTrade.seller_payment_done ? '#16a34a' : '#334155'}` }}>
                <div style={{ color: '#94a3b8' }}>Seller Status</div>
                <div style={{ fontWeight: 600, color: activeTrade.seller_payment_done ? '#4ade80' : '#fbbf24' }}>
                  {activeTrade.seller_payment_done ? '✅ Payment Done' : '⏳ Pending'}
                </div>
              </div>
            </div>

            {/* INR Payment Details: Copyable UPI ID + QR Code */}
            <div style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 10, padding: 12, marginBottom: 12, textAlign: 'center' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#38bdf8', marginBottom: 8 }}>
                {isSeller ? 'INR Receiving UPI ID & QR Code' : 'Pay INR via UPI ID or QR Code'}
              </div>

              {activeTrade.upi_id ? (
                <div style={{ background: '#1e293b', border: '1px solid #475569', borderRadius: 8, padding: '8px 10px', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ textAlign: 'left', overflow: 'hidden' }}>
                    <div style={{ fontSize: 10, color: '#94a3b8' }}>UPI ID</div>
                    <div style={{ fontFamily: 'monospace', fontSize: 13, color: '#f8fafc', wordBreak: 'break-all', userSelect: 'all' }}>
                      {activeTrade.upi_id}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyUpi(activeTrade.upi_id)}
                    style={{ ...btn('#2563eb'), padding: '7px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                  >
                    {copiedUpi ? '✅ Copied' : '📋 Copy UPI'}
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
                  {isSeller ? 'No UPI ID added yet. Add your UPI ID below:' : 'Seller has not added a UPI ID yet.'}
                </div>
              )}

              {isSeller && !isTradeClosed && (
                <form onSubmit={handleSaveTradeUpi} style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                  <input
                    style={{ ...input, marginBottom: 0, fontSize: 13, padding: '8px 10px' }}
                    placeholder={activeTrade.upi_id ? 'Update UPI ID...' : 'Enter UPI ID (e.g. name@upi)'}
                    value={tradeUpiInput}
                    onChange={(e) => setTradeUpiInput(e.target.value)}
                  />
                  <button type="submit" disabled={upiSaving} style={{ ...btn('#2563eb'), whiteSpace: 'nowrap', padding: '8px 12px' }}>
                    {upiSaving ? 'Saving...' : 'Save UPI'}
                  </button>
                </form>
              )}

              {activeTrade.payment_qr ? (
                <div>
                  <img
                    src={activeTrade.payment_qr}
                    alt="INR Payment QR"
                    style={{ maxWidth: 210, width: '100%', borderRadius: 8, background: '#fff', padding: 6, marginBottom: 8 }}
                  />
                  <div>
                    <button
                      type="button"
                      onClick={() => handleDownloadQr(activeTrade)}
                      style={{ ...btn('#0284c7'), fontSize: 12, padding: '8px 14px' }}
                    >
                      📥 Save / Download QR Image
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: isSeller ? 8 : 0 }}>
                  {isSeller ? 'No QR uploaded yet. Upload your UPI / PhonePe QR below:' : 'Seller has not uploaded a QR code yet.'}
                </div>
              )}

              {isSeller && !isTradeClosed && (
                <label style={{ display: 'inline-block', marginTop: 8, background: '#1d4ed8', color: '#fff', padding: '8px 14px', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  {qrUploading ? 'Uploading QR...' : (activeTrade.payment_qr ? '🔄 Replace Receiving QR' : '📷 Upload QR for Receiving INR')}
                  <input type="file" accept="image/*" onChange={handleTradeQrUpload} disabled={qrUploading} style={{ display: 'none' }} />
                </label>
              )}
            </div>

            {/* "Payment Done" & "Payment Not Received" Buttons for BOTH Parties */}
            {!isTradeClosed && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    style={{ ...btn(myPaymentDone ? '#15803d' : '#16a34a'), flex: 1, opacity: myPaymentDone ? 0.75 : 1 }}
                    disabled={actionLoading || myPaymentDone}
                    onClick={() => runTradeAction('payment-done')}
                  >
                    {myPaymentDone ? '✅ Payment Done' : 'Payment Done'}
                  </button>

                  <button
                    style={{ ...btn('#dc2626'), flex: 1 }}
                    disabled={actionLoading}
                    onClick={() => runTradeAction('payment-not-received')}
                  >
                    Payment Not Received
                  </button>
                </div>

                {myPaymentDone && !counterpartyPaymentDone && (
                  <div style={{ fontSize: 12, color: '#38bdf8', background: '#0f172a', padding: 8, borderRadius: 8, marginTop: 8, textAlign: 'center' }}>
                    You confirmed <b>Payment Done</b>. Waiting for {isSeller ? 'Buyer' : 'Seller'} to tap <b>Payment Done</b>...
                  </div>
                )}
              </div>
            )}

            {activeTrade.status === 'released' && (
              <div style={{ fontSize: 13, color: '#4ade80', background: '#0f172a', padding: 10, borderRadius: 8, marginBottom: 12, textAlign: 'center', fontWeight: 600 }}>
                🎉 Both Parties Confirmed Payment Done — Trade Completed!
              </div>
            )}

            {activeTrade.status === 'disputed' && (
              <div style={{ fontSize: 13, color: '#fca5a5', background: '#450a0a', border: '1px solid #991b1b', padding: 10, borderRadius: 8, marginBottom: 12, textAlign: 'center' }}>
                🚨 Trade Disputed (Payment Not Received reported). Admin Arbiter is reviewing this trade.
              </div>
            )}

            <div style={{ maxHeight: 220, overflowY: 'auto', background: '#0f172a', padding: 10, borderRadius: 8, marginBottom: 10 }}>
              {messages.length === 0 && <div style={{ color: '#64748b', fontSize: 13 }}>No messages yet.</div>}
              {messages.map((m) => (
                <div key={m.id} style={{ marginBottom: 8, fontSize: 13 }}>
                  <span style={{ color: String(m.sender_id) === String(me?.id) ? '#38bdf8' : '#a7f3d0', fontWeight: 600 }}>
                    {String(m.sender_id) === String(me?.id) ? 'You' : `User #${m.sender_id}`}:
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

          {!isTradeClosed && (
            <div style={card}>
              <h4 style={{ marginTop: 0, color: '#f87171' }}>Report Issue / Custom Dispute</h4>
              <input style={input} placeholder="Describe the issue..." value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
              <button style={{ ...btn('#dc2626'), width: '100%' }} onClick={openDispute}>Submit Dispute</button>
            </div>
          )}
        </div>
      )}

      {/* ADMIN TAB */}
      {tab === 'admin' && isAdmin && (
        <div>
          <h3 style={{ marginTop: 0 }}>Pending Crypto Deposits</h3>
          {pendingDeposits.length === 0 && <div style={card}>No pending deposits.</div>}
          {pendingDeposits.map((dp) => (
            <div key={dp.id} style={card}>
              <div><strong>Deposit #{dp.id}</strong> — {Number(dp.amount)} {dp.coin} ({dp.network})</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>
                User: @{dp.username || dp.user_id} • TX: <span style={{ wordBreak: 'break-all' }}>{dp.tx_hash}</span>
              </div>
              <button style={btn('#16a34a')} onClick={() => handleApproveDeposit(dp.id)}>
                Approve & Credit Wallet
              </button>
            </div>
          ))}

          <h3>Open Disputes (Arbiter)</h3>
          {disputes.length === 0 && <div style={card}>No open disputes.</div>}
          {disputes.map((d) => (
            <div key={d.id} style={card}>
              <div><strong>Dispute #{d.id}</strong> (Trade #{d.trade_id} · {Number(d.amount)} {d.token})</div>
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
