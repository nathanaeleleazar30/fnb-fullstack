import { NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'
import { db } from '@/lib/db'
import { orders } from '@/lib/schema'
import { eq } from 'drizzle-orm'

export async function GET() {
  try {
    const historyOrders = await db.query.orders.findMany({
      where: eq(orders.status, 'completed'),
      with: {
        order_items: { with: { menu: true } },
        table: true,
      },
      orderBy: (o, { desc }) => [desc(o.updated_at)],
      limit: 50,
    })

    return NextResponse.json({ success: true, data: historyOrders })
  } catch (error) {
    console.error('[GET /api/cashier/orders/history]', error)
    return NextResponse.json({ success: false, message: 'Gagal mengambil riwayat' }, { status: 500 })
  }
}
