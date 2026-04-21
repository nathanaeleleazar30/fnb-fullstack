'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Script from 'next/script'

const MIDTRANS_CLIENT_KEY = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ''
const MIDTRANS_SNAP_URL = process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL || 'https://app.sandbox.midtrans.com/snap/snap.js'

// Extend window type for snap
declare global {
  interface Window {
    snap: {
      pay: (token: string, options: {
        onSuccess: () => void
        onPending: () => void
        onError: () => void
        onClose: () => void
      }) => void
    }
  }
}

interface MenuItem {
  id: number
  name: string
  description?: string
  price: number
  image_url?: string
  is_available: boolean
}

interface Category {
  id: number
  name: string
  menus: MenuItem[]
}

interface CartItem extends MenuItem {
  quantity: number
}

// ── TOAST ─────────────────────────────────────────────────────────────────────
function Toast({ message, icon, visible }: { message: string; icon: string; visible: boolean }) {
  if (!visible) return null
  return (
    <div className={`toast ${visible ? 'toast-show' : 'toast-hide'}`}>
      <span>{icon}</span>
      <span>{message}</span>
    </div>
  )
}

// ── CART ITEM ROW ─────────────────────────────────────────────────────────────
function CartItemRow({ item, onUpdate }: { item: CartItem; onUpdate: (id: number, delta: number) => void }) {
  return (
    <div className="flex items-center gap-4 py-4" style={{ borderBottom: '1px solid #f1f5f9' }}>
      <div className="flex-shrink-0 overflow-hidden" style={{ width: 56, height: 56, borderRadius: 12, background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {item.image_url
          ? <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span style={{ fontSize: 24 }}>🍴</span>}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</p>
        <p style={{ fontWeight: 700, color: '#f97316', fontSize: 14 }}>Rp {(item.price * item.quantity).toLocaleString('id-ID')}</p>
      </div>
      <div className="qty-badge" style={{ flexShrink: 0 }}>
        <button className="qty-btn" onClick={() => onUpdate(item.id, -1)} aria-label="Kurangi">−</button>
        <span className="qty-num">{item.quantity}</span>
        <button className="qty-btn" onClick={() => onUpdate(item.id, 1)} aria-label="Tambah">+</button>
      </div>
    </div>
  )
}

// ── MAIN PAGE ─────────────────────────────────────────────────────────────────
export default function HomePage() {
  const [tableId, setTableId] = useState<number | null>(null)
  const [tableInput, setTableInput] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [cart, setCart] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null)
  const [activeCategory, setActiveCategory] = useState<number | null>(null)
  const [toast, setToast] = useState({ visible: false, message: '', icon: '' })
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // ── Baca URL params ──────────────────────────────────────────────────────
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const tableFromUrl = params.get('table')
    const tokenFromUrl = params.get('token')
    const payment = params.get('payment')

    if (tokenFromUrl) {
      fetch(`/api/tables/resolve?token=${tokenFromUrl}`)
        .then(r => r.json())
        .then(data => { if (data.success) setTableId(data.table_id) })
        .catch(err => console.error('Token tidak valid:', err))
    } else if (tableFromUrl && !isNaN(Number(tableFromUrl)) && parseInt(tableFromUrl) > 0) {
      setTableId(parseInt(tableFromUrl))
    }

    if (payment) setPaymentStatus(payment)
    window.history.replaceState({}, '', window.location.pathname)
  }, [])

  // ── Fetch menu ────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch('/api/menus')
      .then(r => r.json())
      .then(data => {
        setCategories(data.data || [])
        if (data.data?.length > 0) setActiveCategory(data.data[0].id)
        setLoading(false)
      })
      .catch(err => { console.error(err); setLoading(false) })
  }, [])

  // ── Cart logic ────────────────────────────────────────────────────────────
  const showToast = useCallback((message: string, icon = '✅') => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast({ visible: true, message, icon })
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2200)
  }, [])

  const addToCart = useCallback((menu: MenuItem) => {
    setCart(prev => {
      const exist = prev.find(i => i.id === menu.id)
      if (exist) return prev.map(i => i.id === menu.id ? { ...i, quantity: i.quantity + 1 } : i)
      return [...prev, { ...menu, quantity: 1 }]
    })
    showToast(`${menu.name} ditambahkan!`, '🛒')
  }, [showToast])

  const updateQuantity = useCallback((id: number, delta: number) => {
    setCart(prev => prev.map(i => i.id === id ? { ...i, quantity: i.quantity + delta } : i).filter(i => i.quantity > 0))
  }, [])

  const totalItems = cart.reduce((t, i) => t + i.quantity, 0)
  const totalPrice = cart.reduce((t, i) => t + i.price * i.quantity, 0)

  useEffect(() => { if (cart.length === 0) setIsCartOpen(false) }, [cart])

  // ── Checkout ──────────────────────────────────────────────────────────────
  const handleCheckout = async () => {
    setIsSubmitting(true)
    try {
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          table_id: tableId,
          items: cart.map(i => ({ menu_id: i.id, quantity: i.quantity })),
        }),
      })
      const orderData = await orderRes.json()
      if (!orderData.success) throw new Error('Gagal membuat pesanan')

      const snapRes = await fetch('/api/payment/snap-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order_id: orderData.order_id }),
      })
      const snapData = await snapRes.json()
      if (!snapData.success) throw new Error(snapData.message || 'Gagal mendapatkan token pembayaran')

      window.snap.pay(snapData.snap_token, {
        onSuccess: () => { setCart([]); setIsCartOpen(false); setPaymentStatus('success'); setIsSubmitting(false) },
        onPending:  () => { setCart([]); setIsCartOpen(false); setPaymentStatus('pending'); setIsSubmitting(false) },
        onError:    () => { setPaymentStatus('error'); setIsSubmitting(false) },
        onClose:    () => { setIsSubmitting(false) },
      })
    } catch (err) {
      console.error(err)
      alert('Terjadi kesalahan: ' + (err instanceof Error ? err.message : 'Unknown'))
      setIsSubmitting(false)
    }
  }

  // ── Payment Banner ─────────────────────────────────────────────────────────
  const PaymentBanner = () => {
    if (!paymentStatus) return null
    const config: Record<string, { gradient: string; icon: string; msg: string }> = {
      success: { gradient: 'linear-gradient(135deg,#10b981,#059669)', icon: '🎉', msg: 'Pembayaran berhasil! Pesananmu sedang diproses.' },
      pending: { gradient: 'linear-gradient(135deg,#f59e0b,#d97706)', icon: '⏳', msg: 'Pembayaran sedang diverifikasi. Kami akan segera update.' },
      error:   { gradient: 'linear-gradient(135deg,#ef4444,#dc2626)', icon: '❌', msg: 'Pembayaran gagal. Silakan coba lagi.' },
    }
    const cfg = config[paymentStatus]
    if (!cfg) return null
    return (
      <div className="animate-slide-down" style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, background: cfg.gradient, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, color: '#fff', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>{cfg.icon}</span>
          <p style={{ fontWeight: 600, fontSize: 14 }}>{cfg.msg}</p>
        </div>
        <button onClick={() => setPaymentStatus(null)} style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(255,255,255,0.25)', border: 'none', color: '#fff', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
      </div>
    )
  }

  // ── TABLE SELECTION ────────────────────────────────────────────────────────
  if (!tableId) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #fff7ed 0%, #fef3e2 50%, #fff 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
        <Script src={MIDTRANS_SNAP_URL} data-client-key={MIDTRANS_CLIENT_KEY} strategy="lazyOnload" />
        <div className="animate-fade-up" style={{ width: '100%', maxWidth: 400, background: '#fff', borderRadius: 28, padding: 36, boxShadow: '0 32px 80px rgba(15,23,42,0.12), 0 0 0 1px #f1f5f9' }}>
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div className="animate-float" style={{ width: 80, height: 80, borderRadius: 24, background: 'linear-gradient(135deg, #f97316, #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, margin: '0 auto 20px', boxShadow: '0 12px 32px rgba(249,115,22,0.35)' }}>🍽️</div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>Selamat Datang!</h1>
            <p style={{ fontSize: 14, color: '#64748b', marginTop: 8, lineHeight: 1.6 }}>Masukkan nomor meja yang tertera<br />di meja kamu untuk mulai memesan</p>
          </div>

          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Nomor Meja</label>
            <input
              type="number" min="1" value={tableInput}
              onChange={e => setTableInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && tableInput && !isNaN(Number(tableInput)) && parseInt(tableInput) > 0) setTableId(parseInt(tableInput)) }}
              placeholder="Contoh: 5" autoFocus
              style={{ width: '100%', border: '2px solid #e2e8f0', borderRadius: 16, padding: '16px 20px', fontSize: 32, fontWeight: 900, textAlign: 'center', letterSpacing: '0.15em', color: '#0f172a', background: '#f8fafc', transition: 'all 0.2s ease', outline: 'none', boxSizing: 'border-box' }}
            />
          </div>

          <button
            className="btn-press"
            onClick={() => { if (tableInput && !isNaN(Number(tableInput)) && parseInt(tableInput) > 0) setTableId(parseInt(tableInput)) }}
            disabled={!tableInput || isNaN(Number(tableInput)) || parseInt(tableInput) < 1}
            style={{ width: '100%', padding: '16px', borderRadius: 16, border: 'none', background: (!tableInput || isNaN(Number(tableInput)) || parseInt(tableInput) < 1) ? '#e2e8f0' : 'linear-gradient(135deg, #f97316, #ea580c)', color: (!tableInput || isNaN(Number(tableInput)) || parseInt(tableInput) < 1) ? '#94a3b8' : '#fff', fontSize: 16, fontWeight: 800, cursor: (!tableInput || isNaN(Number(tableInput)) || parseInt(tableInput) < 1) ? 'not-allowed' : 'pointer', boxShadow: (!tableInput || isNaN(Number(tableInput)) || parseInt(tableInput) < 1) ? 'none' : '0 8px 24px rgba(249,115,22,0.35)', transition: 'all 0.25s ease' }}
          >
            Lihat Menu →
          </button>
          
          <div style={{ marginTop: 24, padding: '16px 0 0', borderTop: '2px dashed #f1f5f9', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p style={{ textAlign: 'center', fontSize: 13, color: '#94a3b8', margin: 0 }}>atau scan QR code di meja mu</p>
            <a href="/login" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px', borderRadius: 12, background: '#f8fafc', color: '#64748b', fontSize: 13, fontWeight: 700, textDecoration: 'none', border: '1px solid #e2e8f0', transition: 'all 0.2s ease' }} onMouseEnter={e => { (e.currentTarget.style.background = '#e2e8f0'); (e.currentTarget.style.color = '#334155') }} onMouseLeave={e => { (e.currentTarget.style.background = '#f8fafc'); (e.currentTarget.style.color = '#64748b') }}>
              <span style={{ fontSize: 16 }}>🔐</span> Login Admin
            </a>
          </div>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Script src={MIDTRANS_SNAP_URL} data-client-key={MIDTRANS_CLIENT_KEY} strategy="lazyOnload" />
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', border: '4px solid #fed7aa', borderTopColor: '#f97316', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ fontWeight: 600, color: '#64748b', fontSize: 15 }}>Menyiapkan menu lezat...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc', paddingBottom: totalItems > 0 ? 90 : 20 }}>
      <Script src={MIDTRANS_SNAP_URL} data-client-key={MIDTRANS_CLIENT_KEY} strategy="lazyOnload" />
      <PaymentBanner />
      <Toast visible={toast.visible} message={toast.message} icon={toast.icon} />

      {/* ── NAVBAR ── */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', borderBottom: '1px solid #f1f5f9', boxShadow: '0 1px 24px rgba(15,23,42,0.06)' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '12px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 12, background: 'linear-gradient(135deg, #f97316, #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, boxShadow: '0 4px 12px rgba(249,115,22,0.3)' }}>🍽️</div>
              <div>
                <p style={{ fontWeight: 800, fontSize: 16, color: '#0f172a', lineHeight: 1 }}>RestoApp</p>
                <p style={{ fontSize: 12, color: '#64748b', lineHeight: 1.3 }}>Meja #{tableId}</p>
              </div>
            </div>
            <button className="btn-press" onClick={() => cart.length > 0 && setIsCartOpen(true)}
              style={{ position: 'relative', width: 44, height: 44, borderRadius: 14, background: totalItems > 0 ? 'linear-gradient(135deg,#f97316,#ea580c)' : '#f1f5f9', border: 'none', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: totalItems > 0 ? '0 4px 16px rgba(249,115,22,0.35)' : 'none', transition: 'all 0.3s ease' }}>
              🛒
              {totalItems > 0 && (
                <span className="animate-bounce-in" style={{ position: 'absolute', top: -6, right: -6, minWidth: 20, height: 20, borderRadius: 10, background: '#ef4444', color: '#fff', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px', border: '2px solid #fff', boxShadow: '0 2px 8px rgba(239,68,68,0.4)' }}>
                  {totalItems}
                </span>
              )}
            </button>
          </div>

          {/* Category Pills */}
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginTop: 12, paddingBottom: 4 }} className="scrollbar-hide">
            {categories.map(cat => (
              <a key={cat.id} href={`#kategori-${cat.id}`}
                className={`cat-pill ${activeCategory === cat.id ? 'cat-pill-active' : 'cat-pill-inactive'}`}
                onClick={() => setActiveCategory(cat.id)}>
                {cat.name}
              </a>
            ))}
          </div>
        </div>
      </nav>

      {/* ── HERO BANNER ── */}
      <div style={{ maxWidth: 900, margin: '20px auto 0', padding: '0 16px' }}>
        <div style={{ borderRadius: 24, background: 'linear-gradient(135deg, #f97316 0%, #ea580c 50%, #c2410c 100%)', padding: '24px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 16px 48px rgba(249,115,22,0.25)', overflow: 'hidden', position: 'relative', marginBottom: 8 }}>
          <div style={{ position: 'absolute', top: -20, right: -20, width: 140, height: 140, borderRadius: '50%', background: 'rgba(255,255,255,0.07)' }} />
          <div style={{ position: 'absolute', bottom: -30, right: 60, width: 100, height: 100, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <p style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Halo 👋 Selamat makan!</p>
            <h2 style={{ color: '#fff', fontSize: 20, fontWeight: 800, margin: 0 }}>Pesan makananmu sekarang</h2>
            <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 4 }}>
              {categories.reduce((t, c) => t + (c.menus?.length || 0), 0)} menu tersedia hari ini
            </p>
          </div>
          <div className="animate-float" style={{ fontSize: 56, position: 'relative', zIndex: 1 }}>🍜</div>
        </div>
      </div>

      {/* ── MENU CONTENT ── */}
      <main style={{ maxWidth: 900, margin: '0 auto', padding: '16px 16px 0' }}>
        {categories.map((cat) => (
          <div key={cat.id} id={`kategori-${cat.id}`} style={{ marginBottom: 36, scrollMarginTop: 120 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 4, height: 28, borderRadius: 4, background: 'linear-gradient(180deg, #f97316, #ea580c)' }} />
              <h2 style={{ fontSize: 22, fontWeight: 800, color: '#0f172a', margin: 0 }}>{cat.name}</h2>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', background: '#f1f5f9', borderRadius: 99, padding: '3px 10px' }}>{cat.menus?.length} item</span>
            </div>

            <div className="stagger-children" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {cat.menus.map((menu, idx) => {
                const inCart = cart.find(i => i.id === menu.id)
                return (
                  <div key={menu.id} className="menu-card" style={{ animationDelay: `${idx * 0.05}s` }}>
                    <div style={{ height: 160, overflow: 'hidden', position: 'relative', background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)' }}>
                      {menu.image_url
                        ? <img src={menu.image_url} alt={menu.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none' }} />
                        : null}
                      <div style={{ display: menu.image_url ? 'none' : 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', fontSize: 52 }}>🍴</div>
                      {!menu.is_available && (
                        <div style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ background: '#fff', color: '#ef4444', fontSize: 13, fontWeight: 800, padding: '6px 14px', borderRadius: 99 }}>Tidak Tersedia</span>
                        </div>
                      )}
                      <div style={{ position: 'absolute', top: 10, left: 10, background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(8px)', borderRadius: 99, padding: '4px 10px', fontSize: 11, fontWeight: 700, color: '#64748b' }}>{cat.name}</div>
                    </div>

                    <div style={{ padding: '14px 16px 16px' }}>
                      <h3 style={{ fontSize: 16, fontWeight: 700, color: '#0f172a', margin: '0 0 4px' }}>{menu.name}</h3>
                      {menu.description && <p style={{ fontSize: 13, color: '#64748b', margin: '0 0 12px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const, overflow: 'hidden' }}>{menu.description}</p>}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontSize: 17, fontWeight: 800, color: '#f97316' }}>Rp {menu.price.toLocaleString('id-ID')}</span>
                        {!menu.is_available ? (
                          <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 600 }}>Habis</span>
                        ) : inCart ? (
                          <div className="qty-badge">
                            <button className="qty-btn" onClick={() => updateQuantity(menu.id, -1)} aria-label="Kurangi">−</button>
                            <span className="qty-num">{inCart.quantity}</span>
                            <button className="qty-btn" onClick={() => updateQuantity(menu.id, 1)} aria-label="Tambah">+</button>
                          </div>
                        ) : (
                          <button className="add-btn" onClick={() => addToCart(menu)}>
                            <span style={{ fontSize: 16, lineHeight: 1 }}>+</span>
                            <span>Tambah</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </main>

      {/* ── FLOATING CART BAR ── */}
      {totalItems > 0 && !isCartOpen && (
        <div className="cart-bar">
          <div style={{ maxWidth: 900, margin: '0 auto' }}>
            <button className="btn-press pulse-ring" onClick={() => setIsCartOpen(true)}
              style={{ width: '100%', background: 'linear-gradient(135deg, #f97316, #ea580c)', border: 'none', borderRadius: 20, padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', boxShadow: '0 8px 32px rgba(249,115,22,0.45)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ background: 'rgba(255,255,255,0.25)', borderRadius: 10, padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 16 }}>🛒</span>
                  <span style={{ color: '#fff', fontWeight: 800, fontSize: 15 }}>{totalItems}</span>
                </div>
                <span style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Lihat Keranjang</span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ color: '#fff', fontWeight: 800, fontSize: 15, margin: 0 }}>Rp {totalPrice.toLocaleString('id-ID')}</p>
                <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: 11, margin: 0 }}>{totalItems} item</p>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* ── CART DRAWER ── */}
      {isCartOpen && (
        <>
          <div className="cart-drawer-overlay" onClick={() => setIsCartOpen(false)} />
          <div className="cart-drawer">
            <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 4px' }}>
              <div style={{ width: 40, height: 4, borderRadius: 99, background: '#e2e8f0' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 20px 12px', borderBottom: '1px solid #f1f5f9' }}>
              <div>
                <h2 style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', margin: 0 }}>Pesananmu 🍽️</h2>
                <p style={{ fontSize: 13, color: '#64748b', margin: '2px 0 0' }}>Meja #{tableId} · {totalItems} item</p>
              </div>
              <button onClick={() => setIsCartOpen(false)} style={{ width: 36, height: 36, borderRadius: 12, background: '#f1f5f9', border: 'none', color: '#64748b', fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
            </div>

            <div style={{ overflowY: 'auto', flex: 1, padding: '0 20px' }}>
              {cart.map(item => <CartItemRow key={item.id} item={item} onUpdate={updateQuantity} />)}
            </div>

            <div style={{ padding: '16px 20px calc(16px + env(safe-area-inset-bottom))', borderTop: '1px solid #f1f5f9', background: '#fff', borderRadius: '0 0 28px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff7ed', borderRadius: 16, padding: '14px 16px', marginBottom: 12 }}>
                <div>
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0, fontWeight: 600 }}>Total Pembayaran</p>
                  <p style={{ fontSize: 10, color: '#94a3b8', margin: '2px 0 0' }}>Belum termasuk pajak & biaya layanan</p>
                </div>
                <span style={{ fontSize: 20, fontWeight: 900, color: '#f97316' }}>Rp {totalPrice.toLocaleString('id-ID')}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#eff6ff', borderRadius: 12, padding: '10px 14px', marginBottom: 14 }}>
                <span style={{ fontSize: 18 }}>🔒</span>
                <p style={{ fontSize: 12, color: '#1d4ed8', margin: 0, fontWeight: 500 }}>Pembayaran aman via Midtrans — Transfer, QRIS, GoPay, OVO & lebih</p>
              </div>
              <button className="btn-press" onClick={handleCheckout} disabled={isSubmitting}
                style={{ width: '100%', padding: '16px', borderRadius: 16, border: 'none', background: isSubmitting ? '#e2e8f0' : 'linear-gradient(135deg, #f97316, #ea580c)', color: isSubmitting ? '#94a3b8' : '#fff', fontSize: 16, fontWeight: 800, cursor: isSubmitting ? 'not-allowed' : 'pointer', boxShadow: isSubmitting ? 'none' : '0 8px 24px rgba(249,115,22,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'all 0.25s ease' }}>
                {isSubmitting ? (
                  <>
                    <svg style={{ width: 20, height: 20, animation: 'spin 0.8s linear infinite' }} viewBox="0 0 24 24" fill="none">
                      <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    Memproses Pembayaran...
                  </>
                ) : <>💳 Bayar Sekarang · Rp {totalPrice.toLocaleString('id-ID')}</>}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
