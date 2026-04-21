'use client'

import { useState, useEffect } from 'react'
import QRCode from 'react-qr-code'
import Link from 'next/link'

interface Table {
  id: number
  table_number: number
  qr_token?: string
}

export default function QRPage() {
  const [tables,  setTables]   = useState<Table[]>([])
  const [loading, setLoading]  = useState(true)
  const [baseUrl, setBaseUrl]  = useState('')

  useEffect(() => {
    setBaseUrl(window.location.origin)
    fetch('/api/tables')
      .then(r => r.json())
      .then(data => { if (data.success) setTables(data.data) })
      .catch(err => console.error(err))
      .finally(() => setLoading(false))
  }, [])

  const getQrValue = (table: Table) => {
    if (table.qr_token) return `${baseUrl}/?token=${table.qr_token}`
    return `${baseUrl}/?table=${table.table_number}`
  }

  const downloadQR = (tableNumber: number, svgId: string) => {
    const svg = document.getElementById(svgId)
    if (!svg) return
    const svgData = new XMLSerializer().serializeToString(svg)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    const img = new Image()
    img.onload = () => {
      canvas.width = img.width + 48
      canvas.height = img.height + 80
      if (!ctx) return
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 24, 24)
      ctx.fillStyle = '#0f172a'
      ctx.font = 'bold 16px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(`Meja #${tableNumber}`, canvas.width / 2, canvas.height - 20)
      const a = document.createElement('a')
      a.download = `qr-meja-${tableNumber}.png`
      a.href = canvas.toDataURL('image/png')
      a.click()
    }
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)))
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', border: '4px solid #fed7aa', borderTopColor: '#f97316', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ fontWeight: 600, color: '#64748b' }}>Memuat data meja...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', fontFamily: "var(--font-outfit, system-ui, sans-serif)" }}>
      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #f1f5f9', boxShadow: '0 1px 24px rgba(15,23,42,0.07)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #f97316, #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, boxShadow: '0 6px 16px rgba(249,115,22,0.3)' }}>📱</div>
            <div>
              <h1 style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', margin: 0 }}>QR Code Generator</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>{tables.length} meja terdaftar</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/cashier" style={{ padding: '9px 16px', borderRadius: 11, background: '#f1f5f9', color: '#374151', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>🧾 Kasir</Link>
            <Link href="/admin"   style={{ padding: '9px 16px', borderRadius: 11, background: '#f1f5f9', color: '#374151', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>🍴 Admin</Link>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 20px' }}>
        {tables.length === 0 ? (
          <div style={{ textAlign: 'center', marginTop: 80 }}>
            <p style={{ fontSize: 64, margin: '0 0 16px' }}>🪑</p>
            <p style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', margin: '0 0 8px' }}>Belum ada meja</p>
            <p style={{ color: '#64748b', fontSize: 14 }}>Tambahkan data meja terlebih dahulu di database</p>
          </div>
        ) : (
          <>
            <div style={{ background: '#fff', borderRadius: 20, padding: '16px 20px', marginBottom: 24, border: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 20 }}>💡</span>
              <p style={{ fontSize: 14, color: '#64748b', margin: 0 }}>Klik tombol <strong>Download</strong> untuk menyimpan QR code sebagai gambar PNG. Tempel di meja agar pelanggan bisa scan dan langsung pesan.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
              {tables.map(table => {
                const svgId = `qr-table-${table.id}`
                return (
                  <div key={table.id} style={{ background: '#fff', borderRadius: 20, padding: 24, boxShadow: '0 4px 20px rgba(15,23,42,0.07)', border: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, transition: 'transform 0.2s ease, box-shadow 0.2s ease' }}
                    onMouseEnter={e => { (e.currentTarget.style.transform = 'translateY(-4px)'); (e.currentTarget.style.boxShadow = '0 16px 40px rgba(15,23,42,0.12)') }}
                    onMouseLeave={e => { (e.currentTarget.style.transform = 'translateY(0)'); (e.currentTarget.style.boxShadow = '0 4px 20px rgba(15,23,42,0.07)') }}>
                    <div style={{ textAlign: 'center' }}>
                      <p style={{ fontWeight: 800, fontSize: 18, color: '#0f172a', margin: '0 0 2px' }}>Meja #{table.table_number}</p>
                      <p style={{ fontSize: 11, color: '#94a3b8', margin: 0 }}>ID: {table.id}</p>
                    </div>

                    <div style={{ padding: 12, background: '#fff', borderRadius: 12, border: '2px solid #f1f5f9' }}>
                      <QRCode id={svgId} value={getQrValue(table)} size={160} />
                    </div>

                    <div style={{ width: '100%', background: '#f8fafc', borderRadius: 10, padding: '8px 12px' }}>
                      <p style={{ fontSize: 10, color: '#94a3b8', margin: 0, wordBreak: 'break-all', textAlign: 'center' }}>{getQrValue(table)}</p>
                    </div>

                    <button onClick={() => downloadQR(table.table_number, svgId)}
                      style={{ width: '100%', padding: '11px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #f97316, #ea580c)', color: '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer', boxShadow: '0 4px 12px rgba(249,115,22,0.3)', fontFamily: 'inherit', transition: 'all 0.2s ease' }}
                      onMouseEnter={e => { (e.currentTarget.style.boxShadow = '0 8px 24px rgba(249,115,22,0.45)'); (e.currentTarget.style.transform = 'translateY(-1px)') }}
                      onMouseLeave={e => { (e.currentTarget.style.boxShadow = '0 4px 12px rgba(249,115,22,0.3)'); (e.currentTarget.style.transform = 'translateY(0)') }}>
                      ⬇️ Download QR
                    </button>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
