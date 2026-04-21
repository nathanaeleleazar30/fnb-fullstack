import { NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'
import { db } from '@/lib/db'
import { categories, menus } from '@/lib/schema'
import { eq } from 'drizzle-orm'

// GET /api/menus - Ambil semua menu dikelompokkan per kategori
export async function GET() {
  try {
    const allCategories = await db.query.categories.findMany({
      with: {
        menus: {
          where: eq(menus.is_available, true),
          orderBy: (m, { asc }) => [asc(m.name)],
        },
      },
      orderBy: (c, { asc }) => [asc(c.name)],
    })

    return NextResponse.json({
      success: true,
      message: 'Daftar Menu Berhasil Diambil',
      data: allCategories,
    })
  } catch (error) {
    console.error('[GET /api/menus]', error)
    return NextResponse.json({ success: false, message: 'Gagal mengambil menu' }, { status: 500 })
  }
}
