import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { menus } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { writeFile, mkdir, unlink } from 'fs/promises'
import path from 'path'
import { existsSync } from 'fs'
import { put, del } from '@vercel/blob'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const menuRows = await db.select().from(menus).where(eq(menus.id, Number(id))).limit(1)
    if (!menuRows.length) {
      return NextResponse.json({ success: false, message: 'Menu tidak ditemukan' }, { status: 404 })
    }
    const menu = menuRows[0]
    const formData = await request.formData()

    const category_id  = formData.has('category_id')  ? Number(formData.get('category_id'))               : menu.category_id
    const name         = formData.has('name')          ? (formData.get('name') as string)                  : menu.name
    const description  = formData.has('description')   ? (formData.get('description') as string)           : menu.description
    const price        = formData.has('price')          ? Number(formData.get('price'))                     : menu.price
    const is_available = formData.has('is_available')   ? formData.get('is_available') === '1'              : menu.is_available
    const imageFile    = formData.get('image') as File | null

    let image_url = menu.image_url
    if (imageFile && imageFile.size > 0) {
      const ext = imageFile.name.split('.').pop()
      const filename = `menu_${Date.now()}.${ext}`

      if (process.env.BLOB_READ_WRITE_TOKEN) {
        if (menu.image_url && menu.image_url.includes('public.blob.vercel-storage.com')) {
          await del(menu.image_url).catch(() => {})
        }
        const blob = await put(`menus/${filename}`, imageFile, { access: 'public' })
        image_url = blob.url
      } else {
        if (process.env.VERCEL) {
          return NextResponse.json({ success: false, message: 'Upload lokal tidak didukung di Vercel. Harap hubungkan Vercel Blob Storage di dashboard Vercel Anda.' }, { status: 400 })
        }
        if (menu.image_url && !menu.image_url.startsWith('http')) {
          const oldPath = path.join(process.cwd(), 'public', menu.image_url)
          if (existsSync(oldPath)) await unlink(oldPath).catch(() => {})
        }
        const bytes = await imageFile.arrayBuffer()
        const buffer = Buffer.from(bytes)
        const uploadDir = path.join(process.cwd(), 'public', 'storage', 'menus')
        await mkdir(uploadDir, { recursive: true })
        await writeFile(path.join(uploadDir, filename), buffer)
        image_url = `/storage/menus/${filename}`
      }
    }

    await db.update(menus).set({ category_id, name, description, price, image_url, is_available }).where(eq(menus.id, Number(id)))
    const updated = await db.query.menus.findFirst({ where: (m, { eq: eqFn }) => eqFn(m.id, Number(id)) })

    return NextResponse.json({ success: true, message: 'Menu berhasil diperbarui.', data: updated })
  } catch (error) {
    console.error('[POST /api/admin/menus/[id]]', error)
    return NextResponse.json({ success: false, message: 'Gagal memperbarui menu' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const menuRows = await db.select().from(menus).where(eq(menus.id, Number(id))).limit(1)
    if (!menuRows.length) {
      return NextResponse.json({ success: false, message: 'Menu tidak ditemukan' }, { status: 404 })
    }
    const menu = menuRows[0]

    if (menu.image_url) {
      if (menu.image_url.includes('public.blob.vercel-storage.com') && process.env.BLOB_READ_WRITE_TOKEN) {
         await del(menu.image_url).catch(() => {})
      } else if (!menu.image_url.startsWith('http')) {
        const oldPath = path.join(process.cwd(), 'public', menu.image_url)
        if (existsSync(oldPath)) await unlink(oldPath).catch(() => {})
      }
    }

    await db.delete(menus).where(eq(menus.id, Number(id)))
    return NextResponse.json({ success: true, message: 'Menu berhasil dihapus.' })
  } catch (error) {
    console.error('[DELETE /api/admin/menus/[id]]', error)
    return NextResponse.json({ success: false, message: 'Gagal menghapus menu' }, { status: 500 })
  }
}
