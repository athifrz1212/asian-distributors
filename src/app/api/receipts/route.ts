import { NextResponse } from 'next/server';
import { ReceiptPrinterService } from '@/services/receipt-printer.service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const receipts = await ReceiptPrinterService.listArchivedReceipts(search || undefined);
    return NextResponse.json(receipts);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
