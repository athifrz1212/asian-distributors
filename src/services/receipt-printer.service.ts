import { db } from '@/lib/db';

export interface ReceiptSnapshot {
  receiptNumber: string;
  orderNumber: string;
  orderDate: string;
  customer: {
    shopName: string;
    ownerName: string;
    phone: string;
    address?: string | null;
    city?: string | null;
    route?: string | null;
  };
  deliveryMethod: 'WAREHOUSE_PICKUP' | 'BIKE_DELIVERY';
  riderName?: string | null;
  riderPhone?: string | null;
  items: {
    productName: string;
    variantName: string;
    sku: string;
    categoryType: 'MOBILE_PHONE' | 'ACCESSORY';
    quantity: number;
    unitPrice: number;
    discount: number;
    totalPrice: number;
    serials?: { imei1: string; imei2?: string | null }[];
  }[];
  subtotal: number;
  discount: number;
  tax: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: string;
  payments: {
    paymentNumber: string;
    date: string;
    totalAmount: number;
    splits: {
      method: string;
      amount: number;
      referenceNumber?: string | null;
      cheque?: {
        chequeNumber: string;
        bankName: string;
        dueDate: string;
      } | null;
    }[];
  }[];
  distributorInfo: {
    name: string;
    tagline: string;
    phone: string;
    email: string;
    address: string;
  };
}

export class ReceiptPrinterService {
  /**
   * Save or update a lossless snapshot of an order in the ReceiptArchive
   */
  static async archiveReceipt(salesOrderId: string): Promise<ReceiptSnapshot> {
    const order = await db.salesOrder.findUnique({
      where: { id: salesOrderId },
      include: {
        customer: true,
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: { category: true },
                },
              },
            },
            serials: {
              include: { serial: true },
            },
          },
        },
        payments: {
          include: {
            splits: {
              include: { cheque: true },
            },
          },
        },
      },
    });

    if (!order) throw new Error('Sales order not found for archiving');

    const receiptNumber = `RCT-${order.orderNumber.replace(/[^0-9]/g, '') || Date.now().toString().slice(-6)}`;

    const snapshot: ReceiptSnapshot = {
      receiptNumber,
      orderNumber: order.orderNumber,
      orderDate: order.orderDate.toISOString(),
      customer: {
        shopName: order.customer.shopName,
        ownerName: order.customer.ownerName,
        phone: order.customer.phone,
        address: order.customer.address,
        city: order.customer.city,
        route: order.customer.route,
      },
      deliveryMethod: order.deliveryMethod as 'WAREHOUSE_PICKUP' | 'BIKE_DELIVERY',
      riderName: order.riderName,
      riderPhone: order.riderPhone,
      items: order.items.map((item) => ({
        productName: item.variant.product.name,
        variantName: item.variant.variantName,
        sku: item.variant.sku,
        categoryType: item.variant.product.category.type as 'MOBILE_PHONE' | 'ACCESSORY',
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discount: item.discount,
        totalPrice: item.totalPrice,
        serials: item.serials.map((s) => ({
          imei1: s.serial.imei1,
          imei2: s.serial.imei2,
        })),
      })),
      subtotal: order.subtotal,
      discount: order.discount,
      tax: order.tax,
      totalAmount: order.totalAmount,
      paidAmount: order.paidAmount,
      balanceDue: order.balanceDue,
      paymentStatus: order.paymentStatus,
      payments: order.payments.map((p) => ({
        paymentNumber: p.paymentNumber,
        date: p.paymentDate.toISOString(),
        totalAmount: p.totalAmount,
        splits: p.splits.map((s) => ({
          method: s.method,
          amount: s.amount,
          referenceNumber: s.referenceNumber,
          cheque: s.cheque
            ? {
                chequeNumber: s.cheque.chequeNumber,
                bankName: s.cheque.bankName,
                dueDate: s.cheque.dueDate.toISOString(),
              }
            : null,
        })),
      })),
      distributorInfo: {
        name: 'Asian Distributors (Pvt) Ltd',
        tagline: 'Leading Mobile Phones & Accessories Distributor',
        phone: '+94 11 234 5678 / +94 77 123 4567',
        email: 'sales@asiandistributors.com',
        address: 'No. 120, Main Street, Colombo 11, Sri Lanka',
      },
    };

    await db.receiptArchive.upsert({
      where: { salesOrderId },
      update: {
        lastPrintedAt: new Date(),
        snapshotJson: JSON.stringify(snapshot),
      },
      create: {
        receiptNumber,
        salesOrderId,
        snapshotJson: JSON.stringify(snapshot),
      },
    });

    return snapshot;
  }

  /**
   * Get receipt snapshot by receipt number or order ID
   */
  static async getReceipt(receiptOrOrderId: string) {
    let archive = await db.receiptArchive.findFirst({
      where: {
        OR: [
          { id: receiptOrOrderId },
          { receiptNumber: receiptOrOrderId },
          { salesOrderId: receiptOrOrderId },
        ],
      },
      include: { salesOrder: true },
    });

    if (!archive) {
      const order = await db.salesOrder.findUnique({
        where: { id: receiptOrOrderId },
      });
      if (order) {
        await this.archiveReceipt(order.id);
        archive = await db.receiptArchive.findFirst({
          where: { salesOrderId: order.id },
          include: { salesOrder: true },
        });
      }
    }

    if (!archive) return null;

    // Increment print count
    await db.receiptArchive.update({
      where: { id: archive.id },
      data: {
        printCount: { increment: 1 },
        lastPrintedAt: new Date(),
      },
    });

    let snapshot: any = {};
    try {
      snapshot = JSON.parse(archive.snapshotJson);
    } catch {}

    if (!snapshot.distributorInfo) {
      snapshot.distributorInfo = {
        name: 'Asian Distributors (Pvt) Ltd',
        tagline: 'Leading Mobile Phones & Accessories Distributor',
        phone: '+94 11 234 5678 / +94 77 123 4567',
        email: 'sales@asiandistributors.com',
        address: 'No. 120, Main Street, Colombo 11, Sri Lanka',
      };
    }
    if (!snapshot.payments) snapshot.payments = [];
    if (!snapshot.items) snapshot.items = [];

    return {
      archiveId: archive.id,
      receiptNumber: archive.receiptNumber,
      printCount: archive.printCount + 1,
      lastPrintedAt: archive.lastPrintedAt,
      snapshot: snapshot as ReceiptSnapshot,
    };
  }

  /**
   * List all archived receipts for quick reprinting
   */
  static async listArchivedReceipts(search?: string) {
    const receipts = await db.receiptArchive.findMany({
      include: {
        salesOrder: {
          include: { customer: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return receipts.map((r) => {
      let parsed: ReceiptSnapshot | null = null;
      try {
        parsed = JSON.parse(r.snapshotJson);
      } catch {}

      return {
        id: r.id,
        receiptNumber: r.receiptNumber,
        orderNumber: r.salesOrder.orderNumber,
        customerShop: r.salesOrder.customer.shopName,
        customerOwner: r.salesOrder.customer.ownerName,
        totalAmount: r.salesOrder.totalAmount,
        paidAmount: r.salesOrder.paidAmount,
        balanceDue: r.salesOrder.balanceDue,
        deliveryMethod: r.salesOrder.deliveryMethod,
        printCount: r.printCount,
        lastPrintedAt: r.lastPrintedAt,
        createdAt: r.createdAt,
      };
    });
  }
}
