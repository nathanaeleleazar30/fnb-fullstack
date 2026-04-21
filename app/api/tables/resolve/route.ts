import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tables } from '@/lib/schema'
import { eq } from 'drizzle-orm'

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get('token')
    if (!token) {
      return NextResponse.json({ success: false, message: 'Token wajib diisi' }, { status: 422 })
    }

    const tableRows = await db.select().from(tables).where(eq(tables.qr_token, token)).limit(1)
    if (!tableRows.length) {
      return NextResponse.json({ success: false, message: 'Meja tidak ditemukan.' }, { status: 404 })
    }
    const table = tableRows[0]
    return NextResponse.json({ success: true, table_id: table.id, table_number: table.table_number })
  } catch (error) {
    console.error('[GET /api/tables/resolve]', error)
    return NextResponse.json({ success: false, message: 'Gagal resolve token' }, { status: 500 })
  }
}
