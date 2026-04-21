import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { orders } from '@/lib/schema'
import { eq } from 'drizzle-orm'
import { coreApi } from '@/lib/midtrans'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const statusResponse = await coreApi.transaction.notification(body)

    const { transaction_status, fraud_status, order_id: midtransOrderId } = statusResponse

    const orderRows = await db.select().from(orders).where(eq(orders.midtrans_order_id, midtransOrderId)).limit(1)
    if (!orderRows.length) {
      return NextResponse.json({ success: false, message: 'Order tidak ditemukan' }, { status: 404 })
    }
    const order = orderRows[0]

    let updateData: { payment_status?: string; status?: string } = {}
    if (transaction_status === 'capture' && fraud_status === 'accept') {
      updateData = { payment_status: 'paid', status: 'cooking' }
    } else if (transaction_status === 'settlement') {
      updateData = { payment_status: 'paid', status: 'cooking' }
    } else if (['cancel', 'deny', 'expire'].includes(transaction_status)) {
      updateData = { payment_status: 'unpaid', status: 'pending' }
    } else if (transaction_status === 'pending') {
      updateData = { payment_status: 'unpaid' }
    }

    if (Object.keys(updateData).length > 0) {
      await db.update(orders).set(updateData).where(eq(orders.id, order.id))
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[POST /api/payment/notification]', error)
    return NextResponse.json({ success: false, message: String(error) }, { status: 500 })
  }
}
