import { NextResponse } from 'next/server'
export const dynamic = 'force-dynamic'
import { db } from '@/lib/db'
import { orders, orderItems, menus, tables } from '@/lib/schema'
import { ne, eq } from 'drizzle-orm'

export async function GET() {
  try {
    const activeOrders = await db.query.orders.findMany({
      where: ne(orders.status, 'completed'),
      with: {
        order_items: { with: { menu: true } },
        table: true,
      },
      orderBy: (o, { asc }) => [asc(o.created_at)],
    })
    console.log(activeOrders)

    return NextResponse.json({ success: true, data: activeOrders })
  } catch (error) {
    console.error('[GET /api/cashier/orders]', error)
    return NextResponse.json({ success: false, message: 'Gagal mengambil data pesanan' }, { status: 500 })
  }
}
