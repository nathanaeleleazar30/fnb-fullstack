import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders } from '@/lib/schema'
import { eq } from 'drizzle-orm'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    const validStatuses = ['pending', 'cooking', 'served', 'completed']
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ success: false, message: 'Status tidak valid' }, { status: 422 })
    }

    await db.update(orders).set({ status }).where(eq(orders.id, Number(id)))

    const updated = await db.query.orders.findFirst({
      where: eq(orders.id, Number(id)),
      with: {
        order_items: { with: { menu: true } },
        table: true,
      },
    })

    return NextResponse.json({ success: true, message: 'Status pesanan diperbarui.', data: updated })
  } catch (error) {
    console.error('[PATCH /api/cashier/orders/status]', error)
    return NextResponse.json({ success: false, message: 'Gagal update status' }, { status: 500 })
  }
}
