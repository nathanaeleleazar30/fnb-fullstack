import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { categories } from '@/lib/schema'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name } = body

    if (!name || name.trim() === '') {
      return NextResponse.json({ success: false, message: 'Nama kategori wajib diisi' }, { status: 422 })
    }

    const [result] = await db.insert(categories).values({ name: name.trim() }).returning({ id: categories.id })
    const newCategory = await db.query.categories.findFirst({ where: (c, { eq }) => eq(c.id, result.id) })

    return NextResponse.json({ success: true, message: 'Kategori berhasil ditambahkan', data: newCategory }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/admin/categories]', error)
    return NextResponse.json({ success: false, message: 'Gagal menambah kategori' }, { status: 500 })
  }
}
