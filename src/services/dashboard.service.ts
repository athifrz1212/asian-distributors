import { db } from '@/lib/db';
import { SerialStatus, CategoryType, ChequeStatus } from '@/types';

export class DashboardService {
  static async getMetrics() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // 1. Sales Metrics
    const todayOrders = await db.salesOrder.findMany({
      where: { orderDate: { gte: today } },
      select: { totalAmount: true, paidAmount: true },
    });
    const todaySales = todayOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const todayCollected = todayOrders.reduce((sum, o) => sum + o.paidAmount, 0);

    const monthOrders = await db.salesOrder.findMany({
      where: { orderDate: { gte: firstOfMonth } },
      select: { totalAmount: true },
    });
    const monthSales = monthOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    // 2. Receivables
    const customers = await db.customer.findMany({
      select: { currentBalance: true },
    });
    const totalReceivables = customers.reduce((sum, c) => sum + Math.max(0, c.currentBalance), 0);

    // 3. In-Stock Phones (IMEIs)
    const inStockPhonesCount = await db.inventorySerial.count({
      where: { status: SerialStatus.IN_STOCK },
    });

    // 4. Pending Cheques
    const pendingCheques = await db.cheque.findMany({
      where: { status: ChequeStatus.PENDING },
      select: { amount: true },
    });
    const pendingChequesTotal = pendingCheques.reduce((sum, c) => sum + c.amount, 0);

    // 5. Low Stock Accessories
    const accessories = await db.productVariant.findMany({
      where: { product: { category: { type: CategoryType.ACCESSORY } } },
      include: { stockBalance: true, product: true },
    });
    const lowStockAccessories = accessories.filter(
      (a) => (a.stockBalance?.quantity || 0) <= a.lowStockAlert
    );

    // 6. Recent Sales Orders
    const recentOrders = await db.salesOrder.findMany({
      include: { customer: true },
      orderBy: { orderDate: 'desc' },
      take: 6,
    });

    return {
      todaySales,
      todayCollected,
      monthSales,
      totalReceivables,
      inStockPhonesCount,
      pendingChequesCount: pendingCheques.length,
      pendingChequesTotal,
      lowStockCount: lowStockAccessories.length,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerShop: o.customer.shopName,
        totalAmount: o.totalAmount,
        paidAmount: o.paidAmount,
        paymentStatus: o.paymentStatus,
        deliveryMethod: o.deliveryMethod,
        orderDate: o.orderDate,
      })),
      lowStockList: lowStockAccessories.slice(0, 5).map((a) => ({
        name: `${a.product.name} - ${a.variantName}`,
        quantity: a.stockBalance?.quantity || 0,
        lowStockAlert: a.lowStockAlert,
      })),
    };
  }
}
