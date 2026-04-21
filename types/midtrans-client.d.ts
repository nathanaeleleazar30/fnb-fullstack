// Augment the incomplete @types/midtrans-client declarations to include
// methods and properties that exist in the actual library but are missing from the types.

import 'midtrans-client'

declare module 'midtrans-client' {
  // CoreApi: add the transaction sub-object used for webhook notification handling
  interface TransactionApi {
    notification(body: Record<string, unknown>): Promise<Record<string, string>>
  }

  interface CoreApi {
    transaction: TransactionApi
  }

  // Snap: add missing helper methods that wrap createTransaction
  interface Snap {
    createTransactionToken(parameter: Record<string, unknown>): Promise<string>
    createTransactionRedirectUrl(parameter: Record<string, unknown>): Promise<string>
  }
}
