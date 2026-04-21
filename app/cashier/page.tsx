'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'

const STATUS_CONFIG: Record<string, { label: string; emoji: string; gradient: string; light: string; text: string; border: string; next: string | null; nextLabel: string | null }> = {
  pending:   { label: 'Menunggu', emoji: '⏳', gradient: 'linear-gradient(135deg,#f59e0b,#d97706)', light: '#fffbeb', text: '#b45309', border: '#fde68a', next: 'cooking',   nextLabel: '👨‍🍳 Proses Masak' },
  cooking:   { label: 'Dimasak',  emoji: '🍳', gradient: 'linear-gradient(135deg,#3b82f6,#2563eb)', light: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe', next: 'served',    nextLabel: '🍽️ Tandai Tersaji' },
  served:    { label: 'Tersaji',  emoji: '✅', gradient: 'linear-gradient(135deg,#10b981,#059669)', light: '#f0fdf4', text: '#065f46', border: '#a7f3d0', next: 'completed', nextLabel: '✅ Selesaikan' },
  completed: { label: 'Selesai',  emoji: '🎉', gradient: 'linear-gradient(135deg,#6b7280,#4b5563)', light: '#f9fafb', text: '#374151', border: '#e5e7eb', next: null,        nextLabel: null },
}

const PAYMENT_CONFIG: Record<string, { label: string; bg: string; text: string; border: string }> = {
  unpaid: { label: 'Belum Bayar', bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
  paid:   { label: 'Lunas',       bg: '#f0fdf4', text: '#15803d', border: '#a7f3d0' },
}

interface OrderItem {
  id: number
  menu_id: number
  quantity: number
  price_at_order: number
  menu: { name: string }
}

interface Order {
  id: number
  table_id: number
  customer_name?: string
  total_price: number
  status: string
  payment_status: string
  created_at: string
  table?: { table_number: number }
  order_items?: OrderItem[]
}

function EmptyState({ icon, title, sub }: { icon: string; title: string; sub: string }) {
  return (
    <div style={{ textAlign: 'center', marginTop: 80, padding: 40 }}>
      <p style={{ fontSize: 64, margin: '0 0 16px' }}>{icon}</p>
      <p style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', margin: '0 0 8px' }}>{title}</p>
      <p style={{ color: '#64748b', fontSize: 14 }}>{sub}</p>
    </div>
  )
}

function OrderCard({ order, updating, onUpdateStatus, isHistory = false }: { order: Order; updating: number | null; onUpdateStatus: (id: number, status: string) => void; isHistory?: boolean }) {
  const statusCfg  = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending
  const paymentCfg = PAYMENT_CONFIG[order.payment_status] || PAYMENT_CONFIG.unpaid
  const isUpdating = updating === order.id
  const waktu = new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

  return (
    <div style={{ background: '#fff', borderRadius: 20, border: `1.5px solid ${statusCfg.border}`, boxShadow: '0 2px 12px rgba(15,23,42,0.06)', overflow: 'hidden', transition: 'transform 0.25s ease, box-shadow 0.25s ease', display: 'flex', flexDirection: 'column' }}
      onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 16px 40px rgba(15,23,42,0.12)' }}
      onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; (e.currentTarget as HTMLDivElement).style.boxShadow = '0 2px 12px rgba(15,23,42,0.06)' }}>
      <div style={{ background: statusCfg.gradient, padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 14 }}>{statusCfg.emoji}</span>
        <span style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>{statusCfg.label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 16px 10px' }}>
        <div>
          <p style={{ fontWeight: 800, fontSize: 18, color: '#0f172a', margin: 0 }}>Meja #{order.table?.table_number ?? order.table_id}</p>
          <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0' }}>Order #{order.id} · {waktu}{order.customer_name && ` · ${order.customer_name}`}</p>
        </div>
        <span style={{ background: paymentCfg.bg, color: paymentCfg.text, border: `1px solid ${paymentCfg.border}`, borderRadius: 99, padding: '4px 12px', fontSize: 12, fontWeight: 700, flexShrink: 0, marginLeft: 8 }}>{paymentCfg.label}</span>
      </div>
      <div style={{ flex: 1, padding: '0 16px 12px', borderBottom: '1px solid #f1f5f9' }}>
        {order.order_items?.map(item => (
          <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #f1f5f9', fontSize: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 24, height: 24, borderRadius: 8, background: 'linear-gradient(135deg,#f97316,#ea580c)', color: '#fff', fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{item.quantity}</span>
              <span style={{ fontWeight: 600, color: '#374151' }}>{item.menu?.name ?? '-'}</span>
            </div>
            <span style={{ color: '#94a3b8', fontWeight: 500 }}>Rp {(Number(item.price_at_order) * item.quantity).toLocaleString('id-ID')}</span>
          </div>
        ))}
      </div>
      <div style={{ padding: '12px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ color: '#64748b', fontSize: 13, fontWeight: 600 }}>Total</span>
          <span style={{ fontWeight: 900, fontSize: 17, color: '#0f172a' }}>Rp {Number(order.total_price).toLocaleString('id-ID')}</span>
        </div>
        {!isHistory && statusCfg.next && (
          <button onClick={() => onUpdateStatus(order.id, statusCfg.next!)} disabled={isUpdating}
            style={{ width: '100%', padding: '11px 16px', borderRadius: 12, border: 'none', cursor: isUpdating ? 'not-allowed' : 'pointer', background: isUpdating ? '#e2e8f0' : statusCfg.gradient, color: isUpdating ? '#94a3b8' : '#fff', fontWeight: 700, fontSize: 14, fontFamily: 'inherit', boxShadow: isUpdating ? 'none' : '0 4px 12px rgba(15,23,42,0.15)', transition: 'all 0.2s ease', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            {isUpdating ? (
              <>
                <svg style={{ width: 16, height: 16, animation: 'spin 0.8s linear infinite' }} viewBox="0 0 24 24" fill="none">
                  <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                </svg>
                Memperbarui...
              </>
            ) : statusCfg.nextLabel}
          </button>
        )}
      </div>
    </div>
  )
}

export default function CashierPage() {
  const [orders,      setOrders]      = useState<Order[]>([])
  const [history,     setHistory]     = useState<Order[]>([])
  const [loading,     setLoading]     = useState(true)
  const [updating,    setUpdating]    = useState<number | null>(null)
  const [activeTab,   setActiveTab]   = useState('active')
  const [lastRefresh, setLastRefresh] = useState(new Date())

  const fetchOrders = useCallback(async () => {
    try {
      const res  = await fetch('/api/cashier/orders')
      const data = await res.json()
      if (data.success) setOrders(data.data)
    } catch (err) { console.error('Gagal fetch orders:', err) }
  }, [])

  const fetchHistory = useCallback(async () => {
    try {
      const res  = await fetch('/api/cashier/orders/history')
      const data = await res.json()
      if (data.success) setHistory(data.data)
    } catch (err) { console.error('Gagal fetch history:', err) }
  }, [])

  useEffect(() => {
    const init = async () => {
      await Promise.all([fetchOrders(), fetchHistory()])
      setLoading(false)
    }
    init()
  }, [fetchOrders, fetchHistory])

  // Auto refresh setiap 15 detik
  useEffect(() => {
    const interval = setInterval(() => {
      fetchOrders(); fetchHistory(); setLastRefresh(new Date())
    }, 15000)
    return () => clearInterval(interval)
  }, [fetchOrders, fetchHistory])

  const handleUpdateStatus = async (orderId: number, newStatus: string) => {
    setUpdating(orderId)
    try {
      const res  = await fetch(`/api/cashier/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      const data = await res.json()
      if (data.success) { await fetchOrders(); await fetchHistory() }
    } catch (err) {
      console.error('Gagal update status:', err)
      alert('Gagal update status, coba lagi.')
    } finally { setUpdating(null) }
  }

  const manualRefresh = async () => {
    setLoading(true)
    await Promise.all([fetchOrders(), fetchHistory()])
    setLastRefresh(new Date())
    setLoading(false)
  }

  const summary = {
    pending:    orders.filter(o => o.status === 'pending').length,
    cooking:    orders.filter(o => o.status === 'cooking').length,
    served:     orders.filter(o => o.status === 'served').length,
    totalToday: history.length + orders.length,
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', border: '4px solid #fed7aa', borderTopColor: '#f97316', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ fontWeight: 600, color: '#64748b' }}>Memuat data pesanan...</p>
        </div>
      </div>
    )
  }

  const tabs = [
    { key: 'active',  label: '🍳 Pesanan Aktif', count: orders.length },
    { key: 'history', label: '📋 Riwayat',        count: history.length },
  ]

  const summaryCards = [
    { label: 'Menunggu', value: summary.pending,    gradient: 'linear-gradient(135deg,#f59e0b,#d97706)', icon: '⏳' },
    { label: 'Dimasak',  value: summary.cooking,    gradient: 'linear-gradient(135deg,#3b82f6,#2563eb)', icon: '🍳' },
    { label: 'Tersaji',  value: summary.served,     gradient: 'linear-gradient(135deg,#10b981,#059669)', icon: '🍽️' },
    { label: 'Total',    value: summary.totalToday, gradient: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', icon: '📊' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', fontFamily: "var(--font-outfit, system-ui, sans-serif)" }}>
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #f1f5f9', boxShadow: '0 1px 24px rgba(15,23,42,0.07)' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '14px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #f97316, #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, boxShadow: '0 6px 16px rgba(249,115,22,0.3)' }}>🧾</div>
              <div>
                <h1 style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', margin: 0 }}>Dashboard Kasir</h1>
                <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>Refresh: {lastRefresh.toLocaleTimeString('id-ID')} · auto 15 dtk</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <Link href="/admin" style={{ padding: '10px 18px', borderRadius: 12, background: '#f1f5f9', color: '#374151', fontWeight: 700, fontSize: 14, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>🍴 Admin</Link>
              <button onClick={manualRefresh} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 12, background: 'linear-gradient(135deg, #f97316, #ea580c)', border: 'none', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 12px rgba(249,115,22,0.35)', fontFamily: 'inherit' }}>
                <span>🔄</span> Refresh
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
            {summaryCards.map(s => (
              <div key={s.label} style={{ borderRadius: 16, padding: '14px 16px', background: '#fff', border: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 12, background: s.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>{s.icon}</div>
                <div>
                  <p style={{ fontWeight: 900, fontSize: 22, color: '#0f172a', margin: 0, lineHeight: 1 }}>{s.value}</p>
                  <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0', fontWeight: 600 }}>{s.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 14, padding: 4 }}>
            {tabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                style={{ flex: 1, padding: '10px 16px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 14, fontFamily: 'inherit', transition: 'all 0.2s ease', background: activeTab === tab.key ? '#fff' : 'transparent', color: activeTab === tab.key ? '#f97316' : '#64748b', boxShadow: activeTab === tab.key ? '0 2px 8px rgba(15,23,42,0.08)' : 'none' }}>
                {tab.label}
                <span style={{ marginLeft: 8, background: activeTab === tab.key ? '#fff7ed' : '#e2e8f0', color: activeTab === tab.key ? '#f97316' : '#64748b', borderRadius: 99, padding: '2px 8px', fontSize: 12, fontWeight: 800 }}>{tab.count}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1280, margin: '0 auto', padding: '24px 20px' }}>
        {activeTab === 'active' && (
          orders.length === 0 ? (
            <EmptyState icon="🎉" title="Tidak ada pesanan aktif" sub="Semua pesanan sudah selesai!" />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {orders.map(order => <OrderCard key={order.id} order={order} updating={updating} onUpdateStatus={handleUpdateStatus} />)}
            </div>
          )
        )}
        {activeTab === 'history' && (
          history.length === 0 ? (
            <EmptyState icon="📭" title="Belum ada riwayat" sub="Riwayat pesanan akan muncul di sini" />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
              {history.map(order => <OrderCard key={order.id} order={order} updating={updating} onUpdateStatus={handleUpdateStatus} isHistory />)}
            </div>
          )
        )}
      </main>
    </div>
  )
}
