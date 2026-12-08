import { db } from '@/lib/db';
import { SerialStatus, CategoryType } from '@/types';
import { validateIMEI } from '@/lib/utils';

export interface InwardPhoneItem {
  variantId: string;
  imeis: { imei1: string; imei2?: string; serialNumber?: string }[];
  unitCost: number;
}

export interface InwardAccessoryItem {
  variantId: string;
  quantity: number;
  unitCost: number;
}

export interface StockInwardDTO {
  supplierId: string;
  poNumber: string;
  notes?: string;
  phoneItems: InwardPhoneItem[];
  accessoryItems: InwardAccessoryItem[];
}

export class InventoryService {
  /**
   * Get all products with current stock counts (serials for phones, balance for accessories)
   */
  static async getCatalog(categoryFilter?: CategoryType) {
    const products = await db.product.findMany({
      where: categoryFilter ? { category: { type: categoryFilter } } : undefined,
      include: {
        brand: true,
        category: true,
        variants: {
          include: {
            stockBalance: true,
            serials: {
              where: { status: SerialStatus.IN_STOCK },
              select: { id: true },
            },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return products.map((p: any) => ({
      id: p.id,
      name: p.name,
      modelNumber: p.modelNumber,
      warrantyMonths: p.warrantyMonths,
      brand: p.brand.name,
      category: p.category.name,
      categoryType: p.category.type as CategoryType,
      variants: p.variants.map((v: any) => {
        const inStockCount =
          p.category.type === CategoryType.MOBILE_PHONE
            ? v.serials.length
            : v.stockBalance?.quantity || 0;

        return {
          id: v.id,
          sku: v.sku,
          variantName: v.variantName,
          costPrice: v.costPrice,
          wholesalePrice: v.wholesalePrice,
          retailPrice: v.retailPrice,
          minPrice: v.minPrice,
          lowStockAlert: v.lowStockAlert,
          inStock: inStockCount,
          isLowStock: inStockCount <= v.lowStockAlert,
        };
      }),
    }));
  }

  /**
   * Trace an IMEI across its entire lifecycle
   */
  static async traceIMEI(imeiQuery: string) {
    const cleaned = imeiQuery.trim();
    const serial = await db.inventorySerial.findFirst({
      where: {
        OR: [{ imei1: cleaned }, { imei2: cleaned }, { serialNumber: cleaned }],
      },
      include: {
        variant: {
          include: {
            product: {
              include: { brand: true, category: true },
            },
          },
        },
        purchaseItem: {
          include: {
            purchaseOrder: {
              include: { supplier: true },
            },
          },
        },
        salesOrderItemSerial: {
          include: {
            salesOrderItem: {
              include: {
                salesOrder: {
                  include: { customer: true },
                },
              },
            },
          },
        },
      },
    });

    if (!serial) return null;

    const salesOrder = serial.salesOrderItemSerial?.salesOrderItem.salesOrder;
    const purchaseOrder = serial.purchaseItem?.purchaseOrder;

    return {
      id: serial.id,
      imei1: serial.imei1,
      imei2: serial.imei2,
      serialNumber: serial.serialNumber,
      status: serial.status,
      costPrice: serial.costPrice,
      receivedDate: serial.createdAt,
      notes: serial.notes,
      product: {
        name: serial.variant.product.name,
        brand: serial.variant.product.brand.name,
        variantName: serial.variant.variantName,
        sku: serial.variant.sku,
        warrantyMonths: serial.variant.product.warrantyMonths,
      },
      purchase: purchaseOrder
        ? {
            poNumber: purchaseOrder.poNumber,
            supplierName: purchaseOrder.supplier.name,
            receivedDate: purchaseOrder.orderDate,
          }
        : null,
      sale: salesOrder
        ? {
            orderNumber: salesOrder.orderNumber,
            customerShop: salesOrder.customer.shopName,
            customerPhone: salesOrder.customer.phone,
            saleDate: salesOrder.orderDate,
            deliveryMethod: salesOrder.deliveryMethod,
            riderName: salesOrder.riderName,
            salePrice: serial.salesOrderItemSerial?.salesOrderItem.unitPrice,
          }
        : null,
    };
  }

  /**
   * Get all active in-stock IMEIs for a given variant
   */
  static async getAvailableSerials(variantId: string) {
    return db.inventorySerial.findMany({
      where: {
        variantId,
        status: SerialStatus.IN_STOCK,
      },
      select: {
        id: true,
        imei1: true,
        imei2: true,
        serialNumber: true,
        costPrice: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Receive goods (GRN): Inward stock for phones (with IMEI tracking) and accessories
   */
  static async receiveStock(data: StockInwardDTO) {
    return db.$transaction(async (tx) => {
      // 1. Calculate total cost
      let totalAmount = 0;
      for (const phone of data.phoneItems) {
        totalAmount += phone.unitCost * phone.imeis.length;
      }
      for (const acc of data.accessoryItems) {
        totalAmount += acc.unitCost * acc.quantity;
      }

      // 2. Create Purchase Order
      const po = await tx.purchaseOrder.create({
        data: {
          poNumber: data.poNumber,
          supplierId: data.supplierId,
          totalAmount,
          notes: data.notes,
          status: 'RECEIVED',
        },
      });

      // 3. Process Mobile Phones (with IMEI validation and unique entry)
      for (const item of data.phoneItems) {
        const poItem = await tx.purchaseOrderItem.create({
          data: {
            purchaseOrderId: po.id,
            variantId: item.variantId,
            quantity: item.imeis.length,
            unitCost: item.unitCost,
            totalCost: item.unitCost * item.imeis.length,
          },
        });

        for (const imeiData of item.imeis) {
          const luhnCheck = validateIMEI(imeiData.imei1);
          if (!luhnCheck.valid) {
            throw new Error(`Invalid IMEI: ${imeiData.imei1} (${luhnCheck.reason})`);
          }

          // Check if IMEI already exists
          const existing = await tx.inventorySerial.findUnique({
            where: { imei1: imeiData.imei1 },
          });
          if (existing) {
            throw new Error(`IMEI ${imeiData.imei1} already exists in database with status: ${existing.status}`);
          }

          await tx.inventorySerial.create({
            data: {
              variantId: item.variantId,
              imei1: imeiData.imei1,
              imei2: imeiData.imei2 || null,
              serialNumber: imeiData.serialNumber || null,
              status: SerialStatus.IN_STOCK,
              costPrice: item.unitCost,
              purchaseItemId: poItem.id,
            },
          });
        }
      }

      // 4. Process Accessories (increment stock balance)
      for (const item of data.accessoryItems) {
        await tx.purchaseOrderItem.create({
          data: {
            purchaseOrderId: po.id,
            variantId: item.variantId,
            quantity: item.quantity,
            unitCost: item.unitCost,
            totalCost: item.unitCost * item.quantity,
          },
        });

        await tx.stockBalance.upsert({
          where: { variantId: item.variantId },
          update: {
            quantity: { increment: item.quantity },
          },
          create: {
            variantId: item.variantId,
            quantity: item.quantity,
          },
        });
      }

      return po;
    });
  }

  /**
   * Fast Stock Adjustment (for accessories count adjustments or damaged write-offs)
   */
  static async adjustAccessoryStock(variantId: string, quantityDelta: number) {
    return db.stockBalance.upsert({
      where: { variantId },
      update: {
        quantity: { increment: quantityDelta },
      },
      create: {
        variantId,
        quantity: Math.max(0, quantityDelta),
      },
    });
  }
}
