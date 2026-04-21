import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders } from '@/lib/schema'
import { eq } from 'drizzle-orm'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await params
    const orderRows = await db.select().from(orders).where(eq(orders.id, Number(orderId))).limit(1)
    if (!orderRows.length) {
      return NextResponse.json({ success: false, message: 'Order tidak ditemukan' }, { status: 404 })
    }
    const order = orderRows[0]
    return NextResponse.json({ success: true, order_id: order.id, payment_status: order.payment_status, status: order.status })
  } catch (error) {
    console.error('[GET /api/payment/status]', error)
    return NextResponse.json({ success: false, message: 'Gagal mengambil status' }, { status: 500 })
  }
}
