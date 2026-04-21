import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders, orderItems, menus, tables } from '@/lib/schema'
import { eq } from 'drizzle-orm'

// POST /api/orders - Buat order baru
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { table_id, customer_name, items } = body

    if (!table_id || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ success: false, message: 'table_id dan items wajib diisi' }, { status: 422 })
    }

    // Cek table exists
    const tableRows = await db.select().from(tables).where(eq(tables.id, Number(table_id))).limit(1)
    if (!tableRows.length) {
      return NextResponse.json({ success: false, message: 'Meja tidak ditemukan' }, { status: 422 })
    }

    // Hitung total harga
    let totalPrice = 0
    const menuCache: Record<number, { id: number; price: number; name: string }> = {}

    for (const item of items) {
      const menuRows = await db.select().from(menus).where(eq(menus.id, Number(item.menu_id))).limit(1)
      if (!menuRows.length) {
        return NextResponse.json({ success: false, message: `Menu ID ${item.menu_id} tidak ditemukan` }, { status: 422 })
      }
      const menu = menuRows[0]
      menuCache[item.menu_id] = { id: menu.id, price: Number(menu.price), name: menu.name }
      totalPrice += Number(menu.price) * Number(item.quantity)
    }

    // Buat order
    const [orderResult] = await db.insert(orders).values({
      table_id:      Number(table_id),
      customer_name: customer_name || null,
      total_price:   String(totalPrice),
      status:        'pending',
      payment_status:'unpaid',
    }).returning({ id: orders.id })

    const orderId = orderResult.id

    // Buat order items
    for (const item of items) {
      await db.insert(orderItems).values({
        order_id:       orderId,
        menu_id:        Number(item.menu_id),
        quantity:       Number(item.quantity),
        price_at_order: String(menuCache[item.menu_id].price),
      })
    }

    return NextResponse.json({ success: true, message: 'Pesanan berhasil masuk!', order_id: orderId }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/orders]', error)
    return NextResponse.json({ success: false, message: 'Gagal membuat pesanan' }, { status: 500 })
  }
}
