import { db } from '@/lib/db';
import {
  PaymentMethod,
  ChequeStatus,
  LedgerEntryType,
  PaymentStatus,
} from '@/types';

export interface ChequeInputDTO {
  chequeNumber: string;
  bankName: string;
  branch?: string;
  chequeDate?: Date | string;
  dueDate: Date | string;
  amount: number;
}

export interface PaymentSplitInputDTO {
  method: PaymentMethod;
  amount: number;
  referenceNumber?: string;
  cheque?: ChequeInputDTO;
}

export interface RecordPaymentDTO {
  customerId: string;
  salesOrderId?: string;
  paymentDate?: Date | string;
  notes?: string;
  splits: PaymentSplitInputDTO[];
}

export class BillingService {
  /**
   * Process a split/mixed payment (cash, multiple cheques, bank transfer)
   */
  static async processPayment(data: RecordPaymentDTO, txClient?: any) {
    const runInTx = async (tx: any) => {
      const customer = await tx.customer.findUnique({
        where: { id: data.customerId },
      });
      if (!customer) {
        throw new Error('Customer not found');
      }

      const totalAmount = data.splits.reduce((sum, s) => sum + s.amount, 0);
      if (totalAmount <= 0) {
        throw new Error('Total payment amount must be greater than zero');
      }

      // Generate payment number: REC-TIMESTAMP
      const paymentNumber = `REC-${Date.now().toString().slice(-6)}`;

      // 1. Create Payment record
      const payment = await tx.payment.create({
        data: {
          paymentNumber,
          customerId: data.customerId,
          salesOrderId: data.salesOrderId || null,
          paymentDate: data.paymentDate ? new Date(data.paymentDate) : new Date(),
          totalAmount,
          notes: data.notes,
        },
      });

      // 2. Create PaymentSplits & Cheques
      for (const split of data.splits) {
        const createdSplit = await tx.paymentSplit.create({
          data: {
            paymentId: payment.id,
            method: split.method,
            amount: split.amount,
            referenceNumber: split.referenceNumber || null,
          },
        });

        if (split.method === PaymentMethod.CHEQUE && split.cheque) {
          await tx.cheque.create({
            data: {
              paymentSplitId: createdSplit.id,
              chequeNumber: split.cheque.chequeNumber,
              bankName: split.cheque.bankName,
              branch: split.cheque.branch || null,
              chequeDate: split.cheque.chequeDate ? new Date(split.cheque.chequeDate) : new Date(),
              dueDate: new Date(split.cheque.dueDate),
              amount: split.cheque.amount,
              status: ChequeStatus.PENDING,
            },
          });
        }
      }

      // 3. Update customer balance and create ledger entry
      const newBalance = customer.currentBalance - totalAmount;
      await tx.customer.update({
        where: { id: data.customerId },
        data: { currentBalance: newBalance },
      });

      await tx.customerLedgerEntry.create({
        data: {
          customerId: data.customerId,
          type: LedgerEntryType.PAYMENT,
          referenceId: paymentNumber,
          description: `Payment received (${data.splits.map((s) => s.method).join(', ')})`,
          credit: totalAmount,
          runningBalance: newBalance,
        },
      });

      // 4. Update linked sales order if applicable
      if (data.salesOrderId) {
        const order = await tx.salesOrder.findUnique({
          where: { id: data.salesOrderId },
        });

        if (order) {
          const newPaidAmount = order.paidAmount + totalAmount;
          const newBalanceDue = Math.max(0, order.totalAmount - newPaidAmount);
          const paymentStatus =
            newBalanceDue === 0
              ? PaymentStatus.PAID
              : newPaidAmount > 0
              ? PaymentStatus.PARTIAL
              : PaymentStatus.UNPAID;

          await tx.salesOrder.update({
            where: { id: data.salesOrderId },
            data: {
              paidAmount: newPaidAmount,
              balanceDue: newBalanceDue,
              paymentStatus,
            },
          });
        }
      }

      return payment;
    };

    if (txClient) {
      return runInTx(txClient);
    }
    return db.$transaction(runInTx);
  }

  /**
   * Update status of a cheque (CLEARED or BOUNCED)
   */
  static async updateChequeStatus(
    chequeId: string,
    status: ChequeStatus,
    bounceReason?: string
  ) {
    return db.$transaction(async (tx) => {
      const cheque = await tx.cheque.findUnique({
        where: { id: chequeId },
        include: {
          paymentSplit: {
            include: {
              payment: {
                include: { customer: true },
              },
            },
          },
        },
      });

      if (!cheque) throw new Error('Cheque not found');

      const customer = cheque.paymentSplit.payment.customer;

      if (status === ChequeStatus.BOUNCED) {
        // Reverse payment amount on customer debt
        const updatedBalance = customer.currentBalance + cheque.amount;

        await tx.customer.update({
          where: { id: customer.id },
          data: { currentBalance: updatedBalance },
        });

        await tx.customerLedgerEntry.create({
          data: {
            customerId: customer.id,
            type: LedgerEntryType.ADJUSTMENT,
            referenceId: cheque.chequeNumber,
            description: `Cheque Bounced (#${cheque.chequeNumber} - ${cheque.bankName}) ${bounceReason ? `Reason: ${bounceReason}` : ''}`,
            debit: cheque.amount,
            runningBalance: updatedBalance,
          },
        });
      }

      return tx.cheque.update({
        where: { id: chequeId },
        data: {
          status,
          clearanceDate: status === ChequeStatus.CLEARED ? new Date() : null,
          bounceReason: status === ChequeStatus.BOUNCED ? bounceReason : null,
        },
      });
    });
  }

  /**
   * Get all pending cheques
   */
  static async getPendingCheques() {
    return db.cheque.findMany({
      where: { status: ChequeStatus.PENDING },
      include: {
        paymentSplit: {
          include: {
            payment: {
              include: { customer: true },
            },
          },
        },
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  /**
   * Get aging report for all retailers
   */
  static async getCustomerAgingReport() {
    const customers = await db.customer.findMany({
      include: {
        orders: {
          where: { balanceDue: { gt: 0 } },
          orderBy: { orderDate: 'asc' },
        },
      },
    });

    const now = new Date().getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    return customers.map((c) => {
      let current = 0; // 0-15 days
      let days16to30 = 0;
      let days31to60 = 0;
      let over60 = 0;

      for (const order of c.orders) {
        const ageDays = Math.floor((now - new Date(order.orderDate).getTime()) / dayMs);
        if (ageDays <= 15) current += order.balanceDue;
        else if (ageDays <= 30) days16to30 += order.balanceDue;
        else if (ageDays <= 60) days31to60 += order.balanceDue;
        else over60 += order.balanceDue;
      }

      return {
        id: c.id,
        shopName: c.shopName,
        ownerName: c.ownerName,
        phone: c.phone,
        route: c.route,
        creditLimit: c.creditLimit,
        currentBalance: c.currentBalance,
        aging: {
          current,
          days16to30,
          days31to60,
          over60,
        },
      };
    });
  }
}
