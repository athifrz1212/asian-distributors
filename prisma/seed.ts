import { PrismaClient } from '@prisma/client';

const CategoryType = {
  MOBILE_PHONE: 'MOBILE_PHONE',
  ACCESSORY: 'ACCESSORY',
};

const SerialStatus = {
  IN_STOCK: 'IN_STOCK',
  SOLD: 'SOLD',
  RESERVED: 'RESERVED',
  DEFECTIVE_RETURN: 'DEFECTIVE_RETURN',
  RETURNED_TO_VENDOR: 'RETURNED_TO_VENDOR',
};

const LedgerEntryType = {
  INVOICE: 'INVOICE',
  PAYMENT: 'PAYMENT',
  RETURN: 'RETURN',
  ADJUSTMENT: 'ADJUSTMENT',
};

const prisma = new PrismaClient();

// Generates a valid 15-digit Luhn IMEI
function generateValidIMEI(prefix = '86543206'): string {
  let imeiWithoutCheck = prefix;
  while (imeiWithoutCheck.length < 14) {
    imeiWithoutCheck += Math.floor(Math.random() * 10).toString();
  }
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    let digit = parseInt(imeiWithoutCheck[i], 10);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit = Math.floor(digit / 10) + (digit % 10);
    }
    sum += digit;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return imeiWithoutCheck + checkDigit.toString();
}

async function main() {
  console.log('Seeding Asian Distributors database...');

  // Clean existing tables
  await prisma.receiptArchive.deleteMany();
  await prisma.cheque.deleteMany();
  await prisma.paymentSplit.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.salesOrderItemSerial.deleteMany();
  await prisma.salesOrderItem.deleteMany();
  await prisma.salesOrder.deleteMany();
  await prisma.customerLedgerEntry.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.inventorySerial.deleteMany();
  await prisma.purchaseOrderItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.stockBalance.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();

  // 1. Brands
  const apple = await prisma.brand.create({ data: { name: 'Apple', code: 'APL' } });
  const samsung = await prisma.brand.create({ data: { name: 'Samsung', code: 'SAM' } });
  const xiaomi = await prisma.brand.create({ data: { name: 'Xiaomi', code: 'XIA' } });
  const realme = await prisma.brand.create({ data: { name: 'Realme', code: 'RLM' } });
  const vivo = await prisma.brand.create({ data: { name: 'Vivo', code: 'VIV' } });
  const anker = await prisma.brand.create({ data: { name: 'Anker', code: 'ANK' } });
  const baseus = await prisma.brand.create({ data: { name: 'Baseus', code: 'BAS' } });

  // 2. Categories
  const catPhone = await prisma.category.create({
    data: { name: 'Smartphones', type: CategoryType.MOBILE_PHONE, description: 'IMEI-tracked mobile phones' },
  });
  const catCharger = await prisma.category.create({
    data: { name: 'Chargers & Adapters', type: CategoryType.ACCESSORY, description: 'Fast wall chargers & car adapters' },
  });
  const catCable = await prisma.category.create({
    data: { name: 'Cables & Hubs', type: CategoryType.ACCESSORY, description: 'Type-C, Lightning, and HDMI cables' },
  });
  const catProtection = await prisma.category.create({
    data: { name: 'Cases & Screen Protectors', type: CategoryType.ACCESSORY, description: '9D Tempered glasses and covers' },
  });
  const catPower = await prisma.category.create({
    data: { name: 'Power Banks', type: CategoryType.ACCESSORY, description: 'Portable battery packs' },
  });

  // 3. Suppliers
  const supplier1 = await prisma.supplier.create({
    data: {
      name: 'Global Telecom FZE (Dubai)',
      contactPerson: 'Mr. Tariq Al-Hassan',
      phone: '+971 4 332 9081',
      email: 'sales@globaltelecom.ae',
      address: 'DAFZA Freezone, Dubai, UAE',
    },
  });
  const supplier2 = await prisma.supplier.create({
    data: {
      name: 'Shenzhen Tech Accessories Ltd',
      contactPerson: 'Lin Wei',
      phone: '+86 755 8329 1100',
      email: 'orders@sztechacc.com',
      address: 'Huaqiangbei Commercial District, Shenzhen, China',
    },
  });

  // 4. Products & Variants (Phones)
  const iphone15 = await prisma.product.create({
    data: {
      name: 'iPhone 15 Pro',
      brandId: apple.id,
      categoryId: catPhone.id,
      modelNumber: 'A3102',
      warrantyMonths: 12,
    },
  });
  const vIphone128 = await prisma.productVariant.create({
    data: {
      productId: iphone15.id,
      sku: 'IPH15P-128-BLK',
      variantName: '128GB / Black Titanium',
      costPrice: 285000,
      wholesalePrice: 305000,
      retailPrice: 335000,
      minPrice: 300000,
      lowStockAlert: 3,
    },
  });
  const vIphone256 = await prisma.productVariant.create({
    data: {
      productId: iphone15.id,
      sku: 'IPH15P-256-NAT',
      variantName: '256GB / Natural Titanium',
      costPrice: 325000,
      wholesalePrice: 348000,
      retailPrice: 375000,
      minPrice: 342000,
      lowStockAlert: 2,
    },
  });

  const s24Ultra = await prisma.product.create({
    data: {
      name: 'Galaxy S24 Ultra 5G',
      brandId: samsung.id,
      categoryId: catPhone.id,
      modelNumber: 'SM-S928B',
      warrantyMonths: 12,
    },
  });
  const vS24Gray = await prisma.productVariant.create({
    data: {
      productId: s24Ultra.id,
      sku: 'S24U-256-GRY',
      variantName: '12GB / 256GB / Titanium Gray',
      costPrice: 310000,
      wholesalePrice: 332000,
      retailPrice: 360000,
      minPrice: 328000,
      lowStockAlert: 3,
    },
  });

  const redmi13 = await prisma.product.create({
    data: {
      name: 'Redmi Note 13 Pro 4G',
      brandId: xiaomi.id,
      categoryId: catPhone.id,
      modelNumber: '23117RA68G',
      warrantyMonths: 12,
    },
  });
  const vRedmi256 = await prisma.productVariant.create({
    data: {
      productId: redmi13.id,
      sku: 'RED13P-256-BLK',
      variantName: '8GB / 256GB / Midnight Black',
      costPrice: 62000,
      wholesalePrice: 68500,
      retailPrice: 75000,
      minPrice: 67000,
      lowStockAlert: 5,
    },
  });

  // 5. Products & Variants (Accessories)
  const ankerCharger = await prisma.product.create({
    data: {
      name: 'Anker 313 USB-C 20W PD Charger',
      brandId: anker.id,
      categoryId: catCharger.id,
      modelNumber: 'A2633',
      warrantyMonths: 18,
    },
  });
  const vAnkerCharger = await prisma.productVariant.create({
    data: {
      productId: ankerCharger.id,
      sku: 'ANK-CHG-20W-WHT',
      variantName: '20W PD Wall Adapter - White',
      costPrice: 2800,
      wholesalePrice: 3800,
      retailPrice: 4800,
      minPrice: 3600,
      barcode: '194644023455',
      lowStockAlert: 15,
    },
  });
  await prisma.stockBalance.create({
    data: { variantId: vAnkerCharger.id, quantity: 85 },
  });

  const baseusCable = await prisma.product.create({
    data: {
      name: 'Baseus Cafule Braided Type-C to Type-C 100W Cable (2m)',
      brandId: baseus.id,
      categoryId: catCable.id,
      modelNumber: 'CATKLF-AL9',
      warrantyMonths: 6,
    },
  });
  const vBaseusCable = await prisma.productVariant.create({
    data: {
      productId: baseusCable.id,
      sku: 'BAS-CBL-100W-2M',
      variantName: '2 Meter / 100W Fast Charging / Black-Red',
      costPrice: 950,
      wholesalePrice: 1450,
      retailPrice: 1950,
      minPrice: 1350,
      barcode: '695315621422',
      lowStockAlert: 20,
    },
  });
  await prisma.stockBalance.create({
    data: { variantId: vBaseusCable.id, quantity: 140 },
  });

  const baseusPower = await prisma.product.create({
    data: {
      name: 'Baseus Adaman 65W Power Bank 20000mAh',
      brandId: baseus.id,
      categoryId: catPower.id,
      modelNumber: 'PPIMDA-D01',
      warrantyMonths: 12,
    },
  });
  const vBaseusPower = await prisma.productVariant.create({
    data: {
      productId: baseusPower.id,
      sku: 'BAS-PB-65W-20K',
      variantName: '20,000mAh Metal Digital Display - Black',
      costPrice: 11500,
      wholesalePrice: 14800,
      retailPrice: 17500,
      minPrice: 14200,
      barcode: '695315620138',
      lowStockAlert: 8,
    },
  });
  await prisma.stockBalance.create({
    data: { variantId: vBaseusPower.id, quantity: 24 },
  });

  const temperedGlass = await prisma.product.create({
    data: {
      name: '9D Curved Full Edge Tempered Glass',
      brandId: apple.id,
      categoryId: catProtection.id,
      warrantyMonths: 0,
    },
  });
  const vTempered15 = await prisma.productVariant.create({
    data: {
      productId: temperedGlass.id,
      sku: 'GLS-9D-IP15P',
      variantName: 'iPhone 15 Pro (Pack of 10)',
      costPrice: 2200,
      wholesalePrice: 3500,
      retailPrice: 5000,
      minPrice: 3200,
      lowStockAlert: 25,
    },
  });
  await prisma.stockBalance.create({
    data: { variantId: vTempered15.id, quantity: 180 },
  });

  // 6. Inward Stock PO for Phones with IMEIs
  const po1 = await prisma.purchaseOrder.create({
    data: {
      poNumber: 'PO-2026-001',
      supplierId: supplier1.id,
      totalAmount: 285000 * 5 + 325000 * 4 + 310000 * 3 + 62000 * 8,
      status: 'RECEIVED',
    },
  });

  // Generate IMEIs for iPhone 15 Pro 128GB (5 units)
  const poItem1 = await prisma.purchaseOrderItem.create({
    data: {
      purchaseOrderId: po1.id,
      variantId: vIphone128.id,
      quantity: 5,
      unitCost: 285000,
      totalCost: 1425000,
    },
  });
  for (let i = 0; i < 5; i++) {
    await prisma.inventorySerial.create({
      data: {
        variantId: vIphone128.id,
        imei1: generateValidIMEI('35201108'),
        imei2: generateValidIMEI('35201109'),
        serialNumber: `F17L${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        status: SerialStatus.IN_STOCK,
        costPrice: 285000,
        purchaseItemId: poItem1.id,
      },
    });
  }

  // Generate IMEIs for iPhone 15 Pro 256GB (4 units)
  const poItem2 = await prisma.purchaseOrderItem.create({
    data: {
      purchaseOrderId: po1.id,
      variantId: vIphone256.id,
      quantity: 4,
      unitCost: 325000,
      totalCost: 1300000,
    },
  });
  for (let i = 0; i < 4; i++) {
    await prisma.inventorySerial.create({
      data: {
        variantId: vIphone256.id,
        imei1: generateValidIMEI('35202208'),
        imei2: generateValidIMEI('35202209'),
        serialNumber: `F17M${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        status: SerialStatus.IN_STOCK,
        costPrice: 325000,
        purchaseItemId: poItem2.id,
      },
    });
  }

  // Generate IMEIs for Samsung S24 Ultra (3 units)
  const poItem3 = await prisma.purchaseOrderItem.create({
    data: {
      purchaseOrderId: po1.id,
      variantId: vS24Gray.id,
      quantity: 3,
      unitCost: 310000,
      totalCost: 930000,
    },
  });
  for (let i = 0; i < 3; i++) {
    await prisma.inventorySerial.create({
      data: {
        variantId: vS24Gray.id,
        imei1: generateValidIMEI('35894411'),
        imei2: generateValidIMEI('35894412'),
        serialNumber: `R5CW${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        status: SerialStatus.IN_STOCK,
        costPrice: 310000,
        purchaseItemId: poItem3.id,
      },
    });
  }

  // Generate IMEIs for Redmi Note 13 Pro (8 units)
  const poItem4 = await prisma.purchaseOrderItem.create({
    data: {
      purchaseOrderId: po1.id,
      variantId: vRedmi256.id,
      quantity: 8,
      unitCost: 62000,
      totalCost: 496000,
    },
  });
  for (let i = 0; i < 8; i++) {
    await prisma.inventorySerial.create({
      data: {
        variantId: vRedmi256.id,
        imei1: generateValidIMEI('86091206'),
        imei2: generateValidIMEI('86091207'),
        serialNumber: `XM13${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        status: SerialStatus.IN_STOCK,
        costPrice: 62000,
        purchaseItemId: poItem4.id,
      },
    });
  }

  // 7. Customers (Retailers / Dealers)
  const cust1 = await prisma.customer.create({
    data: {
      shopName: 'Cell City Mobile World',
      ownerName: 'Mohamed Rizwan',
      phone: '0773456789',
      whatsapp: '94773456789',
      address: '245 Galle Road, Bambalapitiya',
      city: 'Colombo 04',
      route: 'Colombo Route 1',
      creditLimit: 750000,
      paymentTermsDays: 21,
      currentBalance: 154000,
    },
  });

  const cust2 = await prisma.customer.create({
    data: {
      shopName: 'Apex Telecom & Digital Hub',
      ownerName: 'Kavinda Perera',
      phone: '0714567890',
      whatsapp: '94714567890',
      address: '88 Dalada Veediya',
      city: 'Kandy',
      route: 'Kandy City Central',
      creditLimit: 500000,
      paymentTermsDays: 15,
      currentBalance: 82000,
    },
  });

  const cust3 = await prisma.customer.create({
    data: {
      shopName: 'Smart Zone Accessories',
      ownerName: 'Sunil Fernando',
      phone: '0768901234',
      whatsapp: '94768901234',
      address: '112 Main Street',
      city: 'Negombo',
      route: 'Gampaha - Negombo Route',
      creditLimit: 300000,
      paymentTermsDays: 14,
      currentBalance: 0,
    },
  });

  // Seed initial ledger entries for opening balances
  await prisma.customerLedgerEntry.create({
    data: {
      customerId: cust1.id,
      type: LedgerEntryType.INVOICE,
      referenceId: 'INV-2026-0088',
      description: 'Previous month outstanding balance',
      debit: 154000,
      runningBalance: 154000,
    },
  });

  await prisma.customerLedgerEntry.create({
    data: {
      customerId: cust2.id,
      type: LedgerEntryType.INVOICE,
      referenceId: 'INV-2026-0092',
      description: 'Opening trade receivable balance',
      debit: 82000,
      runningBalance: 82000,
    },
  });

  console.log('Database seeded successfully with phones, accessories, IMEIs, and customers!');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
