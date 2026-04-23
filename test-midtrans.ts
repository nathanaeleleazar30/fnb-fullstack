import 'dotenv/config'
import { snap } from './lib/midtrans'

async function testMidtrans() {
  try {
    const params = {
      transaction_details: {
        order_id: `test-${Date.now()}`,
        gross_amount: 10000
      }
    }
    const token = await snap.createTransactionToken(params)
    console.log("Token:", token)
  } catch (error) {
    console.error("Midtrans Error:", error)
  }
}

testMidtrans()
