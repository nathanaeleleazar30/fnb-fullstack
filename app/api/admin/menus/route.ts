import { NextRequest, NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'
import { db } from '@/lib/db'
import { categories, menus } from '@/lib/schema'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import { put } from '@vercel/blob'

export async function GET() {
  try {
    const allCategories = await db.query.categories.findMany({
      with: { menus: true },
      orderBy: (c, { asc }) => [asc(c.name)],
    })
    return NextResponse.json({ success: true, data: allCategories })
  } catch (error) {
    console.error('[GET /api/admin/menus]', error)
    return NextResponse.json({ success: false, message: 'Gagal mengambil menu' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const category_id  = Number(formData.get('category_id'))
    const name         = formData.get('name') as string
    const description  = formData.get('description') as string | null
    const price        = Number(formData.get('price'))
    const is_available = formData.get('is_available') === '1'
    const imageFile    = formData.get('image') as File | null

    if (!category_id || !name || !price) {
      return NextResponse.json({ success: false, message: 'Kategori, nama, dan harga wajib diisi' }, { status: 422 })
    }

    let image_url: string | null = null
    if (imageFile && imageFile.size > 0) {
      const ext = imageFile.name.split('.').pop()
      const filename = `menu_${Date.now()}.${ext}`

      if (process.env.BLOB_READ_WRITE_TOKEN) {
        // Gunakan Vercel Blob jika sudah disetting
        const blob = await put(`menus/${filename}`, imageFile, { access: 'public' })
        image_url = blob.url
      } else {
        // Fallback ke penyimpanan lokal (Hanya jalan di localhost)
        if (process.env.VERCEL) {
          return NextResponse.json({ success: false, message: 'Upload lokal tidak didukung di Vercel. Harap hubungkan Vercel Blob Storage di dashboard Vercel Anda.' }, { status: 400 })
        }
        const bytes  = await imageFile.arrayBuffer()
        const buffer = Buffer.from(bytes)
        const uploadDir = path.join(process.cwd(), 'public', 'storage', 'menus')
        await mkdir(uploadDir, { recursive: true })
        await writeFile(path.join(uploadDir, filename), buffer)
        image_url = `/storage/menus/${filename}`
      }
    }

    const [result] = await db.insert(menus).values({ category_id, name, description: description || null, price, image_url, is_available }).returning({ id: menus.id })
    const newMenu = await db.query.menus.findFirst({ where: (m, { eq }) => eq(m.id, result.id) })

    return NextResponse.json({ success: true, message: 'Menu berhasil ditambahkan.', data: newMenu }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/menus]', error)
    return NextResponse.json({ success: false, message: 'Gagal menambah menu' }, { status: 500 })
  }
}
