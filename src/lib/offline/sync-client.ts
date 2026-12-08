import { offlineDb, type OfflineOrder, type OfflinePayment } from './dexie';

export class SyncClient {
  private static isSyncing = false;

  public static async getPendingCounts(): Promise<{ orders: number; payments: number }> {
    if (typeof window === 'undefined') return { orders: 0, payments: 0 };
    const pendingOrders = await offlineDb.offlineOrders
      .where('syncStatus')
      .equals('PENDING')
      .count();
    const pendingPayments = await offlineDb.offlinePayments
      .where('syncStatus')
      .equals('PENDING')
      .count();
    return { orders: pendingOrders, payments: pendingPayments };
  }

  public static async cacheServerData(): Promise<void> {
    if (typeof window === 'undefined' || !navigator.onLine) return;

    try {
      // 1. Fetch products & stock
      const prodRes = await fetch('/api/inventory?format=cached');
      if (prodRes.ok) {
        const products = await prodRes.json();
        await offlineDb.cachedProducts.clear();
        await offlineDb.cachedProducts.bulkPut(products);
      }

      // 2. Fetch customers
      const custRes = await fetch('/api/customers?format=cached');
      if (custRes.ok) {
        const customers = await custRes.json();
        await offlineDb.cachedCustomers.clear();
        await offlineDb.cachedCustomers.bulkPut(customers);
      }
    } catch (err) {
      console.warn('Failed to refresh offline cache:', err);
    }
  }

  public static async syncPendingData(): Promise<{ syncedOrders: number; syncedPayments: number }> {
    if (typeof window === 'undefined' || !navigator.onLine || this.isSyncing) {
      return { syncedOrders: 0, syncedPayments: 0 };
    }

    this.isSyncing = true;
    let syncedOrders = 0;
    let syncedPayments = 0;

    try {
      // 1. Sync pending orders
      const pendingOrders = await offlineDb.offlineOrders
        .where('syncStatus')
        .equals('PENDING')
        .toArray();

      for (const order of pendingOrders) {
        try {
          const res = await fetch('/api/sales', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order),
          });

          if (res.ok) {
            await offlineDb.offlineOrders.update(order.id!, {
              syncStatus: 'SYNCED',
            });
            syncedOrders++;
          } else {
            const errData = await res.json().catch(() => ({}));
            await offlineDb.offlineOrders.update(order.id!, {
              syncStatus: 'FAILED',
              errorMessage: errData.error || 'Server rejected order',
            });
          }
        } catch (e: any) {
          console.error('Order sync error:', e);
        }
      }

      // 2. Sync pending payments
      const pendingPayments = await offlineDb.offlinePayments
        .where('syncStatus')
        .equals('PENDING')
        .toArray();

      for (const pay of pendingPayments) {
        try {
          const res = await fetch('/api/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pay),
          });

          if (res.ok) {
            await offlineDb.offlinePayments.update(pay.id!, {
              syncStatus: 'SYNCED',
            });
            syncedPayments++;
          }
        } catch (e: any) {
          console.error('Payment sync error:', e);
        }
      }

      // Refresh catalog after sync
      await this.cacheServerData();
    } finally {
      this.isSyncing = false;
    }

    return { syncedOrders, syncedPayments };
  }
}
