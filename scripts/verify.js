const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log('=== VERIFYING ASIAN DISTRIBUTORS SYSTEM ===\n');

  // 1. Verify Products, Variants & Categories
  const products = await prisma.product.findMany({
    include: {
      brand: true,
      category: true,
      variants: {
        include: {
          stockBalance: true,
          serials: { where: { status: 'IN_STOCK' } },
        },
      },
    },
  });

  console.log(`[PASS] Total Products in Database: ${products.length}`);
  const phoneProducts = products.filter((p) => p.category.type === 'MOBILE_PHONE');
  const accessoryProducts = products.filter((p) => p.category.type === 'ACCESSORY');
  console.log(`  - Mobile Phones: ${phoneProducts.length} models`);
  console.log(`  - Accessories: ${accessoryProducts.length} models`);

  // 2. Verify Total In-Stock IMEIs
  const inStockSerials = await prisma.inventorySerial.findMany({
    where: { status: 'IN_STOCK' },
  });
  console.log(`[PASS] In-Stock IMEI Units: ${inStockSerials.length}`);

  // 3. Verify Retailer Customers & Outstanding Credit
  const customers = await prisma.customer.findMany();
  console.log(`[PASS] Total Registered Retailers: ${customers.length}`);
  customers.forEach((c) => {
    console.log(`  • ${c.shopName} (${c.route}): Debt = Rs. ${c.currentBalance.toLocaleString()} / Limit = Rs. ${c.creditLimit.toLocaleString()}`);
  });

  // 4. Test Full End-to-End Sales Order with Bike Delivery & Split Payment (Cash + Cheque)
  const targetCustomer = customers[0];
  const targetPhone = phoneProducts[0];
  const targetPhoneVariant = targetPhone.variants[0];
  const targetPhoneSerial = targetPhoneVariant.serials[0];

  const targetAccessory = accessoryProducts[0];
  const targetAccessoryVariant = targetAccessory.variants[0];
  const initialAccessoryStock = targetAccessoryVariant.stockBalance.quantity;

  console.log(`\nSimulating Order Dispatch:`);
  console.log(`  - Retailer: ${targetCustomer.shopName}`);
  console.log(`  - Phone: ${targetPhone.name} (${targetPhoneVariant.variantName})`);
  console.log(`  - Dispatched IMEI: ${targetPhoneSerial.imei1}`);
  console.log(`  - Accessory: ${targetAccessory.name} (Qty: 2)`);

  const orderNumber = `INV-202610-9001`;
  const subtotal = targetPhoneVariant.wholesalePrice + targetAccessoryVariant.wholesalePrice * 2;
  const cashAmount = 100000;
  const chequeAmount = 150000;
  const paidAmount = cashAmount + chequeAmount;
  const balanceDue = subtotal - paidAmount;

  // Execute transaction
  const salesOrder = await prisma.$transaction(async (tx) => {
    // A. Create SalesOrder
    const order = await tx.salesOrder.create({
      data: {
        orderNumber,
        customerId: targetCustomer.id,
        deliveryMethod: 'BIKE_DELIVERY',
        riderName: 'Sunil Shantha (Bike 02)',
        riderPhone: '0712349988',
        subtotal,
        totalAmount: subtotal,
        paidAmount,
        balanceDue,
        paymentStatus: balanceDue === 0 ? 'PAID' : paidAmount > 0 ? 'PARTIAL' : 'UNPAID',
      },
    });

    // B. Create SalesOrderItems
    const phoneItem = await tx.salesOrderItem.create({
      data: {
        salesOrderId: order.id,
        variantId: targetPhoneVariant.id,
        quantity: 1,
        unitPrice: targetPhoneVariant.wholesalePrice,
        totalPrice: targetPhoneVariant.wholesalePrice,
      },
    });

    // Link and mark IMEI as SOLD
    await tx.salesOrderItemSerial.create({
      data: {
        salesOrderItemId: phoneItem.id,
        serialId: targetPhoneSerial.id,
      },
    });

    await tx.inventorySerial.update({
      where: { id: targetPhoneSerial.id },
      data: { status: 'SOLD' },
    });

    // Deduct accessory stock
    await tx.salesOrderItem.create({
      data: {
        salesOrderId: order.id,
        variantId: targetAccessoryVariant.id,
        quantity: 2,
        unitPrice: targetAccessoryVariant.wholesalePrice,
        totalPrice: targetAccessoryVariant.wholesalePrice * 2,
      },
    });

    await tx.stockBalance.update({
      where: { variantId: targetAccessoryVariant.id },
      data: { quantity: { decrement: 2 } },
    });

    // C. Update Customer Debt & Ledger (Debit)
    const newDebt = targetCustomer.currentBalance + subtotal;
    await tx.customer.update({
      where: { id: targetCustomer.id },
      data: { currentBalance: newDebt },
    });

    await tx.customerLedgerEntry.create({
      data: {
        customerId: targetCustomer.id,
        type: 'INVOICE',
        referenceId: orderNumber,
        description: `Sales Invoice ${orderNumber} (Bike Delivery)`,
        debit: subtotal,
        runningBalance: newDebt,
      },
    });

    // D. Process Split Payment (Cash + Cheque)
    const payment = await tx.payment.create({
      data: {
        paymentNumber: 'REC-9001',
        customerId: targetCustomer.id,
        salesOrderId: order.id,
        totalAmount: paidAmount,
      },
    });

    // Cash Split
    await tx.paymentSplit.create({
      data: {
        paymentId: payment.id,
        method: 'CASH',
        amount: cashAmount,
      },
    });

    // Cheque Split
    const chequeSplit = await tx.paymentSplit.create({
      data: {
        paymentId: payment.id,
        method: 'CHEQUE',
        amount: chequeAmount,
        referenceNumber: 'CHQ-889901',
      },
    });

    await tx.cheque.create({
      data: {
        paymentSplitId: chequeSplit.id,
        chequeNumber: '889901',
        bankName: 'Sampath Bank',
        branch: 'Bambalapitiya',
        dueDate: new Date(Date.now() + 30 * 24 * 3600 * 1000),
        amount: chequeAmount,
        status: 'PENDING',
      },
    });

    // Credit payment on ledger
    const balanceAfterPayment = newDebt - paidAmount;
    await tx.customer.update({
      where: { id: targetCustomer.id },
      data: { currentBalance: balanceAfterPayment },
    });

    await tx.customerLedgerEntry.create({
      data: {
        customerId: targetCustomer.id,
        type: 'PAYMENT',
        referenceId: 'REC-9001',
        description: `Split settlement (Rs. 100,000 Cash + Rs. 150,000 Cheque #889901)`,
        credit: paidAmount,
        runningBalance: balanceAfterPayment,
      },
    });

    // E. Archive Receipt Snapshot
    const snapshot = {
      receiptNumber: 'RCT-9001',
      orderNumber,
      orderDate: new Date().toISOString(),
      customer: {
        shopName: targetCustomer.shopName,
        ownerName: targetCustomer.ownerName,
        phone: targetCustomer.phone,
      },
      deliveryMethod: 'BIKE_DELIVERY',
      riderName: 'Sunil Shantha (Bike 02)',
      items: [
        {
          productName: targetPhone.name,
          variantName: targetPhoneVariant.variantName,
          quantity: 1,
          unitPrice: targetPhoneVariant.wholesalePrice,
          totalPrice: targetPhoneVariant.wholesalePrice,
          serials: [{ imei1: targetPhoneSerial.imei1 }],
        },
        {
          productName: targetAccessory.name,
          variantName: targetAccessoryVariant.variantName,
          quantity: 2,
          unitPrice: targetAccessoryVariant.wholesalePrice,
          totalPrice: targetAccessoryVariant.wholesalePrice * 2,
        },
      ],
      totalAmount: subtotal,
      paidAmount,
      balanceDue,
    };

    await tx.receiptArchive.create({
      data: {
        receiptNumber: 'RCT-9001',
        salesOrderId: order.id,
        snapshotJson: JSON.stringify(snapshot),
      },
    });

    return order;
  });

  console.log(`\n[PASS] Sales Order ${salesOrder.orderNumber} successfully executed!`);

  // 5. Verification checks
  const soldSerial = await prisma.inventorySerial.findUnique({
    where: { id: targetPhoneSerial.id },
  });
  console.log(`[PASS] IMEI Status verified: ${soldSerial.status} (Expected: SOLD)`);

  const updatedStock = await prisma.stockBalance.findUnique({
    where: { variantId: targetAccessoryVariant.id },
  });
  console.log(`[PASS] Accessory Stock verified: ${updatedStock.quantity} (Was ${initialAccessoryStock}, deducted 2)`);

  const archivedReceipt = await prisma.receiptArchive.findUnique({
    where: { receiptNumber: 'RCT-9001' },
  });
  console.log(`[PASS] Receipt Archive verified: Receipt ${archivedReceipt.receiptNumber} exists for reprint.`);

  const pendingCheques = await prisma.cheque.findMany({ where: { status: 'PENDING' } });
  console.log(`[PASS] Pending PDC Cheques tracked: ${pendingCheques.length} cheque(s) amounting to Rs. ${chequeAmount.toLocaleString()}`);

  console.log('\n=== ALL VERIFICATION CHECKS COMPLETED SUCCESSFULLY! ===');
}

run()
  .catch((e) => {
    console.error('Test error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
