'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()

      if (data.success) {
        router.push('/admin')
      } else {
        setError(data.message || 'Login gagal, periksa email & password.')
      }
    } catch (err) {
      setError('Terjadi kesalahan jaringan.')
    } finally {
      setLoading(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    border: '2px solid #e2e8f0',
    borderRadius: 16,
    padding: '16px 20px',
    fontSize: 16,
    fontFamily: "var(--font-outfit, system-ui, sans-serif)",
    color: '#0f172a',
    background: '#f8fafc',
    transition: 'all 0.2s ease',
    outline: 'none',
    boxSizing: 'border-box',
    marginBottom: 16,
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(145deg, #fff7ed 0%, #fef3e2 50%, #fff 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px', fontFamily: "var(--font-outfit, system-ui, sans-serif)" }}>
      <div className="animate-fade-up" style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 28, padding: 36, boxShadow: '0 32px 80px rgba(15,23,42,0.12), 0 0 0 1px #f1f5f9' }}>
        
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div className="animate-float" style={{ width: 64, height: 64, borderRadius: 18, background: 'linear-gradient(135deg, #3b82f6, #2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, margin: '0 auto 16px', boxShadow: '0 12px 32px rgba(59,130,246,0.35)' }}>🔐</div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#0f172a', margin: 0 }}>Admin Login</h1>
          <p style={{ fontSize: 14, color: '#64748b', marginTop: 8, lineHeight: 1.6 }}>Silakan masuk untuk mengelola sistem restoran</p>
        </div>

        {error && (
          <div style={{ background: '#fef2f2', color: '#ef4444', padding: '12px 16px', borderRadius: 12, fontSize: 13, fontWeight: 700, marginBottom: 20, textAlign: 'center' }}>
            *{error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Email Admin</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="admin@resto.com" style={inputStyle} required />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 8 }}>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" style={inputStyle} required />
          </div>

          <button
            type="submit"
            disabled={loading || !email || !password}
            style={{ width: '100%', padding: '16px', borderRadius: 16, border: 'none', background: (loading || !email || !password) ? '#e2e8f0' : 'linear-gradient(135deg, #3b82f6, #2563eb)', color: (loading || !email || !password) ? '#94a3b8' : '#fff', fontSize: 16, fontWeight: 800, cursor: (loading || !email || !password) ? 'not-allowed' : 'pointer', boxShadow: (loading || !email || !password) ? 'none' : '0 8px 24px rgba(59,130,246,0.35)', transition: 'all 0.25s ease', marginTop: 8 }}
          >
            {loading ? 'Memproses...' : 'Masuk →'}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <Link href="/" style={{ color: '#64748b', fontSize: 14, fontWeight: 600, textDecoration: 'none' }}>
            ← Kembali ke Halaman Utama
          </Link>
        </div>

      </div>
    </div>
  )
}
