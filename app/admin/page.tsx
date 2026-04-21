'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Category {
  id: number
  name: string
  menus: Menu[]
}

interface Menu {
  id: number
  category_id: number
  name: string
  description?: string
  price: number
  image_url?: string
  is_available: boolean
  category_name?: string
}

interface FormState {
  category_id: string
  name: string
  description: string
  price: string
  is_available: boolean
  image: File | null
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  border: '2px solid #e2e8f0',
  borderRadius: 11,
  padding: '10px 13px',
  fontSize: 14,
  fontFamily: "var(--font-outfit, system-ui, sans-serif)",
  color: '#0f172a',
  background: '#f8fafc',
  transition: 'all 0.2s ease',
  outline: 'none',
  boxSizing: 'border-box',
}

export default function AdminPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [menus,      setMenus]      = useState<Menu[]>([])
  const [loading,    setLoading]    = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [editTarget, setEditTarget] = useState<Menu | null>(null)
  const [preview,    setPreview]    = useState<string | null>(null)
  const [toast,      setToast]      = useState<{ msg: string; type: string } | null>(null)
  const [isAddingCategory, setIsAddingCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [addingCatLoading, setAddingCatLoading] = useState(false)
  const [form, setForm] = useState<FormState>({ category_id: '', name: '', description: '', price: '', is_available: true, image: null })

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async () => {
    try {
      const res = await fetch('/api/admin/menus')
      const data = await res.json()
      if (data.success) {
        setCategories(data.data)
        setMenus(data.data.flatMap((c: Category) => c.menus.map((m: Menu) => ({ ...m, category_name: c.name }))))
      }
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const showToast = (msg: string, type = 'success') => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const resetForm = () => {
    setForm({ category_id: '', name: '', description: '', price: '', is_available: true, image: null })
    setPreview(null)
    setEditTarget(null)
    setIsAddingCategory(false)
    setNewCategoryName('')
  }

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return
    setAddingCatLoading(true)
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCategoryName.trim() })
      })
      const data = await res.json()
      if (data.success) {
        showToast('Kategori berhasil ditambahkan!', 'success')
        await fetchAll()
        setForm(p => ({ ...p, category_id: String(data.data.id) }))
        setIsAddingCategory(false)
        setNewCategoryName('')
      } else {
        showToast(data.message || 'Gagal tambah kategori', 'error')
      }
    } catch (err) {
      showToast('Terjadi kesalahan', 'error')
    } finally {
      setAddingCatLoading(false)
    }
  }

  const handleEdit = (menu: Menu) => {
    setEditTarget(menu)
    setForm({ category_id: String(menu.category_id), name: menu.name, description: menu.description ?? '', price: String(menu.price), is_available: menu.is_available, image: null })
    setPreview(menu.image_url || null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setForm(prev => ({ ...prev, image: file }))
    setPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async () => {
    if (!form.category_id || !form.name || !form.price) {
      alert('Kategori, nama, dan harga wajib diisi.')
      return
    }
    setSubmitting(true)

    const body = new FormData()
    body.append('category_id',  form.category_id)
    body.append('name',         form.name)
    body.append('description',  form.description)
    body.append('price',        form.price)
    body.append('is_available', form.is_available ? '1' : '0')
    if (form.image) body.append('image', form.image)

    try {
      const url = editTarget ? `/api/admin/menus/${editTarget.id}` : '/api/admin/menus'
      const res  = await fetch(url, { method: 'POST', body })
      const data = await res.json()
      if (data.success) {
        await fetchAll()
        resetForm()
        showToast(editTarget ? 'Menu berhasil diperbarui!' : 'Menu berhasil ditambahkan!', 'success')
      } else {
        showToast('Gagal: ' + (data.message ?? 'Terjadi kesalahan'), 'error')
      }
    } catch (err) {
      console.error(err)
      showToast('Terjadi kesalahan jaringan.', 'error')
    } finally { setSubmitting(false) }
  }

  const handleDelete = async (menu: Menu) => {
    if (!confirm(`Hapus menu "${menu.name}"?`)) return
    try {
      const res  = await fetch(`/api/admin/menus/${menu.id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) { await fetchAll(); showToast('Menu dihapus.', 'error') }
    } catch (err) { console.error(err) }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', border: '4px solid #fed7aa', borderTopColor: '#f97316', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ fontWeight: 600, color: '#64748b' }}>Memuat data menu...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', fontFamily: "var(--font-outfit, system-ui, sans-serif)" }}>
      {/* Toast */}
      {toast && (
        <div style={{ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', zIndex: 100, background: toast.type === 'success' ? '#10b981' : '#ef4444', color: '#fff', borderRadius: 99, padding: '12px 24px', fontWeight: 700, fontSize: 14, boxShadow: '0 8px 24px rgba(15,23,42,0.2)', whiteSpace: 'nowrap', animation: 'fadeUp 0.35s ease both' }}>
          {toast.type === 'success' ? '✅' : '❌'} {toast.msg}
        </div>
      )}

      <header style={{ position: 'sticky', top: 0, zIndex: 40, background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid #f1f5f9', boxShadow: '0 1px 24px rgba(15,23,42,0.07)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: 'linear-gradient(135deg, #f97316, #ea580c)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, boxShadow: '0 6px 16px rgba(249,115,22,0.3)' }}>🍴</div>
            <div>
              <h1 style={{ fontWeight: 800, fontSize: 20, color: '#0f172a', margin: 0 }}>Admin Menu</h1>
              <p style={{ fontSize: 12, color: '#64748b', margin: 0 }}>{menus.length} menu terdaftar</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Link href="/cashier" style={{ padding: '9px 16px', borderRadius: 11, background: '#f1f5f9', color: '#374151', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>🧾 Kasir</Link>
            <Link href="/qr"      style={{ padding: '9px 16px', borderRadius: 11, background: '#f1f5f9', color: '#374151', fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>📱 QR Code</Link>
            <button onClick={async () => { await fetch('/api/auth/logout', { method: 'POST' }); window.location.href = '/login'; }} style={{ padding: '9px 16px', borderRadius: 11, background: '#fef2f2', color: '#ef4444', border: 'none', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>🚪 Keluar</button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 24, alignItems: 'start' }}>

          {/* ── FORM ── */}
          <div style={{ position: 'sticky', top: 88 }}>
            <div style={{ background: '#fff', borderRadius: 24, padding: 24, boxShadow: '0 4px 24px rgba(15,23,42,0.07)', border: '1px solid #f1f5f9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: editTarget ? 'linear-gradient(135deg,#3b82f6,#2563eb)' : 'linear-gradient(135deg,#10b981,#059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>{editTarget ? '✏️' : '➕'}</div>
                <h2 style={{ fontWeight: 800, fontSize: 16, color: '#0f172a', margin: 0 }}>{editTarget ? `Edit: ${editTarget.name}` : 'Tambah Menu Baru'}</h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Image picker */}
                <div onClick={() => document.getElementById('img-input')?.click()}
                  style={{ height: 160, borderRadius: 16, border: '2px dashed #e2e8f0', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', overflow: 'hidden', transition: 'border-color 0.2s ease' }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = '#f97316')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = '#e2e8f0')}>
                  {preview
                    ? <img src={preview} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ textAlign: 'center' }}>
                        <p style={{ fontSize: 32, margin: '0 0 6px' }}>📷</p>
                        <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Klik untuk upload gambar</p>
                      </div>}
                </div>
                <input id="img-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageChange} />

                {/* Category */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <label style={{ fontSize: 13, fontWeight: 700, color: '#374151' }}>Kategori</label>
                    <button onClick={() => setIsAddingCategory(!isAddingCategory)} type="button" style={{ fontSize: 12, color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>
                      {isAddingCategory ? 'Batal' : '+ Kategori Baru'}
                    </button>
                  </div>
                  
                  {isAddingCategory ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input type="text" autoFocus value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()} placeholder="Nama Kategori Baru..." style={inputStyle} />
                      <button type="button" onClick={handleAddCategory} disabled={addingCatLoading || !newCategoryName.trim()} style={{ background: addingCatLoading || !newCategoryName.trim() ? '#e2e8f0' : '#f97316', color: addingCatLoading || !newCategoryName.trim() ? '#94a3b8' : '#fff', border: 'none', borderRadius: 11, padding: '0 16px', fontWeight: 700, cursor: addingCatLoading || !newCategoryName.trim() ? 'not-allowed' : 'pointer', transition: 'all 0.2s' }}>
                        Simpan
                      </button>
                    </div>
                  ) : (
                    <select value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))} style={inputStyle}>
                      <option value="">-- Pilih Kategori --</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  )}
                </div>

                {/* Name */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 6 }}>Nama Menu</label>
                  <input type="text" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Contoh: Nasi Goreng Spesial" style={inputStyle} />
                </div>

                {/* Description */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 6 }}>Deskripsi</label>
                  <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Deskripsi singkat menu..." rows={3} style={{ ...inputStyle, resize: 'vertical', minHeight: 80 }} />
                </div>

                {/* Price */}
                <div>
                  <label style={{ display: 'block', fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 6 }}>Harga (Rp)</label>
                  <input type="number" value={form.price} onChange={e => setForm(p => ({ ...p, price: e.target.value }))} placeholder="Contoh: 25000" min={0} style={inputStyle} />
                </div>

                {/* Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f8fafc', borderRadius: 12, padding: '12px 14px' }}>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14, color: '#374151', margin: 0 }}>Tersedia di menu</p>
                    <p style={{ fontSize: 12, color: '#94a3b8', margin: '2px 0 0' }}>{form.is_available ? 'Aktif & bisa dipesan' : 'Disembunyikan dari menu'}</p>
                  </div>
                  <button onClick={() => setForm(p => ({ ...p, is_available: !p.is_available }))}
                    style={{ width: 48, height: 26, borderRadius: 13, border: 'none', background: form.is_available ? '#f97316' : '#d1d5db', cursor: 'pointer', position: 'relative', transition: 'background 0.3s ease', flexShrink: 0 }}>
                    <span style={{ position: 'absolute', top: 2, left: form.is_available ? 24 : 2, width: 22, height: 22, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.2)', transition: 'left 0.25s ease' }} />
                  </button>
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', gap: 8 }}>
                  {editTarget && (
                    <button onClick={resetForm} style={{ flex: 1, padding: '13px', borderRadius: 12, border: '2px solid #e2e8f0', background: '#fff', color: '#64748b', fontWeight: 700, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.2s ease' }}>Batal</button>
                  )}
                  <button onClick={handleSubmit} disabled={submitting}
                    style={{ flex: 1, padding: '13px', borderRadius: 12, border: 'none', background: submitting ? '#e2e8f0' : 'linear-gradient(135deg,#f97316,#ea580c)', color: submitting ? '#94a3b8' : '#fff', fontWeight: 800, fontSize: 14, cursor: submitting ? 'not-allowed' : 'pointer', boxShadow: submitting ? 'none' : '0 4px 16px rgba(249,115,22,0.35)', transition: 'all 0.2s ease', fontFamily: 'inherit' }}>
                    {submitting ? 'Menyimpan...' : editTarget ? '💾 Simpan' : '➕ Tambah Menu'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── MENU LIST ── */}
          <div>
            <div style={{ background: '#fff', borderRadius: 24, boxShadow: '0 4px 24px rgba(15,23,42,0.07)', border: '1px solid #f1f5f9', overflow: 'hidden' }}>
              <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontWeight: 800, fontSize: 18, color: '#0f172a', margin: 0 }}>Daftar Menu</h2>
                <span style={{ background: '#fff7ed', color: '#f97316', borderRadius: 99, padding: '4px 14px', fontSize: 13, fontWeight: 800 }}>{menus.length} total</span>
              </div>

              {menus.length === 0 ? (
                <div style={{ padding: '60px 24px', textAlign: 'center' }}>
                  <p style={{ fontSize: 48, margin: '0 0 12px' }}>🍽️</p>
                  <p style={{ fontWeight: 700, color: '#94a3b8' }}>Belum ada menu. Tambahkan dulu!</p>
                </div>
              ) : (
                <div>
                  {menus.map((menu, idx) => (
                    <div key={menu.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 24px', borderBottom: idx < menus.length - 1 ? '1px solid #f8fafc' : 'none', transition: 'background 0.15s ease' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                      <div style={{ width: 64, height: 64, borderRadius: 14, overflow: 'hidden', flexShrink: 0, background: 'linear-gradient(135deg,#f8fafc,#f1f5f9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {menu.image_url
                          ? <img src={menu.image_url} alt={menu.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none' }} />
                          : <span style={{ fontSize: 24 }}>🍴</span>}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                          <p style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{menu.name}</p>
                          {!menu.is_available && <span style={{ background: '#fef2f2', color: '#ef4444', borderRadius: 99, padding: '2px 8px', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>Nonaktif</span>}
                        </div>
                        <p style={{ fontSize: 12, color: '#94a3b8', margin: '0 0 4px' }}>{menu.category_name}</p>
                        <p style={{ fontWeight: 800, color: '#f97316', fontSize: 14, margin: 0 }}>Rp {Number(menu.price).toLocaleString('id-ID')}</p>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                        <button onClick={() => handleEdit(menu)}
                          style={{ width: 38, height: 38, borderRadius: 10, background: '#eff6ff', color: '#2563eb', border: 'none', fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease' }}
                          onMouseEnter={e => { (e.currentTarget.style.background = '#2563eb'); (e.currentTarget.style.color = '#fff') }}
                          onMouseLeave={e => { (e.currentTarget.style.background = '#eff6ff'); (e.currentTarget.style.color = '#2563eb') }}
                          title="Edit menu">✏️</button>
                        <button onClick={() => handleDelete(menu)}
                          style={{ width: 38, height: 38, borderRadius: 10, background: '#fef2f2', color: '#ef4444', border: 'none', fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s ease' }}
                          onMouseEnter={e => { (e.currentTarget.style.background = '#ef4444'); (e.currentTarget.style.color = '#fff') }}
                          onMouseLeave={e => { (e.currentTarget.style.background = '#fef2f2'); (e.currentTarget.style.color = '#ef4444') }}
                          title="Hapus menu">🗑️</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
