import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tables } from '@/lib/schema'
import { asc } from 'drizzle-orm'

export async function GET() {
  try {
    const allTables = await db.select().from(tables).orderBy(asc(tables.table_number))
    return NextResponse.json({ success: true, data: allTables })
  } catch (error) {
    console.error('[GET /api/tables]', error)
    return NextResponse.json({ success: false, message: 'Gagal mengambil data meja' }, { status: 500 })
  }
}
