import { db } from '@/lib/db';
import {
  DeliveryMethod,
  OrderStatus,
  PaymentStatus,
  SerialStatus,
  CategoryType,
  LedgerEntryType,
} from '@/types';
import { BillingService, type PaymentSplitInputDTO } from './billing.service';
import { ReceiptPrinterService } from './receipt-printer.service';

export interface CreateSalesOrderItemDTO {
  variantId: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  selectedImeis?: string[]; // required for mobile phones
}

export interface CreateSalesOrderDTO {
  customerId: string;
  orderDate?: Date | string;
  deliveryMethod: DeliveryMethod;
  riderName?: string;
  riderPhone?: string;
  notes?: string;
  discount?: number;
  tax?: number;
  items: CreateSalesOrderItemDTO[];
  paymentSplits?: PaymentSplitInputDTO[]; // Optional initial split payment
}

export class SalesService {
  /**
   * Create wholesale sales order with strict IMEI allocation, stock deduction, and split payment
   */
  static async createOrder(data: CreateSalesOrderDTO) {
    return db.$transaction(async (tx) => {
      // 1. Fetch customer
      const customer = await tx.customer.findUnique({
        where: { id: data.customerId },
      });
      if (!customer) throw new Error('Customer retailer not found');

      // 2. Validate items & calculate totals
      let subtotal = 0;
      for (const item of data.items) {
        const lineTotal = item.unitPrice * item.quantity - (item.discount || 0);
        subtotal += lineTotal;
      }

      const totalDiscount = data.discount || 0;
      const totalTax = data.tax || 0;
      const totalAmount = subtotal - totalDiscount + totalTax;

      // Check customer credit limit
      const pendingPaymentTotal = (data.paymentSplits || []).reduce(
        (sum, s) => sum + s.amount,
        0
      );
      const resultingNewDebt = totalAmount - pendingPaymentTotal;

      if (
        customer.creditLimit > 0 &&
        customer.currentBalance + resultingNewDebt > customer.creditLimit
      ) {
        // Warning or error if credit limit exceeded
        console.warn(
          `Customer ${customer.shopName} credit limit of ${customer.creditLimit} will be exceeded. Current debt: ${customer.currentBalance}, Added debt: ${resultingNewDebt}`
        );
      }

      // 3. Generate Order Number: INV-YYYYMM-XXXX
      const datePrefix = new Date().toISOString().slice(2, 7).replace('-', '');
      const orderCount = await tx.salesOrder.count();
      const orderNumber = `INV-${datePrefix}-${(orderCount + 1).toString().padStart(4, '0')}`;

      // 4. Create Sales Order
      const salesOrder = await tx.salesOrder.create({
        data: {
          orderNumber,
          customerId: data.customerId,
          orderDate: data.orderDate ? new Date(data.orderDate) : new Date(),
          status: OrderStatus.COMPLETED,
          deliveryMethod: data.deliveryMethod,
          riderName: data.deliveryMethod === DeliveryMethod.BIKE_DELIVERY ? data.riderName : null,
          riderPhone: data.deliveryMethod === DeliveryMethod.BIKE_DELIVERY ? data.riderPhone : null,
          notes: data.notes,
          subtotal,
          discount: totalDiscount,
          tax: totalTax,
          totalAmount,
          paidAmount: 0,
          balanceDue: totalAmount,
          paymentStatus: PaymentStatus.UNPAID,
        },
      });

      // 5. Process Items
      for (const item of data.items) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          include: {
            product: { include: { category: true } },
            stockBalance: true,
          },
        });

        if (!variant) throw new Error(`Product variant ${item.variantId} not found`);

        const isMobilePhone = variant.product.category.type === CategoryType.MOBILE_PHONE;

        const lineTotal = item.unitPrice * item.quantity - (item.discount || 0);

        const salesOrderItem = await tx.salesOrderItem.create({
          data: {
            salesOrderId: salesOrder.id,
            variantId: item.variantId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount || 0,
            totalPrice: lineTotal,
          },
        });

        if (isMobilePhone) {
          // Strict IMEI validation
          const imeis = item.selectedImeis || [];
          if (imeis.length !== item.quantity) {
            throw new Error(
              `Product ${variant.product.name} requires exactly ${item.quantity} scanned IMEIs (provided: ${imeis.length})`
            );
          }

          for (const imei of imeis) {
            const serial = await tx.inventorySerial.findUnique({
              where: { imei1: imei },
            });

            if (!serial) {
              throw new Error(`IMEI ${imei} does not exist in inventory`);
            }
            if (serial.status !== SerialStatus.IN_STOCK) {
              throw new Error(`IMEI ${imei} is not IN_STOCK (Current status: ${serial.status})`);
            }
            if (serial.variantId !== variant.id) {
              throw new Error(`IMEI ${imei} belongs to a different model`);
            }

            // Link to sales order item and mark SOLD
            await tx.salesOrderItemSerial.create({
              data: {
                salesOrderItemId: salesOrderItem.id,
                serialId: serial.id,
              },
            });

            await tx.inventorySerial.update({
              where: { id: serial.id },
              data: { status: SerialStatus.SOLD },
            });
          }
        } else {
          // Accessory quantity deduction
          const currentQty = variant.stockBalance?.quantity || 0;
          if (currentQty < item.quantity) {
            throw new Error(
              `Insufficient stock for accessory "${variant.product.name} - ${variant.variantName}". Available: ${currentQty}, Requested: ${item.quantity}`
            );
          }

          await tx.stockBalance.update({
            where: { variantId: item.variantId },
            data: { quantity: { decrement: item.quantity } },
          });
        }
      }

      // 6. Update Customer Ledger (Debit for Invoice)
      const balanceAfterInvoice = customer.currentBalance + totalAmount;
      await tx.customer.update({
        where: { id: customer.id },
        data: { currentBalance: balanceAfterInvoice },
      });

      await tx.customerLedgerEntry.create({
        data: {
          customerId: customer.id,
          type: LedgerEntryType.INVOICE,
          referenceId: orderNumber,
          description: `Sales Invoice ${orderNumber} (${data.deliveryMethod === DeliveryMethod.BIKE_DELIVERY ? 'Bike Delivery' : 'Warehouse Pickup'})`,
          debit: totalAmount,
          runningBalance: balanceAfterInvoice,
        },
      });

      // 7. Process Initial Payment (if provided)
      if (data.paymentSplits && data.paymentSplits.length > 0) {
        await BillingService.processPayment(
          {
            customerId: customer.id,
            salesOrderId: salesOrder.id,
            paymentDate: data.orderDate,
            splits: data.paymentSplits,
            notes: `Initial settlement for ${orderNumber}`,
          },
          tx
        );
      }

      return salesOrder;
    }).then(async (order) => {
      // 8. Generate and archive receipt snapshot asynchronously/losslessly
      await ReceiptPrinterService.archiveReceipt(order.id);
      return order;
    });
  }

  /**
   * Get list of sales orders with customer and items summary
   */
  static async getOrders(limit = 50) {
    return db.salesOrder.findMany({
      include: {
        customer: true,
        items: {
          include: {
            variant: {
              include: { product: true },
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
      orderBy: { orderDate: 'desc' },
      take: limit,
    });
  }

  /**
   * Get single order details
   */
  static async getOrderById(id: string) {
    return db.salesOrder.findUnique({
      where: { id },
      include: {
        customer: true,
        items: {
          include: {
            variant: {
              include: {
                product: { include: { brand: true, category: true } },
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
        receiptArchive: true,
      },
    });
  }
}
