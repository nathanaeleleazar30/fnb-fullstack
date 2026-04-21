import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders, orderItems, menus } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { snap } from '@/lib/midtrans'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { order_id } = body

    if (!order_id) {
      return NextResponse.json({ success: false, message: 'order_id wajib diisi' }, { status: 422 })
    }

    // Fetch order
    const orderRows = await db.select().from(orders).where(eq(orders.id, Number(order_id))).limit(1)
    if (!orderRows.length) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan' }, { status: 404 })
    }
    const order = orderRows[0]

    // Fetch order items with menu
    const items = await db
      .select({ item: orderItems, menu: menus })
      .from(orderItems)
      .leftJoin(menus, eq(orderItems.menu_id, menus.id))
      .where(eq(orderItems.order_id, order.id))

    const midtransOrderId = `FNB-${order.id}-${Date.now()}`

    const itemDetails = items.map(({ item, menu }) => ({
      id:       String(item.menu_id),
      price:    Number(item.price_at_order),
      quantity: item.quantity,
      name:     (menu?.name || 'Menu').substring(0, 50),
    }))

    const totalFromItems = itemDetails.reduce((sum, i) => sum + i.price * i.quantity, 0)

    const params = {
      transaction_details: { order_id: midtransOrderId, gross_amount: totalFromItems },
      item_details: itemDetails,
      customer_details: { first_name: order.customer_name || 'Pelanggan' },
    }

    const snapToken = await snap.createTransactionToken(params)

    await db.update(orders).set({
      midtrans_order_id: midtransOrderId,
      snap_token:        snapToken,
      total_price:       String(totalFromItems),
    }).where(eq(orders.id, order.id))

    return NextResponse.json({ success: true, snap_token: snapToken, order_id: order.id, midtrans_order_id: midtransOrderId })
  } catch (error) {
    console.error('[POST /api/payment/snap-token]', error)
    const errMsg = error instanceof Error ? error.message : 'Unknown error'
    return NextResponse.json({ success: false, message: `Gagal membuat token: ${errMsg}` }, { status: 500 })
  }
}
