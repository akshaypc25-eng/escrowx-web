import React, { useEffect, useState } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || 'https://escrowx-api-etg7.onrender.com').replace(/\/$/, '');

const SUPPORTED_COINS = [
  {
    id: 'USDT_TRC20',
    coin: 'USDT',
    network: 'TRON (TRC20)',
    shortNet: 'TRC20',
    chain: 'tron',
    color: '#26A17B',
    address: 'TJAQXhpn9Cnoan7oFQk616vB5hJYzAMBWr',
  },
  {
    id: 'USDT_ERC20',
    coin: 'USDT',
    network: 'Ethereum (ERC20)',
    shortNet: 'ERC20',
    chain: 'evm',
    color: '#26A17B',
    address: '0x4cc351ff40c6490431d975c0b572b163bfb54817',
  },
  {
    id: 'SOL',
    coin: 'SOL',
    network: 'Solana',
    shortNet: 'SOL',
    chain: 'solana',
    color: '#14F195',
    address: 'e3QFBZ83aETTmU2eFxvCYybyjW8dFMFzqGFSBsjsaMr',
  },
  {
    id: 'BTC',
    coin: 'BTC',
    network: 'Bitcoin',
    shortNet: 'BTC',
    chain: 'bitcoin',
    color: '#F7931A',
    address: '1K7jJNvEB2tGfg1nKE8BM1NRezFzs2RGea',
  },
];

const FIAT_CURRENCIES = [
  'USD', 'EUR', 'GBP', 'INR', 'AED', 'SAR', 'CAD', 'AUD', 'SGD',
  'JPY', 'CNY', 'HKD', 'CHF', 'BRL', 'MXN', 'NGN', 'KES', 'ZAR',
  'PHP', 'IDR', 'VND', 'THB', 'MYR', 'PKR', 'BDT', 'TRY', 'KRW'
];

const COUNTRIES = [
  'Any Country (Global)', 'India', 'United States', 'United Kingdom', 'European Union',
  'United Arab Emirates', 'Saudi Arabia', 'Canada', 'Australia', 'Singapore',
  'Nigeria', 'Kenya', 'South Africa', 'Philippines', 'Indonesia', 'Vietnam',
  'Thailand', 'Malaysia', 'Brazil', 'Mexico', 'Turkey', 'Japan', 'South Korea',
  'Pakistan', 'Bangladesh', 'Hong Kong', 'Switzerland'
];

const GLOBAL_PAYMENT_METHODS = [
  { label: 'Wise (TransferWise)', placeholder: 'Wise email / @wisetag / IBAN' },
  { label: 'PayPal (Friends & Family)', placeholder: 'PayPal email or @paypal.me link' },
  { label: 'Revolut', placeholder: '@revtag / Revolut IBAN or phone' },
  { label: 'SWIFT / International Wire', placeholder: 'Beneficiary Name, IBAN / Account No, SWIFT/BIC, Bank Name' },
  { label: 'SEPA Instant (EU)', placeholder: 'Account Holder Name + IBAN + BIC' },
  { label: 'Zelle / ACH / Venmo (US)', placeholder: 'Zelle email/phone or @Venmo handle' },
  { label: 'Faster Payments / UK Bank', placeholder: 'Account Name, Sort Code, Account Number' },
  { label: 'UPI / IMPS / NEFT (India)', placeholder: 'UPI ID (e.g. trader@upi) or Bank IFSC + Account' },
  { label: 'Payoneer', placeholder: 'Payoneer registered email' },
  { label: 'Skrill / Neteller', placeholder: 'Skrill / Neteller email' },
  { label: 'AirTM / Volet (Advcash)', placeholder: 'AirTM username or Volet wallet ID' },
  { label: 'Alipay / WeChat Pay', placeholder: 'Alipay ID / Phone or WeChat ID' },
  { label: 'PIX (Brazil)', placeholder: 'CPF / Email / Phone / Random PIX Key' },
  { label: 'M-Pesa / Mobile Money', placeholder: 'Mobile Money phone number + Full Name' },
  { label: 'Interac e-Transfer (Canada)', placeholder: 'Interac auto-deposit email' },
  { label: 'PayNow / GrabPay (SG/SEA)', placeholder: 'PayNow mobile/UEN or GrabPay ID' },
  { label: 'Custom International Method', placeholder: 'Enter payment app, account ID, IBAN, or instructions' },
];

// Pro Exchange Theme Tokens (Binance / Bybit Obsidian + Gold + Emerald)
const THEME = {
  bg: '#0B0E11',
  surface: '#181A20',
  surfaceAlt: '#1E2329',
  border: '#2B3139',
  text: '#EAECEF',
  muted: '#848E9C',
  gold: '#FCD535',
  goldDark: '#181A20',
  green: '#0ECB81',
  greenSoft: 'rgba(14, 203, 129, 0.14)',
  red: '#F6465D',
  redSoft: 'rgba(246, 70, 93, 0.14)',
};

function haptic(type = 'light') {
  try {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(type);
  } catch (_e) {}
}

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

function CoinBadge({ coin, size = 28 }) {
  const sym = (coin || 'USDT').toUpperCase();
  const bg = sym === 'USDT' ? '#26A17B' : sym === 'SOL' ? '#9945FF' : '#F7931A';
  const label = sym === 'USDT' ? '₮' : sym === 'SOL' ? 'S' : '₿';
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        background: bg,
        color: '#fff',
        fontWeight: 800,
        fontSize: Math.round(size * 0.5),
        flexShrink: 0,
      }}
    >
      {label}
    </span>
  );
}

export default function App() {
  const [tab, setTab] = useState('offers');
  const [me, setMe] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  const [offers, setOffers] = useState([]);
  const [sideFilter, setSideFilter] = useState('ALL');
  const [coinPillFilter, setCoinPillFilter] = useState('ALL');
  const [chainFilter, setChainFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [currencyFilter, setCurrencyFilter] = useState('');

  const [wallet, setWallet] = useState(null);
  const [walletMode, setWalletMode] = useState('deposit');
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [selectedDepositAsset, setSelectedDepositAsset] = useState('USDT_TRC20');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositTxHash, setDepositTxHash] = useState('');
  const [selectedWithdrawAsset, setSelectedWithdrawAsset] = useState('USDT_TRC20');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawAddress, setWithdrawAddress] = useState('');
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
  const [intlDetailsInput, setIntlDetailsInput] = useState('');
  const [intlSaving, setIntlSaving] = useState(false);
  const [copiedIntl, setCopiedIntl] = useState(false);

  const [disputes, setDisputes] = useState([]);
  const [pendingDeposits, setPendingDeposits] = useState([]);
  const [pendingWithdrawals, setPendingWithdrawals] = useState([]);
  const [wdTxInputs, setWdTxInputs] = useState({});
  const [platformFeePct, setPlatformFeePct] = useState(0.5);
  const [zeroFeePasses, setZeroFeePasses] = useState(0);
  const [adLoading, setAdLoading] = useState(false);
  const [feeInput, setFeeInput] = useState('0.5');
  const [feeRevenue, setFeeRevenue] = useState([]);
  const [feeSaving, setFeeSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [gcCode, setGcCode] = useState('');
  const [gcNote, setGcNote] = useState('');
  const [gcCardPhoto, setGcCardPhoto] = useState(null);
  const [gcReceiptPhoto, setGcReceiptPhoto] = useState(null);
  const [gcUploading, setGcUploading] = useState(false);
  const [copiedGcCode, setCopiedGcCode] = useState(false);

  const [form, setForm] = useState({
    offer_side: 'sell',
    asset_choice: 'USDT_TRC20',
    amount: '',
    payment_type: 'fiat',
    payment_method: 'Wise (TransferWise)',
    sender_country: 'Any Country (Global)',
    receiver_country: 'Any Country (Global)',
    payment_details: '',
    giftcard_brand: 'Amazon Pay',
    giftcard_country: 'GLOBAL',
    price: '',
    price_currency: 'USD',
    terms: '',
    upi_id: '',
    payment_qr: null,
  });

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      try {
        tg.setHeaderColor('#0B0E11');
        tg.setBackgroundColor('#0B0E11');
      } catch (_e) {}
    }
    apiFetch('/api/me')
      .then((d) => {
        setMe(d.user);
        setIsAdmin(Boolean(d.isAdmin));
        setZeroFeePasses(Number(d.user?.zero_fee_passes || 0));
        if (d.feePercent != null) {
          setPlatformFeePct(Number(d.feePercent));
          setFeeInput(String(d.feePercent));
        }
      })
      .catch((e) => setAuthError(e.message));

    // Ensure Monetag SDK is loaded even if index.html is cached or in a subfolder
    if (!document.querySelector('script[data-zone="12463759"]')) {
      const s = document.createElement('script');
      s.src = '//libtl.com/sdk.js';
      s.setAttribute('data-zone', '12463759');
      s.setAttribute('data-sdk', 'show_12463759');
      s.async = true;
      s.onload = () => {
        if (typeof window.show_12463759 === 'function') {
          window.show_12463759({ type: 'preload', timeout: 8 }).catch(() => {});
        }
      };
      document.head.appendChild(s);
    }
  }, []);

  const switchTab = (nextTab) => {
    haptic('light');
    setActiveTrade(null);
    setTab(nextTab);
  };

  const loadOffers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (chainFilter) params.set('chain', chainFilter);
      if (typeFilter) params.set('payment_type', typeFilter);
      if (currencyFilter) params.set('currency', currencyFilter);
      if (sideFilter !== 'ALL') params.set('side', sideFilter);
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
      setWithdrawals(d.withdrawals || []);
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
      setPendingWithdrawals(d.pending_withdrawals || []);
      setFeeRevenue(d.fee_revenue || []);
      if (d.fee_percent != null) {
        setPlatformFeePct(Number(d.fee_percent));
        setFeeInput(String(d.fee_percent));
      }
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
  }, [tab, sideFilter, chainFilter, typeFilter, currencyFilter, isAdmin]);

  const loadMonetagSdk = () =>
    new Promise((resolve, reject) => {
      if (typeof window.show_12463759 === 'function') return resolve(window.show_12463759);
      const urls = ['https://libtl.com/sdk.js', 'https://whephiwums.com/sdk.js'];
      let idx = 0;
      const tryNext = () => {
        if (typeof window.show_12463759 === 'function') return resolve(window.show_12463759);
        if (idx >= urls.length) return reject(new Error('Ad network unreachable on this connection.'));
        const s = document.createElement('script');
        s.src = urls[idx++];
        s.setAttribute('data-zone', '12463759');
        s.setAttribute('data-sdk', 'show_12463759');
        s.async = true;
        s.onload = () => {
          if (typeof window.show_12463759 === 'function') resolve(window.show_12463759);
          else tryNext();
        };
        s.onerror = () => tryNext();
        document.head.appendChild(s);
      };
      tryNext();
    });

  const handleWatchRewardedAd = async () => {
    if (adLoading) return;
    haptic('medium');
    setStatusMsg('');
    setAdLoading(true);
    try {
      const showAd = await loadMonetagSdk();
      await showAd({
        ymid: me ? String(me.id) : 'guest',
        requestVar: 'zero_fee_pass',
        timeout: 10,
      });
      const d = await apiFetch('/api/rewards/claim-zero-fee', { method: 'POST' });
      const passes = Number(d.zero_fee_passes || 1);
      setZeroFeePasses(passes);
      haptic('heavy');
      setStatusMsg(`🎉 0% Fee Trade Pass unlocked! (${passes} active pass${passes > 1 ? 'es' : ''})`);
      // Preload next ad in background
      showAd({ type: 'preload', timeout: 8 }).catch(() => {});
    } catch (err) {
      const msg = String(err?.message || err || '');
      if (msg.includes('unreachable')) {
        setStatusMsg('Ad network blocked or unreachable — disable Private DNS / ad-blocker and retry.');
      } else if (msg.toLowerCase().includes('empty') || msg.toLowerCase().includes('timeout')) {
        setStatusMsg('No sponsor ad available right now — try again in a few seconds.');
      } else {
        setStatusMsg('Ad closed early — watch the full ad to unlock a 0% Fee Trade Pass.');
      }
    } finally {
      setAdLoading(false);
    }
  };

  const handleCopyAddress = (addr) => {
    haptic('medium');
    navigator.clipboard?.writeText(addr);
    setCopiedAddr(true);
    setTimeout(() => setCopiedAddr(false), 2000);
  };

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault();
    haptic('medium');
    setStatusMsg('');
    try {
      await apiFetch('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({
          asset_key: selectedWithdrawAsset,
          amount: Number(withdrawAmount),
          to_address: withdrawAddress.trim(),
        }),
      });
      setWithdrawAmount('');
      setWithdrawAddress('');
      setStatusMsg('Withdrawal request submitted! Balance locked pending payout.');
      loadWallet();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleApproveWithdrawal = async (wdId) => {
    haptic('medium');
    try {
      await apiFetch(`/api/admin/withdrawals/${wdId}/approve`, {
        method: 'POST',
        body: JSON.stringify({ tx_hash: wdTxInputs[wdId] || '' }),
      });
      setStatusMsg(`Withdrawal #${wdId} marked as Paid!`);
      loadAdminData();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleRejectWithdrawal = async (wdId) => {
    haptic('heavy');
    try {
      await apiFetch(`/api/admin/withdrawals/${wdId}/reject`, { method: 'POST' });
      setStatusMsg(`Withdrawal #${wdId} rejected & refunded to user wallet.`);
      loadAdminData();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleDepositSubmit = async (e) => {
    e.preventDefault();
    haptic('medium');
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
      setStatusMsg('Deposit proof submitted. Balance will credit after verification.');
      loadWallet();
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    }
  };

  const handleSaveFee = async (e) => {
    e.preventDefault();
    if (feeSaving) return;
    haptic('medium');
    setFeeSaving(true);
    setStatusMsg('');
    try {
      const d = await apiFetch('/api/admin/settings/fee', {
        method: 'POST',
        body: JSON.stringify({ fee_percent: Number(feeInput) }),
      });
      setPlatformFeePct(Number(d.fee_percent));
      setFeeInput(String(d.fee_percent));
      setStatusMsg(`Platform trading fee updated to ${d.fee_percent}%!`);
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setFeeSaving(false);
    }
  };

  const handleApproveDeposit = async (depId) => {
    haptic('medium');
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
      setStatusMsg('INR receiving QR attached!');
    } catch (err) {
      setStatusMsg(`QR error: ${err.message}`);
    }
  };

  const handleCopyUpi = (upi) => {
    if (!upi) return;
    haptic('medium');
    navigator.clipboard?.writeText(upi);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleCopyIntl = (txt) => {
    if (!txt) return;
    haptic('medium');
    navigator.clipboard?.writeText(txt);
    setCopiedIntl(true);
    setTimeout(() => setCopiedIntl(false), 2000);
  };

  const handleSaveIntlDetails = async (e) => {
    e.preventDefault();
    if (!activeTrade || !intlDetailsInput.trim() || intlSaving) return;
    haptic('medium');
    setIntlSaving(true);
    setStatusMsg('');
    try {
      const d = await apiFetch(`/api/trades/${activeTrade.id}/payment-details`, {
        method: 'POST',
        body: JSON.stringify({ payment_details: intlDetailsInput.trim() }),
      });
      setActiveTrade(d.trade);
      setIntlDetailsInput('');
      await refreshMessages(activeTrade.id);
      setStatusMsg('International payment details shared in Trade Room!');
    } catch (err) {
      setStatusMsg(`Save failed: ${err.message}`);
    } finally {
      setIntlSaving(false);
    }
  };

  const handleSaveTradeUpi = async (e) => {
    e.preventDefault();
    if (!activeTrade || !tradeUpiInput.trim() || upiSaving) return;
    haptic('light');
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
      setStatusMsg('UPI ID updated!');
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
    haptic('medium');
    const fileUrl = `${API_URL}/api/trades/${trade.id}/qr.jpg`;
    const fileName = `escrowx-trade-${trade.id}-qr.jpg`;
    const tg = window.Telegram?.WebApp;

    if (tg && typeof tg.downloadFile === 'function') {
      try {
        tg.downloadFile({ url: fileUrl, file_name: fileName });
        return;
      } catch (_e) {}
    }

    try {
      const res = await fetch(trade.payment_qr);
      const blob = await res.blob();
      const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'EscrowX Payment QR' });
        return;
      }
    } catch (_e) {}

    if (tg && typeof tg.openLink === 'function') {
      tg.openLink(fileUrl);
    } else {
      window.open(fileUrl, '_blank');
    }
  };

  const handleSelectGcFile = async (e, setter, label) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 800);
      setter(compressed);
      setStatusMsg(`${label} attached!`);
    } catch (err) {
      setStatusMsg(`Image error: ${err.message}`);
    }
  };

  const handleSubmitGiftCardProof = async (e) => {
    e.preventDefault();
    if (!activeTrade || gcUploading) return;
    if (!gcCode.trim() || !gcCardPhoto || !gcReceiptPhoto) {
      setStatusMsg('Error: Gift Card Code, Card Photo, and Purchase Receipt are all required.');
      return;
    }
    haptic('heavy');
    setGcUploading(true);
    setStatusMsg('');
    try {
      const d = await apiFetch(`/api/trades/${activeTrade.id}/giftcard-proof`, {
        method: 'POST',
        body: JSON.stringify({
          card_code: gcCode.trim(),
          card_photo: gcCardPhoto,
          receipt_photo: gcReceiptPhoto,
          note: gcNote.trim() || null,
        }),
      });
      setActiveTrade(d.trade);
      setGcCode('');
      setGcNote('');
      setGcCardPhoto(null);
      setGcReceiptPhoto(null);
      await refreshMessages(activeTrade.id);
      setStatusMsg('Gift Card proof submitted to Seller!');
    } catch (err) {
      setStatusMsg(`Error: ${err.message}`);
    } finally {
      setGcUploading(false);
    }
  };

  const handleCreateOffer = async (e) => {
    e.preventDefault();
    haptic('medium');
    setStatusMsg('');
    const chosen = SUPPORTED_COINS.find((c) => c.id === form.asset_choice) || SUPPORTED_COINS[0];
    try {
      await apiFetch('/api/offers', {
        method: 'POST',
        body: JSON.stringify({
          offer_side: form.offer_side,
          chain: chosen.chain,
          token: chosen.coin,
          amount: Number(form.amount),
          payment_type: form.payment_type,
          payment_method: form.payment_method,
          price: Number(form.price),
          price_currency: form.price_currency,
          terms: form.terms.trim() || null,
          upi_id: form.payment_type === 'fiat' ? (form.upi_id.trim() || null) : null,
          payment_qr: form.payment_type === 'fiat' ? (form.payment_qr || null) : null,
          payment_details: form.payment_details.trim() || null,
          sender_country: form.sender_country || 'Any Country (Global)',
          receiver_country: form.receiver_country || 'Any Country (Global)',
          giftcard_brand: form.payment_type === 'giftcard' ? form.giftcard_brand : null,
          giftcard_country: form.payment_type === 'giftcard' ? form.giftcard_country : null,
        }),
      });
      setForm({ ...form, amount: '', price: '', terms: '', upi_id: '', payment_details: '', payment_qr: null });
      setStatusMsg('Offer published to P2P orderbook!');
      setTab('offers');
    } catch (e) {
      setStatusMsg(`Error: ${e.message}`);
    }
  };

  const handleAcceptOffer = async (offerId) => {
    haptic('medium');
    try {
      const d = await apiFetch(`/api/offers/${offerId}/accept`, { method: 'POST' });
      if (Number(d.trade?.fee_percent) === 0 && zeroFeePasses > 0) {
        setZeroFeePasses((p) => Math.max(0, p - 1));
      }
      setStatusMsg(`Order matched — Trade #${d.trade.id} opened!`);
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
    haptic('light');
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
    haptic('heavy');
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
    haptic('light');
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
    haptic('heavy');
    try {
      await apiFetch(`/api/trades/${activeTrade.id}/dispute`, {
        method: 'POST',
        body: JSON.stringify({ reason: disputeReason }),
      });
      setStatusMsg('Dispute escalated to Admin Arbiter.');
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

  // Shared Pro Exchange Styles
  const card = {
    background: THEME.surface,
    borderRadius: 14,
    padding: 15,
    marginBottom: 12,
    border: `1px solid ${THEME.border}`,
  };
  const input = {
    width: '100%',
    boxSizing: 'border-box',
    padding: '11px 12px',
    borderRadius: 10,
    border: `1px solid ${THEME.border}`,
    background: THEME.bg,
    color: THEME.text,
    marginBottom: 10,
    fontSize: 14,
    outline: 'none',
  };
  const btn = (bg = THEME.gold, color = THEME.goldDark) => ({
    background: bg,
    color,
    border: 'none',
    borderRadius: 10,
    padding: '11px 14px',
    fontWeight: 700,
    cursor: 'pointer',
    fontSize: 13,
    letterSpacing: '0.2px',
  });

  const isSeller = me && activeTrade && String(me.id) === String(activeTrade.seller_id);
  const isBuyer = me && activeTrade && String(me.id) === String(activeTrade.buyer_id);
  const myPaymentDone = activeTrade ? (isSeller ? Boolean(activeTrade.seller_payment_done) : Boolean(activeTrade.buyer_payment_done)) : false;
  const counterpartyPaymentDone = activeTrade ? (isSeller ? Boolean(activeTrade.buyer_payment_done) : Boolean(activeTrade.seller_payment_done)) : false;
  const isTradeClosed = activeTrade && ['released', 'cancelled', 'refunded'].includes(activeTrade.status);
  const currentAsset = SUPPORTED_COINS.find((c) => c.id === selectedDepositAsset) || SUPPORTED_COINS[0];
  const currentWithdrawAsset = SUPPORTED_COINS.find((c) => c.id === selectedWithdrawAsset) || SUPPORTED_COINS[0];
  const availableWithdrawBal = Number(
    currentWithdrawAsset.coin === 'USDT'
      ? wallet?.usdt_balance
      : currentWithdrawAsset.coin === 'SOL'
      ? wallet?.sol_balance
      : wallet?.btc_balance
  ) || 0;

  const filteredOffers = offers.filter((o) =>
    coinPillFilter === 'ALL' ? true : String(o.token).toUpperCase() === coinPillFilter
  );

  const tradeStep = !activeTrade
    ? 1
    : activeTrade.status === 'released'
    ? 3
    : myPaymentDone || counterpartyPaymentDone || activeTrade.status === 'paid'
    ? 2
    : 1;

  return (
    <div style={{ minHeight: '100vh', background: THEME.bg, color: THEME.text, fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: '12px 14px 92px' }}>
        {/* Top Exchange Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, marginBottom: 12, borderBottom: `1px solid ${THEME.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: `linear-gradient(135deg, ${THEME.gold}, #F0B90B)`, color: '#0B0E11', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: 16 }}>
              E
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 17, letterSpacing: '-0.3px' }}>EscrowX</span>
                <span style={{ fontSize: 10, fontWeight: 800, background: 'rgba(252, 213, 53, 0.16)', color: THEME.gold, padding: '2px 6px', borderRadius: 4 }}>P2P PRO</span>
              </div>
              <div style={{ fontSize: 11, color: THEME.muted }}>
                {me ? `@${me.username || me.first_name} • UID #${me.id}` : 'Connecting Telegram...'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {isAdmin && (
              <button
                onClick={() => switchTab('admin')}
                style={{
                  background: tab === 'admin' ? THEME.gold : 'rgba(252, 213, 53, 0.14)',
                  color: tab === 'admin' ? THEME.goldDark : THEME.gold,
                  border: `1px solid ${THEME.gold}`,
                  fontSize: 11,
                  fontWeight: 800,
                  padding: '5px 10px',
                  borderRadius: 999,
                  cursor: 'pointer',
                }}
              >
                ARBITER
              </button>
            )}
          </div>
        </div>

        {authError && (
          <div style={{ ...card, borderColor: THEME.red, background: THEME.redSoft, color: '#FCA5A5', fontSize: 13 }}>
            Auth notice: {authError} — Launch via @EscrowX247_bot in Telegram.
          </div>
        )}

        {statusMsg && (
          <div style={{ ...card, borderColor: THEME.gold, background: 'rgba(252, 213, 53, 0.1)', color: THEME.gold, fontSize: 13, fontWeight: 600 }}>
            {statusMsg}
          </div>
        )}

        {/* ================= OFFERS TAB (BINANCE P2P ORDERBOOK) ================= */}
        {tab === 'offers' && (
          <div>
            {/* Ad Side Switcher: All / Sell Crypto Ads / Buy Crypto Ads */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              {[
                { id: 'ALL', label: 'All Ads', activeColor: THEME.gold, activeBg: 'rgba(252, 213, 53, 0.14)' },
                { id: 'sell', label: 'Buy Crypto (Sell Ads)', activeColor: THEME.green, activeBg: THEME.greenSoft },
                { id: 'buy', label: 'Sell Crypto (Buy Ads)', activeColor: THEME.red, activeBg: THEME.redSoft },
              ].map((s) => {
                const active = sideFilter === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => { haptic('light'); setSideFilter(s.id); }}
                    style={{
                      flex: 1,
                      padding: '8px 4px',
                      borderRadius: 8,
                      border: `1px solid ${active ? s.activeColor : THEME.border}`,
                      background: active ? s.activeBg : THEME.surface,
                      color: active ? s.activeColor : THEME.muted,
                      fontWeight: 800,
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>

            {/* Coin Filter Pills */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              {['ALL', 'USDT', 'SOL', 'BTC'].map((sym) => {
                const active = coinPillFilter === sym;
                return (
                  <button
                    key={sym}
                    onClick={() => { haptic('light'); setCoinPillFilter(sym); }}
                    style={{
                      flex: 1,
                      padding: '8px 0',
                      borderRadius: 8,
                      border: `1px solid ${active ? THEME.gold : THEME.border}`,
                      background: active ? 'rgba(252, 213, 53, 0.14)' : THEME.surface,
                      color: active ? THEME.gold : THEME.muted,
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {sym}
                  </button>
                );
              })}
            </div>

            {/* Network, Payment Type & Fiat Currency Filters */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 0.85fr', gap: 6, marginBottom: 12 }}>
              <select style={{ ...input, marginBottom: 0, fontSize: 11, padding: '9px 8px' }} value={chainFilter} onChange={(e) => setChainFilter(e.target.value)}>
                <option value="">All Chains</option>
                <option value="tron">TRON (TRC20)</option>
                <option value="evm">Ethereum (ERC20)</option>
                <option value="solana">Solana</option>
                <option value="bitcoin">Bitcoin</option>
              </select>
              <select style={{ ...input, marginBottom: 0, fontSize: 11, padding: '9px 8px' }} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                <option value="">All Methods</option>
                <option value="fiat">International / Fiat</option>
                <option value="giftcard">Gift Card</option>
                <option value="crypto">Crypto</option>
              </select>
              <select style={{ ...input, marginBottom: 0, fontSize: 11, padding: '9px 8px' }} value={currencyFilter} onChange={(e) => setCurrencyFilter(e.target.value)}>
                <option value="">All Fiat</option>
                {FIAT_CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>{cur}</option>
                ))}
              </select>
            </div>

            {loading && <p style={{ color: THEME.muted, textAlign: 'center', fontSize: 13 }}>Loading live orderbook...</p>}
            {!loading && filteredOffers.length === 0 && (
              <div style={{ ...card, textAlign: 'center', padding: 26 }}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>No Open Offers</div>
                <div style={{ fontSize: 12, color: THEME.muted, marginBottom: 14 }}>Be the first merchant to post a P2P listing.</div>
                <button style={btn(THEME.gold, THEME.goldDark)} onClick={() => switchTab('create')}>+ Post New Offer</button>
              </div>
            )}

            {filteredOffers.map((o) => {
              const ownOffer = me && String(o.seller_id) === String(me.id);
              const isBuyAd = o.offer_side === 'buy';
              const amt = Number(o.amount);
              const totalPrice = Number(o.price);
              const unitRate = amt > 0 ? (totalPrice / amt).toFixed(2) : totalPrice;
              const sellerName = o.seller_username || 'merchant';

              return (
                <div key={o.id} style={card}>
                  {/* Merchant Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 26, height: 26, borderRadius: '50%', background: THEME.surfaceAlt, border: `1px solid ${THEME.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, color: THEME.gold }}>
                        {sellerName[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                          @{sellerName}
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: THEME.green, display: 'inline-block' }} />
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <span style={{ fontSize: 10, fontWeight: 800, color: isBuyAd ? THEME.red : THEME.green, background: isBuyAd ? THEME.redSoft : THEME.greenSoft, padding: '3px 7px', borderRadius: 5 }}>
                        {isBuyAd ? 'BUY AD' : 'SELL AD'}
                      </span>
                      <span style={{ fontSize: 11, fontWeight: 700, color: THEME.muted, background: THEME.surfaceAlt, padding: '3px 8px', borderRadius: 6, textTransform: 'uppercase' }}>
                        {o.chain} · {o.token}
                      </span>
                    </div>
                  </div>

                  {/* Rate & Quantity Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 10 }}>
                    <div>
                      <div style={{ fontSize: 11, color: THEME.muted }}>Total Price</div>
                      <div style={{ fontSize: 21, fontWeight: 800, color: THEME.text, lineHeight: 1.1 }}>
                        <span style={{ fontSize: 13, color: THEME.muted, marginRight: 3 }}>{o.price_currency}</span>
                        {totalPrice.toLocaleString()}
                      </div>
                      <div style={{ fontSize: 11, color: THEME.muted, marginTop: 3 }}>
                        Rate: {unitRate} {o.price_currency}/{o.token} • Qty: <b style={{ color: THEME.text }}>{amt} {o.token}</b>
                      </div>
                    </div>

                    {ownOffer ? (
                      <span style={{ fontSize: 11, fontWeight: 700, color: THEME.gold, background: 'rgba(252, 213, 53, 0.12)', padding: '8px 12px', borderRadius: 8 }}>
                        Your Ad
                      </span>
                    ) : (
                      <button
                        style={{ ...btn(isBuyAd ? THEME.red : THEME.green, isBuyAd ? '#fff' : '#0B0E11'), padding: '10px 20px', fontSize: 14 }}
                        onClick={() => handleAcceptOffer(o.id)}
                      >
                        {isBuyAd ? `Sell ${o.token}` : `Buy ${o.token}`}
                      </button>
                    )}
                  </div>

                  {/* Payment Badges */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, paddingTop: 8, borderTop: `1px solid ${THEME.border}`, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 600, color: THEME.gold, borderLeft: `3px solid ${THEME.gold}`, paddingLeft: 6 }}>
                      {o.payment_method}
                    </span>
                    {o.payment_type === 'giftcard' && (
                      <span style={{ fontSize: 10, background: 'rgba(139, 92, 246, 0.18)', color: '#C4B5FD', padding: '2px 7px', borderRadius: 4, fontWeight: 700 }}>
                        🎁 {o.giftcard_brand || 'Gift Card'} ({o.giftcard_country || 'GLOBAL'}) · Photo+Receipt Req
                      </span>
                    )}
                    {(o.sender_country || o.receiver_country) && (
                      <span style={{ fontSize: 10, background: 'rgba(14, 203, 129, 0.14)', color: THEME.green, padding: '2px 7px', borderRadius: 4, fontWeight: 700 }}>
                        🌍 {o.sender_country === 'Any Country (Global)' ? 'Global' : (o.sender_country || 'Global')} → {o.receiver_country === 'Any Country (Global)' ? 'Global' : (o.receiver_country || 'Global')}
                      </span>
                    )}
                    {o.payment_details && (
                      <span style={{ fontSize: 10, background: THEME.surfaceAlt, color: THEME.text, padding: '2px 7px', borderRadius: 4 }}>
                        Account Ready
                      </span>
                    )}
                    {o.upi_id && (
                      <span style={{ fontSize: 10, background: THEME.surfaceAlt, color: THEME.muted, padding: '2px 7px', borderRadius: 4 }}>
                        UPI Ready
                      </span>
                    )}
                    {o.has_qr && (
                      <span style={{ fontSize: 10, background: THEME.surfaceAlt, color: THEME.muted, padding: '2px 7px', borderRadius: 4 }}>
                        QR Ready
                      </span>
                    )}
                    {o.terms && (
                      <span style={{ fontSize: 11, color: THEME.muted, marginLeft: 'auto' }}>{o.terms}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= CREATE OFFER TAB ================= */}
        {tab === 'create' && (
          <form style={card} onSubmit={handleCreateOffer}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>
                {form.offer_side === 'sell' ? 'Post P2P Sell Ad' : 'Post P2P Buy Ad'}
              </h3>
              <span style={{ fontSize: 11, color: THEME.gold, fontWeight: 700 }}>ESCROW PROTECTED</span>
            </div>

            {/* Sell Ad vs Buy Ad Toggle */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => { haptic('light'); setForm({ ...form, offer_side: 'sell' }); }}
                style={{
                  flex: 1,
                  padding: '10px 8px',
                  borderRadius: 10,
                  border: `1px solid ${form.offer_side === 'sell' ? THEME.green : THEME.border}`,
                  background: form.offer_side === 'sell' ? THEME.greenSoft : THEME.bg,
                  color: form.offer_side === 'sell' ? THEME.green : THEME.muted,
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                I Want to SELL Crypto
              </button>
              <button
                type="button"
                onClick={() => { haptic('light'); setForm({ ...form, offer_side: 'buy' }); }}
                style={{
                  flex: 1,
                  padding: '10px 8px',
                  borderRadius: 10,
                  border: `1px solid ${form.offer_side === 'buy' ? THEME.red : THEME.border}`,
                  background: form.offer_side === 'buy' ? THEME.redSoft : THEME.bg,
                  color: form.offer_side === 'buy' ? THEME.red : THEME.muted,
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                I Want to BUY Crypto
              </button>
            </div>

            <div style={{ fontSize: 11, color: THEME.muted, background: THEME.bg, border: `1px solid ${THEME.border}`, borderRadius: 8, padding: '7px 10px', marginBottom: 10 }}>
              {form.offer_side === 'sell'
                ? 'You are selling Crypto (USDT/SOL/BTC) and receiving Fiat or a Gift Card.'
                : 'You are buying Crypto (USDT/SOL/BTC) and paying with Fiat or a Gift Card.'}
            </div>

            <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Asset & Network</label>
            <select style={input} value={form.asset_choice} onChange={(e) => setForm({ ...form, asset_choice: e.target.value })}>
              <option value="USDT_TRC20">USDT — TRON (TRC20)</option>
              <option value="USDT_ERC20">USDT — Ethereum (ERC20)</option>
              <option value="SOL">SOL — Solana</option>
              <option value="BTC">BTC — Bitcoin</option>
            </select>

            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Crypto Quantity</label>
                <input style={input} type="number" step="any" placeholder="e.g. 50" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Total Price & Currency</label>
                <div style={{ display: 'flex', gap: 4 }}>
                  <input style={input} type="number" step="any" placeholder="e.g. 50" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                  <select
                    style={{ ...input, width: 82, fontWeight: 700, padding: '11px 6px' }}
                    value={form.price_currency}
                    onChange={(e) => setForm({ ...form, price_currency: e.target.value })}
                  >
                    {FIAT_CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Cross-Border Country Corridor (Any Country -> Any Country) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Buyer Country (From)</label>
                <select
                  style={{ ...input, fontSize: 12 }}
                  value={form.sender_country}
                  onChange={(e) => setForm({ ...form, sender_country: e.target.value })}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Receiver Country (To)</label>
                <select
                  style={{ ...input, fontSize: 12 }}
                  value={form.receiver_country}
                  onChange={(e) => setForm({ ...form, receiver_country: e.target.value })}
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Payment Category & International Rail</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                style={{ ...input, width: 130 }}
                value={form.payment_type}
                onChange={(e) => {
                  const pt = e.target.value;
                  setForm({
                    ...form,
                    payment_type: pt,
                    payment_method: pt === 'giftcard' ? 'Amazon Pay Gift Card' : pt === 'crypto' ? 'USDT Swap' : 'Wise (TransferWise)',
                  });
                }}
              >
                <option value="fiat">International / Fiat</option>
                <option value="giftcard">Gift Card</option>
                <option value="crypto">Crypto</option>
              </select>
              {form.payment_type === 'fiat' ? (
                <select
                  style={input}
                  value={GLOBAL_PAYMENT_METHODS.some((m) => m.label === form.payment_method) ? form.payment_method : 'Custom International Method'}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                >
                  {GLOBAL_PAYMENT_METHODS.map((m) => (
                    <option key={m.label} value={m.label}>{m.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  style={input}
                  placeholder={form.payment_type === 'giftcard' ? 'e.g. Amazon Pay / Apple / Steam' : 'e.g. USDT / USDC Swap'}
                  value={form.payment_method}
                  onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
                  required
                />
              )}
            </div>

            {form.payment_type === 'giftcard' && (
              <div style={{ background: THEME.bg, border: `1px solid ${THEME.border}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#C4B5FD', marginBottom: 8 }}>
                  🎁 GIFT CARD REQUIREMENTS (ANTI-FRAUD PROTECTED)
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ flex: 2 }}>
                    <label style={{ fontSize: 10, color: THEME.muted, display: 'block', marginBottom: 3 }}>Card Brand</label>
                    <select
                      style={{ ...input, marginBottom: 6, fontSize: 13 }}
                      value={form.giftcard_brand}
                      onChange={(e) => setForm({ ...form, giftcard_brand: e.target.value, payment_method: `${e.target.value} Gift Card` })}
                    >
                      <option value="Amazon Pay">Amazon Pay</option>
                      <option value="Apple / iTunes">Apple / iTunes</option>
                      <option value="Google Play">Google Play</option>
                      <option value="Steam Wallet">Steam Wallet</option>
                      <option value="Flipkart">Flipkart</option>
                      <option value="Razorpay / Visa">Visa / Mastercard</option>
                    </select>
                  </div>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: 10, color: THEME.muted, display: 'block', marginBottom: 3 }}>Region</label>
                    <select
                      style={{ ...input, marginBottom: 6, fontSize: 13 }}
                      value={form.giftcard_country}
                      onChange={(e) => setForm({ ...form, giftcard_country: e.target.value })}
                    >
                      <option value="IN">IN (₹)</option>
                      <option value="US">US ($)</option>
                      <option value="UK">UK (£)</option>
                      <option value="EU">EU (€)</option>
                      <option value="GLOBAL">GLOBAL</option>
                    </select>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: THEME.muted, lineHeight: 1.4 }}>
                  • Buyer must submit <b>Card Photo + Purchase Receipt + E-Code</b> in the Trade Room.<br />
                  • Raw card code & photos are <b>auto-wiped</b> once the trade completes.
                </div>
              </div>
            )}

            {form.payment_type === 'fiat' && (
              <div style={{ background: THEME.bg, border: `1px solid ${THEME.border}`, borderRadius: 10, padding: 10, marginBottom: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: THEME.green, marginBottom: 6 }}>
                  {form.offer_side === 'sell' ? '🌍 INTERNATIONAL / BANK RECEIVING DETAILS' : '🌍 YOUR PAYING ACCOUNT / SENDER DETAILS (OPTIONAL)'}
                </div>
                <textarea
                  rows={3}
                  style={{ ...input, fontFamily: 'monospace', fontSize: 12, background: THEME.surface, resize: 'vertical' }}
                  placeholder={
                    GLOBAL_PAYMENT_METHODS.find((m) => m.label === form.payment_method)?.placeholder ||
                    'Enter Wise email, PayPal, Revolut tag, IBAN, SWIFT/BIC, or Account No...'
                  }
                  value={form.payment_details}
                  onChange={(e) => setForm({ ...form, payment_details: e.target.value })}
                />

                <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>UPI ID (If receiving in India — optional)</label>
                <input style={{ ...input, background: THEME.surface }} placeholder="e.g. trader@upi" value={form.upi_id} onChange={(e) => setForm({ ...form, upi_id: e.target.value })} />

                <label style={{ display: 'block', background: THEME.surface, border: `1px dashed ${THEME.gold}`, borderRadius: 10, padding: 10, textAlign: 'center', marginBottom: 4, cursor: 'pointer', fontSize: 12, fontWeight: 600, color: THEME.gold }}>
                  {form.payment_qr ? '✅ Payment QR Attached (Tap to change)' : '📷 Upload Payment QR Code (Wise / PayPal / UPI / Alipay)'}
                  <input type="file" accept="image/*" onChange={handleFormQrSelect} style={{ display: 'none' }} />
                </label>
                {form.payment_qr && (
                  <div style={{ textAlign: 'center', marginTop: 8 }}>
                    <img src={form.payment_qr} alt="QR Preview" style={{ maxWidth: 150, borderRadius: 8, border: `1px solid ${THEME.border}` }} />
                  </div>
                )}
              </div>
            )}

            <input style={input} placeholder="Trade Terms (optional, e.g. Fast release)" value={form.terms} onChange={(e) => setForm({ ...form, terms: e.target.value })} />

            {Number(form.amount) > 0 && (
              <div style={{ background: THEME.bg, border: `1px solid ${THEME.border}`, borderRadius: 10, padding: 10, marginBottom: 12, fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: THEME.muted, marginBottom: 4 }}>
                  <span>Platform Fee ({platformFeePct}%)</span>
                  <span>-{((Number(form.amount) * platformFeePct) / 100).toFixed(6).replace(/\.?0+$/, '')}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: THEME.green }}>
                  <span>Net Buyer Receives</span>
                  <span>{(Number(form.amount) - (Number(form.amount) * platformFeePct) / 100).toFixed(6).replace(/\.?0+$/, '')}</span>
                </div>
              </div>
            )}

            <button style={{ ...btn(form.offer_side === 'buy' ? THEME.red : THEME.gold, form.offer_side === 'buy' ? '#fff' : THEME.goldDark), width: '100%', fontSize: 14 }} type="submit">
              {form.offer_side === 'sell' ? 'Publish P2P Sell Ad' : 'Publish P2P Buy Ad'}
            </button>
          </form>
        )}

        {/* ================= TRADES LIST TAB ================= */}
        {tab === 'trades' && !activeTrade && (
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: THEME.muted, marginBottom: 10 }}>MY P2P ORDERS</div>
            {loading && <p style={{ color: THEME.muted, fontSize: 13 }}>Loading orders...</p>}
            {!loading && trades.length === 0 && (
              <div style={{ ...card, textAlign: 'center', padding: 24, color: THEME.muted }}>
                No active trades yet. Accept an offer from the Orderbook to start trading.
              </div>
            )}
            {trades.map((t) => {
              const amSeller = String(me?.id) === String(t.seller_id);
              const badgeColor = t.status === 'released' ? THEME.green : t.status === 'disputed' ? THEME.red : THEME.gold;
              return (
                <div key={t.id} style={card} onClick={() => openTradeRoom(t)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <CoinBadge coin={t.token} size={26} />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>
                          <span style={{ color: amSeller ? THEME.red : THEME.green, marginRight: 5 }}>
                            {amSeller ? 'SELL' : 'BUY'}
                          </span>
                          {Number(t.amount)} {t.token}
                        </div>
                        <div style={{ fontSize: 11, color: THEME.muted }}>Order #{t.id} • {t.chain.toUpperCase()}</div>
                      </div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 800, color: badgeColor, background: THEME.bg, padding: '4px 8px', borderRadius: 6, textTransform: 'uppercase' }}>
                      {t.status}
                    </span>
                  </div>
                  <button style={{ ...btn(THEME.surfaceAlt, THEME.text), width: '100%', border: `1px solid ${THEME.border}` }}>
                    Open Trade Room →
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ================= ACTIVE TRADE ROOM ================= */}
        {tab === 'trades' && activeTrade && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
              <button style={{ ...btn(THEME.surface, THEME.text), border: `1px solid ${THEME.border}`, padding: '8px 12px' }} onClick={() => { setActiveTrade(null); loadTrades(); }}>
                ← Orders
              </button>
              <button style={{ ...btn(THEME.surface, THEME.gold), border: `1px solid ${THEME.border}`, padding: '8px 12px' }} onClick={() => openTradeRoom(activeTrade)}>
                ↻ Refresh
              </button>
            </div>

            <div style={card}>
              {/* Order Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <CoinBadge coin={activeTrade.token} size={30} />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 16 }}>
                      {isSeller ? 'Sell' : 'Buy'} {Number(activeTrade.amount)} {activeTrade.token}
                    </div>
                    <div style={{ fontSize: 11, color: THEME.muted }}>
                      Order #{activeTrade.id} • {activeTrade.chain.toUpperCase()}
                    </div>
                  </div>
                </div>
                <span style={{ background: THEME.bg, border: `1px solid ${THEME.border}`, padding: '4px 10px', borderRadius: 999, fontSize: 11, fontWeight: 800, color: activeTrade.status === 'released' ? THEME.green : activeTrade.status === 'disputed' ? THEME.red : THEME.gold }}>
                  {activeTrade.status.toUpperCase()}
                </span>
              </div>

              {/* Fee & Net Settlement Breakdown */}
              <div style={{ display: 'flex', justifyContent: 'space-between', background: THEME.bg, border: `1px solid ${THEME.border}`, borderRadius: 10, padding: '8px 12px', marginBottom: 10, fontSize: 11 }}>
                <div>
                  <span style={{ color: THEME.muted }}>Escrow Fee ({Number(activeTrade.fee_percent ?? platformFeePct)}%): </span>
                  <strong style={{ color: THEME.gold }}>{Number(activeTrade.fee_amount || 0)} {activeTrade.token}</strong>
                </div>
                <div>
                  <span style={{ color: THEME.muted }}>Net Release: </span>
                  <strong style={{ color: THEME.green }}>
                    {Number(activeTrade.net_amount ?? (Number(activeTrade.amount) - Number(activeTrade.fee_amount || 0)))} {activeTrade.token}
                  </strong>
                </div>
              </div>

              {/* 3-Step Visual Stepper */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: THEME.bg, padding: '10px 12px', borderRadius: 10, marginBottom: 12, border: `1px solid ${THEME.border}` }}>
                {[
                  { n: 1, label: 'Matched' },
                  { n: 2, label: 'Confirming' },
                  { n: 3, label: 'Released' },
                ].map((s, idx) => {
                  const done = tradeStep >= s.n;
                  return (
                    <React.Fragment key={s.n}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <span style={{ width: 18, height: 18, borderRadius: '50%', background: done ? THEME.gold : THEME.surfaceAlt, color: done ? '#0B0E11' : THEME.muted, fontSize: 11, fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                          {s.n}
                        </span>
                        <span style={{ fontSize: 11, fontWeight: done ? 700 : 500, color: done ? THEME.text : THEME.muted }}>{s.label}</span>
                      </div>
                      {idx < 2 && <div style={{ flex: 1, height: 1, background: tradeStep > s.n ? THEME.gold : THEME.border, margin: '0 6px' }} />}
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Dual-Party Confirmation Status Pills */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                <div style={{ background: THEME.bg, padding: 9, borderRadius: 10, fontSize: 12, textAlign: 'center', border: `1px solid ${activeTrade.buyer_payment_done ? THEME.green : THEME.border}` }}>
                  <div style={{ fontSize: 10, color: THEME.muted, marginBottom: 2 }}>BUYER CONFIRMATION</div>
                  <div style={{ fontWeight: 700, color: activeTrade.buyer_payment_done ? THEME.green : THEME.gold }}>
                    {activeTrade.buyer_payment_done ? '✓ Payment Done' : '● Waiting'}
                  </div>
                </div>
                <div style={{ background: THEME.bg, padding: 9, borderRadius: 10, fontSize: 12, textAlign: 'center', border: `1px solid ${activeTrade.seller_payment_done ? THEME.green : THEME.border}` }}>
                  <div style={{ fontSize: 10, color: THEME.muted, marginBottom: 2 }}>SELLER CONFIRMATION</div>
                  <div style={{ fontWeight: 700, color: activeTrade.seller_payment_done ? THEME.green : THEME.gold }}>
                    {activeTrade.seller_payment_done ? '✓ Payment Done' : '● Waiting'}
                  </div>
                </div>
              </div>

              {/* Gift Card Proof Vault (if Gift Card trade) OR INR UPI/QR Details */}
              {activeTrade.giftcard_brand ? (
                <div style={{ background: THEME.bg, border: `1px solid rgba(139, 92, 246, 0.45)`, borderRadius: 12, padding: 12, marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: '#C4B5FD', textTransform: 'uppercase' }}>
                      🎁 {activeTrade.giftcard_brand} ({activeTrade.giftcard_country})
                    </span>
                    <span style={{ fontSize: 10, color: THEME.muted }}>Auto-wiped on close</span>
                  </div>

                  {activeTrade.giftcard_proof?.wiped ? (
                    <div style={{ fontSize: 12, color: THEME.green, textAlign: 'center', padding: 10, background: THEME.surface, borderRadius: 8 }}>
                      🔒 Gift card code & photos permanently wiped after trade completion.
                    </div>
                  ) : activeTrade.giftcard_proof ? (
                    <div>
                      <div style={{ background: THEME.surface, border: `1px solid ${THEME.border}`, borderRadius: 8, padding: '8px 10px', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ overflow: 'hidden' }}>
                          <div style={{ fontSize: 10, color: THEME.muted }}>GIFT CARD CODE / PIN</div>
                          <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 800, color: THEME.gold, wordBreak: 'break-all', userSelect: 'all' }}>
                            {activeTrade.giftcard_proof.card_code}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            haptic('medium');
                            navigator.clipboard?.writeText(activeTrade.giftcard_proof.card_code);
                            setCopiedGcCode(true);
                            setTimeout(() => setCopiedGcCode(false), 2000);
                          }}
                          style={{ ...btn(THEME.gold, THEME.goldDark), padding: '6px 10px', fontSize: 11, whiteSpace: 'nowrap' }}
                        >
                          {copiedGcCode ? '✓ Copied' : 'Copy Code'}
                        </button>
                      </div>

                      {activeTrade.giftcard_proof.note && (
                        <div style={{ fontSize: 11, color: THEME.muted, marginBottom: 8 }}>Note: {activeTrade.giftcard_proof.note}</div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 10, color: THEME.muted, marginBottom: 4 }}>CARD PHOTO</div>
                          <img src={activeTrade.giftcard_proof.card_photo} alt="Gift Card" style={{ width: '100%', maxHeight: 130, objectFit: 'cover', borderRadius: 8, border: `1px solid ${THEME.border}` }} />
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <div style={{ fontSize: 10, color: THEME.muted, marginBottom: 4 }}>PURCHASE RECEIPT</div>
                          <img src={activeTrade.giftcard_proof.receipt_photo} alt="Purchase Receipt" style={{ width: '100%', maxHeight: 130, objectFit: 'cover', borderRadius: 8, border: `1px solid ${THEME.border}` }} />
                        </div>
                      </div>
                    </div>
                  ) : isBuyer && !isTradeClosed ? (
                    <form onSubmit={handleSubmitGiftCardProof}>
                      <div style={{ fontSize: 11, color: THEME.muted, marginBottom: 8, lineHeight: 1.4 }}>
                        ⚠️ Do NOT paste card codes in public chat. Upload all 3 items below to unlock <b>Payment Done</b>:
                      </div>
                      <input
                        style={{ ...input, fontFamily: 'monospace', fontSize: 13, background: THEME.surface }}
                        placeholder="Enter Gift Card Code / PIN"
                        value={gcCode}
                        onChange={(e) => setGcCode(e.target.value)}
                        required
                      />
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
                        <label style={{ background: THEME.surface, border: `1px dashed ${gcCardPhoto ? THEME.green : THEME.gold}`, borderRadius: 8, padding: 9, textAlign: 'center', fontSize: 11, fontWeight: 700, color: gcCardPhoto ? THEME.green : THEME.gold, cursor: 'pointer' }}>
                          {gcCardPhoto ? '✅ Card Photo' : '📷 1. Card Photo'}
                          <input type="file" accept="image/*" onChange={(e) => handleSelectGcFile(e, setGcCardPhoto, 'Card Photo')} style={{ display: 'none' }} />
                        </label>
                        <label style={{ background: THEME.surface, border: `1px dashed ${gcReceiptPhoto ? THEME.green : THEME.gold}`, borderRadius: 8, padding: 9, textAlign: 'center', fontSize: 11, fontWeight: 700, color: gcReceiptPhoto ? THEME.green : THEME.gold, cursor: 'pointer' }}>
                          {gcReceiptPhoto ? '✅ Receipt Photo' : '🧾 2. Receipt'}
                          <input type="file" accept="image/*" onChange={(e) => handleSelectGcFile(e, setGcReceiptPhoto, 'Purchase Receipt')} style={{ display: 'none' }} />
                        </label>
                      </div>
                      <input
                        style={{ ...input, fontSize: 12, padding: '8px 10px', background: THEME.surface }}
                        placeholder="Optional note (e.g. Store name / serial)"
                        value={gcNote}
                        onChange={(e) => setGcNote(e.target.value)}
                      />
                      <button type="submit" disabled={gcUploading} style={{ ...btn(THEME.gold, THEME.goldDark), width: '100%' }}>
                        {gcUploading ? 'Uploading Proof...' : 'Submit Gift Card Proof'}
                      </button>
                    </form>
                  ) : (
                    <div style={{ fontSize: 12, color: THEME.muted, textAlign: 'center', padding: 8 }}>
                      Waiting for Buyer to upload Card Photo, Purchase Receipt & Code...
                    </div>
                  )}
                </div>
              ) : (
              <div style={{ background: THEME.bg, border: `1px solid ${THEME.border}`, borderRadius: 12, padding: 12, marginBottom: 12, textAlign: 'center' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: THEME.gold, letterSpacing: '0.4px', textTransform: 'uppercase' }}>
                    🌍 International / Fiat Payment
                  </span>
                  {(activeTrade.sender_country || activeTrade.receiver_country) && (
                    <span style={{ fontSize: 10, fontWeight: 700, color: THEME.green, background: THEME.greenSoft, padding: '2px 7px', borderRadius: 999 }}>
                      {activeTrade.sender_country === 'Any Country (Global)' ? 'Global' : (activeTrade.sender_country || 'Global')} → {activeTrade.receiver_country === 'Any Country (Global)' ? 'Global' : (activeTrade.receiver_country || 'Global')}
                    </span>
                  )}
                </div>

                {/* Shared International Payment Details (Wise / IBAN / SWIFT / PayPal / Revolut / Bank) */}
                {activeTrade.payment_details && (
                  <div style={{ background: THEME.surface, border: `1px solid ${THEME.border}`, borderRadius: 10, padding: '9px 10px', marginBottom: 10, textAlign: 'left' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, color: THEME.green }}>SHARED ACCOUNT / TRANSFER DETAILS</span>
                      <button
                        type="button"
                        onClick={() => handleCopyIntl(activeTrade.payment_details)}
                        style={{ ...btn(THEME.gold, THEME.goldDark), padding: '4px 10px', fontSize: 11 }}
                      >
                        {copiedIntl ? '✓ Copied' : 'Copy Details'}
                      </button>
                    </div>
                    <div style={{ fontFamily: 'monospace', fontSize: 12, color: THEME.text, whiteSpace: 'pre-wrap', wordBreak: 'break-all', userSelect: 'all', lineHeight: 1.45 }}>
                      {activeTrade.payment_details}
                    </div>
                  </div>
                )}

                {/* Both Seller AND Buyer can add/share their International Payment Account or Sender Reference */}
                {!isTradeClosed && (
                  <form onSubmit={handleSaveIntlDetails} style={{ marginBottom: 10, textAlign: 'left' }}>
                    <div style={{ fontSize: 10, color: THEME.muted, marginBottom: 4 }}>
                      {isSeller
                        ? 'Share / update your receiving IBAN, SWIFT, Wise, PayPal, Revolut, or Bank details:'
                        : 'Share your sender account / transfer reference or receiving details (if swapping):'}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        style={{ ...input, marginBottom: 0, fontSize: 12, padding: '8px 10px', background: THEME.surface }}
                        placeholder={isSeller ? 'e.g. Wise: name@email.com / IBAN / SWIFT...' : 'e.g. Sent from Wise @name / Ref #...'}
                        value={intlDetailsInput}
                        onChange={(e) => setIntlDetailsInput(e.target.value)}
                      />
                      <button type="submit" disabled={intlSaving} style={{ ...btn(THEME.green, '#0B0E11'), whiteSpace: 'nowrap', padding: '8px 12px', fontSize: 12 }}>
                        {intlSaving ? '...' : 'Share'}
                      </button>
                    </div>
                  </form>
                )}

                {activeTrade.upi_id ? (
                  <div style={{ background: THEME.surface, border: `1px solid ${THEME.border}`, borderRadius: 10, padding: '9px 10px', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <div style={{ textAlign: 'left', overflow: 'hidden' }}>
                      <div style={{ fontSize: 10, color: THEME.muted }}>UPI ID</div>
                      <div style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: THEME.text, wordBreak: 'break-all', userSelect: 'all' }}>
                        {activeTrade.upi_id}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyUpi(activeTrade.upi_id)}
                      style={{ ...btn(THEME.gold, THEME.goldDark), padding: '7px 12px', fontSize: 12, whiteSpace: 'nowrap' }}
                    >
                      {copiedUpi ? '✓ Copied' : 'Copy UPI'}
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: THEME.muted, marginBottom: 8 }}>
                    {isSeller ? 'Add your UPI ID below so the buyer can pay easily:' : 'Seller has not added a UPI ID yet.'}
                  </div>
                )}

                {isSeller && !isTradeClosed && (
                  <form onSubmit={handleSaveTradeUpi} style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                    <input
                      style={{ ...input, marginBottom: 0, fontSize: 13, padding: '8px 10px', background: THEME.surface }}
                      placeholder={activeTrade.upi_id ? 'Update UPI ID...' : 'Enter UPI ID (e.g. name@upi)'}
                      value={tradeUpiInput}
                      onChange={(e) => setTradeUpiInput(e.target.value)}
                    />
                    <button type="submit" disabled={upiSaving} style={{ ...btn(THEME.surfaceAlt, THEME.gold), border: `1px solid ${THEME.border}`, whiteSpace: 'nowrap', padding: '8px 12px' }}>
                      {upiSaving ? '...' : 'Save'}
                    </button>
                  </form>
                )}

                {activeTrade.payment_qr ? (
                  <div>
                    <img
                      src={activeTrade.payment_qr}
                      alt="INR Payment QR"
                      style={{ maxWidth: 200, width: '100%', borderRadius: 10, background: '#fff', padding: 6, marginBottom: 8 }}
                    />
                    <div>
                      <button
                        type="button"
                        onClick={() => handleDownloadQr(activeTrade)}
                        style={{ ...btn(THEME.surfaceAlt, THEME.text), border: `1px solid ${THEME.border}`, fontSize: 12, padding: '8px 14px' }}
                      >
                        📥 Save / Download QR
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: THEME.muted, marginBottom: isSeller ? 8 : 0 }}>
                    {isSeller ? 'No QR uploaded yet.' : 'Seller has not uploaded a QR image.'}
                  </div>
                )}

                {isSeller && !isTradeClosed && (
                  <label style={{ display: 'inline-block', marginTop: 8, background: THEME.surfaceAlt, border: `1px solid ${THEME.gold}`, color: THEME.gold, padding: '8px 14px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                    {qrUploading ? 'Uploading QR...' : (activeTrade.payment_qr ? '🔄 Replace QR Code' : '📷 Upload INR QR Code')}
                    <input type="file" accept="image/*" onChange={handleTradeQrUpload} disabled={qrUploading} style={{ display: 'none' }} />
                  </label>
                )}
              </div>
              )}

              {/* Dual-Party "Payment Done" & "Payment Not Received" Buttons */}
              {!isTradeClosed && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      style={{ ...btn(THEME.green, '#0B0E11'), flex: 1, opacity: myPaymentDone ? 0.65 : 1 }}
                      disabled={actionLoading || myPaymentDone}
                      onClick={() => runTradeAction('payment-done')}
                    >
                      {myPaymentDone ? '✓ Payment Done' : 'Payment Done'}
                    </button>

                    <button
                      style={{ ...btn(THEME.red, '#fff'), flex: 1 }}
                      disabled={actionLoading}
                      onClick={() => runTradeAction('payment-not-received')}
                    >
                      Payment Not Received
                    </button>
                  </div>

                  {myPaymentDone && !counterpartyPaymentDone && (
                    <div style={{ fontSize: 12, color: THEME.gold, background: THEME.bg, border: `1px solid ${THEME.border}`, padding: 8, borderRadius: 8, marginTop: 8, textAlign: 'center' }}>
                      You confirmed <b>Payment Done</b>. Waiting for {isSeller ? 'Buyer' : 'Seller'}...
                    </div>
                  )}
                </div>
              )}

              {activeTrade.status === 'released' && (
                <div style={{ fontSize: 13, color: THEME.green, background: THEME.greenSoft, border: `1px solid ${THEME.green}`, padding: 10, borderRadius: 10, marginBottom: 12, textAlign: 'center', fontWeight: 700 }}>
                  ✓ Both Parties Confirmed — Trade Completed!
                </div>
              )}

              {activeTrade.status === 'disputed' && (
                <div style={{ fontSize: 13, color: '#FCA5A5', background: THEME.redSoft, border: `1px solid ${THEME.red}`, padding: 10, borderRadius: 10, marginBottom: 12, textAlign: 'center', fontWeight: 600 }}>
                  🚨 Disputed (Payment Not Received). Admin Arbiter notified.
                </div>
              )}

              {/* Bubble Trade Chat */}
              <div style={{ fontSize: 11, fontWeight: 700, color: THEME.muted, marginBottom: 6 }}>TRADE CHAT</div>
              <div style={{ maxHeight: 220, overflowY: 'auto', background: THEME.bg, padding: 10, borderRadius: 10, marginBottom: 8, border: `1px solid ${THEME.border}` }}>
                {messages.length === 0 && <div style={{ color: THEME.muted, fontSize: 12, textAlign: 'center', padding: 12 }}>Send a message to your counterparty...</div>}
                {messages.map((m) => {
                  const mine = String(m.sender_id) === String(me?.id);
                  return (
                    <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
                      <span style={{ fontSize: 10, color: THEME.muted, marginBottom: 2 }}>
                        {mine ? 'You' : `UID #${m.sender_id}`}
                      </span>
                      <div
                        style={{
                          maxWidth: '82%',
                          padding: '8px 11px',
                          borderRadius: mine ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                          background: mine ? 'rgba(252, 213, 53, 0.16)' : THEME.surfaceAlt,
                          border: `1px solid ${mine ? 'rgba(252, 213, 53, 0.35)' : THEME.border}`,
                          color: THEME.text,
                          fontSize: 13,
                        }}
                      >
                        {m.body}
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={sendMessage} style={{ display: 'flex', gap: 6 }}>
                <input style={{ ...input, marginBottom: 0 }} placeholder="Write a message..." value={msgText} onChange={(e) => setMsgText(e.target.value)} />
                <button style={btn(THEME.gold, THEME.goldDark)} type="submit">Send</button>
              </form>
            </div>

            {!isTradeClosed && (
              <div style={card}>
                <div style={{ fontSize: 12, fontWeight: 700, color: THEME.red, marginBottom: 8 }}>ESCALATE CUSTOM DISPUTE</div>
                <input style={input} placeholder="Describe the issue for Arbiter..." value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)} />
                <button style={{ ...btn(THEME.red, '#fff'), width: '100%' }} onClick={openDispute}>Submit Dispute</button>
              </div>
            )}
          </div>
        )}

        {/* ================= WALLET TAB ================= */}
        {tab === 'wallet' && (
          <div>
            {/* Exchange Portfolio Hero Card */}
            <div style={{ background: `linear-gradient(135deg, #1E2329 0%, #14171C 100%)`, borderRadius: 16, padding: 16, marginBottom: 12, border: `1px solid ${THEME.border}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: THEME.muted }}>ESCROWX FUNDING WALLET</span>
                <span style={{ fontSize: 11, color: THEME.green, fontWeight: 700 }}>● ACTIVE</span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <div style={{ background: THEME.bg, padding: 10, borderRadius: 10, border: `1px solid ${THEME.border}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <CoinBadge coin="USDT" size={18} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: THEME.muted }}>USDT</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: THEME.text }}>{Number(wallet?.usdt_balance || 0)}</div>
                </div>
                <div style={{ background: THEME.bg, padding: 10, borderRadius: 10, border: `1px solid ${THEME.border}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <CoinBadge coin="SOL" size={18} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: THEME.muted }}>SOL</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: THEME.text }}>{Number(wallet?.sol_balance || 0)}</div>
                </div>
                <div style={{ background: THEME.bg, padding: 10, borderRadius: 10, border: `1px solid ${THEME.border}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                    <CoinBadge coin="BTC" size={18} />
                    <span style={{ fontSize: 11, fontWeight: 700, color: THEME.muted }}>BTC</span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 16, color: THEME.text }}>{Number(wallet?.btc_balance || 0)}</div>
                </div>
              </div>
            </div>

            {/* Optional Rewarded Interstitial Perk (Zero Interruption) */}
            <div style={{ ...card, background: 'linear-gradient(135deg, rgba(252, 213, 53, 0.12), rgba(14, 203, 129, 0.08))', borderColor: 'rgba(252, 213, 53, 0.35)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 800, color: THEME.gold }}>
                  ⚡ 0% FEE TRADE PASS: {zeroFeePasses}
                </div>
                <div style={{ fontSize: 11, color: THEME.muted, marginTop: 2 }}>
                  {zeroFeePasses > 0
                    ? 'Your next P2P Buy order has 0% platform fee!'
                    : `Watch 1 short sponsor ad to waive the ${platformFeePct}% fee on your next P2P trade.`}
                </div>
              </div>
              <button
                type="button"
                disabled={adLoading}
                onClick={handleWatchRewardedAd}
                style={{ ...btn(THEME.gold, THEME.goldDark), padding: '8px 12px', fontSize: 11, whiteSpace: 'nowrap' }}
              >
                {adLoading ? 'Loading...' : '▶ +1 Free Pass'}
              </button>
            </div>

            {/* Deposit / Withdraw Switcher */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
              <button
                type="button"
                onClick={() => { haptic('light'); setWalletMode('deposit'); }}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: 10,
                  border: `1px solid ${walletMode === 'deposit' ? THEME.green : THEME.border}`,
                  background: walletMode === 'deposit' ? THEME.greenSoft : THEME.surface,
                  color: walletMode === 'deposit' ? THEME.green : THEME.muted,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ↓ Deposit
              </button>
              <button
                type="button"
                onClick={() => { haptic('light'); setWalletMode('withdraw'); }}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: 10,
                  border: `1px solid ${walletMode === 'withdraw' ? THEME.gold : THEME.border}`,
                  background: walletMode === 'withdraw' ? 'rgba(252, 213, 53, 0.14)' : THEME.surface,
                  color: walletMode === 'withdraw' ? THEME.gold : THEME.muted,
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                ↑ Withdraw
              </button>
            </div>

            {walletMode === 'deposit' && (
              <>
                <div style={card}>
                  <h3 style={{ marginTop: 0, marginBottom: 8, fontSize: 16 }}>Deposit Crypto</h3>
                  <div style={{ fontSize: 11, color: '#FCA5A5', background: THEME.redSoft, border: `1px solid ${THEME.red}`, padding: 9, borderRadius: 8, marginBottom: 12, lineHeight: 1.4 }}>
                    ⚠️ Only <b>USDT (TRC20)</b>, <b>USDT (ERC20)</b>, <b>SOL</b>, and <b>BTC</b> are supported. Any other coin or network transferred will be permanently lost.
                  </div>

                  <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Select Coin & Network</label>
                  <select style={input} value={selectedDepositAsset} onChange={(e) => { setSelectedDepositAsset(e.target.value); setCopiedAddr(false); }}>
                    <option value="USDT_TRC20">USDT — TRON (TRC20)</option>
                    <option value="USDT_ERC20">USDT — Ethereum (ERC20)</option>
                    <option value="SOL">SOL — Solana</option>
                    <option value="BTC">BTC — Bitcoin</option>
                  </select>

                  <div style={{ background: THEME.bg, padding: 12, borderRadius: 10, border: `1px solid ${THEME.border}`, marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: THEME.gold, fontWeight: 700, marginBottom: 8 }}>
                      <CoinBadge coin={currentAsset.coin} size={20} />
                      <span>{currentAsset.coin} ({currentAsset.network}) Address</span>
                    </div>
                    <div style={{ wordBreak: 'break-all', fontFamily: 'monospace', fontSize: 13, background: THEME.surface, padding: 10, borderRadius: 8, border: `1px solid ${THEME.border}`, marginBottom: 10, userSelect: 'all', color: THEME.text }}>
                      {currentAsset.address}
                    </div>
                    <button type="button" style={{ ...btn(THEME.gold, THEME.goldDark), width: '100%' }} onClick={() => handleCopyAddress(currentAsset.address)}>
                      {copiedAddr ? '✓ Address Copied' : `Copy ${currentAsset.coin} Address`}
                    </button>
                  </div>

                  <form onSubmit={handleDepositSubmit}>
                    <div style={{ fontSize: 12, color: THEME.muted, marginBottom: 6 }}>Submit TXID after sending crypto to credit your balance:</div>
                    <input style={input} type="number" step="any" placeholder={`Amount (${currentAsset.coin})`} value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} required />
                    <input style={input} placeholder="Transaction Hash / TXID" value={depositTxHash} onChange={(e) => setDepositTxHash(e.target.value)} required />
                    <button style={{ ...btn(THEME.green, '#0B0E11'), width: '100%' }} type="submit">Submit Deposit Proof</button>
                  </form>
                </div>

                {deposits.length > 0 && (
                  <div style={card}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: THEME.muted, marginBottom: 10 }}>DEPOSIT HISTORY</div>
                    {deposits.map((dp) => (
                      <div key={dp.id} style={{ borderBottom: `1px solid ${THEME.border}`, paddingBottom: 8, marginBottom: 8, fontSize: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                          <strong>{Number(dp.amount)} {dp.coin} ({dp.network})</strong>
                          <span style={{ fontWeight: 700, color: dp.status === 'credited' ? THEME.green : THEME.gold, textTransform: 'uppercase' }}>{dp.status}</span>
                        </div>
                        <div style={{ color: THEME.muted, wordBreak: 'break-all', fontFamily: 'monospace', fontSize: 11 }}>TX: {dp.tx_hash}</div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {walletMode === 'withdraw' && (
              <>
                <div style={card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 16 }}>Withdraw Crypto</h3>
                    <span style={{ fontSize: 11, color: THEME.gold, fontWeight: 700 }}>
                      Avail: {availableWithdrawBal} {currentWithdrawAsset.coin}
                    </span>
                  </div>

                  <div style={{ fontSize: 11, color: THEME.muted, background: THEME.bg, border: `1px solid ${THEME.border}`, padding: 9, borderRadius: 8, marginBottom: 12, lineHeight: 1.4 }}>
                    Supported withdrawal networks: <b>USDT (TRON TRC20)</b>, <b>USDT (Ethereum ERC20)</b>, <b>SOL (Solana)</b>, and <b>BTC (Bitcoin)</b>. Make sure your destination wallet matches the selected network.
                  </div>

                  <form onSubmit={handleWithdrawSubmit}>
                    <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>Select Coin & Network</label>
                    <select style={input} value={selectedWithdrawAsset} onChange={(e) => setSelectedWithdrawAsset(e.target.value)}>
                      <option value="USDT_TRC20">USDT — TRON (TRC20)</option>
                      <option value="USDT_ERC20">USDT — Ethereum (ERC20)</option>
                      <option value="SOL">SOL — Solana</option>
                      <option value="BTC">BTC — Bitcoin</option>
                    </select>

                    <label style={{ fontSize: 11, color: THEME.muted, display: 'block', marginBottom: 4 }}>
                      Destination {currentWithdrawAsset.network} Address
                    </label>
                    <input
                      style={{ ...input, fontFamily: 'monospace', fontSize: 13 }}
                      placeholder={`Paste your ${currentWithdrawAsset.coin} (${currentWithdrawAsset.shortNet}) wallet address`}
                      value={withdrawAddress}
                      onChange={(e) => setWithdrawAddress(e.target.value)}
                      required
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <label style={{ fontSize: 11, color: THEME.muted }}>Amount ({currentWithdrawAsset.coin})</label>
                      <button
                        type="button"
                        onClick={() => setWithdrawAmount(String(availableWithdrawBal))}
                        style={{ background: 'transparent', border: 'none', color: THEME.gold, fontSize: 11, fontWeight: 800, cursor: 'pointer', padding: 0 }}
                      >
                        MAX ({availableWithdrawBal})
                      </button>
                    </div>
                    <input
                      style={input}
                      type="number"
                      step="any"
                      placeholder={`0.00 ${currentWithdrawAsset.coin}`}
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      required
                    />

                    <button style={{ ...btn(THEME.gold, THEME.goldDark), width: '100%' }} type="submit">
                      Request {currentWithdrawAsset.coin} Withdrawal
                    </button>
                  </form>
                </div>

                {withdrawals.length > 0 && (
                  <div style={card}>
                    <div style={{ fontSize: 12, fontWeight: 800, color: THEME.muted, marginBottom: 10 }}>WITHDRAWAL HISTORY</div>
                    {withdrawals.map((wd) => (
                      <div key={wd.id} style={{ borderBottom: `1px solid ${THEME.border}`, paddingBottom: 8, marginBottom: 8, fontSize: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                          <strong>{Number(wd.amount)} {wd.coin} ({wd.network})</strong>
                          <span style={{ fontWeight: 700, color: wd.status === 'paid' ? THEME.green : wd.status === 'rejected' ? THEME.red : THEME.gold, textTransform: 'uppercase' }}>
                            {wd.status}
                          </span>
                        </div>
                        <div style={{ color: THEME.muted, wordBreak: 'break-all', fontFamily: 'monospace', fontSize: 11 }}>To: {wd.to_address}</div>
                        {wd.tx_hash && (
                          <div style={{ color: THEME.green, wordBreak: 'break-all', fontFamily: 'monospace', fontSize: 11, marginTop: 2 }}>TX: {wd.tx_hash}</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ================= ADMIN ARBITER TAB ================= */}
        {tab === 'admin' && isAdmin && (
          <div>
            {/* Platform Fee Configuration & Revenue */}
            <div style={card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 800, color: THEME.gold }}>PLATFORM TRADING FEE</span>
                <span style={{ fontSize: 12, fontWeight: 800, color: THEME.green }}>Active: {platformFeePct}%</span>
              </div>

              <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                {['0', '0.5', '1', '2'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFeeInput(preset)}
                    style={{
                      flex: 1,
                      padding: '6px 0',
                      borderRadius: 6,
                      border: `1px solid ${String(feeInput) === preset ? THEME.gold : THEME.border}`,
                      background: String(feeInput) === preset ? 'rgba(252, 213, 53, 0.14)' : THEME.bg,
                      color: String(feeInput) === preset ? THEME.gold : THEME.muted,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {preset}%
                  </button>
                ))}
              </div>

              <form onSubmit={handleSaveFee} style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                <input
                  style={{ ...input, marginBottom: 0, fontSize: 13 }}
                  type="number"
                  step="0.01"
                  min="0"
                  max="20"
                  placeholder="Fee % (0 - 20)"
                  value={feeInput}
                  onChange={(e) => setFeeInput(e.target.value)}
                  required
                />
                <button type="submit" disabled={feeSaving} style={{ ...btn(THEME.gold, THEME.goldDark), whiteSpace: 'nowrap' }}>
                  {feeSaving ? 'Saving...' : 'Update Fee'}
                </button>
              </form>

              <div style={{ background: THEME.bg, borderRadius: 8, padding: 9, border: `1px solid ${THEME.border}` }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: THEME.muted, marginBottom: 4 }}>TOTAL FEE REVENUE EARNED</div>
                {feeRevenue.length === 0 ? (
                  <div style={{ fontSize: 12, color: THEME.muted }}>0 fees collected yet (auto-credits to your Admin wallet when trades complete).</div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {feeRevenue.map((r) => (
                      <span key={r.token} style={{ fontSize: 12, fontWeight: 700, color: THEME.green, background: THEME.greenSoft, padding: '4px 8px', borderRadius: 6 }}>
                        +{Number(r.total_fees)} {r.token} ({r.completed_trades} trades)
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, color: THEME.gold, marginBottom: 8 }}>PENDING WITHDRAWAL PAYOUTS</div>
            {pendingWithdrawals.length === 0 && <div style={{ ...card, color: THEME.muted, fontSize: 13 }}>No pending withdrawal requests.</div>}
            {pendingWithdrawals.map((wd) => (
              <div key={wd.id} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong>Withdraw #{wd.id} • {Number(wd.amount)} {wd.coin}</strong>
                  <span style={{ fontSize: 11, color: THEME.gold }}>{wd.network}</span>
                </div>
                <div style={{ fontSize: 12, color: THEME.muted, marginBottom: 6 }}>
                  User: @{wd.username || wd.user_id}
                </div>
                <div style={{ fontSize: 12, color: THEME.text, background: THEME.bg, padding: 8, borderRadius: 8, border: `1px solid ${THEME.border}`, wordBreak: 'break-all', fontFamily: 'monospace', marginBottom: 8, userSelect: 'all' }}>
                  {wd.to_address}
                </div>
                <input
                  style={{ ...input, fontSize: 12, padding: '8px 10px' }}
                  placeholder="Optional payout TXID / Hash"
                  value={wdTxInputs[wd.id] || ''}
                  onChange={(e) => setWdTxInputs({ ...wdTxInputs, [wd.id]: e.target.value })}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button style={{ ...btn(THEME.green, '#0B0E11'), flex: 1 }} onClick={() => handleApproveWithdrawal(wd.id)}>
                    Mark Paid
                  </button>
                  <button style={{ ...btn(THEME.red, '#fff'), flex: 1 }} onClick={() => handleRejectWithdrawal(wd.id)}>
                    Reject & Refund
                  </button>
                </div>
              </div>
            ))}

            <div style={{ fontSize: 12, fontWeight: 800, color: THEME.gold, marginTop: 14, marginBottom: 8 }}>PENDING CRYPTO DEPOSITS</div>
            {pendingDeposits.length === 0 && <div style={{ ...card, color: THEME.muted, fontSize: 13 }}>No pending deposits.</div>}
            {pendingDeposits.map((dp) => (
              <div key={dp.id} style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong>Deposit #{dp.id} • {Number(dp.amount)} {dp.coin}</strong>
                  <span style={{ fontSize: 11, color: THEME.gold }}>{dp.network}</span>
                </div>
                <div style={{ fontSize: 12, color: THEME.muted, marginBottom: 10 }}>
                  User: @{dp.username || dp.user_id} • TX: <span style={{ wordBreak: 'break-all', fontFamily: 'monospace' }}>{dp.tx_hash}</span>
                </div>
                <button style={{ ...btn(THEME.green, '#0B0E11'), width: '100%' }} onClick={() => handleApproveDeposit(dp.id)}>
                  Approve & Credit Wallet
                </button>
              </div>
            ))}

            <div style={{ fontSize: 12, fontWeight: 800, color: THEME.red, marginTop: 14, marginBottom: 8 }}>OPEN DISPUTES (ARBITER)</div>
            {disputes.length === 0 && <div style={{ ...card, color: THEME.muted, fontSize: 13 }}>No open disputes.</div>}
            {disputes.map((d) => (
              <div key={d.id} style={card}>
                <div style={{ fontWeight: 700, marginBottom: 4 }}>Dispute #{d.id} (Trade #{d.trade_id} · {Number(d.amount)} {d.token})</div>
                <p style={{ fontSize: 13, color: '#FCA5A5', margin: '4px 0 10px' }}>Reason: {d.reason}</p>
                <button style={btn(THEME.red, '#fff')} onClick={() => banUser(d.id, d.opened_by)}>
                  Ban Opener (UID #{d.opened_by})
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ================= FIXED BOTTOM EXCHANGE NAVIGATION BAR ================= */}
      <div
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'rgba(24, 26, 32, 0.96)',
          backdropFilter: 'blur(12px)',
          borderTop: `1px solid ${THEME.border}`,
          zIndex: 50,
        }}
      >
        <div style={{ maxWidth: 480, margin: '0 auto', display: 'flex', justifyContent: 'space-around', padding: '8px 6px 10px' }}>
          {[
            { id: 'offers', label: 'P2P', icon: '⇄' },
            { id: 'create', label: 'Post Ad', icon: '＋' },
            { id: 'trades', label: 'Orders', icon: '☰' },
            { id: 'wallet', label: 'Wallet', icon: '◈' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => switchTab(item.id)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  color: active ? THEME.gold : THEME.muted,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: active ? 800 : 600,
                }}
              >
                <span style={{ fontSize: 17, lineHeight: 1 }}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
