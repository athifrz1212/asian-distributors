import { NextResponse } from 'next/server';
import { ReceiptPrinterService } from '@/services/receipt-printer.service';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const receipt = await ReceiptPrinterService.getReceipt(params.id);
    if (!receipt) {
      return NextResponse.json({ error: 'Receipt not found' }, { status: 404 });
    }
    return NextResponse.json(receipt);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
